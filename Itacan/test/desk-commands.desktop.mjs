// Run from Itacan after build. --before records approved DD-2B without expecting the fix.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {samplePdf} from './sample-pdf.mjs';

const before=process.argv.includes('--before'),menuOnly=process.argv.includes('--check-menu');
const output=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-commands-'));
const root=path.join(temp,'Library'),profile=path.join(temp,'Profile');
const project='Projects/Forest survey',resource='Resources/Research',folder=resource+'/Estuary';
const note=project+'/Companion.md',second=project+'/Measurements.md',third=project+'/Riverbank.md';
const attached=folder+'/Field notes.md',pdf=project+'/Sampling.pdf',jpg=project+'/canopy.jpg';
const long=project+'/Observations on the boundary of the forest and the changing geometry of the canopy.md';
const text='# Companion\n\nOur **forest survey** begins at the edge of the estuary.\n\n## Field observations\n\n- Record the water level at each station.\n- Compare the readings with the June survey.\n\nKeep the survey markers in place until the final reading.\n';
const modes=['Read','Live Preview','Edit'],values=[false,'live',true];
const shots=[],observations=[],errors=[],external=[];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
let app,page,session;
const loc=s=>page.locator(s);
const button=(name,area=page)=>area.getByRole('button',{name,exact:true});
const click=(name,area)=>button(name,area).click();
const menu=name=>page.getByRole('menuitem',{name,exact:true});
const radio=name=>page.getByRole('menuitemradio',{name,exact:true});
const entry=file=>loc('.tree-entry[data-path="'+file+'"]');
const pane=(i=0)=>loc('.pane').nth(i);
const trigger=(i=0)=>pane(i).locator('.document-menu');
const face=(file=note,i=0)=>pane(i).locator('.tabs [data-path="'+file+'"]');
const editor=(i=0)=>pane(i).getByRole('textbox',{name:'Markdown source'});
const full=file=>path.join(root,file);
const disk=(file=note)=>fs.readFile(full(file),'utf8');
const readState=async()=>JSON.parse(await disk('itacan-work.json'));
const log=(event,data)=>observations.push({event,...data});
async function ready() {
  await page.waitForFunction(()=>!document.querySelector('#application').inert);
  await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
}
async function size(width,height){await page.setViewportSize({width,height});await ready();}
async function seed(){
  await fs.mkdir(root);await fs.mkdir(profile);
  const lib=await openLibrary(root,true),work=new LibraryWork(lib);
  for(const d of [project,folder])await fs.mkdir(full(d),{recursive:true});
  for(const [file,body] of [[note,text],[second,'# Measurements\n\nThe eastern bank is lower.'],[third,'# Riverbank\n\nA unique sedimentary marker.'],[attached,'# Field notes\n\nThe estuary is shared.'],[long,'A long field record.']])await fs.writeFile(full(file),body);
  await fs.writeFile(full(pdf),samplePdf());
  await fs.copyFile('examples/Field Library/Projects/Forest survey/canopy.jpg',full(jpg));
  await work.command('settings','save',{theme:'Classic Light',saveMode:'auto',editorMode:'read'});
  await work.command('workspace','attach',{project,folder});
  const layout=(groups,workspace=project)=>({workspace,folder:workspace,active:0,expanded:[folder],
    panes:groups.map(([file,...rest],i)=>({id:'group'+i,tabs:[file,...rest],file,edit:false,
      views:Object.fromEntries([file,...rest].map(f=>[f,{workspace,editing:false}]))}))});
  const one=layout([[note,second,long]]);
  await work.command('layout','remember',{layout:one});
  const busy=layout([[note,second,...Array.from({length:10},(_,i)=>project+'/Survey '+i+'.md'),pdf,jpg]]);
  for(const file of busy.panes[0].tabs.slice(2,-2))await fs.writeFile(full(file),'# Survey notes');
  const nested=layout([[note,second],[long],[note]]);
  nested.railWidth=286;
  nested.split={axis:'row',share:.51,first:'group0',second:{axis:'column',share:.5,first:'group1',second:'group2'}};
  for(const [name,value] of Object.entries({Reading:one,Busy:busy,Nested:nested,
    Resource:layout([[attached]],resource),Attached:layout([[attached]]),Media:layout([[pdf],[jpg]])}))
    await work.command('layout','preset',{name,layout:value});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
}
async function launch(){
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  env.COMMAND_APP=path.resolve('build/app');
  const start=path.join(temp,'entry.cjs');
  // Count real requests. Hold a completed reply or reject before replacement only when armed.
  await fs.writeFile(start,`const {app,ipcMain}=require('electron');
app.setAppPath(process.env.COMMAND_APP);
const handle=ipcMain.handle.bind(ipcMain);
globalThis.probe={writes:[]};
ipcMain.handle=(channel,run)=>channel==='work-read'?handle(channel,async(...args)=>{
  const reply=await run(...args);
  if(probe.holdWork){
    delete probe.holdWork;
    await new Promise(resolve=>probe.resume=resolve);
  }
  return reply;
}):channel!=='save-note'?handle(channel,run):handle(channel,async(...args)=>{
  const mode=probe.next;delete probe.next;
  probe.writes.push({file:args[2],text:args[3],mode});
  if(mode==='reject')return {error:'Controlled write refusal'};
  const reply=await run(...args);
  if(mode==='hold'&&!reply.error)await new Promise(resolve=>probe.release=resolve);
  return reply;
});
require(process.env.COMMAND_APP+'/main/app.cjs');`);
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,before?env.COMMAND_APP:start]});
  page=await app.firstWindow();page.setDefaultTimeout(6500);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.context().setOffline(true);await button('Expand Plan').waitFor();
  session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  await size(1360,900);
}
async function stop(){
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));
  await app.close();app=null;
}
async function restore(name){
  const old=await page.evaluateHandle(()=>document.querySelector('.desk'));
  try{
    await click('Presets');await menu('Restore '+name).click();
    await page.waitForFunction(prior=>!prior?.isConnected,old);
    await loc('.document-tools').first().waitFor();await ready();
  }finally{await old.dispose();}
}
async function shot(key,title){
  await page.mouse.move(2,2);await ready();
  if(!output)return;
  const bytes=await page.screenshot({type:'png'});
  const name=key+'.png';await fs.writeFile(path.join(output,name),bytes);
  const settings=await loc('html').evaluate(n=>({...n.dataset}));
  shots.push({name,title,sha256:hash(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),settings});
}
async function inspect(){
  return loc('.pane').evaluateAll(nodes=>nodes.map(p=>{
    const rect=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(v=>Math.round(v*100)/100)};
    const q=s=>p.querySelector(s),bar=q('.document-tools'),source=q('.source'),tab=q('.tabs [aria-pressed=true]');
    return {file:tab.dataset.path,mode:!source?'media':source.hidden?'Read':source.matches('.is-live')?'Live Preview':'Edit',
      current:p.matches('.selected-pane'),strip:q('.tabs').scrollLeft,tab:rect(tab.parentNode),close:rect(tab.nextElementSibling),
      state:tab.dataset.state,description:tab.getAttribute('aria-description'),tools:rect(bar),location:rect(q('.note-name')),
      overflow:[bar.scrollWidth-bar.clientWidth,bar.scrollHeight-bar.clientHeight],
      buttons:[...bar.querySelectorAll('button')].filter(n=>n.getClientRects().length).map(n=>[n.getAttribute('aria-label')||n.textContent,n.disabled,rect(n)]),
      status:q('.save-status')?.textContent};
  }));
}
async function sample(event,expected){
  await trigger().waitFor();await ready();
  const panes=await inspect(),layout=(await readState()).lastLayout;
  const saved=layout.panes.map(p=>({file:p.file,edit:p.edit,view:p.views?.[p.file]?.editing,workspace:p.views?.[p.file]?.workspace}));
  log(event,{panes,saved,active:layout.active});
  if(expected){
    assert.deepEqual(panes.map(p=>p.mode),expected,event);
    assert.deepEqual(panes.map(p=>p.file),saved.map(p=>p.file));
    if(!before)for(const p of saved)if(p.view!==undefined)assert.equal(p.view,p.edit,event);
    assert.deepEqual(saved.map(p=>p.edit),expected.map(m=>values[modes.indexOf(m)]),event);
    assert.equal(panes.findIndex(p=>p.current),layout.active);
  }
  return panes;
}
async function choose(name,i=0,keyboard=false){
  if(before)await click(name,pane(i));
  else{
    if(keyboard)await trigger(i).press('Enter');else await trigger(i).click();
    assert.equal(await loc('[role=menuitemradio]').count(),3);
    const current=(await inspect())[i].mode;
    assert.deepEqual(await loc('[role=menuitemradio][aria-checked=true]').allTextContents(),[current]);
    if(keyboard){
      await page.keyboard.press('Home');
      for(let j=0;j<modes.indexOf(name);j++)await page.keyboard.press('ArrowDown');
      assert.ok(await radio(name).evaluate(n=>n===document.activeElement));
      await page.keyboard.press('Enter');
    }else await radio(name).click();
  }
  await page.waitForFunction(([i,mode])=>{
    const n=document.querySelectorAll('.pane')[i].querySelector('.source');
    return (n.hidden?'Read':n.matches('.is-live')?'Live Preview':'Edit')===mode;
  },[i,name]);
  await page.waitForFunction(async ([i,value])=>{
    const api=window.itacan,lib=(await api.home()).library;
    const p=(await api.work(lib.session)).lastLayout.panes[i];
    return p.edit===value&&p.views?.[p.file]?.editing===value;
  },[i,values[modes.indexOf(name)]]);
  await ready();
}
async function original(){
  await click('Last File');await trigger().waitFor();await sample('Automatic baseline',['Read']);await shot('read','Read · clean Automatic');
  await choose('Live Preview',0,true);await sample('Chose Live Preview',['Live Preview']);await shot('live','Live Preview · before Files');
  await face().click();await sample('Selected tab again',['Live Preview']);
  await entry(note).click();await sample('Selected Companion again via Files',[before?'Read':'Live Preview']);await shot('files','After reactivating Companion through Files');
  assert.equal(await disk(),text);
  if(before)return;
  await choose('Edit');await sample('Chose Edit',['Edit']);await shot('edit','Edit · clean Automatic');
  await choose('Read',0,true);await sample('Keyboard return to Read',['Read']);
}
async function settings(values){
  await page.evaluate(async({session,values})=>{
    await window.itacan.settings(session,'save',values);
    window.ddChanged=new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true}));
  },{session,values});
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows()[0].webContents.send('work-changed',id),session);
  await page.evaluate(()=>window.ddChanged);await ready();
}
async function preference(label,value){
  await click('Settings');
  const dialog=page.getByRole('dialog',{name:'Settings'});
  await click('Editing',dialog);
  await dialog.getByLabel(label,{exact:true}).selectOption(value);
  await click('Close dialog',dialog);await dialog.waitFor({state:'hidden'});await ready();
  assert.equal((await readState()).settings[label==='Saving'?'saveMode':'editorMode'],value);
}
async function open(file,placement='New tab'){
  await entry(file).click({button:'right'});
  await menu('Open in…').click();await menu(placement).click();await ready();
}
async function context(file,action,i=0){
  await face(file,i).click({button:'right'});await menu(action).click();await ready();
}
async function checkMenu(i,key,expected='Ctrl+S',enabled=false){
  await trigger(i).press('Enter');
  const radios=loc('[role=menuitemradio]');
  await radios.first().waitFor();
  assert.deepEqual(await radios.allTextContents(),modes);
  assert.deepEqual(await loc('[aria-checked=true][role=menuitemradio]').allTextContents(),[(await inspect())[i].mode]);
  const save=menu('Save');
  assert.equal(await save.isEnabled(),enabled);
  assert.equal(await save.locator('kbd').count(),expected?1:0);
  if(expected)assert.equal(await save.getAttribute('aria-description'),expected);
  assert.equal(await loc('.action-menu [role=separator]').count(),2);
  assert.equal(await loc('.switcher,.document-tools .mode-choices').count(),0);
  const box=await loc('.action-menu').boundingBox(),vp=page.viewportSize();
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=vp.width&&box.y+box.height<=vp.height);
  if(key)await shot(key,'Document menu · '+(await inspect())[i].mode+' · '+(expected||'binding shadowed'));
  await page.keyboard.press('End');
  assert.ok(await menu('Copy path').evaluate(n=>n===document.activeElement));
  await page.keyboard.press('ArrowDown');assert.ok(await radio('Read').evaluate(n=>n===document.activeElement));
  await page.keyboard.press('Escape');
  assert.ok(await trigger(i).evaluate(n=>n===document.activeElement));
  log('Menu and focus',{key,expected,enabled,box,vp});
}
async function checkModes(){
  await checkMenu(0,'menu');
  for(const [index,preferred] of ['read','live','source'].entries()){
    await restore('Reading');
    await preference('Default document mode',preferred);
    await open(third);
    await sample(preferred+' new view',[modes[index]]);
    const chosen=modes[(index+1)%3];
    await choose(chosen);await face(second).click();await sample(preferred+' other tab',['Read']);
    await entry(third).click();await sample(preferred+' existing via Files',[chosen]);
    await entry(third).click();await sample(preferred+' current via Files',[chosen]);
    await context(third,'Close tab');await open(third);
    await sample(preferred+' closed and reopened',[modes[index]]);
  }
  await restore('Attached');await choose('Live Preview');await entry(attached).click();
  await sample('Attached Resource through Project',['Live Preview']);
  await restore('Resource');await choose('Edit');await entry(attached).click();await sample('Resource through Files',['Edit']);
  await restore('Reading');await choose('Live Preview');
  await context(note,'Split right');await sample('Same tab split',['Live Preview','Live Preview']);
  await choose('Read',1);await choose('Edit',0,true);
  await sample('Noncurrent pane invoked',['Edit','Read']);assert.ok(await pane(0).evaluate(p=>p.matches('.selected-pane')));
  await preference('Default document mode','live');await sample('Preference change while open',['Edit','Read']);
  await context(note,'Move to pane 2',0);await sample('Existing destination wins',['Read','Read']);
  await restore('Reading');await choose('Edit');
  await open(third,'Right split');await sample('Unrelated split',['Edit','Live Preview']);
  await context(note,'Move to pane 2',0);await sample('Move existing to new destination',['Read','Edit']);
  await restore('Reading');await choose('Read');
  await open(note,'Right split');await sample('Files split inherits current Read',['Read','Read']);
  await choose('Edit',0);await sample('Recording a named pair',['Edit','Read']);
  await click('Presets');await menu('Save as new preset').click();
  const dialog=page.locator('dialog[open]').last();
  await dialog.getByLabel('Name',{exact:true}).fill('Different modes');await click('Save',dialog);
  await dialog.waitFor({state:'hidden'});await ready();
  await choose('Live Preview',0);await choose('Edit',1);
  await sample('Transient pair',['Live Preview','Edit']);
  await click('Home');await click('Last File');await sample('Last File pair',['Live Preview','Edit']);
  await restore('Different modes');await sample('Explicit older Preset wins',['Edit','Read']);
  await click('Workspace');await click('Last File');await sample('Workspace return',['Edit','Read']);
  await stop();await launch();await click('Last File');await sample('Startup saved pair',['Edit','Read']);
  await restore('Reading');await choose('Live Preview');
  await click('Workspace');
  const search=page.getByRole('combobox',{name:'Search this project'});
  await search.click();await search.fill('Companion');await page.getByRole('option',{name:/Companion.*Projects/i}).first().click();
  await sample('Filename result preserves mode',['Live Preview']);
  await click('Workspace');await search.click();await search.fill('survey markers');
  await page.getByRole('option',{name:/Companion.md.*survey markers/i}).click();
  await sample('Line result selects Edit',['Edit']);
  const line=await editor().evaluate(()=>window.getSelection()?.toString());
  assert.match(line,/survey markers/);log('Source selection',{line});
  await checkMenu(0,'editmenu');
  await trigger().click();
  const old=await radio('Read').elementHandle();
  await page.keyboard.press('Control+Tab');await ready();
  await loc('.action-menu').waitFor({state:'detached'});
  assert.equal(await old.evaluate(n=>n.isConnected),false);
  await sample('Menu removed when view changes',['Read']);
  await face().click();await sample('Original view not retargeted',['Edit']);
  assert.equal(await disk(),text);
  assert.deepEqual(await app.evaluate(()=>globalThis.probe.writes),[]);
}

