import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {identity} from '../phase-4h/implementation-review/measure.mjs';

// Executed in the measured renderer. Capture used geometry and paint, including inherited surfaces.
function metric(e){
  const s=getComputedStyle(e),b=e.getBoundingClientRect(),icon=e.querySelector('svg');
  let back=e;
  while(back.parentElement&&getComputedStyle(back).backgroundColor==='rgba(0, 0, 0, 0)')back=back.parentElement;
  return {label:e.getAttribute('aria-label')||e.textContent.trim(),role:e.getAttribute('role'),disabled:e.disabled,
    box:[b.x,b.y,b.width,b.height],client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight,e.scrollTop],
    ink:s.color,bg:s.backgroundColor,back:getComputedStyle(back).backgroundColor,border:s.borderTop,radius:s.borderRadius,
    shadow:s.boxShadow,padding:s.padding,gap:s.gap,font:s.font,min:s.minHeight,line:s.lineHeight,outline:s.outline,offset:s.outlineOffset,
    icon:icon&&[icon.clientWidth,icon.clientHeight,getComputedStyle(icon).strokeWidth],focus:e.matches(':focus-visible'),hover:e.matches(':hover'),held:e.matches(':active')};
}
function ratio(a,b){
  const lum=v=>v.match(/[\d.]+/g).slice(0,3).map(Number).map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
  const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
export async function run({app,page,theme,btn,db,dlg,close,size,settle,openLibrary,populated,out}){
  const dir=path.join(out,'standalone-'+theme);await fs.mkdir(dir,{recursive:true});
  const rec={runtime:await identity(page,app),events:[],samples:{},matrix:[],hints:[]};
  const save=()=>fs.writeFile(path.join(dir,'observations.json'),JSON.stringify(rec,null,2));
  const menu=page.locator('.action-menu:popover-open'),rows=menu.locator('button'),first=rows.first(),html=page.locator('html');
  const focus=()=>page.evaluate(()=>{const e=document.activeElement;return [e.tagName,e.getAttribute('role'),e.getAttribute('aria-label')||e.textContent.trim().slice(0,70)];});
  async function event(label){await settle();rec.events.push({label,open:await menu.count(),mounted:await page.locator('.action-menu').count(),focus:await focus()});await save();}
  async function sample(label,image=false){await menu.waitFor();rec.samples[label]={surface:await menu.evaluate(metric),rows:await rows.evaluateAll(es=>es.map(e=>({label:e.getAttribute('aria-label')||e.textContent,role:e.getAttribute('role'),disabled:e.disabled,checked:e.getAttribute('aria-checked')}))),first:await first.evaluate(metric),focus:await focus()};
    if(image)await menu.screenshot({path:path.join(dir,label+'.png')});await save();}
  const esc=async()=>{await page.keyboard.press('Escape');await settle();};
  const ctx=async(node)=>{await node.focus();await node.press('Shift+F10');await menu.waitFor();};
  async function ax(label){const c=await page.context().newCDPSession(page);const {nodes}=await c.send('Accessibility.getFullAXTree');
    (rec.ax??={})[label]=nodes.filter(n=>!n.ignored&&(['menu','menuitem'].includes(n.role?.value)||/^Manage /.test(n.name?.value||''))).map(n=>({role:n.role.value,name:n.name?.value,props:Object.fromEntries((n.properties||[]).filter(p=>['focused','disabled','hasPopup','checked'].includes(p.name)).map(p=>[p.name,p.value.value]))}));await c.detach();}
  await size(1440,900);await openLibrary('Choose a folder',populated);rec.preferences=await html.evaluate(e=>({...e.dataset,dpr:devicePixelRatio}));
  const card=btn('Canopy survey');await card.click({button:'right'});await sample('project-context',true);await ax('Home');
  if(theme==='light'){await app.evaluate(({app})=>app.setAccessibilitySupportEnabled(true));await settle();try{const output=execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(out,'uia.ps1'),String(rec.runtime.pid)],{encoding:'utf8',timeout:15000,windowsHide:true}).trim();rec.uia=output?JSON.parse(output):[];}catch(error){rec.uia={limitation:error.message.slice(0,220)};}}
  for(const key of ['ArrowDown','End','Home','ArrowUp','Tab','Shift+Tab']){await page.keyboard.press(key);await event('Home '+key);}
  if(await menu.count())await esc();await event('Home Escape');
  await ctx(card);await sample('keyboard-context');await page.mouse.click(1,1);await event('Outside click');
  await btn('Presets').first().click();await sample('empty-presets');await page.keyboard.press('Escape');await event('All disabled Escape');
  await page.getByRole('button',{name:/^Inbox( \(|$)/}).first().click();await db('Sort by').press('Enter');await sample('dialog-sort',true);
  rec.dialogParent=await menu.evaluate(e=>e.parentElement.tagName);await page.keyboard.press('ArrowDown');await page.keyboard.press('Space');await event('Dialog sort Space');await close();
  await card.click();const sort=btn('Sort by').first();await sort.waitFor();await sort.click();await sample('toolbar-sort');await esc();
  const file=page.locator('.files .file-row').filter({hasText:'Observations.md'});await file.click({button:'right'});await sample('file-context');
  const prefs=await html.evaluate(e=>({...e.dataset}));await size(752,800);
  await html.evaluate(e=>e.dataset.textSize='Extra large');
  const long='Open the selected reference document in the adjacent workspace '.repeat(5);
  async function labelTrial(label,text,apply){
    const original=await first.textContent(),css=await menu.getAttribute('style');
    try{await first.evaluate((e,t)=>e.textContent=t,text);if(apply)await menu.evaluate((e,style)=>Object.assign(e.style,style),apply);
      await sample(label);if(label==='stress-candidate')await page.screenshot({path:path.join(dir,'stress-candidate.png')});
    }finally{await first.evaluate((e,t)=>e.textContent=t,original);await menu.evaluate((e,s)=>e.setAttribute('style',s),css);}
    assert.equal(await first.textContent(),original);assert.equal(await menu.getAttribute('style'),css);
  }
  await labelTrial('stress-baseline',long);
  await labelTrial('stress-candidate',long,{left:'4px',width:'min(30rem, calc(100vw - 8px))'});
  await labelTrial('stress-unbroken','X'.repeat(160),{left:'4px',width:'min(30rem, calc(100vw - 8px))'});
  await esc();await html.evaluate((e,p)=>Object.assign(e.dataset,p),prefs);await size(1440,900);
  for(const width of [1440,380]){
    await size(width,width===380?650:900);await sort.click();
    for(const density of ['Comfortable','Compact'])for(const textSize of ['Standard','Large','Extra large'])for(const accent of ['Theme default','Blue','Plum','Amber','Forest']){
      await html.evaluate((e,p)=>Object.assign(e.dataset,p),{density,textSize,accent});
      await page.mouse.move(0,0);await first.press('End');await page.keyboard.press('Home');const on=await first.evaluate(metric);
      await first.hover();const hover=await first.evaluate(metric);await page.mouse.down();let held;
      try{held=await first.evaluate(metric);await page.mouse.move(1,1);}finally{await page.mouse.up();}
      const rect=await menu.boundingBox();rec.matrix.push({width,density,textSize,accent,height:on.box[3],labelClipped:on.scroll[0]>on.client[0],focusVisible:on.focus,hover: hover.hover,held:held.held,rest:ratio(on.ink,on.back),hoverText:ratio(hover.ink,hover.back),heldText:ratio(held.ink,held.back),focusContrast:ratio(on.outline,on.back),focusOnHover:ratio(on.outline,hover.back),hoverWhileFocused:hover.focus,right:rect.x+rect.width,bottom:rect.y+rect.height});
    }
    await esc();await save();
  }
  await html.evaluate((e,p)=>Object.assign(e.dataset,p),prefs);await size(1440,900);
  await sort.click();await size(380,650);await sample('after-resize');await esc();await size(1440,900);
  await page.emulateMedia({forcedColors:'active'});await sort.press('Enter');await sample('forced-colors');await esc();await page.emulateMedia({forcedColors:'none'});
  await ctx(file);await page.keyboard.press('ContextMenu');await event('ContextMenu within file menu');await esc();
  // Detach only the disposable trigger. Restore the exact node before leaving the view.
  await ctx(file);const handle=await file.elementHandle();await handle.evaluate(e=>{e.__place=document.createComment('temporary trigger position');e.before(e.__place);e.remove();});
  try{await event('Anchor removed');await esc();await event('Removed anchor Escape');}finally{await handle.evaluate(e=>{e.__place.replaceWith(e);delete e.__place;});}
  const hint=await sort.evaluate(e=>({name:e.getAttribute('aria-label'),title:e.title}));await sort.hover();await page.waitForTimeout(1000);
  rec.hints.push({control:'Workspace sort',...hint,domTooltip:await page.locator('[role=tooltip]').count()});
  await sort.focus();await sort.press('Tab');await page.keyboard.press('Shift+Tab');rec.hints.push({state:'keyboard focus',focus:await focus(),description:await sort.getAttribute('aria-describedby')});
  await file.press('Enter');await page.locator('.reading-title').waitFor();
  await btn('Presets').click();await page.getByRole('menuitem',{name:'Save as new preset'}).click();await dlg().locator('input').fill('Canopy research desk');await db('Save').click();await dlg().waitFor({state:'hidden'});
  await btn('Presets').click();await sample('preset-compound',true);await ax('Compound');const preset=page.getByRole('menuitem',{name:'Canopy research desk',exact:true});await preset.focus();await preset.press('ArrowRight');await sample('preset-management',true);await ax('Management');
  await esc();await event('Management Escape');
  for(const key of ['ContextMenu','Shift+F10']){
    await btn('Presets').click();await preset.focus();await preset.press(key);
    await sample('Manage via '+key);await page.keyboard.press('End');await page.keyboard.press('ArrowUp');await event(key+' skips unavailable moves');await esc();
  }
  await btn('Presets').click();await menu.getByRole('button',{name:'Manage Canopy research desk'}).click();await page.getByRole('menuitem',{name:'Rename'}).click();await event('Rename command destination');await close();await event('Rename cancelled');
  await save();
}
