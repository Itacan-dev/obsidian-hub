// Run from Itacan after npm run build. All runtime state is in a disposable library/profile.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {_electron} from 'playwright-core';
import electron from 'electron';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {makeFixture,project,resource,local,attached,now} from './fixture.mjs';
import {geometryReview,motionReview} from './geometry.mjs';

const out=path.dirname(fileURLToPath(import.meta.url));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-71-'));
const library=path.join(temp,'Field library'),profile=path.join(temp,'profile');
const build=path.resolve('build/app');
const results={served:{},screens:[],checks:{},errors:[]};
let app,page,fixture;
const btn=name=>page.getByRole('button',{name,exact:true});
const dlg=()=>page.locator('dialog[open]').last();
const grid=()=>page.locator('.workspace-work');
const row=file=>page.locator('.file-row[data-path="'+file+'"]');
const tree=folder=>page.locator('.file-tree [data-folder="'+folder+'"]');
const preview=()=>page.locator('.file-preview-pane');
const menu=name=>page.getByRole('menuitem',{name,exact:true});
const paints=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const settle=async()=>{await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));await paints();};
async function command(name){await btn(name).press('Enter');await settle();}
async function shot(name,element=page){
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
  await page.mouse.move(0,0);await paints();const f=name+'.png';
  await element.screenshot({path:path.join(out,f),animations:'allow'});results.screens.push(f);
}
async function home(){if(!await page.locator('.home').count()){await btn('Home').click();await page.locator('.home').waitFor();}}
async function workspace(owner){
  await home();const tile=page.locator('.collection-card[data-path="'+owner+'"]');await tile.click();
  await tree(owner).waitFor();await btn('Expand Files').waitFor();await paints();
}
async function folder(owner){
  await tree(owner).click();await page.waitForFunction(p=>[...document.querySelectorAll('.file-row')].every(r=>r.dataset.path.startsWith(p+'/')),owner);await paints();
}
async function useContext(target,name){await target.press('Shift+F10');await menu(name).click();await paints();}
async function previewText(text){await preview().getByText(text,{exact:false}).first().waitFor();}
async function settings(){await btn('Settings').click();await dlg().getByRole('button',{name:'Files & Data',exact:true}).click();}
async function appearance(theme,size='Standard',density='Comfortable'){
  await btn('Settings').click();await dlg().getByRole('button',{name:'Appearance',exact:true}).click();
  for(const [field,value] of [['Theme',theme],['Text size',size],['Density',density]])await dlg().getByLabel(field,{exact:true}).selectOption({label:value});
  await dlg().getByRole('button',{name:'Save settings',exact:true}).click();await page.locator('dialog[open]').waitFor({state:'hidden'});await paints();
}
async function stop(){
  if(!app)return;
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
  await app.close();app=null;
}
async function launch(){
  const env={...process.env,ITACAN_REVIEW_APP:build,ITACAN_REVIEW_TIME:String(now)};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+profile,path.join(temp,'clock.cjs')]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);page.on('pageerror',e=>results.errors.push(e.message));
  await page.context().setOffline(true);await page.clock.setFixedTime(new Date(now));await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:1440,height:1360});await page.locator('.home').waitFor();
}

