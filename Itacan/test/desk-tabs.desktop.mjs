// From Itacan after npm run build. --before reproduces the DD-1 clipped strip.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';

const before=process.argv.includes('--before');
const out=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-tabs-'));
const library=path.join(temp,'Library'),project='Projects/Forest survey',companion=project+'/Companion.md';
const studies=Array.from({length:11},(_,i)=>project+'/Study '+i+' Overwintered Norway spruce canopy layer and survey along transect east, north and west.md');
const last=studies.at(-1),order=[companion,...studies.slice(0,9),last,studies[9]];
const face=(tabs,file,edit=false)=>({tabs,file,edit,views:Object.fromEntries(tabs.map(f=>[f,{workspace:project,editing:edit}]))});
const many={folder:project,workspace:project,active:0,panes:[face(order,last)]};
const pair={...many,active:1,panes:[face(order,last),face(order,last,true)]};
const trace=[],errors=[];
let app,page;
const loc=s=>page.locator(s);
const button=(name,target=page)=>target.getByRole('button',{name,exact:true});
const item=name=>page.getByRole('menuitem',{name,exact:true});
const strip=i=>loc('.tabs').nth(i);
const title=(file,i=0)=>strip(i).locator('[data-path="'+file+'"]');
const entry=file=>loc('.tree-entry[data-path="'+file+'"]');
const frame=()=>page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
async function ready(files){
  await page.waitForFunction(files=>!document.querySelector('#application').inert&&
    JSON.stringify([...document.querySelectorAll('.tabs [aria-pressed=true]')].map(b=>b.dataset.path))===JSON.stringify(files),files);
  await frame();
}
async function restore(name,files){
  const old=await page.evaluateHandle(()=>document.querySelector('.desk'));
  try{
    await button('Presets').click();await item('Restore '+name).click();
    await page.waitForFunction(root=>!root?.isConnected,old);await ready(files);
  }finally{await old.dispose();}
}
async function measure(event,visible=true){
  const readings=await loc('.tabs').evaluateAll(strips=>strips.map(el=>{
    const rect=n=>{const b=n.getBoundingClientRect();return [b.left,b.right,b.top,b.bottom]};
    const tab=el.querySelector('[aria-pressed=true]').parentElement,close=tab.querySelector('.tab-close');
    const [x,,y]=rect(el),box=rect(tab),end=rect(close),start=x+parseFloat(getComputedStyle(el).paddingLeft);
    const inside=([l,r,t,b])=>l>=start-0.1&&r<=x+el.clientWidth+0.1&&t>=y-0.1&&b<=y+el.clientHeight+0.1;
    return {selected:tab.dataset.file,current:el.hasAttribute('aria-description'),scroll:el.scrollLeft,view:[start,x+el.clientWidth,y,y+el.clientHeight],strip:rect(el),box,close:end,visible:inside(box)&&inside(end)};
  }));
  trace.push({event,readings});
  if(visible)assert.ok(readings.every(r=>r.visible),JSON.stringify(trace.at(-1)));
  return readings;
}
async function capture(name){
  if(out)await page.screenshot({path:path.join(out,name+'.png')});
}
async function seed(){
  await fs.mkdir(library);
  const lib=await openLibrary(library,true),work=new LibraryWork(lib);
  await lib.create('Projects','Forest survey','folder');
  for(const file of [...order,project+'/Weather.md'])await fs.writeFile(path.join(library,file),file===companion?'Second tab':'# Survey\n\n'+path.basename(file)+'\n');
  await work.command('settings','save',{theme:'Classic Light',saveMode:'manual',editorMode:'read'});
  await work.command('layout','remember',{layout:many});
  for(const [name,layout] of [['Many',many],['Pair',pair]])await work.command('layout','preset',{name,layout});
}
// Only this fixture delays delivery, after the actual Manual write completed.
async function testEntry(){
  if(before)return path.resolve('build/app');
  const entry=path.join(temp,'reply.cjs');
  await fs.writeFile(entry,`const {app,ipcMain}=require('electron');
app.setAppPath(process.env.TABS_APP);
const handle=ipcMain.handle.bind(ipcMain);
ipcMain.handle=(channel,run)=>channel!=='save-note'?handle(channel,run):handle(channel,async(...args)=>{
  const reply=await run(...args);
  if(!reply.error&&globalThis.holdSave){
    globalThis.holdSave=false;
    await new Promise(resolve=>globalThis.releaseSave=resolve);
  }
  return reply;
});
require(process.env.TABS_APP+'/main/app.cjs');`);
  return entry;
}
async function holdSave(editor){
  await app.evaluate(()=>{globalThis.holdSave=true;});
  await editor.press('Control+s');
  const deadline=Date.now()+7000;
  while(!await app.evaluate(()=>!!globalThis.releaseSave)){
    if(Date.now()>deadline)assert.fail('Expected a held reply');
    await frame();
  }
}
async function pending(editor){
  await holdSave(editor);
  const disk=()=>fs.readFile(path.join(library,last),'utf8');
  assert.equal(await disk(),'Edited across two views');
  await editor.fill('Written during the held reply');
  await editor.press('Control+Tab');await ready([last,studies[9]]);
  await measure('Manual save held while cycling');
  assert.ok((await loc('.prose').first().innerText()).includes('Written during the held reply'));
  await app.evaluate(()=>globalThis.releaseSave());
  await page.waitForFunction(()=>document.querySelector('.save-status').textContent==='Unsaved changes');
  await page.keyboard.press('Control+Shift+Tab');await ready([last,last]);
  assert.equal(await disk(),'Edited across two views');
  assert.equal(await editor.innerText(),'Written during the held reply');
  await editor.press('Control+s');
  await page.waitForFunction(()=>[...document.querySelectorAll('.save-status')].every(n=>n.dataset.state==='saved'&&!n.textContent));
  assert.equal(await disk(),'Written during the held reply');
  await measure('newer Manual draft explicitly saved');
  if(!process.argv.includes('--reveal'))return;
  await editor.fill('Reveal during Manual save');
  await app.evaluate(()=>{delete globalThis.releaseSave;});
  await holdSave(editor);
  await editor.fill('Newer draft during Reveal');
  await loc('.selected-pane .document-menu').click();await item('Reveal in Workspace').click();
  const selected=loc('.workspace .file-row[aria-selected=true]');
  await selected.waitFor();assert.equal(await selected.getAttribute('data-path'),last);
  assert.equal(await disk(),'Reveal during Manual save');
  await app.evaluate(()=>globalThis.releaseSave());
  await button('Last File').click();await ready([last,last]);
  assert.equal(await editor.innerText(),'Newer draft during Reveal');
  assert.equal(await disk(),'Reveal during Manual save');
  await measure('Reveal during held Manual reply retained newer draft');
  await editor.press('Control+s');
  await page.waitForFunction(()=>[...document.querySelectorAll('.save-status')].every(n=>n.dataset.state==='saved'&&!n.textContent));
  assert.equal(await disk(),'Newer draft during Reveal');
}
async function interactions(both){
  assert.deepEqual(both.map(v=>v.current),[false,true]);
  const editor=loc('.cm-content');
  await editor.focus();
  await loc('.tree-rows').evaluate(n=>n.scrollTop=39);
  const mark=()=>page.evaluate(()=>[...document.querySelectorAll('#view,.panes,.prose,.tree-rows,.cm-scroller')].map(n=>[n.scrollTop,n.scrollLeft]));
  const previous=await mark();
  await strip(0).evaluate(n=>n.scrollLeft=0);
  await editor.fill('Edited across two views');await frame();
  assert.ok(await editor.evaluate(n=>n===document.activeElement));
  assert.deepEqual(await mark(),previous);
  assert.equal(await strip(0).evaluate(n=>n.scrollLeft),0);
  assert.equal(await strip(1).evaluate(n=>n.scrollLeft),both[1].scroll);
  assert.ok((await loc('.prose').first().innerText()).includes('Edited across two views'));
  await button('Expand Files vertically').click();await frame();
  await button('Restore both panels from Files').click();await frame();
  assert.equal(await strip(0).evaluate(n=>n.scrollLeft),0);
  await editor.focus();await page.keyboard.press('Control+Tab');await ready([last,studies[9]]);
  const other=await measure('other pane browsed while cycling',false);
  assert.ok(!other[0].visible&&other[1].visible&&other[1].current);
  assert.equal(other[0].scroll,0);
  await page.keyboard.press('Control+Shift+Tab');await ready([last,last]);
  assert.equal(await editor.innerText(),'Edited across two views');
  await restore('Pair',[last,last]);
  assert.equal(await editor.innerText(),'Edited across two views');
  await editor.focus();
  await page.evaluate(()=>window.initialEditor=document.querySelector('.cm-content'));
  const checkEditor=async()=>assert.ok(await editor.evaluate(n=>n===window.initialEditor&&n===document.activeElement));
  await page.setViewportSize({width:830,height:660});await frame();
  await checkEditor();
  await measure('narrow panes, editor retained');
  await capture('minimum');
  await page.setViewportSize({width:1240,height:800});await frame();
  await checkEditor();await measure('resize wider');
  await button('Hide workspace rail').click();await frame();await measure('closed rail');
  await button('Show workspace rail').click();await frame();await measure('reopened rail');
  const divider=loc('.desk-grid > .divider');
  await divider.press('ArrowLeft');await frame();await measure('half width rail');
  await divider.press('End');await frame();await measure('full width rail');
  await loc('.split-divider').press('ArrowRight');await frame();
  await measure('split resize');
  await title(last,1).click({button:'right'});await item('Close tab').click();
  await ready([last,studies[9]]);await measure('close while another view retains draft');
  assert.ok((await loc('.prose').first().innerText()).includes('Edited across two views'));
  await restore('Many',[last]);await measure('dirty Preset return');
  await strip(0).evaluate(n=>n.scrollLeft=0);
  await entry(last).click();await frame();await ready([last]);await measure('Files reactivation');
  await entry(companion).click();await ready([companion]);await measure('Files activation offscreen');
  await entry(last).click();await ready([last]);await measure('Files back');
  await title(last).hover();
  const close=strip(0).locator('[aria-pressed=true] + .tab-close');
  assert.ok(await close.evaluate(n=>{const b=n.getBoundingClientRect();return Number(getComputedStyle(n).opacity)>0&&n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}));
  await strip(0).evaluate(n=>n.scrollLeft=100);
  await title(studies[0]).click();await ready([studies[0]]);await measure('pointer selection');
  const weather=project+'/Weather.md';
  await entry(weather).click({button:'right'});await item('Open in…').click();await item('New tab').click();
  await ready([weather]);await measure('new file at end');
  await title(weather).click({button:'right'});await item('Split right').click();
  await ready([weather,weather]);await measure('right split');
  await title(weather).click({button:'right'});await item('Move to pane 2').click();
  await ready([studies[9],weather]);await measure('move into existing view');
  await title(studies[9]).click({button:'right'});await item('Move to pane 2').click();
  await ready([last,studies[9]]);await measure('move across panes');
  await title(studies[9],1).click({button:'right'});await item('Split below').click();
  await ready([last,studies[9],studies[9]]);await measure('nested split');
  await capture('nested');
  assert.ok(!(await fs.readFile(path.join(library,last),'utf8')).includes('Edited across two views'));
  await restore('Pair',[last,last]);await editor.focus();await pending(editor);
}
async function run(){
  await button('Last File').click();await ready([last]);
  await measure('startup Last File',!before);
  await button('Home').click();await restore('Many',[last]);
  const [preset]=await measure('Preset',!before);await capture('preset');
  await button('Home').click();await button('Last File').click();await ready([last]);
  const [home]=await measure('Home to Last File',!before);await capture('last');
  await page.keyboard.press('Control+Tab');await ready([studies[9]]);
  const [cycled]=await measure('cycle forward',!before);
  await page.keyboard.press('Control+Shift+Tab');await ready([last]);await measure('cycle backward',!before);
  await restore('Pair',[last,last]);const both=await measure('two panes',!before);
  await capture('pair');
  if(before){
    assert.ok([preset,home,...both].every(v=>v.box[0]>v.strip[1]));
    assert.ok(!cycled.visible);return;
  }
  const resizeType=async textSize=>{
    const id=await page.evaluate(async size=>{
      const {library}=await window.itacan.home();
      await window.itacan.settings(library.session,'save',{textSize:size});
      window.refreshed=new Promise(resolve=>document.addEventListener('itacan-work-updated',()=>resolve(true),{once:true}));
      return library.session;
    },textSize);
    await app.evaluate(({BrowserWindow},session)=>BrowserWindow.getAllWindows()[0].webContents.send('work-changed',session),id);
    await page.evaluate(()=>window.refreshed);await frame();
  };
  await resizeType('Extra large');await measure('text size grows without pane resize');
  await resizeType('Standard');
  await interactions(await measure('text size returns'));
}
try{
  if(out)await fs.mkdir(out,{recursive:true});
  await seed();
  const env={...process.env,TABS_APP:path.resolve('build/app')};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+path.join(temp,'Profile'),await testEntry()]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));await page.context().setOffline(true);
  await button('Choose a folder').waitFor();
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await button('Choose a folder').click();await button('Forest survey').waitFor();
  await page.setViewportSize({width:1060,height:742});
  await run();
  assert.deepEqual(errors,[]);
  if(out)await fs.writeFile(path.join(out,'results.json'),JSON.stringify({before,trace,errors},null,2)+'\n');
  console.log('PASS',before?'DD-1 reproduction':'DD-2A',trace.length,'observations');
}catch(e){
  console.error(JSON.stringify(trace.at(-1)),errors);
  if(out&&page)await capture('error').catch(()=>{});
  throw e;
}finally{
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.destroy()).catch(()=>{});
    await app.close();
  }
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5});
}
