// One continuous compiled Desk session. Only fixture creation and evidence readback bypass the UI.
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


import {selectMode,contextualSave} from './document-ui.mjs';
import {setTimeout as delay} from 'node:timers/promises';
const output=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-session-'));
const root=path.join(temp,'Library'),profile=path.join(temp,'Profile');
const project='Projects/Forest survey',resource='Resources/Research',folder=resource+'/Estuary';
const note=project+'/Companion.md',second=project+'/Measurements.md',third=project+'/Riverbank.md';
const attached=folder+'/Field notes.md',pdf=project+'/Sampling.pdf',jpg=project+'/canopy.jpg';

const text='# Estuary survey\n\nMorning samples show **steady** flow.\n\n$q = av$ is the measured discharge.\n\n| Station | Depth |\n| --- | ---: |\n| East | 2.4 |\n| West | 2.7 |\n\n[Measurements](Measurements.md) and [sampling methods](Measurements.md#method)\n\n![Forest edge](canopy.jpg)\n';
const others=Array.from({length:7},(_,i)=>project+'/Survey '+(i+1)+'.md');
const shots=[],observations=[],errors=[],external=[];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
let app,page;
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
  for(const [file,body] of [[note,text],[second,'# Measurements\n\n## Method\n\nMeasure the channel at noon.'],[third,'# Riverbank\n'],[attached,'# Resource notes'],...others.map(f=>[f,'# Station record'])])await fs.writeFile(full(file),body);
  await fs.writeFile(full(pdf),samplePdf());
  await fs.copyFile('examples/Field Library/Projects/Forest survey/canopy.jpg',full(jpg));
  await work.command('workspace','attach',{project,folder});
  await work.command('task','save',{owner:project,title:'Review the survey',location:note,importance:'Should do'});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
  assert.equal((await readState()).settings?.editorMode,undefined);
}
async function launch(){
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
  page=await app.firstWindow();page.setDefaultTimeout(5000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.context().setOffline(true);await button('Expand Plan').waitFor();
  await size(1440,962);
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

async function open(file,placement='New tab'){
  await entry(file).click({button:'right'});
  await menu('Open in…').click();await menu(placement).click();await ready();
}
async function context(file,action,i=0){
  await face(file,i).click({button:'right'});await menu(action).click();await ready();
}

const press=key=>page.keyboard.press(key);
const mode=(name,i=0)=>selectMode(page,name,pane(i));
const tab=(file,i=0)=>pane(i).getByRole('button',{name:path.basename(file),exact:true});
async function persisted(event,expected){
  for(let i=0;i<80&&await disk()!==expected;i++)await delay(60);
  assert.deepEqual(await fs.readFile(full(note)),Buffer.from(expected));
  log(event,{sha256:hash(expected)});await ready();
}
async function configure(group,options){
  await click('Settings');
  const dialog=page.getByRole('dialog',{name:'Settings'});
  await click(group,dialog);
  for(const [label,value] of Object.entries(options))await dialog.getByLabel(label,{exact:true}).selectOption(value);
  await click('Close dialog',dialog);await dialog.waitFor({state:'hidden'});await ready();
}
async function scan(event){
  await ready();
  const panes=await loc('.pane').evaluateAll(nodes=>nodes.map(p=>{
    const tabs=[...p.querySelectorAll('.tabs [data-path]')],s=p.querySelector('.source');
    return {current:p.matches('.selected-pane'),file:tabs.find(n=>n.matches('[aria-pressed=true]')).dataset.path,
      tabs:tabs.map(n=>n.dataset.path),mode:!s?'PDF':s.hidden?'Read':s.matches('.is-live')?'Live Preview':'Edit'};
  }));
  log(event,{panes});return panes;
}
async function change(from,to){
  for(let i=0;i<from.length;i++)await press('Shift+ArrowRight');
  assert.equal(await page.evaluate(()=>getSelection().toString()),from);
  await page.keyboard.insertText(to);
}
async function media(){
  const host=pane(1);
  await host.locator('.pdf-text-layer').getByText('Sampling methods').waitFor();
  await ready();
  return host.evaluate(p=>({page:p.querySelector('.media-page-number').value,zoom:p.querySelector('.media-fit').textContent,width:p.querySelector('.media-paper').offsetWidth}));
}
async function run(){
  await click('Forest survey');
  await page.getByRole('option').filter({has:page.getByText('Companion.md',{exact:true})}).dblclick();
  await loc('.live-table').waitFor();await loc('.live-image').evaluate(n=>n.decode());
  assert.equal((await scan('New Project note'))[0].mode,'Live Preview');
  await editor().press('Control+Home');await press('ArrowDown');await press('ArrowDown');await press('Home');
  await change('Morning','Afternoon');
  let written=text.replace('Morning','Afternoon');
  await press('Control+z');await persisted('Undo prose',text);await press('Control+y');
  await persisted('Redo and Automatic save',written);
  await loc('.live-math').click();await change('$q = av$','$Q = Av$');await press('Control+Home');
  written=written.replace('q = av','Q = Av');
  await loc('.live-table').click();
  await press('ArrowDown');await press('ArrowDown');await press('Home');
  await change('| East | 2.4','| East | 3.1');await press('Control+Home');
  await loc('.live-table').getByText('3.1').waitFor();
  written=written.replace('2.4','3.1');
  await loc('.live-link').first().click();await press('Home');await change('[Measurements]','[Field readings]');await press('Control+Home');
  written=written.replace('[Measurements]','[Field readings]');
  await persisted('Edited math, table and link',written);
  await shot('survey','Scientific note · Automatic');
  await loc('.live-link').first().click({modifiers:['Control']});
  await face(second).waitFor();
  assert.equal((await scan('Ordinary link'))[0].mode,'Live Preview');
  await entry(note).click();await loc('.live-link').last().click({modifiers:['Control']});
  await loc('article #heading-method').waitFor();assert.equal((await scan('Heading link'))[0].mode,'Read');
  await entry(note).click();await editor().waitFor();
  await configure('Editing',{Saving:'manual','Reading width':'Wide'});
  assert.equal((await readState()).settings.saveMode,'manual');
  await editor().press('Control+End');await page.keyboard.insertText('Verified by the field team.');
  await face().and(loc('[data-state=pending]')).waitFor();assert.equal(await disk(),written);
  await shot('manual','Manual · unsaved field observation');
  written+='Verified by the field team.';await click('Save');await persisted('Direct Manual Save',written);
  await editor().press('Control+End');await page.keyboard.insertText(' Return in September.');
  await mode('Read');await loc('.prose').getByText(/Return in September/).waitFor();
  await contextualSave(page);written+=' Return in September.';await persisted('Contextual Save from Read',written);
  await context(note,'Split right');
  await pane(1).locator('.prose:visible').waitFor();await mode('Edit',1);
  await editor(1).press('Control+End');await page.keyboard.insertText(' Check the tide.');
  await pane().locator('.prose').getByText(/Check the tide/).waitFor();
  await click('Save',pane(1));written+=' Check the tide.';await persisted('Shared edit in the right pane',written);
  const pair=await scan('Independent views');
  assert.deepEqual(pair.map(p=>p.mode),['Read','Edit']);assert.ok(pair[1].current);
  await shot('pair','One file · Read and Edit');
  const split=page.getByRole('separator',{name:'Resize document split'});
  const width=(await pane().boundingBox()).width;
  await split.press('ArrowRight');await ready();assert.ok((await pane().boundingBox()).width>width);
  const files=loc('.rail-panels > .file-tree'),tasks=loc('.rail-panels > .work-panel');
  const toggle=tasks.locator('.panel-actions button').last();
  await toggle.click();await files.waitFor({state:'hidden'});await toggle.click();await files.waitFor();
  const box=await loc('.desk-grid > .divider').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
  await page.mouse.move(296,box.y+box.height/2,{steps:5});await page.mouse.up();await ready();
  const rail=(await loc('.desk-grid > .divider').boundingBox()).x;assert.ok(rail<box.x-100,[rail,box.x]);
  await click('Hide workspace rail');await click('Show workspace rail');await files.waitFor();
  log('Expanded and restored Tasks, resized split and sidebar, hid and restored rail',{width,rail});
  await tab(note,1).click();await open(pdf);
  const first=await media();await click('Next page',pane(1));await page.waitForFunction(()=>document.querySelector('.media-page-number')?.value==='2');
  await media();
  for(let i=0;i<3;i++){
    const paper=await pane(1).locator('.media-paper').elementHandle();
    await click('Zoom in',pane(1));
    await page.waitForFunction(n=>!n.isConnected,paper);await paper.dispose();await media();
  }
  const zoomed=await media();assert.equal(zoomed.page,'2');assert.match(zoomed.zoom,/195%/);assert.notEqual(zoomed.width,first.width);
  await tab(note,1).click();await pane(1).locator('.source:not(.is-live):visible .cm-content').waitFor();await tab(pdf,1).click();assert.deepEqual(await media(),zoomed);
  log('PDF position retained',{first,zoomed});
  await mode('Live Preview',0);await pane().locator('.live-table').waitFor();
  await configure('Appearance',{'Theme':'Classic Dark','Text size':'Large','Density':'Compact'});
  await media();await shot('mixed','Scientific note and PDF · Dark · Large · Compact');
  await tab(note,0).click();
  for(const f of others)await open(f);
  const strip=pane().locator('.tabs'),b=await strip.boundingBox();
  const right=await strip.evaluate(n=>n.scrollLeft);assert.ok(right>0);
  await page.mouse.move(b.x+80,b.y+12);await page.mouse.wheel(-4096,0);
  await page.waitForFunction(()=>document.querySelector('.tabs').scrollLeft===0);
  await tab(others[0]).dragTo(tab(note),{targetPosition:{x:2,y:10}});
  await page.waitForFunction(f=>document.querySelector('.tabs [data-path]').dataset.path===f,others[0]);
  await tab(others[0]).dragTo(pane(1).locator('.tabs'));await tab(others[0],1).waitFor();
  await tab(note).click();await pane().locator('.live-table').waitFor();await mode('Read',0);await tab(note,1).click();await pane(1).locator('.source:not(.is-live):visible .cm-content').waitFor();
  const saved=await scan('After tab reorder and cross-pane move');
  assert.deepEqual(saved.map(p=>p.mode),['Read','Edit']);assert.ok(saved[1].tabs.includes(pdf));
  await click('Presets');await menu('Save as new preset').click();
  const dialog=loc('dialog[open]').last();await dialog.getByLabel('Name',{exact:true}).fill('Survey session');await click('Save',dialog);
  await dialog.waitFor({state:'hidden'});await ready();
  await mode('Live Preview',1);await restore('Survey session');await pane(1).locator('.source:not(.is-live):visible .cm-content').waitFor();
  assert.deepEqual(await scan('Preset'),saved);
  await click('Home');await click('Last File');await pane(1).locator('.source:not(.is-live):visible .cm-content').waitFor();assert.deepEqual(await scan('Last File'),saved);
  await stop();await launch();
  assert.deepEqual((await readState()).lastLayout.panes.map(p=>p.edit),[false,true]);
  await click('Last File');await pane(1).locator('.source:not(.is-live):visible .cm-content').waitFor();assert.deepEqual(await scan('Restart and Last File'),saved);
  await persisted('Exact restart bytes',written);await shot('restored','Recorded modes after restart · Dark');
  await tab(pdf,1).click();assert.equal((await media()).page,'2');
  await open(third);await pane(1).locator('.source.is-live:visible').waitFor();
  const fresh=await scan('New tab beside recorded Read');assert.deepEqual(fresh.map(p=>p.mode),['Read','Live Preview']);
  assert.equal((await readState()).settings.editorMode,undefined);
  return written;
}
try{
  if(output)await fs.mkdir(output,{recursive:true});
  await seed();await launch();
  const expected=await run();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const asset=async f=>hash(await fs.readFile('build/app/public/'+f));
  if(output)await fs.writeFile(path.join(output,'results.json'),JSON.stringify({appHash:await asset('app.js'),cssHash:await asset('app.css'),observations,shots,errors,external,original:text,expected},null,2));
  console.log('PASS',observations.length,'observations');
}catch(e){
  console.log(observations.at(-1),errors);
  if(page&&!page.isClosed()&&output)await shot('error','Failure').catch(()=>{});
  throw e;
}finally{
  if(app)await stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5});
}