const writes=()=>app.evaluate(()=>globalThis.probe.writes);
const arm=next=>app.evaluate((_,next)=>{globalThis.probe.next=next;},next);
async function hold(){
  const limit=Date.now()+6500;
  while(!await app.evaluate(()=>!!globalThis.probe.release)){
    if(Date.now()>limit)throw Error('Missing completed write');
    await ready();
  }
}
const release=()=>app.evaluate(()=>{globalThis.probe.release();delete globalThis.probe.release;});
const state=(file,value,i=0)=>pane(i).locator('.tabs [data-path="'+file+'"][data-state="'+value+'"]').waitFor({state:'attached'});
async function draft(file,expected){
  await page.waitForFunction(async ([id,file,value])=>((await window.itacan.getDraft(id,file))?.text??null)===value,[session,file,expected]);
}
async function persisted(file,expected,i=0){
  await state(file,'saved',i);await draft(file,null);assert.equal(await disk(file),expected);
  log('Confirmed file and cleared recovery draft',{file,sha256:hash(expected),writes:(await writes()).length});
}
async function save(i=0){
  await trigger(i).click();
  assert.ok(await menu('Save').isEnabled());await menu('Save').click();
}
const marker=(file=note,i=0)=>face(file,i).getAttribute('aria-description');
async function editing(){
  await settings({saveMode:'auto',editorMode:'read'});
  await restore('Reading');await choose('Edit');
  for(const name of modes){
    await choose(name);
    assert.deepEqual(await loc('.document-tools button:visible').allTextContents(),['']);
    assert.equal(await loc('.document-tools button:visible').count(),1);
    assert.equal(await loc('.document-tools .save-status').innerText(),'');
    assert.equal(await button('Save').count(),0);
    await sample('Clean Automatic '+name,[name]);
  }
  const header=await inspect();
  const geometry=m=>[m.tab,m.close,m.tools,m.location];
  const a='Automatic fieldwork';
  await editor().fill(a);await state(note,'pending');
  assert.match(await marker(),/Unsaved changes/);
  const ordinary=await sample('Automatic dirty',['Edit']);assert.deepEqual(geometry(header[0]),geometry(ordinary[0]));
  await persisted(note,a);
  const start=(await writes()).length;
  await arm('hold');await editor().fill('Automatic explicit');await save();await hold();
  assert.equal(await disk(),'Automatic explicit');
  assert.match(await marker(),/Saving/);
  await shot('pending','Automatic · write reply held');
  await editor().fill('Later intention');
  await choose('Live Preview');await choose('Read');
  assert.ok((await loc('.prose').innerText()).includes('Later intention'));
  await face(second).click();await ready();await state(note,'pending');
  await face().click();await ready();await save();await page.keyboard.press('Control+s');
  const pending=await sample('Queued explicit Save while pending',['Read']);
  assert.deepEqual(geometry(header[0]),geometry(pending[0]));
  assert.equal((await writes()).length,start+1);
  await trigger().click();
  assert.ok(await menu('Save').isEnabled());await menu('Save').focus();
  await release();await persisted(note,'Later intention');
  assert.ok(await menu('Save').isDisabled());
  assert.ok(await radio('Read').evaluate(n=>n===document.activeElement));
  await page.keyboard.press('Escape');
  log('Open menu settled and focus moved to checked mode');
  assert.deepEqual((await writes()).slice(start).map(w=>w.text),['Automatic explicit','Later intention']);
  await choose('Edit');await editor().fill('Cancel the timer');
  await preference('Saving','manual');await page.waitForTimeout(1150);
  assert.equal(await disk(),'Later intention');await draft(note,'Cancel the timer');
  assert.ok(await button('Save').isEnabled());await sample('Automatic timer cancelled',['Edit']);
  await click('Save');await persisted(note,'Cancel the timer');
  assert.ok(await button('Save').isDisabled());
  await shot('manual','Manual · clean with direct Save');
  await checkMenu(0,null,'Ctrl+S',false);
  for (const name of modes) {
    await choose(name);
    assert.ok(await button('Save').isDisabled());assert.ok(await button('Save').isVisible());
    await sample('Clean Manual '+name,[name]);
  }
  const m=await inspect();
  await editor().fill('Manual field observations');
  await state(note,'pending');await draft(note,'Manual field observations');
  assert.ok(await button('Save').isEnabled());
  const dirty=await sample('Manual dirty',['Edit']);assert.deepEqual(geometry(dirty[0]),geometry(m[0]));
  await shot('dirty','Manual · unsaved changes');
  await settings({shortcuts:{save:'Mod+Shift+S'}});
  await checkMenu(0,'savemenu','Ctrl+Shift+S',true);
  await page.keyboard.press('Control+s');await ready();assert.equal(await disk(),'Cancel the timer');
  await arm('hold');await save();await hold();
  const held=await sample('Manual context Save pending',['Edit']);
  assert.deepEqual(geometry(held[0]),geometry(m[0]));
  assert.match(await marker(),/Saving/);await shot('held','Manual · saving');
  await editor().press('Control+z');await draft(note,'Cancel the timer');
  await choose('Live Preview');await release();
  await page.waitForFunction(()=>document.querySelector('.tabs [aria-pressed=true]').title.includes('Unsaved changes'));
  assert.equal(await disk(),'Manual field observations');
  await page.keyboard.press('Control+Shift+s');await persisted(note,'Cancel the timer');
  await editor().fill('Kept during transition');await draft(note,'Kept during transition');
  const ref=await editor().elementHandle();
  await preference('Saving','auto');assert.equal(await button('Save').count(),0);
  await persisted(note,'Kept during transition');
  assert.ok(await ref.evaluate(n=>n.isConnected));
  await sample('Manual to Automatic',['Live Preview']);
  await arm('hold');await editor().fill('Already issued');await save();await hold();
  await preference('Saving','manual');await editor().fill('Second Manual intention');await release();
  await draft(note,'Second Manual intention');await page.waitForTimeout(1100);
  assert.equal(await disk(),'Already issued');assert.ok(await button('Save').isEnabled());
  await click('Save');await persisted(note,'Second Manual intention');
  await settings({shortcuts:{save:'Mod+S'}});
  await restore('Different modes');
  await editor(0).fill('One shared draft');await draft(note,'One shared draft');await ready();
  assert.equal(await pane(1).locator('.prose').innerText().then(s=>s.includes('One shared draft')),true);
  await shot('pair','Manual · one draft, Edit and Read');
  const pair=await sample('Independent modes and one draft',['Edit','Read']);
  assert.ok(pair.every(p=>p.state==='pending'&&p.description.includes('Unsaved changes')));
  await choose('Live Preview',1);await choose('Read',1);
  assert.equal(await editor(0).innerText(),'One shared draft');
  await save(1);await persisted(note,'One shared draft');
  await editor(0).fill('Retain until last close');
  await context(note,'Close tab',1);
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.equal(await editor().innerText(),'Retain until last close');
  await choose('Read');
  await pane(0).locator('.tabs [aria-pressed=true] + .tab-close').click();
  const guard=page.getByRole('dialog',{name:'Save your changes?'});
  await click('Cancel',guard);await state(note,'pending');
  await save();await persisted(note,'Retain until last close');
  log('Close guard after closing only the duplicate',{writes:await writes()});
}
async function problems(){
  await settings({saveMode:'auto'});
  await restore('Busy');await choose('Edit');
  const label=await face().boundingBox(),close=await pane().locator('.tabs [aria-pressed=true] + .tab-close').boundingBox();
  await arm('reject');await editor().fill('Keep this observation');
  // Browse away before the real debounce expires. A background failure must not pull the strip back.
  const strip=pane().locator('.tabs');
  const browsed=await strip.evaluate(n=>{n.scrollLeft=n.scrollWidth;return n.scrollLeft});
  assert.ok(browsed>0);await state(note,'error');
  assert.equal(await strip.evaluate(n=>n.scrollLeft),browsed);
  assert.match(await marker(),/Save failed/);
  assert.equal(await disk(),'Retain until last close');await draft(note,'Keep this observation');
  await loc('#message').click();
  await entry(note).click();await ready();
  assert.ok(await pane().locator('.save-status').isVisible());
  assert.equal(await pane().locator('.save-status').textContent(),'Save failed');
  assert.ok(await button('Save').isVisible());
  await shot('failed','Automatic · controlled write failure');
  const after=await face().boundingBox(),x=await pane().locator('.tabs [aria-pressed=true] + .tab-close').boundingBox();
  assert.deepEqual([label.width,label.height,close.x-label.x],[after.width,after.height,x.x-after.x]);
  await face(second).click();await state(note,'error');await shot('background','Save failed · different note selected');
  for(const file of [pdf,jpg]){
    await face(file).click();await ready();await state(note,'error');
    await trigger().click();
    assert.deepEqual(await loc('.action-menu button').allTextContents(),['Reveal in Workspace','Copy path']);
    await page.keyboard.press('Escape');
  }
  await restore('Reading');await state(note,'error');
  await sample('Failure on return to a named arrangement',['Read']);
  await context(note,'Split right');await state(note,'error',0);await state(note,'error',1);
  await choose('Live Preview',1);
  assert.equal(await editor(1).innerText(),'Keep this observation');
  await sample('Two views share an unresolved problem',['Read','Live Preview']);
  await shot('twoerrors','Same failure · Read and Live Preview');
  await context(note,'Close tab',1);
  await open(third,'Right split');await context(note,'Move to pane 2',0);
  await state(note,'error',1);await draft(note,'Keep this observation');
  assert.match(await marker(note,1),/Save failed/);
  await sample('Moved unresolved tab',['Read','Read']);
  await click('Save',pane(1));await persisted(note,'Keep this observation',1);
  log('Offscreen failure, retry and unchanged geometry',{browsed,label,close,after,x});
  await restore('Reading');await choose('Edit');
  await editor().fill('Separate local version');
  await fs.writeFile(full(note),'External version');
  await save();await state(note,'error');await draft(note,'Separate local version');
  await loc('#message').click();
  assert.equal(await pane().locator('.save-status').textContent(),'Disk conflict');
  await shot('conflict','External conflict · local edits protected');
  await click('Save a copy');await page.keyboard.press('Escape');await ready();
  await click('Reload from disk');await click('Cancel',page.getByRole('dialog',{name:'Reload from disk?'}));
  await state(note,'error');assert.equal(await editor().innerText(),'Separate local version');
  assert.equal(await disk(),'External version');
  await click('Reload from disk');await click('Reload',page.getByRole('dialog',{name:'Reload from disk?'}));
  await persisted(note,'External version');assert.equal(await editor().innerText(),'External version');
  await preference('Saving','manual');
  await editor().fill('A draft after interruption');await draft(note,'A draft after interruption');
  await stop();await launch();await click('Last File');await state(note,'warning');
  assert.match(await marker(),/Recovered draft/);
  assert.ok(await button('Save').isVisible());assert.equal(await disk(),'External version');
  await shot('recovered','Recovered draft · original still on disk');
  await choose('Read');await sample('Recovered draft in Read',['Read']);
  await state(note,'warning');await save();await persisted(note,'A draft after interruption');
}
async function layouts(){
  await settings({saveMode:'auto'});await restore('Nested');await size(1060,742);
  for(const theme of ['Classic Light','Classic Dark'])for(const textSize of ['Standard','Large','Extra large'])
    for(const density of ['Comfortable','Compact']){
      await settings({theme,textSize,density});
      const data=await sample([theme,textSize,density].join(' · '),['Read','Read','Read']);
      for(const row of data){
        assert.equal(row.overflow[0],0);assert.equal(row.buttons.length,1);
        assert.equal(row.close[2],24);
      }
      if(theme==='Classic Dark'&&textSize==='Large'&&density==='Comfortable')await shot('dark','Large · Classic Dark · stacked within a split');
      if(theme==='Classic Light'&&textSize==='Extra large'&&density==='Compact')await shot('xl','Extra large · Compact · nested');
    }
  await size(664,415);await sample('Automatic short panes',['Read','Read','Read']);
  await shot('short','Automatic · Extra large · Compact');
  await checkMenu(2,'shortmenu');
  await settings({saveMode:'manual'});await sample('Manual short panes',['Read','Read','Read']);
  await shot('shortmanual','Manual · same three short panes');
  await choose('Edit',2);await editor(2).fill('Narrow observation');
  await arm('reject');await save(2);await state(note,'error',2);await loc('#message').click();
  await sample('Failure in short panes',['Read','Read','Edit']);
  await shot('shorterror','Manual · recovery controls in a short pane');
  await save(2);await persisted(note,'Narrow observation',2);
  await size(1360,900);
  await settings({theme:'Classic Light',textSize:'Standard',density:'Comfortable',saveMode:'auto'});
  await restore('Media');
  await page.waitForFunction(()=>document.querySelector('.media-image')?.naturalWidth&&document.querySelector('.pdf-text-layer')?.textContent.includes('Sampling methods'));
  await shot('media','PDF and image · direct controls');
  await sample('PDF and image coexist');
}