async function chooseDir(dir){await app.evaluate(({dialog},directory)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[directory]});},dir);}
async function preference(value){
  await settings();const control=dlg().getByLabel('Show preview in expanded Files');await control.setChecked(value);
  await dlg().getByRole('button',{name:'Cancel',exact:true}).click();await settle();
  const data=JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));
  assert.equal(data.settings.filesPreviewOpen,value);
}
async function captureReview(){
  await workspace(project);
  const scope=page.getByRole('combobox',{name:'Search this project'});
  assert.match(await scope.getAttribute('placeholder'),/project/i);
  await scope.fill('Reference table');await page.locator('.search-results').getByRole('option').filter({hasText:'Reference table'}).first().waitFor();
  await scope.press('Escape');await scope.fill('');
  await folder(project);
  await btn('Create note or folder').click();assert.ok(await menu('New note').isDisabled());assert.ok(await menu('New folder').isEnabled());await page.keyboard.press('Escape');
  await folder(local);await row(fixture.note).waitFor();
  await useContext(row(fixture.note),'Preview file');assert.match(await dlg().innerText(),/upstream gauge is stable/);await dlg().press('Escape');
  assert.ok(await row(fixture.note).evaluate(n=>n===document.activeElement));
  await btn('Create note or folder').click();assert.ok(await menu('New note').isEnabled());await menu('New note').click();
  const name=page.getByLabel('Item name',{exact:true});await name.fill('Winter log');await name.press('Enter');await row(local+'/Winter log.md').waitFor();
  const sorts=[];
  const baseEntries=await page.evaluate(async p=>window.itacan.entries((await window.itacan.home()).library.session,p,true),local);
  for(const [key,criterion] of [['name','Name'],['mtime','Modified'],['ctime','Created']])for(let n=0;n<2;n++){
    const control=page.locator('.file-columns [data-key='+key+']');await control.press('Enter');
    const order=(await control.getAttribute('aria-description')).includes('descending')?-1:1;
    const paths=await page.locator('.file-row').evaluateAll(ns=>ns.map(x=>x.dataset.path));
    const numbers=new Map(baseEntries.map(e=>[e.path,e[key]]));
    for(let i=1;i<paths.length;i++){const a=numbers.get(paths[i-1]),b=numbers.get(paths[i]);assert.ok(order*(key==='name'?a.localeCompare(b,undefined,{numeric:true}):a-b)<=0,criterion+' order');}
    sorts.push(criterion+(order>0?' ascending':' descending'));
  }
  assert.equal(new Set(sorts).size,6);
  await page.locator('.file-columns [data-key=name]').click();
  await row(local+'/Observation checklist.md').click();await row(local+'/Station 03.md').click({modifiers:['Shift']});
  assert.ok(await page.locator('.file-row[aria-selected=true]').count()>=3);await row(fixture.note).click();
  await folder(attached);await row(attached+'/Reference table.md').waitFor();
  assert.equal(await page.locator('.dashboard-heading h1').innerText(),'River transects');
  const crumbs=await page.locator('.folder-crumbs').innerText();assert.ok(!crumbs.includes('River transects')&&!crumbs.includes('Resources/Literature'));
  await tree(project).press('Enter');await row(project+'/Survey brief.md').waitFor();
  await folder(local);await row(fixture.note).click();assert.equal(await page.locator('.desk').count(),0);
  await row(fixture.note).press('Enter');await page.locator('.desk').waitFor();
  const rail=page.locator('.desk-rail');const before=(await rail.boundingBox()).width;
  await page.getByRole('separator',{name:'Workspace rail width'}).press('ArrowLeft');const adjusted=(await rail.boundingBox()).width;assert.ok(adjusted<before);
  await page.getByRole('separator',{name:'Workspace rail width'}).press('End');await btn('Workspace').click();await tree(project).waitFor();
  await row(local+'/Sampling methods.pdf').dblclick();await page.locator('.media-tools').waitFor();
  assert.match(await page.locator('.media-tools').innerText(),/Sampling methods.pdf/);
  await btn('Workspace').click();await tree(project).waitFor();await row(fixture.note).click();
  results.checks.files={sorts,logicalOwner:project,physicalAttachment:attached,relativeBreadcrumb:crumbs,deskRail:[before,adjusted],opening:['keyboard note','double-click PDF']};
}
async function checkContent(){
  await workspace(project);await folder(local);await command('Expand Files');
  for(const [file,text] of [['Field reading.txt','Ground temperature'],['Unfiled data.csv','unavailable'],['Large transcript.txt','too large']]){
    await row(local+'/'+file).click();await preview().getByText(new RegExp(text,'i')).first().waitFor();
  }
  await row(local+'/Damaged text.txt').click();await previewText('Could not read this file.');
  await row(local+'/Sampling site.jpg').click();await preview().locator('img').waitFor();
  await page.waitForFunction(()=>document.querySelector('.file-preview-pane img')?.naturalWidth>0);
  await fs.unlink(path.join(library,local,'Unavailable.txt'));await row(local+'/Unavailable.txt').click();await preview().getByText(/unavailable|missing/i).first().waitFor();
  await app.evaluate(()=>{globalThis.holdPreview='Station 09.md';});await row(local+'/Station 09.md').click();
  for(let n=0;!(await app.evaluate(()=>!!globalThis.releaseRead));n++){if(n>100)throw Error('Delayed preview read was not reached');await new Promise(r=>setTimeout(r,15));}
  await row(fixture.note).click();await previewText('upstream gauge is stable');
  await app.evaluate(()=>{globalThis.releaseRead();});await paints();await previewText('upstream gauge is stable');
  assert.equal(await preview().locator('textarea,input,[contenteditable=true]').count(),0);
  // Seed the app's file clipboard through the list, then exercise browser text selection/copy.
  const source=local+'/Observation checklist.md';
  await row(source).click();await row(source).press('Control+c');await row(fixture.note).click();await previewText('upstream gauge is stable');
  const body=preview().locator('.file-preview-content');await body.focus();await body.press('Control+a');
  const selection=await page.evaluate(()=>getSelection().toString());
  assert.match(selection,/upstream gauge is stable/);assert.equal(await page.locator('.file-row[aria-selected=true]').count(),1);
  // Observe the actual native copy event while keeping the user's system clipboard intact.
  await body.evaluate(n=>{const range=document.createRange();range.selectNodeContents(n.querySelector('pre'));getSelection().removeAllRanges();getSelection().addRange(range);
    n.addEventListener('copy',event=>{n.dataset.copied=getSelection().toString();event.preventDefault();},{once:true});});
  await body.press('Control+c');assert.match(await body.getAttribute('data-copied'),/upstream gauge is stable/);
  await page.evaluate(()=>getSelection().removeAllRanges());await body.press('Escape');await settle();await btn('Expand Files').waitFor();
  await folder(project+'/Sampling locations');await page.locator('.file-list').press('Control+v');
  await row(project+'/Sampling locations/Observation checklist.md').waitFor();
  results.checks.preview=['text','Markdown source','image','unsupported','oversized','missing','unreadable','delayed older selection discarded','browser text select/copy, file clipboard retained, Escape collapse'];
}
async function reportReview(){
  await workspace(project);const summary=page.locator('.progress-summary');assert.match(await summary.innerText(),/^2 reports/);
  assert.equal(await page.locator('.heat-day').count(),30);
  assert.ok(await page.locator('.task-row').filter({hasText:fixture.pledge}).isVisible());
  assert.equal(await page.locator('.task-row').filter({hasText:'Catalogue seasonal observations'}).count(),0);
  const steps=page.locator('.task-row').filter({hasText:fixture.pledge}).locator('.task-row-steps');await steps.locator('summary').click();
  await command('Expand Tasks');assert.ok(await steps.evaluate(n=>n.open));await shot('project-tasks-light');
  await command('Progress');const list=page.locator('.progress-reports');
  const rows=()=>list.locator('.progress-row').evaluateAll(ns=>ns.map(n=>[n.dataset.owner,n.dataset.day,n.textContent]));
  const first=await rows();assert.equal(first.length,2);assert.ok(first.every(([owner,day,text])=>owner===project && day.startsWith('2026') && !text.includes('Earlier workspace')));
  await shot('project-progress-light');await btn('Previous year').click();const previous=await rows();assert.equal(previous.length,1);assert.equal(previous[0][1],'2025-12-01');
  await list.getByRole('button',{name:'Last winter survey'}).click();await dlg().getByRole('button',{name:'Save progress'}).waitFor();await dlg().press('Escape');
  await btn('Create progress report').click();await dlg().getByLabel('Choose report date').waitFor();await dlg().press('Escape');
  await command('Tasks');assert.ok(await steps.evaluate(n=>n.open));await command('Collapse Tasks');
  await workspace(resource);assert.equal(await page.locator('.dashboard-heading h1').innerText(),'Research');
  assert.match(await summary.innerText(),/^1 report /);await command('Expand Progress');assert.equal((await rows())[0][0],resource);
  results.checks.scopedProgress={project:first,priorYear:previous,resource:await rows()};await command('Tasks');
  const scopedTasks=page.locator('.task-collection[data-presentation=expanded]');
  assert.ok(await scopedTasks.getByRole('button',{name:'Catalogue seasonal observations',exact:true}).isVisible());
  assert.equal(await scopedTasks.getByRole('button',{name:fixture.pledge,exact:true}).count(),0);
  const widths=await scopedTasks.evaluate(n=>[n.getBoundingClientRect().width,n.closest('.work-panel').getBoundingClientRect().width,n.closest('.workspace-work').getBoundingClientRect().width]);
  assert.ok(widths[0]>widths[1]*.90 && Math.abs(widths[1]-widths[2])<1);results.checks.resourceTaskWidths=widths;
  await command('Collapse Tasks');
}
async function sessionReview(){
  await workspace(project);await command('Expand Files');await useContext(page.locator('.file-list'),'Hide file preview');assert.ok(await preview().isHidden());
  await workspace(resource);await command('Expand Files');assert.ok(await preview().isVisible());
  await settings();await shot('files-preference-light',dlg());await dlg().press('Escape');
  await preference(false);assert.ok(await preview().isHidden());await preference(true);assert.ok(await preview().isVisible());
  await workspace(project);await command('Expand Files');assert.ok(await preview().isHidden());
  const other=path.join(temp,'Second library');await fs.mkdir(other);await chooseDir(other);
  await settings();await dlg().getByRole('button',{name:'Switch library'}).click();await page.locator('.home').waitFor();
  await chooseDir(library);await settings();await dlg().getByRole('button',{name:'Switch library'}).click();
  await workspace(project);await command('Expand Files');assert.ok(await preview().isVisible());
  await useContext(page.locator('.file-list'),'Hide file preview');
  await stop();await launch();await workspace(project);await command('Expand Files');assert.ok(await preview().isVisible());
  results.checks.preferences=['durable library write','immediate effect in unoverridden workspace','per-owner override survives navigation','switch away and back resets override','full restart resets override'];
}
async function oathReview(){
  await workspace(resource);await folder(resource+'/Private shelf');await row(resource+'/Private shelf/Notebook.md').click();await command('Expand Files');await previewText('Private reference notes.');
  await app.evaluate(()=>{globalThis.holdPreview='Restricted specimen.md';});
  await row(resource+'/Private shelf/Restricted specimen.md').click();
  for(let n=0;!(await app.evaluate(()=>!!globalThis.releaseRead));n++){if(n>100)throw Error('Private preview read was not reached');await new Promise(r=>setTimeout(r,15));}
  await btn('The Oath').click();await dlg().locator('[data-entry="'+fixture.entryId+'"]').press('Space');
  await dlg().getByRole('button',{name:'Custom',exact:true}).click();await dlg().getByLabel('Custom minutes').fill('1');
  await dlg().getByRole('button',{name:'Review your Oath'}).click();await dlg().getByRole('button',{name:'Take the Oath'}).click();
  await page.locator('.home').waitFor();await app.evaluate(()=>globalThis.releaseRead());await paints();
  assert.equal(await page.locator('.file-preview-content').count(),0);assert.ok(!(await page.locator('#view').innerText()).includes('Held private specimen.'));
  async function checkPermissions(){
    const scope=await page.evaluate(async({attached,resource})=>{const session=(await window.itacan.home()).library.session;
      return [(await window.itacan.filePreview(session,attached+'/Reference table.md')).status,(await window.itacan.filePreview(session,resource+'/Private shelf/Notebook.md')).status];
    },{attached,resource});assert.deepEqual(scope,['text','restricted']);
    await workspace(project);await folder(attached);await command('Expand Files');await row(attached+'/Reference table.md').click();await previewText('Readings from the reference collection.');
    await command('Tasks');await btn(fixture.pledge).press('Shift+F10');assert.ok(await menu('Delete').isDisabled());assert.ok(await menu('Already in Plan').isDisabled());await page.keyboard.press('Escape');
    await command('Files');await folder(local);await row(fixture.note).press('Shift+F10');assert.ok(await menu('Add selected files to plan').isDisabled());await page.keyboard.press('Escape');return scope;
  }
  const active=await checkPermissions();await page.clock.setFixedTime(new Date(now+61000));
  await app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},now+61000);
  await btn('The Oath · Fulfilled').waitFor();const continued=await checkPermissions();
  const {additionalPermissionChecks}=await import('./permissions.mjs');
  const picker=await additionalPermissionChecks({page,btn,dlg,project,resource,attached});
  results.checks.oath={active,fulfilledButContinuing:continued,restrictedSurfaceRemoved:true,picker};
}
try{
  fixture=await makeFixture(library);await fs.mkdir(profile);
  // A fixed civil clock and one held filesystem read affect only this disposable Electron process.
  await fs.writeFile(path.join(temp,'clock.cjs'),`const {app}=require('electron'),fs=require('node:fs/promises'),p=require('node:path');
const open=fs.open.bind(fs);fs.open=async(file,...args)=>{const h=await open(file,...args);if(globalThis.holdPreview===p.basename(String(file))){
  globalThis.holdPreview=null;await new Promise(r=>{globalThis.releaseRead=()=>{globalThis.releaseRead=null;r();};});}return h;};
globalThis.reviewTime=Number(process.env.ITACAN_REVIEW_TIME);
const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]));}static now(){return globalThis.reviewTime;}};
app.setAppPath(process.env.ITACAN_REVIEW_APP);require(process.env.ITACAN_REVIEW_APP+'/main/app.cjs');`);
  await launch();await chooseDir(library);await btn('Choose a folder').click();await btn('Expand Tasks').waitFor();
  const {served,electron:version}=await identity(page,app);Object.assign(results,{served,electron:version});
  const context={page,grid,row,tree,btn,shot,workspace,folder,command,settle,paints,useContext,preview,previewText,appearance,results,fixture};
  const checks={files:captureReview,preview:checkContent,reports:reportReview,geometry:()=>geometryReview(context),
    motion:()=>motionReview(context),preferences:sessionReview,oath:oathReview};
  const selected=process.argv.slice(2);for(const [name,fn] of Object.entries(checks)){
    if(selected.length&&!selected.includes(name))continue;console.log('Checking '+name);await fn();
  }
  assert.deepEqual(results.errors,[]);
  if(!selected.length)await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log('Passed '+(selected.length?selected.join(', '):Object.keys(checks).join(', ')));
}finally{await stop();await fs.rm(temp,{recursive:true,force:true});}
