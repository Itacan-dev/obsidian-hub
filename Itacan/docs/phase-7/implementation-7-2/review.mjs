import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {makeFixture,project,resource,local,attached,now} from '../implementation-7-1/fixture.mjs';
import {railGesture,collapseByPointer} from './rail-gesture.mjs';

const out=path.join(path.dirname(fileURLToPath(import.meta.url)),'rail-refinement'), build=path.resolve('build/app');
const railOnly=process.argv.includes('--rail');
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-desk-review-'));
const library=path.join(temp,'Field library'),profile=path.join(temp,'profile');
const ref=attached+'/Reference table.md',journal=local+'/Transect journal.md',privateNote=resource+'/Private shelf/Notebook.md';
const longFile=attached+'/Winter river transect observations and calibration notes for the upstream reference station.md';
const results={screens:{},checks:{},errors:[]};
let app,page,fixture;
const btn=(name,area=page)=>area.getByRole('button',{name,exact:true});
const item=name=>page.getByRole('menuitem',{name,exact:true});
const dlg=()=>page.locator('dialog[open]').last();
const row=file=>page.locator('.file-row[data-path="'+file+'"]');
const railFile=file=>page.locator('.desk-rail [data-path="'+file+'"]');
const active=()=>page.locator('.selected-pane');
const railEdge=()=>page.getByRole('separator',{name:'Workspace rail width'});
const tab=(file,area=active())=>area.locator('.tabs button[data-path="'+file+'"]');
const toggle=()=>page.locator('.rail-toggle');
const state=()=>page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));
const paints=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function ready() {await page.waitForFunction(()=>!document.querySelector('#application').inert);await paints();}
async function checkDeskBundle() {
  const cdp=await page.context().newCDPSession(page);
  try {
    await cdp.send('Page.enable');
    const {frameTree}=await cdp.send('Page.getResourceTree');
    const script=frameTree.resources.find(r=>/\/chunks\/desk-[^/]+\.js$/.test(r.url));
    assert.ok(script,'The production desk chunk was loaded');
    const result=await cdp.send('Page.getResourceContent',{frameId:frameTree.frame.id,url:script.url});
    const bytes=Buffer.from(result.content,result.base64Encoded?'base64':'utf8');
    const name=new URL(script.url).pathname.slice(1);
    assert.ok(bytes.equals(await fs.readFile(path.join(build,'public',name))));
    results.served[name]=createHash('sha256').update(bytes).digest('hex');
  } finally {await cdp.detach();}
}
async function shot(name) {
  await page.evaluate(()=>document.fonts.ready);await paints();
  await page.screenshot({path:path.join(out,name+'.png')});
  results.screens[name]=await page.evaluate(()=>{
    const box=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(v=>Math.round(v*100)/100);};
    return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,text:document.documentElement.dataset.textSize,
      rail:box(document.querySelector('.desk-rail')),panes:[...document.querySelectorAll('.pane')].map(box),tools:[...document.querySelectorAll('.document-tools')].map(box),
      horizontalOverflow:document.documentElement.scrollWidth-innerWidth,toolOverflow:[...document.querySelectorAll('.document-tools')].map(n=>n.scrollWidth-n.clientWidth)};
  });
  assert.equal(results.screens[name].horizontalOverflow,0);
  assert.ok(results.screens[name].toolOverflow.every(n=>n<=1));
}
async function stop() {
  if(!app)return;
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));
  await app.close();app=null;
}
async function launch() {
  const env={...process.env,ITACAN_REVIEW_APP:build,ITACAN_REVIEW_TIME:String(now)};
  delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+profile,path.join(temp,'clock.cjs')]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);page.on('pageerror',e=>results.errors.push(e.message));
  await page.context().setOffline(true);await page.clock.setFixedTime(new Date(now));await page.setViewportSize({width:1440,height:900});
  await page.locator('.home').waitFor();
}
async function home(){
  if(!await page.locator('.home').count())await btn('Home').click();
  await page.locator('.home').waitFor();await ready();
}
async function folder(owner,dir) {
  await home();await page.locator('.collection-card[data-path="'+owner+'"]').click();
  await page.locator('.folder-browser [data-folder="'+dir+'"]').click();await ready();
}
async function placed(target,placement) {
  await target.press('Shift+F10');await item('Open in…').press('ArrowRight');await item(placement).press('Enter');await ready();
}
async function desk(file,owner=project) {
  await tab(file).waitFor();await ready();
  assert.equal(await page.locator('.rail-heading [data-folder]').getAttribute('data-folder'),owner);
  assert.deepEqual(await active().locator('.tabs [aria-pressed=true]').getAttribute('data-path'),file);
}
async function appearance(theme,size='Standard',density='Comfortable'){
  await btn('Settings').click();await btn('Appearance',dlg()).click();
  for(const [label,value] of [['Theme',theme],['Text size',size],['Density',density]])await dlg().getByLabel(label,{exact:true}).selectOption({label:value});
  await btn('Save settings',dlg()).click();await page.locator('dialog[open]').waitFor({state:'hidden'});await ready();
}
async function disclosure(dir) {
  const control=page.locator('.desk-rail [data-toggle="'+dir+'"]');
  if(await control.getAttribute('aria-expanded')!=='true')await control.press('Enter');
}
async function savePreset(name,closed=false){
  if(closed)await toggle().press('Shift+F10');else await btn('Presets').press('Enter');
  await item('Save as new preset').press('Enter');await dlg().getByLabel('Name',{exact:true}).fill(name);
  await btn('Save',dlg()).press('Enter');await page.locator('dialog[open]').waitFor({state:'hidden'});
}
async function restore(name,closed=false){
  if(closed)await toggle().press('Shift+F10');else await btn('Presets').press('Enter');
  await item('Restore '+name).press('Enter');await ready();
}