async function overrides(){
  async function restart(shortcuts){
    await page.evaluate(keys=>window.itacan.saveDevicePreferences({shortcuts:keys}),shortcuts);
    await stop();await launch();await restore('Reading');
  }
  await restart({save:'Alt+S'});await checkMenu(0,'device','Alt+S');
  await preference('Saving','manual');await choose('Edit');await editor().fill('Device command');
  await page.keyboard.press('Alt+s');await persisted(note,'Device command');
  await restart({settings:'Mod+S'});await checkMenu(0,null,'');
  await choose('Edit');await editor().fill('Shadowed shortcut');await save();await persisted(note,'Shadowed shortcut');
  await restart({});
  await restore('Attached');
  await trigger().click();
  await app.evaluate(()=>{globalThis.probe.holdWork=true;});
  await radio('Edit').click();
  const limit=Date.now()+6500;
  while(!await app.evaluate(()=>!!globalThis.probe.resume)){
    if(Date.now()>limit)throw Error('Missing work read');
    await ready();
  }
  await restore('Reading');
  await app.evaluate(()=>{globalThis.probe.resume();delete globalThis.probe.resume;});
  await page.getByText('This document is unavailable in the current workspace.',{exact:true}).waitFor();
  await loc('#message').click();await sample('Stale attached mode command after Preset replacement',['Read']);
  await restore('Attached');await trigger().click();
  await page.evaluate(({session,project,folder})=>window.itacan.workspace(session,'detach',{project,folder}),{session,project,folder});
  await radio('Edit').click();
  await page.getByText('This document is unavailable in the current workspace.',{exact:true}).waitFor();
  assert.equal((await inspect())[0].mode,'Read');
  assert.deepEqual(await writes(),[]);
  log('Detached before command dispatch',{file:attached});
}

