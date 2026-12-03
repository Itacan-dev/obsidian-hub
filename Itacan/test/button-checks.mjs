import assert from 'node:assert/strict';
import {appendFile} from 'node:fs/promises';

function inspect(e) {
  const s=getComputedStyle(e), r=e.getBoundingClientRect(), svg=e.querySelector('svg');
  let backing=e;
  while(backing.parentElement && getComputedStyle(backing).backgroundColor==='rgba(0, 0, 0, 0)')backing=backing.parentElement;
  return {accent:document.documentElement.dataset.accent,label:e.getAttribute('aria-label')||e.textContent, paint:[s.color,s.backgroundColor,s.borderColor,s.opacity],
    backing:getComputedStyle(backing).backgroundColor,groupGap:getComputedStyle(e.parentElement).gap,
    geometry:[r.width,r.height,s.minHeight,s.font,s.padding,s.gap,s.borderWidth,s.borderRadius,svg?.getBoundingClientRect().width??null,svg?getComputedStyle(svg).strokeWidth:null],
    outline:[s.outlineColor,s.outlineWidth,s.outlineOffset], focused:e.matches(':focus-visible'),held:e.matches(':active'),
    disabled:e.disabled,pressed:e.getAttribute('aria-pressed'),expanded:e.getAttribute('aria-expanded')};
}
function ratio(a,b){
  function light(rgb){return rgb.match(/[\d.]+/g).slice(0,3).reduce((sum,c,i)=>{
    const v=c/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  },0);}
  const x=light(a),y=light(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
async function trial({page,settle},data,id,selector,property,value,changed,stable,geometry=true){
  // Edit the declaration in the loaded production stylesheet, retaining its cascade position.
  async function edit(replacement,restore=false){
    return page.evaluate(({selector,property,replacement,restore})=>{
      const sheets=[...document.styleSheets];
      const rule=sheets.flatMap(s=>[...s.cssRules]).find(r=>r.selectorText===selector);
      if(!rule)throw Error('Missing production rule '+selector);
      const old=rule.style.cssText;
      if(restore){rule.style.cssText=replacement;return;}
      if(replacement)rule.style.setProperty(property,replacement);
      else rule.style.removeProperty(property);
      return old;
    },{selector,property,replacement,restore});
  }
  async function sample(){await settle();return Promise.all([...changed,...stable].map(e=>e.evaluate(inspect)));}
  const before=await sample(),original=await edit(value);
  let during;
  try {during=await sample();}
  finally {await edit(original,true);}
  const after=await sample();
  assert.deepEqual(after,before,id+' restore');
  for(let i=0;i<changed.length;i++){
    assert.notDeepEqual(during[i],before[i],id+' expected change '+before[i].label);
    if(id.startsWith('D '))assert.ok(ratio(during[i].paint[0],during[i].backing)>=4.5,id+' trial contrast');
    if(geometry)assert.deepEqual(during[i].geometry,before[i].geometry,id+' geometry');
    else assert.deepEqual(during[i].geometry.slice(1),before[i].geometry.slice(1),id+' height and internal geometry');
  }
  assert.deepEqual(during.slice(changed.length),before.slice(changed.length),id+' unrelated consumer');
  (data.trials??=[]).push({id,selector,property,original,value,before,during,after});
}
async function states({page},data,control,label){
  const read=async state=>{
    const v=await control.evaluate(inspect);
    const text=ratio(v.paint[0],v.backing);
    assert.ok(text>=4.5,label+' '+state+' '+text);
    const ring=v.focused?ratio(v.outline[0],v.backing):null;
    if(v.focused){assert.ok(ring>=3);assert.deepEqual(v.outline.slice(1),['2px','-2px']);}
    (data.contrast??=[]).push({...v,label,state,text,ring});
    return v;
  };
  await page.mouse.move(0,0);await page.locator('dialog[open] h2').last().click();await read('rest');
  await control.hover();const hover=await read('hover');
  await page.mouse.down();
  try {const held=await read('pointer hold');assert.ok(held.held);assert.deepEqual(held.paint,hover.paint);}
  finally {await page.mouse.move(0,0);await page.mouse.up();}
  await control.focus();await control.press('Shift+Tab');await page.keyboard.press('Tab');
  assert.ok((await read('keyboard focus')).focused);await control.hover();
  assert.ok((await read('focus plus hover')).focused);
}
export async function accessibility(page,names){
  const session=await page.context().newCDPSession(page);
  try{
    const {nodes}=await session.send('Accessibility.getFullAXTree');
    return nodes.filter(n=>!n.ignored && ['button','checkbox'].includes(n.role?.value) && names.includes(n.name?.value)).map(n=>({
      name:n.name.value,role:n.role.value,properties:Object.fromEntries(n.properties.map(p=>[p.name,p.value.value]))
    }));
  }finally{await session.detach();}
}
export async function bottom(ctx,data){
  const {page,settle}=ctx,bar=page.locator('#capture-bar');
  async function snapshot(){
    await settle();
    return bar.evaluate(e=>({commands:[...e.querySelectorAll('button')].filter(b=>b.checkVisibility()).map(b=>[b.offsetLeft,b.offsetWidth,b.offsetHeight]),
      header:document.querySelector('.dashboard-heading').getBoundingClientRect().width}));
  }
  const before=await snapshot();
  const original=await bar.evaluate(e=>{const rule=[...document.styleSheets].flatMap(s=>[...s.cssRules]).find(r=>r.selectorText==='#capture-bar');
    const old=rule.style.justifyContent;rule.style.justifyContent='flex-start';return old;});
  let during;
  try{during=await snapshot();}finally{await page.evaluate(old=>{
    [...document.styleSheets].flatMap(s=>[...s.cssRules]).find(r=>r.selectorText==='#capture-bar').style.justifyContent=old;
  },original);}
  const after=await snapshot();assert.deepEqual(before,after);assert.notDeepEqual(before.commands,during.commands);
  assert.deepEqual(before.commands.map(v=>v.slice(1)),during.commands.map(v=>v.slice(1)));assert.equal(before.header,during.header);
  data.bottomTrial={owner:'#capture-bar',original,temporary:'flex-start',before,during,after};
}
export async function task(ctx,data,footer){
  const {page,db,btn,dlg,theme,size,settle}=ctx;
  const entry=db('Delete task'),ordinary=db('Cancel'),primary=db('Save'),quiet=db('Close dialog');
  const home=page.locator('#capture-bar .button').first();
  const selected=page.locator('#view .button[aria-pressed=true]').first();
  const peers=dlg().locator('footer');
  data.taskTree=await accessibility(page,['Save','Cancel','Delete task','Start date','Close dialog']);
  assert.ok(data.taskTree.some(n=>n.name==='Delete task'));
  data.taskAX=await dlg().ariaSnapshot();
  assert.match(data.taskAX,/button "Delete task"/);
  for(const sample of data.widths){
    const same=sample.commands.every(c=>Math.abs(c.width-sample.commands[0].width)<1);
    const rows=new Set(sample.commands.map(c=>c.top)).size;
    assert.ok(sample.commands.every(c=>c.hit && c.height>=36));
    if(sample.width===1440)assert.ok(same && rows===1);
    if(sample.density==='Comfortable'&&sample.textSize==='Extra large'){
      if(sample.width===380)assert.ok(!same && rows===1);
      if(sample.width===320)assert.ok(same && rows>1);
    }
  }
  for(const accent of ['Theme default','Blue']){
    await page.locator('html').evaluate((e,a)=>e.dataset.accent=a,accent);
    await states(ctx,data,entry,'Delete task / '+accent);
    await page.keyboard.down('Space');
    try{
      const k=await entry.evaluate(inspect);assert.ok(k.focused&&k.held);
      assert.ok(ratio(k.paint[0],k.backing)>=4.5&&ratio(k.outline[0],k.backing)>=3);
      data.contrast.push({...k,label:'Delete task / '+accent,state:'keyboard hold plus focus',text:ratio(k.paint[0],k.backing),ring:ratio(k.outline[0],k.backing)});
    } finally {await page.keyboard.up('Space');}
    await db('Cancel').press('Escape');await entry.waitFor();
    assert.ok(await entry.evaluate(e=>document.activeElement===e),'nested focus return');
  }
  await page.locator('html').evaluate(e=>e.dataset.accent='Theme default');await page.mouse.move(0,0);
  await trial(ctx,data,'A ordinary','.button','background-color','var(--tint)',[ordinary,entry],[primary,quiet]);
  await trial(ctx,data,'B principal','.button.primary','background-color','var(--accent-hover)',[primary],[ordinary,entry,quiet,home]);
  await trial(ctx,data,'C quiet','.button.quiet','background-color','var(--tint)',[quiet],[ordinary,primary,entry]);
  await trial(ctx,data,'D framed','.button.destructive-entry','--button-destructive-ink','var(--accent-text)',[entry],[ordinary,primary,dlg().locator('.form-error')]);
  await primary.hover();
  await trial(ctx,data,'F principal hover','.button.primary:hover:enabled','background-color','var(--accent-fill)',[primary],[selected,entry,ordinary]);
  await ordinary.hover();
  await trial(ctx,data,'F hover','.button:hover:enabled','background-color','var(--button)',[ordinary],[entry,primary,selected]);
  await page.mouse.down();
  try {
    await trial(ctx,data,'F hover while held','.button:hover:enabled','background-color','var(--button)',[],[ordinary,selected]);
    await trial(ctx,data,'G pointer hold','.button:active:enabled','background-color','var(--button)',[ordinary],[entry,primary,selected]);
  } finally {await page.mouse.move(0,0);await page.mouse.up();}
  await ordinary.focus();await ordinary.press('Shift+Tab');await page.keyboard.press('Tab');await page.keyboard.down('Space');
  try{await trial(ctx,data,'G keyboard hold','.button:active:enabled','background-color','var(--button)',[ordinary],[selected]);}
  finally{await page.keyboard.up('Space');}
  await btn(ctx.task).first().click();
  await trial(ctx,data,'I working footer','.dialog-actions > .button:not(.footer-leading)','inline-size','max-content',[ordinary,primary],[entry,home],false);

  // Drive the policy across each exact fit threshold in the same live dialog.
  const baseline=await footer();
  const intrinsic=await peers.evaluate(f=>{
    const old=f.style.getPropertyValue('--footer-peer-width');
    f.style.setProperty('--footer-peer-width','max-content');
    try{return [...f.children].map(c=>c.getBoundingClientRect().width);}
    finally{f.style.setProperty('--footer-peer-width',old);}
  });
  const gaps=baseline.gap*(intrinsic.length-1);
  data.thresholds=[];
  const total=intrinsic.reduce((a,b)=>a+b)+gaps,equal=Math.max(...intrinsic)*intrinsic.length+gaps;
  try{
    for(const [width,mode] of [[equal,'equal'],[equal-1,'intrinsic'],[total,'intrinsic'],[total-1,'wrap'],[equal+1,'equal']]){
      await peers.evaluate((f,w)=>f.style.inlineSize=w+'px',width);
      const row=await footer(),widths=row.commands.map(c=>c.width);
      assert.equal(new Set(widths).size===1,mode!=='intrinsic',mode);
      assert.equal(new Set(row.commands.map(c=>c.top)).size>1,mode==='wrap',mode);
      data.thresholds.push({mode,...row});
    }
  }finally{await peers.evaluate(e=>e.style.removeProperty('inline-size'));}
  await size(320,650);await page.locator('html').evaluate(e=>e.dataset.textSize='Extra large');
  const wrapped=await footer();
  await trial(ctx,data,'I constrained footer','.dialog-actions > .button:not(.footer-leading)','inline-size','max-content',[ordinary,primary],[entry,home],false);
  assert.deepEqual(await footer(),wrapped);
  await size(1440,900);await page.locator('html').evaluate(e=>e.dataset.textSize='Standard');
  const label=await ordinary.innerText();
  try{
    await ordinary.evaluate(e=>e.textContent='Cancel changes');
    const changed=await footer();assert.ok(changed.commands[0].width>baseline.commands[0].width);
    data.dynamic=changed;
  }finally{await peers.locator('button').nth(1).evaluate((e,t)=>e.textContent=t,label);}
  await settle();await size(1440,900);
}
export async function confirm(ctx,data){
  const {page,db,dlg}=ctx, yes=db('Delete'),no=db('Cancel'), parent=page.locator('dialog[open]').first();
  await states(ctx,data,yes,'Filled Delete');
  await page.mouse.move(0,0);await trial(ctx,data,'E confirmation','.button.destructive-confirmation','background-color','var(--danger-hover)',[yes],[no,parent.locator('.destructive-entry'),parent.locator('.primary')]);
  await trial(ctx,data,'I confirmation footer','.dialog-actions > .button:not(.footer-leading)','inline-size','max-content',[yes],[no],false);
  await trial(ctx,data,'A nested surfaces','.button','background-color','var(--tint)',[no,parent.locator('.destructive-entry')],[yes,parent.locator('.primary'),db('Close dialog')]);
  await trial(ctx,data,'B competing treatments','.button.primary','background-color','var(--accent-hover)',[parent.locator('.primary')],[no,yes,parent.locator('.destructive-entry'),db('Close dialog')]);
  await trial(ctx,data,'D nested destructive contrast','.button.destructive-entry','--button-destructive-ink','var(--accent-text)',[parent.locator('.destructive-entry')],[no,yes,parent.locator('.form-error')]);
  data.confirmAX=await dlg().ariaSnapshot();
}
export async function working(ctx,data,name,footer){
  const {db,dlg,page}=ctx;
  (data.working??={})[name]=await footer();
  if(name==='Inbox'){
    await dlg().locator('.inbox-row').first().click();
    const entry=db('Delete');assert.match(await entry.getAttribute('class'),/inbox-delete/);
    await trial(ctx,data,'D Inbox','.button.destructive-entry','--button-destructive-ink','var(--accent-text)',[entry],[db('Close')]);
    await entry.click();await db('Remove').waitFor();
    await trial(ctx,data,'E Inbox','.button.destructive-confirmation','background-color','var(--danger-hover)',[db('Remove')],[db('Cancel')]);
    await db('Cancel').press('Space');
  }else if(name==='Quick Add'){
    const tiles=dlg().locator('.capture-destinations button'), clear=db('Clear'),send=db('Send to Inbox'), choose=db('Choose files');
    assert.ok(await choose.isDisabled());
    data.quickTree=await accessibility(page,['Choose files','Send to Inbox','Create task…']);
    assert.ok(data.quickTree.find(n=>n.name==='Choose files').properties.disabled);
    await trial(ctx,data,'H disabled','button:disabled','opacity','.75',[choose],[clear,send]);
    await trial(ctx,data,'J tile allocation','.capture-editor .capture-destinations','grid-template-columns','2fr 1fr 1fr',[tiles.nth(0),tiles.nth(1),tiles.nth(2)],[clear,send,choose],false);
    await dlg().getByLabel('Capture text').fill('');
    // The test picker returns a file in this run's disposable library.
    const fixture=ctx.populated+'/'+ctx.project+'/Observations.md';
    await ctx.app.evaluate(({dialog},f)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[f]});},fixture);
    await choose.click();await db('Choose more files').waitFor();
    const mixed=await footer();data.working['Quick Add with files']=mixed;
    assert.equal(mixed.commands.length,3);assert.equal(mixed.commands[1].width,mixed.commands[2].width);
    assert.ok(mixed.commands[0].width<mixed.commands[1].width);
    if(ctx.theme==='dark')await dlg().locator('footer').screenshot({path:ctx.out+'/after/dark/quick-add-mixed.png'});
  }
}
export async function workspace(ctx,data){
  const {page,btn,db,dlg,close}=ctx;
  await btn('Roadmap').click();await db('Add milestone').click();
  await dlg().getByLabel('Name',{exact:true}).fill('Review specimen');
  await dlg().getByLabel('Milestone date').fill('2026-11-28');await db('Save').click();await db('Review specimen').click();
  const entry=db('Delete');await trial(ctx,data,'D Roadmap','.button.destructive-entry','--button-destructive-ink','var(--accent-text)',[entry],[db('Cancel')]);
  await close();await close();
  const framed=page.locator('.files .explorer-tools').getByRole('button',{name:'New folder',exact:true});
  if(ctx.theme==='dark')await page.locator('.files .explorer-tools').screenshot({path:ctx.out+'/after/dark/file-tools.png'});
  data.fileTool=await framed.evaluate(inspect);
  assert.deepEqual(data.fileTool.geometry.slice(0,2),[41,36]);assert.equal(data.fileTool.geometry[8],16);
  assert.ok(ratio(data.fileTool.paint[0],data.fileTool.backing)>=3);
  await trial(ctx,data,'C supporting and framed icon','.button.quiet','background-color','var(--tint)',[btn('App shortcuts')],[framed]);
  await appendFile(ctx.populated+'/'+ctx.project+'/Observations.md','\n[Instrument check](#instrument-check)\n');
  const file=page.getByRole('option').filter({hasText:'Observations.md'});await file.dblclick();
  const rail=page.locator('.rail-toggle');
  await btn('Read').click();
  const link=page.getByRole('link',{name:'Instrument check',exact:true});await link.waitFor();
  await trial(ctx,data,'B document link','.button.primary','background-color','var(--accent-hover)',[page.locator('.document-tools .primary')],[link,rail]);
  await trial(ctx,data,'C rail','.button.quiet','background-color','var(--tint)',[rail],[page.locator('#capture-bar .button').first()]);
  if(ctx.theme==='dark')await page.locator('.rail-toggle').screenshot({path:ctx.out+'/after/dark/rail-toggle.png'});
  await btn('Workspace').click();
  await page.locator('.files .file-row').first().waitFor();
}
export async function oath(ctx,data){
  const {db,dlg,page}=ctx;
  data.oathTree=await accessibility(page,['Keep Oath','Break Oath']);assert.equal(data.oathTree.length,2);
  data.oathAX=await dlg().ariaSnapshot();
  await states(ctx,data,db('Break Oath'),'Break Oath');
  await page.mouse.move(0,0);
  await trial(ctx,data,'D Break Oath','.button.destructive-entry','--button-destructive-ink','var(--accent-text)',[db('Break Oath')],[db('Keep Oath'),page.locator('.oath-control.active')]);
  await trial(ctx,data,'B Keep Oath','.button.primary','background-color','var(--accent-hover)',[db('Keep Oath')],[db('Break Oath'),page.locator('.oath-control.active')]);
}
