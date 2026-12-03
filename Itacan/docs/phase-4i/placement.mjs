import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {identity} from '../phase-4h/implementation-review/measure.mjs';
export async function run({app,page,theme,btn,db,dlg,size,settle,openLibrary,populated,out}){
  const dir=path.join(out,'standalone-'+theme),record={runtime:await identity(page,app),events:[]};
  const menu=page.locator('.action-menu:popover-open'),html=page.locator('html');
  const box=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
  async function sample(name,anchor){
    await settle();const current=await menu.count();
    record.events.push({name,anchor:anchor&&await anchor.count()?await anchor.evaluate(box):null,
      menu:current?await menu.evaluate(box):null,rows:current?await menu.locator('button').allTextContents():[],focus:await page.evaluate(()=>[document.activeElement?.tagName,document.activeElement?.getAttribute('aria-label')||document.activeElement?.textContent?.trim().slice(0,55)]),mounted:await page.locator('.action-menu').count()});
    await fs.writeFile(path.join(dir,'placement.json'),JSON.stringify(record,null,2));
  }
  await size(1440,900);await openLibrary('Choose a folder',populated);await btn('Canopy survey').click();
  const file=page.locator('.files .file-row').filter({hasText:'Observations.md'}),sort=btn('Sort by').first();
  await file.press('ContextMenu');await sample('Keyboard ContextMenu key',file);
  const nested=menu.getByRole('menuitem',{name:'Open in…'});await nested.focus();await nested.press('ArrowRight');await sample('Open in ArrowRight',file);
  await nested.press('Enter');await sample('Open in Enter',file);await page.keyboard.press('ArrowLeft');await sample('Placement ArrowLeft',file);await page.keyboard.press('Escape');await sample('Placement Escape',file);
  for(const [x,y] of [[0,0],[1439,899],[1,898],[1438,1]]){
    // Deliver exact boundary coordinates to the real feature's contextmenu listener.
    await file.evaluate((e,[x,y])=>e.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y,button:2})),[x,y]);
    await sample('Boundary coordinate '+x+','+y,file);await page.keyboard.press('Escape');
  }
  await file.click({button:'right'});await file.evaluate(e=>{for(let p=e.parentElement;p;p=p.parentElement){if(p.scrollHeight>p.clientHeight+30&&/auto|scroll/.test(getComputedStyle(p).overflowY)){p.scrollTop+=120;return;}}});await sample('Ancestor scrolled',file);await page.keyboard.press('Escape');
  await sort.click();await sort.evaluate(e=>e.disabled=true);try{await page.keyboard.press('Escape');await sample('Disabled trigger on Escape',sort);}finally{await sort.evaluate(e=>e.disabled=false);}
  await sort.click();const original=await sort.elementHandle();await original.evaluate(e=>{const c=e.cloneNode(true);e.__clone=c;e.replaceWith(c);});try{await page.keyboard.press('Escape');await sample('Remounted trigger on Escape',sort);}finally{await original.evaluate(e=>{e.__clone.replaceWith(e);delete e.__clone;});}
  await file.click({button:'right'});await size(752,800);await html.evaluate(e=>e.dataset.textSize='Extra large');
  const label=menu.getByRole('menuitem').first(),originalLabel=await label.textContent();
  const geometry=async()=>({surface:await menu.evaluate(box),item:await label.evaluate(box),scroll:await menu.evaluate(e=>[e.clientHeight,e.scrollHeight,e.scrollTop]),focus:await page.evaluate(()=>document.activeElement?.textContent)});
  const initialGeometry=await geometry();
  try{
    await label.evaluate(e=>e.textContent='Open the selected reference document in the adjacent workspace '.repeat(5));
    record.combined={before:await geometry()};
    await page.screenshot({path:path.join(dir,'edge-before.png')});
    const trial=await page.addStyleTag({content:'.action-menu:popover-open {width:max-content!important;max-width:min(30rem,calc(100vw - 8px))!important;left:4px!important;top:4px!important}'});
    try{
      const b=await menu.boundingBox(),anchor=await file.boundingBox();
      const left=Math.max(4,Math.min(anchor.x,752-b.width-4)),top=Math.max(4,Math.min(anchor.y+anchor.height,800-b.height-4));
      await trial.evaluate((tag,[x,y])=>{const s=tag.sheet.cssRules[0].style;s.setProperty('left',x+'px','important');s.setProperty('top',y+'px','important');},[left,top]);
      record.combined.trial=await geometry();assert.ok(top+b.height<=796.1&&left+b.width<=748.1);
      await page.screenshot({path:path.join(dir,'edge-trial.png')});
      await label.press('End');const last=await menu.locator('button').last().boundingBox();record.combined.lastVisible=last.y+last.height<=top+b.height+1;
    }finally{await trial.evaluate(e=>e.remove());}
  }finally{await label.evaluate((e,t)=>e.textContent=t,originalLabel);await label.focus();await menu.evaluate(e=>e.scrollTop=0);}
  record.combined.restored=await geometry();assert.deepEqual(record.combined.restored,initialGeometry);
  await page.keyboard.press('Escape');await size(1440,900);
  // At short viewport height the production file menu itself must scroll to the focused command.
  await size(380,420);await html.evaluate(e=>e.dataset.textSize='Extra large');await file.press('ContextMenu');
  const scrollState=()=>menu.evaluate(e=>{
    const row=document.activeElement, r=row.getBoundingClientRect(), m=e.getBoundingClientRect();
    return {visible:row!==e&&r.top>=m.top&&r.bottom<=m.bottom, focus:row.textContent,
      height:e.clientHeight,content:e.scrollHeight,top:e.scrollTop,bottom:m.bottom};
  });
  const start=await scrollState();await page.keyboard.press('End');await settle();const end=await scrollState();
  await page.keyboard.press('Home');await settle();const home=await scrollState();
  record.shortViewport={start,end,home};
  assert.ok(end.visible && home.visible && end.top>home.top && end.content>end.height);
  await page.keyboard.press('Escape');await size(1440,900);
  await file.press('Enter');await page.locator('.reading-title').waitFor();
  const title='Canopy survey field notes and annotated reference observations for all twelve sampling stations';
  await btn('Presets').click();await page.getByRole('menuitem',{name:'Save as new preset'}).click();await dlg().locator('input').fill(title);await db('Save').click();await dlg().waitFor({state:'hidden'});
  await size(380,650);await html.evaluate(e=>e.dataset.textSize='Extra large');await btn('Presets').click();await menu.waitFor();
  const first=menu.getByRole('menuitem',{name:title}),manage=menu.getByRole('button',{name:'Manage '+title});
  const data=async()=>({surface:await menu.evaluate(box),primary:await first.evaluate(box),secondary:await manage.evaluate(box),text:await first.textContent(),scroll:await menu.evaluate(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight])});
  const snap=async name=>{const b=await menu.boundingBox();await page.screenshot({path:path.join(dir,name+'.png'),clip:b});};
  await manage.focus();await settle();await snap('long-preset');record.longPreset={before:await data()};
  const anchor=await btn('Presets').boundingBox();
  const sheet=await page.addStyleTag({content:'.action-menu:popover-open {left:4px!important;top:4px!important;width:max-content!important;max-width:min(30rem,calc(100vw - 8px))!important}'});
  try{
    const b=await menu.boundingBox();
    await sheet.evaluate((tag,top)=>tag.sheet.cssRules[0].style.setProperty('top',top+'px','important'),Math.max(4,Math.min(anchor.y+anchor.height,650-b.height-4)));
    record.longPreset.trial=await data();
    const [x,y,w,h]=record.longPreset.trial.surface;assert.ok(x>=4&&y>=4&&x+w<=376.1&&y+h<=646.1);
    await snap('long-preset-trial');
  }finally{await sheet.evaluate(tag=>tag.remove());}
  record.longPreset.restored=await data();assert.deepEqual(record.longPreset.before,record.longPreset.restored);
  await sample('Actual long Preset restored',btn('Presets'));await page.keyboard.press('Escape');
}
