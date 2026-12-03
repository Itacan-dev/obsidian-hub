import assert from 'node:assert/strict';
import {evidence,paint} from './evidence.mjs';

export async function run(ctx){
  const {page,btn,db,dlg,close,size,openLibrary,populated,settle}=ctx;
  const {menu,record,save}=await evidence(ctx,'trials');
  record.trials={};
  // Modify the actual loaded rule. A single finally restores the exact original declaration.
  async function trial(id,selector,values,sample,verify){
    const before=await sample();
    const original=await page.evaluate(({selector,values})=>{
      const normalize=s=>s?.replaceAll('"','');
      const rule=[...document.styleSheets].flatMap(sheet=>[...sheet.cssRules]).find(r=>normalize(r.selectorText)===selector);
      if(!rule)throw Error('Missing production rule '+selector);
      const old=rule.style.cssText;
      for(const [key,value] of Object.entries(values))rule.style.setProperty(key,value);
      return old;
    },{selector,values});
    let during;
    try{await settle();during=await sample();}
    finally{
      await page.evaluate(({selector,original})=>{
        const rule=[...document.styleSheets].flatMap(sheet=>[...sheet.cssRules]).find(r=>r.selectorText?.replaceAll('"','')===selector);
        rule.style.cssText=original;
      },{selector,original});await settle();
    }
    const restored=await sample();
    record.trials[id]={selector,values,before,during,restored};await save();
    assert.deepEqual(restored,before,id+' restore');verify(before,during);
  }
  async function style(node){
    return node.evaluate(e=>{const s=getComputedStyle(e),b=e.getBoundingClientRect();return {
      paint:[s.backgroundColor,s.color,s.outline,s.borderTop,s.boxShadow,s.borderRadius],size:[b.width,b.height],
      font:s.font,padding:s.padding,gap:s.gap,appearance:s.appearance};});
  }
  const eq=(b,d)=>assert.deepEqual(d,b);
  const esc=()=>page.keyboard.press('Escape');
  await size(1440,900);await openLibrary('Choose a folder',populated);
  const search=page.getByRole('combobox',{name:'Search Itacan'}),card=btn('Canopy survey');
  const ordinary=btn('New project'),mode=page.locator('[aria-pressed=true]:visible').first();
  const surface={background:'rgb(241, 238, 215)',color:'rgb(41, 54, 60)'},gap={gap:'8px'},cap={'max-width':'min(20rem, calc(100vw - 2 * var(--menu-clearance)))'};
  await search.fill('Canopy');const result=page.locator('.search-results:visible [role=option]').first();
  await result.waitFor();
  const resultPaint=async()=>({list:await style(page.locator('.search-results:visible').first()),row:await style(result)});
  await trial('A search results','.action-menu',surface,resultPaint,eq);
  await trial('C result spacing','.action-menu:popover-open',gap,resultPaint,eq);
  await trial('F result bounds','.action-menu',cap,resultPaint,eq);await esc();
  await ordinary.click();const footer=dlg().locator('footer');
  const dialogPaint=async()=>({surface:await style(dlg()),footer:await style(footer),peers:await footer.locator('button').evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().width))});
  await trial('A dialog','.action-menu',surface,dialogPaint,eq);await trial('F dialog','.action-menu',cap,dialogPaint,eq);await close();
  const hover={background:'rgb(206, 225, 209)',color:'rgb(34, 65, 50)'},focus={'outline-color':'rgb(182, 63, 135)'};
  const keyboard=async node=>{await node.focus();await node.press('Shift');return style(node);};
  async function peers(state){
    const info={};
    for(const [name,node] of [['ordinary',ordinary],['mode',mode],['nativeSearch',search]]){
      if(state==='hover'){await node.hover();info[name]=await style(node);}
      else info[name]=await keyboard(node);
    }
    return info;
  }
  await trial('D independent controls','.action-menu .button:hover:enabled',hover,()=>peers('hover'),eq);
  await trial('H selected mode','.action-menu [role=menuitemradio]',{gap:'16px'},()=>style(mode),eq);
  await trial('E independent controls','.action-menu .button:focus-visible',focus,()=>peers('focus'),eq);
  await page.mouse.move(0,0);await card.press('Shift+F10');await menu.waitFor();
  const first=menu.getByRole('menuitem').first();
  async function geometry(){
    const m=await menu.evaluate(paint),a=await first.evaluate(paint),second=await menu.getByRole('menuitem').nth(1).boundingBox();
    return {size:m.box.slice(2),ink:a.ink,surface:m.surface,frame:m.border,radius:m.radius,shadow:m.shadow,
      entry:a.box.slice(2),entryPadding:a.padding,font:a.font,inset:a.box[0]-m.box[0],gap:second.y-a.box[1]-a.box[3],
      ordinary:await style(ordinary),panel:await style(card.locator('xpath=ancestor::section[1]'))};
  }
  await trial('A menu paint','.action-menu',surface,geometry,(b,d)=>{assert.notEqual(b.surface,d.surface);assert.notEqual(b.ink,d.ink);for(const k of ['frame','radius','shadow','size','ordinary','panel'])eq(b[k],d[k]);});
  await trial('B container inset','.action-menu',{padding:'12px'},geometry,(b,d)=>{assert.equal(d.inset-b.inset,4);for(const k of ['entry','entryPadding','font','ordinary','panel'])eq(b[k],d[k]);});
  await trial('C entry spacing','.action-menu:popover-open',gap,geometry,(b,d)=>{assert.equal(d.gap-b.gap,4);for(const k of ['entry','ordinary','panel'])eq(b[k],d[k]);});
  async function states(){
    await first.hover();const over=await first.evaluate(paint);await page.mouse.down();let held;
    try{held=await first.evaluate(paint);await page.mouse.move(1,1);}finally{await page.mouse.up();}
    assert.ok(over.hover && held.held);return {hover:[over.ink,over.surface],held:[held.ink,held.surface]};
  }
  await trial('D hover','.action-menu .button:hover:enabled',hover,states,(b,d)=>{assert.notDeepEqual(b.hover,d.hover);eq(b.held,d.held);});
  await trial('D held','.action-menu .button:active:enabled',{background:'rgb(213, 192, 228)'},states,(b,d)=>{eq(b.hover,d.hover);assert.notDeepEqual(b.held,d.held);});
  await esc();await card.click();const sort=btn('Sort by').first();
  const check=page.locator('input[type=checkbox]:visible').first();await check.waitFor();
  await trial('E native checkbox','.action-menu .button:focus-visible',focus,()=>keyboard(check),eq);
  await trial('H native checkbox','.action-menu [role=menuitemradio]',{gap:'16px'},()=>style(check),eq);
  const file=page.locator('.files .file-row').filter({hasText:'Observations.md'});
  await file.press('ContextMenu');await menu.getByRole('menuitem',{name:'Move',exact:true}).click();
  const picker=dlg().locator('.picker-list .button:visible').first();await picker.waitFor();
  await trial('C picker row','.action-menu:popover-open',gap,()=>style(picker),eq);await close();
  await file.click();await trial('D file selection','.action-menu .button:hover:enabled',hover,()=>style(file),eq);
  await sort.press('Enter');const checked=menu.getByRole('menuitemradio',{checked:true});
  await trial('E checked focus','.action-menu .button:focus-visible',focus,async()=>{
    await page.keyboard.press('End');await page.keyboard.press('Home');const s=await checked.evaluate(paint);assert.ok(s.focus);
    return {outline:s.outline,offset:s.offset,checked:await checked.getAttribute('aria-checked')};
  },(b,d)=>{assert.notEqual(b.outline,d.outline);assert.match(d.outline,/solid 2px/);eq(b.offset,d.offset);eq(b.checked,d.checked);});
  await trial('H checked and reserved slots','.action-menu [role=menuitemradio]',{gap:'16px'},async()=>({
    width:(await menu.boundingBox()).width,otherIcon:await style(sort.locator('svg')),rows:await menu.getByRole('menuitemradio').evaluateAll(es=>es.map(e=>{const i=e.querySelector('svg');return [e.getAttribute('aria-checked'),getComputedStyle(i).visibility,i.getBoundingClientRect().x,i.getBoundingClientRect().width];}))
  }),(b,d)=>{assert.equal(d.width-b.width,8);eq(d.otherIcon,b.otherIcon);assert.equal(new Set(d.rows.map(r=>r[2])).size,1);eq(d.rows.map(r=>r.slice(0,2)),b.rows.map(r=>r.slice(0,2)));});
  const titleOfSort=await sort.getAttribute('title');
  async function descriptions(){
    const c=await page.context().newCDPSession(page);
    try{
      const {nodes}=await c.send('Accessibility.getFullAXTree');
      const tuple=name=>{const n=nodes.find(n=>!n.ignored && n.role?.value==='button' && n.name?.value===name);return [n?.name?.value,n?.description?.value];};
      return {sort:tuple('Sort by'),sibling:tuple('New folder'),menu:await menu.getAttribute('aria-label'),focused:await page.evaluate(()=>document.activeElement.textContent)};
    }finally{await c.detach();}
  }
  const before=await descriptions();let during;
  try{await sort.evaluate(e=>e.title='Choose the order of files');during=await descriptions();}
  finally{await sort.evaluate((e,t)=>e.title=t,titleOfSort);}
  const restored=await descriptions();eq(before,restored);eq(before.sibling,during.sibling);eq(before.menu,during.menu);eq(before.focused,during.focused);
  assert.deepEqual(during.sort,['Sort by','Choose the order of files']);
  record.trials['J native title']={owner:'workspace fileTool.title',before,during,restored};await save();
  await esc();
  await page.getByRole('button',{name:/^Inbox( \(|$)/}).first().click();
  const dialogFocus=async()=>page.evaluate(()=>[document.activeElement.tagName,document.activeElement.textContent,document.querySelector('dialog[open]')?.contains(document.activeElement)]);
  const active=await dialogFocus();try{await sort.evaluate(e=>e.title='Choose the order of files');eq(active,await dialogFocus());}
  finally{await sort.evaluate((e,t)=>e.title=t,titleOfSort);}
  record.trials['J native title'].unaffectedDialogFocus=active;await close();
  const boundary=async()=>{if(await menu.count())await esc();await file.evaluate(e=>e.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:0,clientY:0})));await menu.waitFor();await page.keyboard.press('Home');
    return {menu:await menu.boundingBox(),row:await style(first),icon:await style(sort.locator('svg')),panel:await style(page.locator('.files'))};};
  await trial('G edge clearance','.action-menu',{'--menu-clearance':'14px'},boundary,(b,d)=>{assert.equal(d.menu.x-b.menu.x,10);assert.equal(d.menu.y-b.menu.y,10);for(const k of ['row','icon','panel'])eq(d[k],b[k]);});
  await esc();await size(752,800);await page.locator('html').evaluate(e=>e.dataset.textSize='Extra large');await file.press('ContextMenu');await menu.waitFor();
  const label=await first.textContent();await first.evaluate(e=>e.textContent='Open the selected reference document in the adjacent workspace '.repeat(5));
  async function stress(){await settle();return {size:await menu.boundingBox(),row:await style(first),scroll:await menu.evaluate(e=>[e.clientHeight,e.scrollHeight]),dashboard:await style(page.locator('.files')),control:await style(sort)};}
  try{await trial('F stress constraints','.action-menu',cap,stress,(b,d)=>{assert.ok(d.size.width<b.size.width&&d.row.size[1]>b.row.size[1]&&d.scroll[1]>d.scroll[0]);eq(d.dashboard,b.dashboard);eq(d.control,b.control);});}
  finally{await first.evaluate((e,t)=>e.textContent=t,label);}await esc();
  await file.press('Enter');await page.locator('.reading-title').waitFor();
  const presets=btn('Presets').first(),title='Canopy survey field notes and annotated reference observations for all twelve sampling stations';
  await presets.click();await menu.getByText('Save as new preset').click();await dlg().locator('input').fill(title);await db('Save').click();await dlg().waitFor({state:'hidden'});
  await size(380,650);await presets.press('Enter');const primary=menu.getByRole('menuitem',{name:'Restore '+title}),manage=menu.getByRole('menuitem',{name:'Manage '+title});
  async function compound(){
    await manage.focus();return {bounds:await menu.boundingBox(),primary:await style(primary),manage:await style(manage),names:[await primary.getAttribute('aria-label'),await manage.getAttribute('aria-label')],ordinary:await style(menu.getByText('Save as new preset')),trigger:await style(presets)};
  }
  await trial('I compound gap','.menu-row',{gap:'12px'},compound,(b,d)=>{assert.equal(b.primary.size[0]-d.primary.size[0],8);eq(b.manage,d.manage);eq(b.ordinary,d.ordinary);eq(b.names,d.names);eq(b.trigger,d.trigger);});
  await trial('F long Preset constraints','.action-menu',{'max-width':'min(15rem, calc(100vw - 2 * var(--menu-clearance)))'},compound,(b,d)=>{assert.ok(d.primary.size[0]<b.primary.size[0]);eq(b.manage.size[0],d.manage.size[0]);eq(b.names,d.names);eq(b.trigger,d.trigger);});
  await esc();
  await save();
}
