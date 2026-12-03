import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

export async function reviewButtons(context) {
  const {page,app,out,theme,btn,db,dlg,close,task,size,settle,openLibrary,populated,project}=context;
  const before=!!process.env.ITACAN_BUTTON_BASELINE;
  const dir=path.join(out,before?'before':'after',theme);
  await fs.mkdir(dir,{recursive:true});
  const data={};
  const prefs=values=>page.locator('html').evaluate((e,v)=>Object.assign(e.dataset,v),values);
  const production=await app.evaluate(({app,BrowserWindow})=>({source:app.getAppPath(),executable:process.execPath,
    electron:process.versions.electron,profile:app.getPath('userData'),zoom:BrowserWindow.getAllWindows()[0].webContents.getZoomFactor()}));
  assert.equal(await fs.realpath(production.source),await fs.realpath(process.env.ITACAN_BUTTON_BASELINE || 'build/app'));
  assert.equal(production.zoom,1);
  data.runtime={...production,deviceScale:await page.evaluate(()=>devicePixelRatio),library:populated};
  const baseline=JSON.parse(await fs.readFile('docs/phase-4f/implementation-review/baseline-launcher.json'));
  for(const name of Object.keys(baseline.servedSha256)){
    const digest=createHash('sha256').update(await fs.readFile(path.join(production.source,'public',name))).digest('hex');
    data.runtime[name]=digest;
    if(before)assert.equal(digest,baseline.servedSha256[name]);
  }
  async function shot(name,root=page){
    await page.mouse.move(0,0);await settle();
    await root.screenshot({path:path.join(dir,name+'.png'),caret:'hide'});
  }
  const record=()=>fs.writeFile(path.join(dir,'observations.json'),JSON.stringify(data,null,2)+'\n');
  async function footer(){
    await settle();
    return dlg().locator('footer').evaluate(f=>{
      const buttons=[...f.querySelectorAll('button')].filter(b=>b.getClientRects().length);
      return {available:f.getBoundingClientRect().width,gap:parseFloat(getComputedStyle(f).gap),
        commands:buttons.map(b=>{const r=b.getBoundingClientRect(),s=getComputedStyle(b);
          return {name:b.textContent,width:r.width,height:r.height,top:r.top,x:r.x,hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),padding:s.padding,font:s.font};})};
    });
  }
  const focusName=()=>page.evaluate(()=>document.activeElement?.textContent?.trim().slice(0,60));
  const checks=before?null:await import('./button-checks.mjs');
  await size(1440,900);
  await openLibrary('Choose a folder',populated);
  if(!before){
    await shot('home');
    const selected=await page.locator('#view .button[aria-pressed=true]').first().innerText();
    data.homeTree=await checks.accessibility(page,['Home','Settings','Add task',selected]);
    assert.ok(data.homeTree.some(n=>n.properties.pressed==='true' || n.properties.pressed===true));
  }
  await size(380,650);await prefs({textSize:'Extra large'});
  const bar=page.locator('#capture-bar');
  data.bottom=await bar.evaluate(e=>({width:e.clientWidth,scroll:e.scrollWidth,buttons:[...e.querySelectorAll('button')].filter(b=>b.checkVisibility()).map(b=>{
    const range=new Range();range.selectNodeContents(b);return {label:b.innerText,lines:range.getClientRects().length,top:b.offsetTop,width:b.offsetWidth};
  })}));
  if(!before){
    assert.ok(data.bottom.buttons.every(b=>b.lines===1));assert.equal(data.bottom.width,380);assert.equal(data.bottom.scroll,380);
  }
  if(checks)await checks.bottom(context,data);
  if(theme==='dark')await shot('bottom-380',bar);
  await size(1440,900);await prefs({textSize:'Standard'});
  await btn(task).first().click();await db('Save').waitFor();
  if(!before&&theme==='dark')await shot('task',dlg());
  data.widths=[];
  for(const density of ['Comfortable','Compact']){
    for(const textSize of ['Standard','Large','Extra large']){
      await prefs({density,textSize});
      for(const width of [1440,380,320,1440]){
        await size(width,650);const sample=await footer();data.widths.push({width,density,textSize,...sample});
        if(theme==='dark'&&density==='Comfortable'&&textSize==='Extra large'&&width!==1440)await shot('footer-'+width,dlg().locator('footer'));
      }
      if(theme==='dark'&&density==='Comfortable'&&textSize==='Extra large')await shot('footer-wide',dlg().locator('footer'));
    }
  }
  await record();
  await size(1440,900);await prefs({density:'Comfortable',textSize:'Standard'});
  if(checks)await checks.task(context,data,footer);
  await db('Start date').click();
  if(checks){data.propertyTree=await checks.accessibility(page,['Start date','Apply']);assert.ok(data.propertyTree.some(n=>n.properties.expanded));}
  if(!before&&theme==='dark')await shot('task-apply',dlg());await page.keyboard.press('Escape');
  await db('Delete task').click();await db('Delete').waitFor();
  data.confirmInitial=await focusName();assert.equal(data.confirmInitial,'Cancel');
  if(!before)await shot('confirm',dlg());
  if(checks)await checks.confirm(context,data);
  await db('Cancel').press('Space');await db('Save').waitFor();await settle();
  data.confirmReturn=await focusName();if(!before)assert.equal(data.confirmReturn,'Delete task');
  await close();
  for(const name of ['New project','Quick Add','Settings','Inbox']){
    await btn(name).click();await dlg().waitFor();
    if(name==='Quick Add')await dlg().getByLabel('Capture text').fill('Disposable command sample');
    if(!before&&theme==='dark'&&name!=='Inbox')await shot(name.toLowerCase().replaceAll(' ','-'),dlg());
    if(checks)await checks.working(context,data,name,footer);
    await close();
  }
  await btn('Canopy survey').click();await page.locator('.files .file-row').first().waitFor();
  if(!before&&theme==='dark')await shot('project');
  if(checks)await checks.workspace(context,data);
  await btn('Home').click();
  await btn('The Oath').click();await dlg().getByLabel('Workspace',{exact:true}).selectOption(project);
  await dlg().getByRole('checkbox',{name:task,exact:true}).check();await db('Take Oath').click();
  const active=btn('The Oath · active');await active.waitFor();
  const statusPaint=()=>active.evaluate(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor,s.borderColor,s.outlineColor,s.outlineWidth];});
  await page.mouse.move(0,0);data.activeOath={rest:await statusPaint()};
  await active.hover();data.activeOath.hover=await statusPaint();await page.mouse.down();
  try{data.activeOath.hold=await statusPaint();}finally{await page.mouse.move(0,0);await page.mouse.up();}
  await active.focus();await active.press('Shift+Tab');await page.keyboard.press('Tab');data.activeOath.focus=await statusPaint();
  await active.click();await db('Break Oath').click();
  await db('Keep Oath').waitFor();data.oathInitial=await focusName();assert.equal(data.oathInitial,'Keep Oath');
  await shot('break-oath',dlg());
  if(checks)await checks.oath(context,data);
  await db('Keep Oath').focus();await page.keyboard.down('Enter');
  try{await dlg().getByRole('heading',{name:'The Oath',exact:true}).waitFor();data.enter='Keep activated on keydown';}
  finally{await page.keyboard.up('Enter');}
  await db('Break Oath').waitFor();
  await db('Break Oath').click();await page.keyboard.press('Escape');await db('Break Oath').waitFor();
  await db('Break Oath').click();await db('Break Oath').click();
  await active.waitFor({state:'hidden'});data.oathInteraction='Keep by Enter, dismiss by Escape, confirm by pointer';
  await record();
}
