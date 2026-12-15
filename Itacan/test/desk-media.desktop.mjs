import {selectMode,waitSaved} from './document-ui.mjs';
// From Itacan after npm run build. --before expects the approved DD-1 defects.
// The reference cases follow investigation/evidence/navigation/evidence/{mixed,check}.js.
import { _electron } from 'playwright-core';
import electron from 'electron';
import {mkdtemp,cp,writeFile,readFile,mkdir,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {oathReview} from '../build/app/contracts/oath-scope.cjs';
import {samplePdf} from './sample-pdf.mjs';

const before=process.argv.includes('--before');
const out=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await mkdtemp(path.join(await realpath(tmpdir()),'itacan-media-'));
const profile=path.join(temp,'profile'),library=path.join(temp,'Field Library');
const project='Projects/Forest survey/',pdf='Sampling.pdf',jpg='canopy.jpg',md='Companion.md';
const errors=[],trace=[],shots=[];
const hash=data=>createHash('sha256').update(data).digest('hex');
const log=(event,data)=>{trace.push({event,...data});console.log(JSON.stringify(trace.at(-1)));};
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
let app,page;
const loc=s=>page.locator(s);
const button=(name,target=page)=>target.getByRole('button',{name,exact:true});
const pane=(index=0)=>loc('.pane').nth(index);
const tab=(name,index)=>button(name,pane(index).locator('.tabs'));
const item=name=>page.getByRole('menuitem',{name,exact:true});
const state=async()=>JSON.parse(await readFile(path.join(library,'itacan-work.json'),'utf8'));
const stored=async(name,index=0)=>(await state()).lastLayout.panes[index].views[project+name];
// Delay a real, authorized document-path reply at the IPC boundary in this
// disposable process. The application and its preload stay unchanged.
const holdAction=process.argv.includes('--hold-action');
async function entry(){
  if(!holdAction)return path.resolve('build/app');
  const file=path.join(temp,'reply.cjs');
  env.MEDIA_APP=path.resolve('build/app');
  await writeFile(file,`const {app,ipcMain}=require('electron');
app.setAppPath(process.env.MEDIA_APP);
const handle=ipcMain.handle.bind(ipcMain);
ipcMain.handle=(channel,run)=>channel!=='document-path'?handle(channel,run):handle(channel,async(...args)=>{
  const reply=await run(...args);
  if(!reply.error&&globalThis.holdAction){
    globalThis.holdAction=false;
    await new Promise(resolve=>globalThis.releaseAction=resolve);
  }
  return reply;
});
require(process.env.MEDIA_APP+'/main/app.cjs');`);
  return file;
}
async function startReveal(){
  if(!holdAction)return;
  await app.evaluate(()=>{delete globalThis.releaseAction;globalThis.holdAction=true;});
  await loc('.document-menu').click();await item('Reveal in Workspace').click();
  const end=Date.now()+5000;
  while(!await app.evaluate(()=>!!globalThis.releaseAction)){
    if(Date.now()>end)assert.fail('Expected a held document action');
    await idle();
  }
}
async function finishReveal(condition){
  if(!holdAction)return;
  await app.evaluate(()=>globalThis.releaseAction());
  await loc('#message').filter({hasText:'This document is unavailable'}).waitFor();
  assert.equal(await loc('.workspace,.document-menu,.tabs [data-path]').count(),0);
  log('Reveal rejected after '+condition,{notice:await loc('#message').innerText()});
  await loc('#message').click();
}
async function start(width,height){
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,await entry()]});
  page=await app.firstWindow();page.setDefaultTimeout(9000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url());});
  await page.context().setOffline(true);
  await page.setViewportSize({width,height});
}
async function stop() {
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].destroy());
  await app.close();app=null;
}
const idle=async()=>{
  await page.waitForFunction(()=>!document.querySelector('#application').inert&&!document.querySelector('dialog[open]'));
  await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))));
};
async function capture(key,title){
  if(!out)return;
  await idle();await page.mouse.move(1,1);
  const bytes=await page.screenshot({type:'png'}),name=key+'.png';
  await writeFile(path.join(out,name),bytes);
  shots.push({name,title,sha256:hash(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
}
async function context(node,action){
  await node.click({button:'right'});
  if(action==='New tab'||action==='Right split')await item('Open in…').click();
  await item(action).click();
}
const open=(name,action='New tab')=>context(button(name,loc('.file-tree')),action);
async function view(name,index=0){
  await tab(name,index).and(loc('[aria-pressed=true]')).waitFor();
  const host=pane(index);
  if(name===pdf)await host.locator('.pdf-text-layer').getByText('Sampling methods').waitFor();
  if(name===jpg)await host.locator('.media-image').evaluate(img=>img.decode());
  if(name===md)await host.locator('.prose:visible,.cm-content:visible').first().waitFor();
  await idle();
}
async function metrics(index=0){
  return pane(index).evaluate(host=>{
    const area=host.querySelector('.media-area'),paper=area.querySelector('.media-paper,.media-image');
    const page=host.querySelector('.media-page-number')?.value;
    const label=[...host.querySelectorAll('.media-tools .button')].find(b=>b.textContent.includes('Fit')).textContent;
    return {page:Number(page||1),fit:label,scrollX:area.scrollLeft,scrollY:area.scrollTop,
      extent:[paper.offsetWidth,paper.offsetHeight],limit:[area.scrollWidth-area.clientWidth,area.scrollHeight-area.clientHeight]};
  });
}
async function scroll(x,y,index=0){
  await pane(index).locator('.media-area').evaluate((n,[x,y])=>{n.scrollLeft=x;n.scrollTop=y;},[x,y]);
  return metrics(index);
}
async function command(name,action,index=0){
  const host=pane(index);
  const old=await host.locator('.media-image,.media-paper').elementHandle();
  await button(action,host).click();
  try{await page.waitForFunction(node=>!node.isConnected,old);}finally{await old.dispose();}
  await view(name,index);
}
async function set(name,steps,index=0){
  if(name===pdf)await command(name,'Next page',index);
  for(let i=0;i<steps;i++)await command(name,'Zoom in',index);
}
async function compare(name,key){
  await view(name);
  await set(name,name===pdf?3:5);
  const initial=await scroll(...(name===pdf?[0,107]:[126,118]));
  assert.equal(initial.fit,name===pdf?'195% · Fit':'305% · Fit');
  if(name===jpg)assert.deepEqual([initial.scrollX,initial.scrollY],[126,118]);
  else assert.equal(initial.page,2);
  await capture(key+'-leave',name+' · before leaving');
  await open(md);await view(md);
  await tab(name).click();await view(name);
  const snapshot=await stored(name);
  const returned=await metrics();
  await capture(key+'-return',name+' · after tab return');
  log(name+' tab return',{initial,snapshot,returned});
  assert.equal(snapshot.page,initial.page);assert.equal(snapshot.zoom,1.25**(name===pdf?3:5));
  assert.deepEqual([snapshot.scrollX,snapshot.scrollY],[initial.scrollX,initial.scrollY]);
  if(before)assert.deepEqual([returned.page,returned.fit,returned.scrollX,returned.scrollY],[1,'Fit',0,0]);
  else assert.deepEqual(returned,initial);
  return initial;
}
async function reference(){
  await start(1320,768);
  await app.evaluate(({dialog},selected)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[selected]});},library);
  await button('Choose a folder').click();await button('Forest survey').click();
  await page.getByRole('option').filter({has:page.getByText(pdf,{exact:true})}).dblclick();
  const initial=await compare(pdf,'pdf');
  if(before)await set(pdf,3);
  await button('Home').click();await button('Last File').click();await view(pdf);
  const restored=await metrics();
  log('Home → Last File',{initial,restored});
  if(before)assert.deepEqual([restored.page,restored.fit],[1,'Fit']);else assert.deepEqual(restored,initial);
  await page.setViewportSize({width:1060,height:742});
  await button(jpg,loc('.file-tree')).click();await view(jpg);
  // Companion already exists. The new-tab command activates it in place.
  return compare(jpg,'image');
}
async function notifyWork(session){
  await page.evaluate(()=>{window.updated=new Promise(resolve=>document.addEventListener('itacan-work-updated',()=>resolve(true),{once:true}));});
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows()[0].webContents.send('work-changed',id),session);
  await page.evaluate(()=>window.updated);await idle();
}
const sessionId=async()=>page.evaluate(async()=>(await window.itacan.home()).library.session);
const call=(name,...args)=>page.evaluate(([method,...args])=>window.itacan[method](...args),[name,...args]);
async function dirtySwitch(){
  const session=await sessionId();
  await call('settings',session,'save',{saveMode:'manual'});
  await notifyWork(session);
  await select(md);await selectMode(page,'Edit');
  const source=page.getByRole('textbox',{name:'Markdown source'});
  const text='Unsaved observation between media tabs';
  await source.fill(text);
  await page.waitForFunction(async ([session,file,text])=>(await window.itacan.getDraft(session,file))?.text===text,[session,project+md,text]);
  await select(jpg);await select(md);assert.equal(await source.innerText(),text);
  await restorePreset('Canopy');await view(jpg);await select(md);
  if(!await source.isVisible())await selectMode(page,'Edit');
  assert.equal(await source.innerText(),text);
  assert.equal(await readFile(path.join(library,project,md),'utf8'),'Second tab');
  assert.equal((await call('getDraft',session,project+md)).text,text);
  await source.press('Control+s');await waitSaved(page);
  assert.equal(await readFile(path.join(library,project,md),'utf8'),text);
  log('Manual draft through media tab and older Preset',{draft:text,diskBeforeExplicitSave:'Second tab'});
  await select(jpg);
}
const owner='Projects/Review',folder='Resources/Research/Field material',shared=folder+'/Restricted.pdf';
async function seedScope(fresh){
  const lib=await openLibrary(fresh,true),work=new LibraryWork(lib);
  await lib.create('Projects','Review','folder');
  const note=await lib.create(owner,'Visit','note','Start');
  await lib.create('Resources/Research','Field material','folder');
  await writeFile(path.join(fresh,shared),samplePdf());
  await work.command('workspace','attach',{project:owner,folder});
  await work.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),items:[{kind:'workspace',ref:owner}],note:'Review field material'});
  const plan=work.latest.plan,entryIds=plan.entries.map(e=>e.id);
  await work.command('layout','remember',{layout:{workspace:owner,folder:owner,active:0,expanded:[folder],
    panes:[{file:note,tabs:[note,shared],edit:false,views:{[note]:{workspace:owner},[shared]:{workspace:owner,page:2,zoom:1.953125}}}]}});
  await work.command('oath','start',{planId:plan.id,expectedRevision:plan.revision,entryIds,
    review:oathReview(work.latest,plan,entryIds),minutes:5,operationId:randomUUID(),nextStart:null});
}
async function detachUnderOath(){
  await button('Last File').click();
  await tab('Visit.md').waitFor();
  const session=await sessionId();
  assert.equal(await call('documentPath',session,shared,true),shared);
  await hold('Restricted.pdf');await startReveal();
  assert.equal(await loc('.rail-heading h1').innerText(),'Review');
  await call('workspace',session,'detach',{project:owner,folder});
  await notifyWork(session);
  await loc('.desk').waitFor({state:'detached'});await finishReveal('Oath detachment');
  await release();
  assert.equal(await loc('.media-area,.document-tab').count(),0);
  assert.doesNotMatch(await loc('body').innerText(),/Restricted\.pdf|Sampling methods/);
  await assert.rejects(call('documentPath',session,shared,true),/Oath/i);
  const status=await page.evaluate(async([id,file])=>{
    const url=new URL('itacan://app/media/'+file);url.searchParams.set('library',id);
    return (await fetch(url)).status;
  },[session,shared]);
  assert.equal(status,403);
  log('Held attached Resource PDF invalidated under active Oath',{owner,shared,detached:true,mediaStatus:status});
}
async function savePreset(name){
  await button('Presets').click();await item('Save as new preset').click();
  const dialog=loc('dialog[open]');
  await dialog.getByLabel('Name',{exact:true}).fill(name);
  await button('Save',dialog).click();await dialog.waitFor({state:'hidden'});await idle();
}
async function restorePreset(name){
  const desk=await loc('.desk').elementHandle();
  await button('Presets').click();await item('Restore '+name).click();
  try{await page.waitForFunction(old=>!old.isConnected,desk);}finally{await desk.dispose();}
  await idle();
}
async function restart(){
  await idle();
  const closed=app.waitForEvent('close',{timeout:10000});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());
  const optional=button('Close without reporting');
  await Promise.race([closed,optional.click().catch(()=>{})]);
  await closed;app=null;
  await start(1060,742);await button('Last File').click();
}
const select=async(name,index)=>{await tab(name,index).click();await view(name,index);};
function assertPosition(actual,expected){
  assert.deepEqual([actual.page,actual.fit,actual.scrollX,actual.scrollY],
    [expected.page,expected.fit,Math.min(expected.scrollX,actual.limit[0]),Math.min(expected.scrollY,actual.limit[1])]);
}
// Hold delivery of one genuine media response. The renderer still goes
// through the application protocol and its session and scope checks.
async function hold(name){
  await page.evaluate(({name,method})=>{
    const original=window.fetch;
    window.fetch=async(...args)=>{
      if(!String(args[0]).includes('/media/')||!String(args[0]).includes(name)||(args[1]?.method||'GET')!==method)
        return original(...args);
      window.fetch=original;
      const response=await original(...args);
      if(!response.ok)throw Error('Missing media response');
      await new Promise(resolve=>window.releaseMedia=resolve);
      return response;
    };
  },{name,method:name.endsWith('.pdf')?'GET':'HEAD'});
  await tab(name).click();
  await page.waitForFunction(()=>!!window.releaseMedia);
  await idle();
}
async function release(){
  await page.evaluate(()=>{window.releaseMedia();delete window.releaseMedia;});
  await idle();
}
async function extended(image){
  await savePreset('Canopy');
  await dirtySwitch();
  await command(jpg,'Zoom in');
  const later=await scroll(237,261);
  await open(pdf);await view(pdf);
  assert.equal((await metrics()).fit,'Fit');
  await set(pdf,6);const pdfView=await scroll(183,139);
  assert.deepEqual([pdfView.scrollX,pdfView.scrollY],[183,139]);
  for(let i=0;i<2;i++){
    await select(jpg);assert.deepEqual(await metrics(),later);
    await select(md);await select(pdf);assert.deepEqual(await metrics(),pdfView);
  }
  // Delayed completion on a still-current viewer keeps the requested offsets.
  await hold(jpg);await release();await view(jpg);
  const loadedImage=await metrics();
  assert.deepEqual(loadedImage,later);
  await hold(pdf);await release();await view(pdf);
  const loadedPdf=await metrics();
  assert.deepEqual(loadedPdf,pdfView);
  log('Delayed current image HEAD and PDF GET completed',{loadedImage,loadedPdf});
  await select(md);await hold(pdf);
  await select(jpg);await release();
  assert.equal(await loc('.media-paper').count(),0);
  assert.deepEqual(await metrics(),later);
  const duringPdf=await stored(pdf);
  assert.deepEqual([duringPdf.page,duringPdf.scrollX,duringPdf.scrollY],[2,183,139]);
  await select(pdf);assert.deepEqual(await metrics(),pdfView);
  await hold(jpg);
  await button('Home').click();await button('Expand Plan').waitFor();
  await release();
  assert.equal(await loc('.media-image').count(),0);
  const duringImage=await stored(jpg);
  assert.deepEqual([duringImage.scrollX,duringImage.scrollY],[237,261]);
  await button('Last File').click();await view(jpg);
  assert.deepEqual(await metrics(),later);
  log('Consecutive switches and held responses across PDF replacement and Home',{later,pdfView,duringPdf,duringImage});
  await context(tab(jpg),'Split right');await view(jpg,1);
  assert.equal((await metrics(1)).fit,'Fit');
  await set(jpg,2,1);const independent=await scroll(39,7,1);
  assertPosition(await metrics(0),later);
  await page.getByRole('separator',{name:'Resize document split'}).first().press('ArrowRight');await idle();
  assertPosition(await metrics(1),independent);
  assertPosition(await metrics(0),later);
  log('Independent JPEG positions after split and resize',{left:await metrics(0),right:await metrics(1)});
  await select(pdf);assertPosition(await metrics(),pdfView);
  await context(tab(pdf),'Move to pane 2');await view(pdf,1);
  assertPosition(await metrics(1),pdfView);
  await context(tab(pdf,1),'Split below');await view(pdf,2);
  assert.equal((await metrics(2)).fit,'Fit');
  assert.equal((await metrics(2)).page,1);
  await set(pdf,1,2);
  assertPosition(await metrics(1),pdfView);
  await savePreset('Independent');
  const saved=[await metrics(1),await metrics(2)];
  await command(pdf,'Previous page',2);await command(pdf,'381% · Fit',1);
  await restorePreset('Independent');await view(pdf,1);await view(pdf,2);
  assertPosition(await metrics(1),saved[0]);assertPosition(await metrics(2),saved[1]);
  await select(jpg,1);assertPosition(await metrics(1),independent);
  await select(pdf,1);assertPosition(await metrics(1),saved[0]);
  log('Moved PDF and independent duplicate restored from Preset',{saved,restored:[await metrics(1),await metrics(2)]});
  await restorePreset('Canopy');await view(jpg);assert.deepEqual(await metrics(),image);
  log('Older named Preset overrides latest transient JPEG',{image,later,restored:await metrics()});
  await scroll(203,205);await select(md);await hold(jpg);
  await button('Close '+jpg,pane().locator('.tabs')).click();await view(md);
  await release();assert.equal(await loc('.media-area').count(),0);
  await open(jpg);await view(jpg);assert.equal((await metrics()).fit,'Fit');
  await set(jpg,4);const prior=await scroll(133,89);
  await restart();await view(jpg);assert.deepEqual(await metrics(),prior);
  log('Close pending JPEG, fresh reopen and normal Windows restart',{prior,restored:await metrics()});
  await open(pdf);await view(pdf);await set(pdf,6);
  const exact=await scroll(447,159);
  await button('Hide workspace rail').click();await idle();
  const clamped=await metrics();
  assertPosition(clamped,exact);assert.ok(clamped.scrollX<exact.scrollX);
  await select(jpg);await select(pdf);assertPosition(await metrics(),clamped);
  log('Geometry clamps overflowing PDF after sidebar hide',{exact,clamped,restored:await metrics()});
  await button('Show workspace rail').click();
  await select(jpg);await hold(pdf);
  await startReveal();
  const fresh=path.join(temp,'new-library');await mkdir(fresh);await seedScope(fresh);
  await app.evaluate(({dialog},selected)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[selected]});},fresh);
  await button('Settings').click();
  const dialog=loc('dialog[open]');
  await button('Files & Data',dialog).click();await button('Switch library',dialog).click();
  await button('Expand Plan').waitFor();await finishReveal('Library replacement');await release();
  assert.equal(await loc('.media-area,.document-tab').count(),0);
  assert.doesNotMatch(await loc('body').innerText(),/Sampling\.pdf|canopy\.jpg|Sampling methods/);
  log('Held PDF response released after Library replacement',{oldMediaVisible:false});
  await detachUnderOath();
}
try{
  if(out)await mkdir(out,{recursive:true});
  await cp('examples/Field Library',library,{recursive:true});
  await writeFile(path.join(library,project,md),'Second tab');
  await writeFile(path.join(library,project,pdf),samplePdf());
  await writeFile(path.join(library,'itacan-work.json'),JSON.stringify({
    version:1,tasks:[],inbox:[],plan:null,history:[],lastLayout:null,presets:[]
  }));
  const image=await reference();
  if(!before)await extended(image);
  await stop();
  assert.deepEqual(errors,[]);
  const appHash=hash(await readFile('build/app/public/app.js'));
  const cssHash=hash(await readFile('build/app/public/app.css'));
  if(out)await writeFile(path.join(out,'results.json'),JSON.stringify({appHash,cssHash,trace,shots,errors},null,2)+'\n');
  console.log('PASS',before?'before':'after',trace.length,shots.length);
} catch(error) {
  console.error(errors);
  if(out&&page&&!page.isClosed())await page.screenshot({path:path.join(out,'error.png')}).catch(()=>{});
  throw error;
} finally {
  if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.destroy()).catch(()=>{});await app.close().catch(()=>{});}
  await rm(temp,{recursive:true,force:true,maxRetries:4});
}
