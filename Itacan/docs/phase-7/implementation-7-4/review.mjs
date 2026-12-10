import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {makeFixture,now,project,local,attached} from '../implementation-7-1/fixture.mjs';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {captureFiles} from '../../../main/files.cjs';
import {samplePdf} from '../../../test/sample-pdf.mjs';
import {compareBackLayout} from './alternate.mjs';
import {operations} from './operations.mjs';

const out=path.dirname(fileURLToPath(import.meta.url)),build=path.resolve('build/app');
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-capture-review-')),library=path.join(temp,'Field library');
const results={screens:{},timestamps:{},checks:{},rendererErrors:[]};
const initial='Gauge readings\nCheck the daily water level against the upstream gauge before the next field walk.';
const second='Trace the winter channel\nMark the deeper pools on the survey map.';
const edited='Gauge readings\nCheck the daily water level against the upstream gauge. Add the morning field observations.';
const photo='Bank photograph.jpg',pdf='Instrument sheet.pdf',csv='Station index.csv',md='Field notes.md',txt='Gauge summary.txt',missing='Missing photograph.jpg';
let app,page,fixture;
const dialog=()=>page.locator('dialog[open]').last();
const btn=(name,area=page)=>area.getByRole('button',{name,exact:true});
const db=name=>btn(name,dialog()),label=name=>dialog().getByLabel(name,{exact:true});
const list=()=>dialog().locator('.inbox-list'),detail=()=>dialog().locator('.inbox-detail');
const row=name=>btn(name,list()),selection=()=>list().locator('[aria-pressed=true]').evaluateAll(rs=>rs.map(r=>r.dataset.id));
const stored=async()=>JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));
const disk=name=>fs.readFile(path.join(library,name),'utf8');
const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function theme(name,size='Standard',density='Comfortable') {
  await btn('Settings').click();await db('Appearance').click();await label('Theme').selectOption(name);await label('Text size').selectOption(size);
  await label('Density').selectOption(density);await db('Save settings').click();await page.locator('dialog[open]').waitFor({state:'hidden'});await frames();
}
async function workspace(){
  await dialog().locator('.destination-workspace').press('ArrowDown');
  await page.getByRole('menuitemradio',{name:'River transects · Project',exact:true}).press('Enter');
  await db('Change workspace, River transects').waitFor();
}
async function native(paths,control){
  await app.evaluate(({dialog},files)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:files});},paths);
  await db(control).click();await dialog().locator('.capture-form:not([inert])').waitFor();
}
async function filter(type){
  await db('Filter items').press('Enter');
  await page.getByRole('menuitemradio',{name:new RegExp('^'+type+' \\(')}).press('Enter');
}
async function shot(name){
  await page.evaluate(()=>document.fonts.ready);await frames();await page.mouse.move(0,0);
  const metrics=await dialog().evaluate(d=>{
    function box(selector){const e=selector?d.querySelector(selector):d;if(!e || !e.getClientRects().length)return null;
      const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10);}
    const area=box('.inbox-detail'),editor=box('.inbox-detail textarea'),rail=box('.inbox-list');
    const wholeRows=rail && [...d.querySelectorAll('.inbox-row')].filter(row=>{const r=row.getBoundingClientRect();return r.top>=rail[1] && r.bottom<=rail[1]+rail[3];}).length;
    const editorVisible=editor && area && Math.round(Math.max(0,Math.min(area[1]+area[3],editor[1]+editor[3])-Math.max(area[1],editor[1])));
    return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,window:box(),list:rail,detail:area,wholeRows,editorVisible,
      textarea:box('textarea'),tiles:[...d.querySelectorAll('.capture-tiles button')].map(e=>[Math.round(e.offsetWidth),e.offsetHeight]),
      choose:box('.capture-form > .button'),footer:box('footer'),overflow:d.querySelector('.dialog-body').scrollWidth-d.querySelector('.dialog-body').clientWidth};
  });
  assert.ok(metrics.overflow<=1,name+' horizontal overflow');
  if(metrics.viewport[0]===1200 && metrics.list){assert.equal(metrics.list[1],metrics.detail[1]);assert.equal(metrics.list[3],metrics.detail[3]);}
  results.screens[name]=metrics;await page.screenshot({path:path.join(out,name+'.png')});
}
async function stamps(key){
  const values=await list().locator('.inbox-row').evaluateAll(rows=>rows.map(row=>{
    const box=row.getBoundingClientRect(),time=row.querySelector('time'),range=document.createRange();range.selectNodeContents(time);
    const ink=range.getBoundingClientRect(),title=row.querySelector('.inbox-item-title').getBoundingClientRect();
    return {height:box.height,clearance:box.bottom-ink.bottom,separation:ink.top-title.bottom,above:ink.top-box.top};
  }));
  assert.ok(values.length>=10 && values.every(v=>v.clearance>=0 && v.above>=0 && v.separation>=0),key+' timestamps');
  results.timestamps[key]={rows:values.length,minHeight:Math.min(...values.map(v=>v.height)),minClearance:Math.min(...values.map(v=>v.clearance)),titleGap:Math.min(...values.map(v=>v.separation))};
}
async function prepare(){
  fixture=await makeFixture(library);
  const dir=await openLibrary(library),work=new LibraryWork(dir,false,{now:()=>now});
  const originals=path.join(temp,'Field survey');await fs.mkdir(originals);
  const content=new Map([[photo,await fs.readFile('assets/project.jpg')],[pdf,samplePdf()],[csv,'station,depth\n1,0.82'],[md,'# Field notes\n\nStored Markdown with [a reference](https://example.invalid/) and **emphasis**.'],[txt,'Daily gauge summary'],[missing,'gone']]);
  for(const [name,bytes] of content)await fs.writeFile(path.join(originals,name),bytes);
  await captureFiles(work,[...content.keys()].map(n=>path.join(originals,n)));
  const texts=[initial,second,'Prepare the survey pack\nInclude the current station index.',...Array.from({length:14},(_,i)=>'Station '+String(i+1).padStart(2,'0')+' observation\nField visit recording.')];
  for(const text of texts)await work.command('inbox','add',{text});
  const state=await stored();
  const order=[initial,second,photo,pdf,csv,texts[2],md,txt,missing,...texts.slice(3)];
  for(const [i,key] of order.entries()){
    const item=state.inbox.find(x=>(x.name || x.text)===key);item.created=new Date(now-i*15*60000).toISOString();
    if(item.name===pdf)delete item.size; // Legacy record with no saved byte count.
    if(item.name===missing)await fs.unlink(path.join(library,'Inbox attachments',item.id+'-'+missing));
  }
  await fs.writeFile(path.join(library,'itacan-work.json'),JSON.stringify(state,null,2));
  await fs.rename(originals,path.join(temp,'Relocated originals'));
  const staged=path.join(temp,'Intake');await fs.mkdir(staged);
  for(const name of [photo,pdf,csv])await fs.writeFile(path.join(staged,name),content.get(name));
  return [csv,pdf,photo].map(n=>path.join(staged,n));
}
async function visuals(name,paths) {
  const key=name.endsWith('Dark')?'dark-':'light-';
  await theme(name);await btn('Quick Add').click();await label('Capture text').fill('Compare the morning gauge reading with yesterday’s field notes.');
  await shot(key+'quick-text');assert.equal(results.screens[key+'quick-text'].textarea[3],90);
  const tiles=results.screens[key+'quick-text'].tiles;assert.ok(Math.max(...tiles.map(t=>t[0]))-Math.min(...tiles.map(t=>t[0]))<=1);
  await db('Clear').click();await native(paths.slice(0,1),'Choose files');await native(paths.slice(1),'Choose more files');
  await dialog().locator('.attachment-picture img').waitFor();await shot(key+'quick-files');
  const staged=(await stored()).quickFiles.find(i=>i.name===pdf);
  await db('Remove '+pdf).click();await db('Remove '+pdf).waitFor({state:'detached'});
  assert.equal((await stored()).quickFiles.length,2);
  await assert.rejects(fs.stat(path.join(library,'Inbox attachments',staged.id+'-'+pdf)),{code:'ENOENT'});
  await fs.access(paths[1]);await db('Clear').click();await dialog().locator('.capture-form:not([inert])').waitFor();await db('Close dialog').click();
  await btn('Inbox').click();await row('Gauge readings').click();await label('Captured text').fill(edited);await shot(key+'inbox-text');
  await stamps(key+'standard');
  await row('Trace the winter channel').click({modifiers:['Shift']});assert.equal((await selection()).length,2);
  await row(photo).click({modifiers:['Control']});assert.equal((await selection()).length,2);
  await db('Create 2 tasks…').waitFor();await shot(key+'inbox-texts');
  await label('Search Inbox').fill('StAtIoN InDeX');await filter('Texts');await db('Filter items').press('Enter');
  assert.deepEqual(await page.getByRole('menuitemradio').allTextContents(),['All (2)','Texts (1)','Files (1)']);
  await page.keyboard.press('Escape');await filter('All');
  await label('Search Inbox').fill('MORNING fIeLd');await db('Create task…').waitFor();
  await dialog().getByText('2 selected · 1 hidden').waitFor();
  await db('Filter items').press('Enter');assert.deepEqual(await page.getByRole('menuitemradio').allTextContents(),['All (1)','Texts (1)','Files (0)']);
  await shot(key+'inbox-search');await page.getByRole('menuitemradio',{name:'Files (0)'}).press('Enter');
  await dialog().getByText('2 selected · 2 hidden').waitFor();assert.equal(await detail().getByRole('button').count(),0);
  await shot(key+'inbox-hidden');await db('Clear selection').press('Enter');await filter('All');await label('Search Inbox').fill('');
  assert.deepEqual(await selection(),[]);await row('Gauge readings').click();assert.equal(await label('Captured text').inputValue(),edited);
  await row(photo).click();await db('Open').waitFor();await detail().locator('img').waitFor();await shot(key+'inbox-file');
  await row(pdf).press('Control+Space');await db('Deselect '+pdf).waitFor();
  await row(csv).click({modifiers:['Control']});await shot(key+'inbox-files');
  const before=(await stored()).inbox.length;await db('Deselect '+pdf).press('Enter');assert.equal((await selection()).length,2);
  assert.equal((await stored()).inbox.length,before);
  await compareAt(key,620,710);
  await db('Close').press('Enter');await page.setViewportSize({width:1200,height:850});
}
async function compareAt(key,width,height){
  await page.setViewportSize({width,height});
  await row('Station 09 observation').click();const draft='Station 09 observation\nWorking correction from the field notebook. '+('Check the gauge and the station identifier. ').repeat(7);
  await label('Captured text').fill(draft);await row('Station 09 observation').focus();
  await row('Station 09 observation').evaluate(n=>n.scrollIntoView({block:'center',container:'nearest'}));
  const selectedIds=await selection(),offset=await list().evaluate(l=>l.scrollTop);assert.ok(offset>0);
  const alignEditor=()=>label('Captured text').evaluate(e=>{
    e.setSelectionRange(0,0);e.scrollTop=0;e.closest('.inbox-detail').scrollTop=0;
  });
  await alignEditor();
  await shot(key+'stack');
  await row('Station 09 observation').press('Shift+ArrowDown');const stackedBulk=await selection();await db('Create 2 notes…').waitFor();
  await row('Station 09 observation').click();assert.equal(await label('Captured text').inputValue(),draft);
  await alignEditor();
  await list().evaluate((l,y)=>{l.scrollTop=y;},offset);
  await compareBackLayout(page);await shot(key+'back-list');
  await row('Station 09 observation').press('Enter');assert.equal(await label('Captured text').inputValue(),draft);
  await shot(key+'back-detail');
  const textScroll=await label('Captured text').evaluate(e=>{e.setSelectionRange(270,270);e.scrollTop=25;return e.scrollTop;});
  const detailScroll=await detail().evaluate(d=>{d.scrollTop=15;return d.scrollTop;});
  await db('Back to items').press('Enter');assert.deepEqual(await selection(),selectedIds);
  assert.ok(await row('Station 09 observation').evaluate(n=>n===document.activeElement));
  assert.equal(await list().evaluate(l=>l.scrollTop),offset);
  await db('View selection').press('Enter');
  assert.equal(await detail().evaluate(d=>d.scrollTop),detailScroll);
  assert.deepEqual(await label('Captured text').evaluate(e=>[e.selectionStart,e.scrollTop]),[270,textScroll]);
  await db('Back to items').press('Enter');
  await row('Station 09 observation').press('Shift+ArrowDown');assert.deepEqual(await selection(),stackedBulk);
  await db('View selection').press('Enter');await db('Create 2 notes…').waitFor();await db('Back to items').press('Enter');
  results.checks[key+'comparison']={selection:selectedIds,draftLength:draft.length,restoredScroll:offset,detailScroll,textScroll,caret:270,keyboardBulk:stackedBulk.length};
}
try {
  const paths=await prepare();
  const start=path.join(temp,'clock.cjs');
  await fs.writeFile(start,[
    'const {app}=require("electron");globalThis.reviewTime=Number(process.env.ITACAN_REVIEW_TIME);',
    'const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]));}static now(){return globalThis.reviewTime;}};',
    'app.setAppPath(process.env.ITACAN_REVIEW_APP);require(process.env.ITACAN_REVIEW_APP+"/main/app.cjs");'
  ].join('\n'));
  const env={...process.env,ITACAN_REVIEW_APP:build,ITACAN_REVIEW_TIME:String(now)};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(temp,'profile'),start]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);page.on('pageerror',e=>results.rendererErrors.push(e.message));
  await page.context().setOffline(true);await page.clock.setFixedTime(new Date(now));await page.setViewportSize({width:1200,height:850});
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await btn('Choose a folder').click();await btn('Expand Tasks').waitFor();
  const {electron:version,served}=await identity(page,app);Object.assign(results,{electron:version,served});
  for(const name of ['Classic Light','Classic Dark']){console.log(name);await visuals(name,paths);}
  for(const size of ['Large','Extra large']){
    await theme('Classic Light',size);await page.setViewportSize({width:480,height:620});await btn('Inbox').click();
    await stamps(size);
    if(size==='Extra large')await compareAt('extra-large-',480,620);else await shot('large-stack');
    await db('Close').click();await page.setViewportSize({width:1200,height:850});
  }
  await page.setViewportSize({width:1440,height:1000});
  for(const [size,density] of [['Standard','Comfortable'],['Standard','Compact'],['Large','Compact'],['Extra large','Compact']]){
    await theme('Classic Light',size,density);await btn('Inbox').click();await stamps(size+' '+density+' 1440');await db('Close').click();
  }
  await page.setViewportSize({width:1200,height:850});
  await theme('Classic Light');console.log('Capture operations');
  await operations({page,app,fixture,now,btn,db,dialog,label,list,row,detail,stored,disk,library,project,local,attached,workspace,filter,selection,results,photo,pdf,csv,txt,md,missing,edited});
  assert.deepEqual(results.rendererErrors,[]);await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log(Object.keys(results.screens).length+' production screenshots; checks passed.');
} finally {
  if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));await app.close();}
  await fs.rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:180});
}