async function documentReview() {
  await folder(project,attached);await row(ref).dblclick();await desk(ref);
  await checkDeskBundle();
  assert.match(await active().locator('.prose').innerText(),/Station readings/);
  const filter=page.getByRole('searchbox',{name:'Search workspace files'});
  await filter.fill('Reference table');await railFile(ref).waitFor();
  await railFile(ref).press('Shift+F10');await page.keyboard.press('Escape');
  assert.ok(await railFile(ref).evaluate(n=>n===document.activeElement));
  await filter.fill('');await railFile(ref).waitFor();
  await page.locator('.desk-rail [data-folder="'+attached+'"]').press('Shift+F10');await item('Open workspace').press('Enter');
  assert.equal(await page.locator('.dashboard-heading h1').innerText(),'River transects');await row(ref).waitFor();
  assert.ok((await state()).lastFolder===attached);
  await page.locator('.folder-browser [data-folder="'+local+'"]').click();await placed(row(journal),'New tab');await desk(journal);
  assert.deepEqual(await active().locator('.tabs [data-path]').evaluateAll(ns=>ns.map(n=>n.dataset.path)),[ref,journal]);
  await btn('Workspace').press('Enter');await page.locator('.folder-browser [data-folder="'+attached+'"]').click();
  await placed(row(ref),'Right split');await desk(ref);assert.equal(await page.locator('.pane').count(),2);
  await disclosure(attached);
  await btn('Add task').press('Enter');await btn(ref,dlg()).waitFor();await btn('Cancel',dlg()).press('Enter');
  await btn('Read the upstream gauge').press('Shift+F10');await item('Edit').press('Enter');
  assert.equal(await dlg().getByLabel('Title',{exact:true}).inputValue(),'Read the upstream gauge');await btn('Cancel',dlg()).press('Enter');
  await railFile(ref).press('Shift+F10');await item('Add to Plan').press('Enter');
  await page.waitForFunction(async p=>(await window.itacan.work((await window.itacan.home()).library.session)).plan.entries.some(e=>e.ref===p),ref);
  await railFile(ref).press('Shift+F10');assert.ok(await item('Add to Plan').isDisabled());await page.keyboard.press('Escape');
  await page.locator('.pane').first().locator('.note-name').click();
  await tab(ref).press('Enter');await desk(ref);await btn('Live Preview',active()).press('Enter');
  const left=page.locator('.pane').first(),right=page.locator('.pane').nth(1);
  await btn('Edit',right).click();await left.locator('.cm-content').press('Control+Home');
  await page.keyboard.insertText('Joint reading · ');
  await page.waitForFunction(()=>[...document.querySelectorAll('.cm-content')].every(e=>e.innerText.includes('Joint reading')));
  await right.locator('.cm-content').press('Control+z');
  await page.waitForFunction(()=>[...document.querySelectorAll('.cm-content')].every(e=>!e.innerText.includes('Joint reading')));
  await right.locator('.cm-content').press('Control+End');
  await page.waitForFunction(()=>document.querySelectorAll('.cm-scroller')[1].scrollTop>1000);
  const scrolls=await page.locator('.cm-scroller').evaluateAll(ns=>ns.map(n=>n.scrollTop));
  assert.equal(scrolls[0],0);
  await shot('desk-split-edit');
  // Open the same physical note as a Resource in the right pane. Each tab keeps its original logical route.
  await folder(resource,attached);await row(ref).dblclick();await desk(ref,resource);
  await left.locator('.note-name').click();await desk(ref,project);
  await right.locator('.note-name').click();await desk(ref,resource);
  await savePreset('Two contexts');
  const mixed=(await state()).presets.find(p=>p.name==='Two contexts').layout;
  assert.deepEqual(mixed.panes.map(p=>p.views[ref].workspace),[project,resource]);
  await home();await restore('Two contexts');await desk(ref,resource);
  await tab(ref,right).press('Shift+F10');await item('Close pane').press('Enter');await right.waitFor({state:'detached'});
  await desk(ref,project);await btn('Read',active()).press('Enter');
  await page.locator('.selected-pane .prose').evaluate(el=>{el.scrollTop=0;});
  // Both supported media viewers are reached through ordinary rail file commands.
  await disclosure(local);
  for(const [file,sel] of [['Sampling methods.pdf','.media-paper canvas'],['Sampling site.jpg','.media-image']]){
    await placed(railFile(local+'/'+file),'New tab');await active().locator(sel).waitFor();
    if(file.endsWith('pdf')){
      await active().locator('.pdf-text-layer span').first().waitFor();
      await btn('Next page',active()).press('Enter');await active().locator('canvas[aria-label="PDF page 2"]').waitFor();
      assert.equal(await active().getByLabel('PDF page',{exact:true}).inputValue(),'2');
    }else{
      await page.waitForFunction(()=>document.querySelector('.media-image')?.naturalWidth>0);await btn('Zoom in',active()).press('Enter');
    }
    await btn('Close '+file,active()).press('Enter');await active().locator('.prose').waitFor();
  }
  await tab(ref).click();await desk(ref);await disclosure(attached);
  const localGroup=page.locator('.desk-rail [data-toggle="'+local+'"]');if(await localGroup.getAttribute('aria-expanded')==='true')await localGroup.click();
  await page.mouse.move(2,2);
  results.checks.documents={paths:[journal,ref],logicalOwners:mixed.panes.map(p=>p.views[ref].workspace),scrolls,planEntryCount:(await state()).plan.entries.filter(e=>e.ref===ref).length,
    media:['PDF page 2 and text layer','decoded image and zoom'],taskEditor:'Add at attached file and edit existing task'};
}
async function presentation(){
  await appearance('Classic Light');await railEdge().dblclick();
  await shot('desk-light');await appearance('Classic Dark');await shot('desk-dark');
  await appearance('Classic Light','Extra large');await page.setViewportSize({width:740,height:740});await paints();
  await railEdge().press('ArrowLeft');await shot('desk-constrained');
  await appearance('Classic Dark','Extra large','Compact');await page.setViewportSize({width:680,height:660});await paints();
  await shot('desk-constrained-dark');
  const name=active().locator('.note-name');await name.focus();await name.press('Tab');await page.keyboard.press('Shift+Tab');
  assert.ok(await name.evaluate(n=>n.matches(':focus-visible') && n.scrollWidth<=n.clientWidth+1));
  await disclosure(attached);await placed(railFile(longFile),'New tab');
  const longTab=tab(longFile);
  await longTab.focus();await longTab.press('Tab');await page.keyboard.press('Shift+Tab');
  assert.ok(await longTab.evaluate(n=>n.matches(':focus-visible') && n.clientHeight>32 && n.scrollWidth<=n.clientWidth+1));
  assert.equal(await longTab.getAttribute('aria-description'),longFile);
  await longTab.press('Shift+F10');await item('Close tab').press('Enter');await longTab.waitFor({state:'detached'});
  await tab(ref).press('Enter');await desk(ref);
  for (const label of ['Live Preview','Edit','Read']) {await btn(label,active()).click();assert.equal(await btn(label,active()).getAttribute('aria-pressed'),'true');}
  await page.setViewportSize({width:1440,height:900});await appearance('Classic Light');await railEdge().dblclick();
}
async function railReview(){
  results.checks.gesture=await railGesture(page);
  await savePreset('Open rail');
  await collapseByPointer(page);
  await toggle().press('Shift+F10');await item('Save as new preset').waitFor();await shot('desk-rail-closed');
  await page.keyboard.press('Escape');await savePreset('Closed rail',true);
  const stored=(await state()).presets.filter(p=>p.name.endsWith(' rail')).map(p=>({name:p.name,closed:!!p.layout.railClosed,width:p.layout.railWidth}));
  assert.deepEqual(stored,[{name:'Open rail',closed:false,width:287},{name:'Closed rail',closed:true,width:287}]);
  await stop();await launch();await btn('Last File').press('Enter');await ready();assert.ok(await toggle().getAttribute('aria-expanded')==='false');
  const cold=(await state()).lastLayout;
  assert.ok(cold.railClosed);assert.equal(cold.railWidth,287);
  await restore('Open rail',true);await desk(ref);assert.equal(await page.locator('.desk-rail').evaluate(n=>n.offsetWidth),287);
  await restore('Closed rail');await btn('Show workspace rail').press('Enter');await btn('Hide workspace rail').waitFor();
  assert.equal(await page.locator('.desk-rail').evaluate(n=>n.offsetWidth),287);
  await stop();await launch();await btn('Last File').press('Enter');await desk(ref);
  assert.equal(await railEdge().getAttribute('aria-valuenow'),'287');
  results.checks.restoration={stored,coldLastFileClosed:true,coldClosedPreference:cold.railWidth,coldLastFileOpenWidth:287};
}
async function splitDividerCheck(){
  await folder(project,attached);await placed(row(ref),'Right split');await desk(ref);
  const edge=page.getByRole('separator',{name:'Resize document split'});
  const share=async()=>Number(await edge.getAttribute('aria-valuenow'));
  const start=await share();
  for (const cancel of [true,false]){
    const box=await edge.boundingBox(),x=box.x+2,y=box.y+80;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+50,y);
    assert.ok(await share()>start);
    if(cancel)await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal((await share())===start,cancel);
  }
  results.checks.split={start,afterRelease:await share(),rail:await railEdge().getAttribute('aria-valuenow')};
  assert.equal(results.checks.split.rail,'287');
}
async function oathReview() {
  // Put a physically restricted file in the desk before taking the commitment.
  await folder(resource,resource+'/Private shelf');await row(privateNote).dblclick();await desk(privateNote,resource);
  await btn('The Oath').click();await dlg().locator('[data-entry="'+fixture.entryId+'"]').press('Space');
  await btn('Custom',dlg()).click();await dlg().getByLabel('Custom minutes').fill('1');
  await btn('Review your Oath',dlg()).click();await btn('Take the Oath',dlg()).click();await page.locator('.home').waitFor();
  async function check(fulfilled){
    await folder(project,attached);await row(ref).press('Enter');await desk(ref);await disclosure(attached);await railFile(ref).waitFor();
    assert.equal(await page.locator('.desk-rail [data-folder="'+resource+'/Private shelf"]').count(),0);
    assert.equal(await page.locator('.tabs [data-path="'+privateNote+'"]').count(),0);
    const read=await page.evaluate(async({ref,privateNote})=>{
      const id=(await window.itacan.home()).library.session;
      const valid=await window.itacan.readNote(id,ref);
      let denied;try{await window.itacan.readNote(id,privateNote);}catch(e){denied=e.message;}
      return {valid:valid.path,denied};
    },{ref,privateNote});
    assert.equal(read.valid,ref);assert.match(read.denied,/Oath/);
    await btn('Presets').press('Enter');assert.equal(await item('Restore Two contexts').count(),0);await page.keyboard.press('Escape');
    await btn('Read the upstream gauge').press('Shift+F10');assert.ok(await item('Delete').isDisabled());assert.ok(await item('Already in Plan').isDisabled());
    await page.keyboard.press('Escape');await btn('Add task').press('Enter');await btn(ref,dlg()).waitFor();await btn('Cancel',dlg()).press('Enter');
    await railFile(ref).press('Shift+F10');assert.ok(await item('Add to Plan').isDisabled());await page.keyboard.press('Escape');
    const oath=(await state()).oath;assert.equal(!!oath.fulfilledAt,fulfilled);
    return {status:oath.status,fulfilled,read,protectedTask:true,mixedPresetHidden:true};
  }
  const first=await check(false);
  await page.clock.setFixedTime(new Date(now+61000));await app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},now+61000);
  await btn('The Oath · Fulfilled').waitFor();results.checks.oath=[first,await check(true)];
}
try {
  await fs.mkdir(out,{recursive:true});
  fixture=await makeFixture(library);await fs.mkdir(profile);
  await fs.writeFile(path.join(library,longFile),'# Upstream reference station\n\nCalibration readings for the river survey.');
  const intro=[
    'Calibration notes for the winter river survey. Use the same reference stations on each visit so readings remain comparable.',
    '## Station readings',
    '| Station | Bank | Gauge height |\n| --- | --- | --- |\n| Upper bend | North | 1.24 m |\n| Gravel ford | East | 0.86 m |\n| Footbridge | South | 1.08 m |',
    '## Field method',
    'Read the waterline from the marked bank, then compare the result with the previous transect. Record the time before moving to the next station.',
    '1. Check the zero mark against the fixed reference.\n2. Record the undisturbed level.\n3. Note fresh sediment or vegetation around the gauge.'
  ];
  await fs.writeFile(path.join(library,ref),intro.concat(Array.from({length:60},(_,i)=>'### Survey record '+(i+1)+'\n\nBoth observers read the gauge independently and checked the station marks before continuing.')).join('\n\n'));
  await fs.writeFile(path.join(temp,'clock.cjs'),[
    'const {app}=require("electron");globalThis.reviewTime=Number(process.env.ITACAN_REVIEW_TIME);',
    'const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]));}static now(){return globalThis.reviewTime;}};',
    'app.setAppPath(process.env.ITACAN_REVIEW_APP);require(process.env.ITACAN_REVIEW_APP+"/main/app.cjs");'
  ].join('\n'));
  await launch();
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await btn('Choose a folder').click();await btn('Expand Tasks').waitFor();
  const {served,electron:version}=await identity(page,app);Object.assign(results,{electron:version,served});
  if(railOnly){
    await folder(project,attached);
    assert.equal(await page.locator('.folder-browser .divider,.folder-browser [role=separator][tabindex]').count(),0);
    await row(ref).dblclick();await desk(ref);await checkDeskBundle();
    await railReview();await splitDividerCheck();
  } else for(const [label,test] of [['Open, edit, media and routes',documentReview],['Appearance',presentation],['Rail gesture and restoration',railReview],['Oath scope',oathReview]]){
    console.log(label);await test();
  }
  assert.deepEqual(results.errors,[]);await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log(railOnly?'Passed rail gesture, Last File and Presets.':'Passed desk, appearance, rail gesture, Last File, Presets and both Oath states.');
} finally {try {await stop();}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:150});}}