async function splitFromFiles(){
  await restore('Reading');
  await choose('Edit');
  async function drop(file){
    const box=await pane().boundingBox();
    await entry(file).dragTo(pane(),{targetPosition:{x:Math.floor(box.width*.88),y:Math.floor(box.height/2)}});
    await trigger(1).waitFor();
  }
  await drop(note);
  await sample('Files edge split of selected file',['Edit','Edit']);
  await shot('edge','Files edge split · inherited Edit');
  await restore('Reading');await choose('Edit');await drop(third);
  await sample('Files edge split of unrelated file',['Edit','Read']);
}

async function run(){
await splitFromFiles();await restore('Reading');  await checkModes();
  await editing();
  await problems();
  await layouts();
  await overrides();
}
try{
  if(output)await fs.mkdir(output,{recursive:true});
  await seed();await launch();await original();
  if(!before&&!menuOnly)await run();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const asset=async file=>hash(await fs.readFile('build/app/public/'+file));
  const results={appHash:await asset('app.js'),cssHash:await asset('app.css'),before,shots,observations,errors,external};
  if(output)await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log('PASS',observations.length,'observations,',shots.length,'captures',results.appHash);
}catch(error){
  console.log('Last step',observations.at(-1)?.event,errors);
  if(page&&!page.isClosed()&&output)await page.screenshot({path:path.join(output,'error.png')}).catch(()=>{});
  throw error;
}finally{
  if(app)await stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:4});
}
