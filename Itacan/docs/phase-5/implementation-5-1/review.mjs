// From Itacan: npm run build, then node docs/phase-5/implementation-5-1/review.mjs.
// --before records the same consumers on the reconciliation revision.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {_electron} from 'playwright-core';
import storage from '../../../main/library.cjs';
import work from '../../../main/work.cjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';

const out = path.dirname(fileURLToPath(import.meta.url));
const before = process.argv.includes('--before');
const tmp = await fs.mkdtemp(path.join(os.tmpdir(),'itacan-shell-'));
const dir = path.join(tmp,'Field station');
const project = 'Projects/Canopy survey';
const resource = 'Resources/Literature';
let app;
try {
  await fs.mkdir(dir);
  const lib = await storage.openLibrary(dir,true);
  const store = new work.LibraryWork(lib);
  for (const name of ['Canopy survey','Soil archive','Map collection','Evening observations','Wetland survey','River archive'])
    await lib.create('Projects',name,'folder');
  const papers = await lib.create(resource,'Papers','folder');
  await lib.create(papers,'Shared reading','note','Source comparison in the attached woodland reference.');
  await lib.create('Projects/Soil archive','Private reading','note','Source comparison in an unrelated project.');
  if (!before) for (const owner of [papers,'Projects/Soil archive']) await lib.create(owner,'Field index','note','Local index.');
  await lib.create(project,'Observations','note','# Field notes\n\nSource comparison from the north transect.');
  for (const name of ['Measurements','Transects','Photos']) await lib.create(project,name,'folder');
  for (const title of ['Calibrate the light meter','Compare paired readings','Review the north transect'])
    await store.command('task','save',{owner:project,title,due:'2026-12-04',
      steps:!before && title==='Calibrate the light meter'?[{text:'Check battery'},{text:'Compare reference readings'}]:[]});
  await store.command('plan','add',{kind:'note',ref:project+'/Observations.md'});
  await store.command('plan','note',{note:'Compare the morning observations.'});
  await store.command('inbox','add',{text:'Check the reference sensor.'});
  await store.command('progress','save',{day:'2026-12-04',entries:[{owner:project,score:3,summary:'Measured the north transect.',expected:null}]});
  await store.command('settings','save',{theme:'Classic Light'});
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  app = await _electron.launch({executablePath:createRequire(import.meta.url)('electron'),env,
    args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(tmp,'profile'),path.resolve('build/app')]});
  const page = await app.firstWindow();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date('2026-12-04T10:00:00+01:00'));
  const btn = name=>page.getByRole('button',{name,exact:true});
  const dlg = ()=>page.locator('dialog[open]').last();
  const choose = async selected=>app.evaluate(({dialog},p)=>{
    dialog.showOpenDialog=async()=>({canceled:!p,filePaths:p?[p]:[]});
  },selected);
  let sample;
  if (before) {
    await choose(dir);await btn('Choose a folder').click();
  } else {
    const destination=path.join(tmp,'Onboarding');
    await fs.mkdir(path.join(destination,'Field Library'),{recursive:true});
    await choose(destination);await btn('Library guide').click();await btn('Done').click();await btn('Try Field Library').click();
    await btn('Forest survey').waitFor();
    const copy=path.join(destination,'Field Library (2)'), bundled=path.resolve('build/app/examples/Field Library');
    for (const file of ['itacan-library.json','itacan-work.json']) {
      JSON.parse(await fs.readFile(path.join(copy,file),'utf8'));
      JSON.parse(await fs.readFile(path.join(bundled,file),'utf8'));
    }
    for (const file of ['Field notes.md','canopy.jpg']) {
      const rel=path.join('Projects','Forest survey',file);
      assert.deepEqual(await fs.readFile(path.join(copy,rel)),await fs.readFile(path.join(bundled,rel)));
    }
    assert.deepEqual(await fs.readdir(path.join(destination,'Field Library')),[]);
    await btn('Forest survey').click();await page.getByRole('option').filter({hasText:'Field notes.md'}).dblclick();
    await page.getByRole('heading',{name:'Field notes',exact:true}).waitFor();
    await choose(dir);await btn('Library settings').click();await btn('Switch library').click();
    sample='Field Library (2) opened from Welcome. Both JSON records parsed. The sample note and image matched the bundle byte-for-byte; the occupied destination was preserved.';
  }
  await btn('New project').waitFor();
  const {source,electron,served,zoom} = await identity(page,app);
  const record = {build:path.relative(process.cwd(),source),electron,zoom,served,sample,screens:{},desk:{}};
  const settle = ()=>page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  async function screen(kind) {
    if (await page.locator('.home.dashboard').count()) {
      if (kind==='Home') return;
    } else {
      await btn('Home').click();
      await btn('New project').waitFor();
    }
    if (kind!=='Home') {
      await btn(kind==='Project'?'Canopy survey':'Literature').click();
      await page.locator('.files').waitFor();
    }
  }
  async function bounds() {
    await settle();
    return page.evaluate(()=>{
      const rect = node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(n=>Math.round(n*100)/100);};
      const one = selector=>rect(document.querySelector(selector));
      const grid=document.querySelector('.dashboard-panels');
      const gridStyle=getComputedStyle(grid);
      return {tracks:gridStyle.gridTemplateRows.split(' ').map(parseFloat),gap:parseFloat(gridStyle.rowGap),
        cols:gridStyle.gridTemplateColumns.split(' ').length,cover:one('.dashboard-cover'),nav:one('#routes'),
        heading:one('.dashboard-heading'),search:one('.context-search input'),grid:rect(grid),
        panels:[...grid.querySelectorAll(':scope > .panel,.workspace-summary > .panel')].map(rect),
        bar:one('#capture-bar'),view:one('#view')};
    });
  }
  for (const [width,height] of [[1440,1340],[960,840],[740,740]]) {
    await page.setViewportSize({width,height});
    for (const kind of ['Home','Project','Resource']) {
      await screen(kind);
      await page.locator('#view').evaluate(e=>e.scrollTop=0);
      record.screens[width+'-'+kind]=await bounds();
      if (!before && width!==740) {
        await page.mouse.move(0,0);
        await page.locator('#view').evaluate(n=>n.focus({preventScroll:true}));
        // Fit both desktop tracks in one native renderer image; keep comparison heights fixed.
        if (width===1440) {await page.setViewportSize({width,height:1400});await settle();}
        await page.screenshot({path:path.join(out,width+'-'+kind.toLowerCase()+'.png')});
        if (width===1440) await page.setViewportSize({width,height});
      }
    }
    await screen('Project');
    await page.getByRole('option').filter({hasText:'Observations.md'}).dblclick();
    await page.locator('.desk-rail').waitFor();
    await settle();
    record.desk[width]=await page.locator('.desk-rail,.rail-panels,.panes').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>{
      const r=n.getBoundingClientRect();
      return [n.className,[r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100)];
    })));
    await btn('Home').click();
    await btn('New project').waitFor();
  }
  if (!before) {
    const {exercise}=await import('./experiments.mjs');
    await exercise({page,app,btn,dlg,dir,tmp,project,resource,out,record,screen,settle,bounds,choose});
  }
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,before?'before.json':'results.json'),JSON.stringify(record,null,2)+'\n');
  console.log(before?'Recorded baseline geometry.':'Passed Phase 5.1 renderer checks.');
} finally {
  if (app) {
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await app.close().catch(()=>{});
  }
  // Only the fresh mkdtemp child, containing this run's test libraries and profile.
  await fs.rm(tmp,{recursive:true,force:true,maxRetries:6,retryDelay:200});
}
