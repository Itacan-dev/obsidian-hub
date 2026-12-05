// From the ordinary Itacan checkout, build once and run this file with Node.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {_electron} from 'playwright-core';
import electron from 'electron';
import {identity} from '../../../phase-4h/implementation-review/measure.mjs';
import {legacyFixture,reopen,atResearch,former,research,project,papers,note,filename,longName,now} from '../../../../test/research-fixture.mjs';
import {copySample} from '../../../../main/sample.cjs';

const out=path.dirname(fileURLToPath(import.meta.url));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-71-review-'));
const build=path.resolve('build/app'), profile=path.join(temp,'profile');
const results={screens:[],geometry:[],checks:[],errors:[]};
let app,page;
const button=name=>page.getByRole('button',{name,exact:true});
const dialog=()=>page.locator('dialog[open]').last();
const tree=target=>page.locator('.file-tree [data-folder="'+target+'"]');
const row=target=>page.locator('.file-row[data-path="'+target+'"]');
const tile=owner=>page.locator('.collection-card[data-path="'+owner+'"]');
const pane=()=>page.getByRole('complementary',{name:'File preview'});
const settle=async()=>{
  await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
};
async function shot(name,element=page) {
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));});
  await page.mouse.move(0,0);await settle();
  await element.screenshot({path:path.join(out,name+'.png')});
  results.screens.push(name+'.png');
}
async function home() {
  if (!await page.locator('.home').count()) await button('Home').click();
  await page.locator('.home').waitFor();
}
async function visit(owner) {
  await home();await tile(owner).click();await tree(owner).waitFor();
}
async function choose(dir) {
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},dir);
  if(await button('Choose a folder').count()) await button('Choose a folder').click();
  else {
    await button('Settings').click();
    await dialog().getByRole('button',{name:'Files & Data'}).click();
    await dialog().getByRole('button',{name:'Switch library'}).click();
  }
  await button('Expand Tasks').waitFor();
}
async function measure(label,expected) {
  await pane().getByRole('heading',{name:expected,exact:true}).waitFor();
  const boxes=await page.locator('.folder-browser').evaluate(node=>{
    const box=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};};
    const name=node.querySelector('.file-preview-heading > span');
    return {layout:node.dataset.layout,viewport:innerWidth,outerOverflow:document.documentElement.scrollWidth-innerWidth,
      regions:[...node.children].map(box),heads:[node.querySelector('.file-tree > button'),node.querySelector('.folder-crumbs'),name.parentElement].map(box),
      label:name.textContent,fullTitle:name.title,ellipsized:name.scrollWidth>name.clientWidth,
      headingCount:node.querySelectorAll('.file-preview-pane h3').length};
  });
  assert.equal(boxes.outerOverflow,0);
  assert.equal(boxes.headingCount,1);assert.equal(boxes.fullTitle,expected);
  if (boxes.layout==='columns') {
    assert.equal(new Set(boxes.heads.map(h=>h.y)).size,1);
    assert.equal(new Set(boxes.heads.map(h=>h.height)).size,1);
  }
  results.geometry.push({condition:label,...boxes});
  return boxes;
}
async function closeDialog() { await dialog().press('Escape'); }
async function launch(clock) {
  const env={...process.env,ITACAN_REVIEW_APP:build};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+profile,clock]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',error=>results.errors.push(error.message));
  await page.context().setOffline(true);await page.clock.setFixedTime(new Date(now));
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:1440,height:1100});
}
async function stop() {
  if (!app) return;
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
  await app.close();app=null;
}
async function checkSelectors() {
  await visit(research);
  assert.equal(await page.locator('.dashboard-heading h1').innerText(),'Research');
  await button('Compare field observations').click();
  await dialog().getByRole('button',{name:atResearch(note),exact:true}).click();
  assert.equal(await dialog().getByLabel('Workspace',{exact:true}).inputValue(),research);
  await closeDialog();await closeDialog();
  await button('Create progress report').click();
  await dialog().getByLabel('Reflection for '+research).waitFor();
  assert.ok(!(await dialog().innerText()).includes(former));
  await closeDialog();
  await home();
  await page.locator('.plan-item-identity').filter({hasText:'Research'}).first().waitFor();
  await button('The Oath').click();
  assert.match(await dialog().innerText(),/Research/);await closeDialog();
  await button('Settings').click();
  await dialog().getByRole('button',{name:'History',exact:true}).click();
  await dialog().getByLabel('History workspace').selectOption(research);
  await dialog().getByRole('button',{name:'Oaths',exact:true}).click();
  const pledge=dialog().locator('.history-records details');
  await pledge.locator('summary').click();assert.match(await pledge.innerText(),/Resources\/Literature/);
  await shot('history-pledge',dialog());
  await dialog().getByRole('button',{name:'Activity',exact:true}).click();
  await dialog().getByRole('button',{name:'Edited · Sampling protocol.md',exact:true}).waitFor();
  await dialog().getByRole('button',{name:'Statistics',exact:true}).click();
  await dialog().getByLabel('Statistics workspace').selectOption(research);
  await dialog().getByText(/2 notes currently in library scope/).waitFor();
  assert.match(await dialog().innerText(),/1 broken/);await closeDialog();await closeDialog();
  results.checks.push('Research card, workspace title, task location picker, active Plan, Oath selection, report editor, scoped History and Statistics');
}
try {
  const empty=path.join(temp,'Empty'),legacy=path.join(temp,'Survey'),dual=path.join(temp,'Two resources');
  for (const dir of [empty,legacy,dual,profile]) await fs.mkdir(dir);
  const {state:before}=await legacyFixture(legacy);
  const sample=await copySample(path.join(build,'examples','Field Library'),temp);
  const {library:example,state:exampleState}=await reopen(sample);
  const exampleTabs=new Set([exampleState.lastLayout,...exampleState.presets.map(p=>p.layout)].filter(Boolean)
    .flatMap(layout=>layout.panes.flatMap(p=>p.tabs)).filter(p=>p.startsWith(research+'/')));
  assert.ok(exampleTabs.size);
  for (const file of exampleTabs) await example.documentPath(file);
  assert.ok((await example.home()).resources.some(r=>r.path===research));
  assert.ok(!JSON.stringify(exampleState).includes(former));
  results.bundledExample={researchTabs:[...exampleTabs].sort(),migrationNeeded:exampleState.researchFolderMigrated===true};
  assert.equal(results.bundledExample.migrationNeeded,false);
  assert.deepEqual(await fs.readFile('assets/research.jpg'),await fs.readFile(path.join(build,'public','assets','research.jpg')));
  for (const dir of ['main','contracts']) {
    const files=await fs.readdir(dir);
    assert.deepEqual((await fs.readdir(path.join(build,dir))).sort(),files.sort());
    for (const file of files) assert.deepEqual(await fs.readFile(path.join(dir,file)),await fs.readFile(path.join(build,dir,file)));
  }
  const {library:both}=await legacyFixture(dual);
  await fs.mkdir(path.join(dual,research));await both.create(research,'Papers','folder');
  await both.create(atResearch(papers),filename,'note','Independent Research file in a two-folder library.');
  const clock=path.join(temp,'clock.cjs');
  await fs.writeFile(clock,`const {app}=require('electron');const Native=Date;
globalThis.Date=class extends Native {constructor(...args){super(...(args.length?args:[${now}]))}static now(){return ${now}}};
app.setAppPath(process.env.ITACAN_REVIEW_APP);require(process.env.ITACAN_REVIEW_APP+'/main/app.cjs');`);
  await launch(clock);
  await choose(empty);await tile(research).waitFor();
  assert.equal(await tile(research).getAttribute('aria-label'),'Research');
  assert.equal(await tile(research).locator('img').getAttribute('src'),'/assets/research.jpg');
  assert.deepEqual((await fs.readdir(path.join(empty,'Resources'))).sort(),['Explorations','Inspiration','Knowledge','Research']);
  const {served,electron:version}=await identity(page,app);Object.assign(results,{served,electron:version});
  results.checks.push('new library via native picker, four physical Resources and bundled Research artwork');
  await choose(legacy);await tile(project).waitFor();
  const after=JSON.parse(await fs.readFile(path.join(legacy,'itacan-work.json'),'utf8'));
  assert.equal(after.plan.id,before.plan.id);assert.equal(after.tasks[0].owner,research);
  await visit(project);await tree(atResearch(papers)).click();
  await row(atResearch(note)).waitFor();
  assert.match(await page.locator('.folder-crumbs').innerText(),/Research \/ Papers/);
  await row(atResearch(note)).press('Shift+F10');
  await page.getByRole('menuitem',{name:'Preview file'}).click();
  assert.equal(await dialog().getAttribute('aria-labelledby')!==null,true);
  await dialog().getByRole('heading',{name:filename,exact:true}).waitFor();
  await closeDialog();assert.ok(await row(atResearch(note)).evaluate(n=>n===document.activeElement));
  await button('Expand Files').press('Enter');await settle();
  await pane().locator('pre').waitFor();await measure('ordinary filename',filename);await shot('preview-filename');
  await row(atResearch(note)).press('Escape');
  await measure('empty selection','Preview');await shot('preview-empty',page.locator('.folder-browser'));
  await row(atResearch(papers)+'/Field recording.wav').click();
  await pane().getByRole('heading',{name:'Field recording.wav',exact:true}).waitFor();
  await pane().getByText('Preview is unavailable for this file type.').waitFor();
  await row(atResearch(papers)+'/'+longName).click();
  for (const [width,layout] of [[620,'preview-below'],[460,'stacked']]) {
    await page.setViewportSize({width,height:1050});
    await page.locator('.folder-browser[data-layout="'+layout+'"]').waitFor();await settle();
    const box=await measure('constrained filename',longName);
    if(width===460)assert.ok(box.ellipsized);
    await shot(layout==='stacked'?'preview-stacked':'preview-below',page.locator('.files'));
  }
  await page.setViewportSize({width:1440,height:1100});await settle();
  results.checks.push('relative attached breadcrumb, aligned heading row, one accessible filename, empty fallback, compact dialog focus return and responsive long filename');
  await checkSelectors();
  await visit(project);await tree(project).click();
  await row(project+'/Guide.md').press('Enter');
  const guide=page.getByRole('link',{name:'Sampling protocol',exact:true});
  await guide.waitFor();
  await page.waitForFunction(()=>[...document.querySelectorAll('img')].some(i=>i.alt==='River photograph' && i.naturalWidth>0));
  await guide.click();
  await page.locator('#heading-sampling-protocol').waitFor();
  assert.match(await page.locator('.note-name[aria-label="Sampling protocol"]').getAttribute('title'),/Resources \/ Research \/ Papers/);
  results.checks.push('unchanged legacy Markdown link and embedded image resolve in the production document desk');
  await home();
  const committed=await fs.readFile(path.join(legacy,'itacan-work.json'));
  await stop();await launch(clock);await tile(research).waitFor();
  assert.deepEqual(await fs.readFile(path.join(legacy,'itacan-work.json')),committed);
  results.checks.push('normal reconnect on full Electron restart retains the exact migrated metadata bytes');
  await choose(dual);await tile(research).waitFor();
  await button('Expand Workspaces').click();await settle();
  await page.getByText('Other folders in Resources',{exact:true}).click();
  const legacyButton=page.locator('#home-resources').getByRole('button',{name:'Literature',exact:true});
  await legacyButton.waitFor();assert.match(await page.locator('.home').innerText(),/separate folders/);
  await shot('collision-folders',page.locator('#home-resources'));
  await legacyButton.click();await tree(papers).click();await button('Expand Files').click();await row(note).click();
  await pane().getByText(/Measure the channel/).waitFor();assert.equal(await page.locator('.dashboard-heading h1').innerText(),'Literature');
  await visit(research);await tree(atResearch(papers)).click();await button('Expand Files').click();await row(atResearch(note)).click();
  await pane().getByText(/Independent Research file/).waitFor();
  assert.equal(await page.locator('.dashboard-heading h1').innerText(),'Research');
  results.checks.push('collision notice and separate routes display distinct same-name documents');
  const entryId=await page.evaluate(async old=>{
    const {library}=await window.itacan.home();
    return (await window.itacan.work(library.session)).plan.entries.find(e=>e.ref===old).id;
  },note);
  await button('The Oath').click();
  await dialog().locator('[data-entry="'+entryId+'"]').press('Space');
  await dialog().getByRole('button',{name:'Custom',exact:true}).click();
  await dialog().getByLabel('Custom minutes').fill('1');
  await dialog().getByRole('button',{name:'Review your Oath'}).click();
  await dialog().getByRole('button',{name:'Take the Oath'}).click();
  await tile(research).waitFor();assert.ok(await tile(research).isDisabled());
  const access=await page.evaluate(async({old,file})=>{
    const {library:{session}}=await window.itacan.home();
    const read=path=>window.itacan.filePreview(session,path).then(result=>result.status);
    const link=path=>window.itacan.documentLink(session,path).catch(error=>error.message);
    return [await read(old),await read(file),await link(old),await link(file)];
  },{old:note,file:atResearch(note)});
  assert.deepEqual(access.slice(0,3),['text','restricted',note]);assert.match(access[3],/Oath/);
  results.checks.push('in a dual-root Oath the pledged physical document opens and the other same-name document and link are denied');
  assert.deepEqual(results.errors,[]);
  await fs.writeFile(path.join(out,'renderer.json'),JSON.stringify(results,null,2)+'\n');
  console.log('Passed '+results.checks.length+' renderer groups, '+results.screens.length+' screenshots.');
} finally {
  await stop();
  await fs.rm(temp,{recursive:true,force:true});
}
