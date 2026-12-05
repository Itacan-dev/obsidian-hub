// Run from Itacan after npm run build. All libraries and profiles are disposable.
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
import {cardChecks} from './cards.mjs';
import {dragChecks} from './drag.mjs';
import {taskChecks} from './tasks.mjs';
import {preferenceChecks} from './settings.mjs';

const out=path.dirname(fileURLToPath(import.meta.url));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-collections-'));
const library=path.join(temp,'Field station'),profile=path.join(temp,'profile');
const disk=async()=>JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));
const direct='Northern canopy observation and seasonal habitat survey',indirect='River transects';
const names=[direct,indirect,'Pond archive','Heather field','Lichen census','Woodland birds','Wetland acoustics','Soil chemistry',
  'Meadow flowers','Coastal erosion','Fallen timber','Field instruments','Quiet season'];
for(const place of ['Alder','Ash','Birch','Cedar'])for(const subject of ['quadrats','stations','measurements'])names.push(place+' '+subject);
const project=name=>'Projects/'+name;
let app;
try {
  await fs.mkdir(library);
  const lib=await storage.openLibrary(library,true),store=new work.LibraryWork(lib);
  for(const name of names)await lib.create('Projects',name,'folder');
  // Existing library with a single physical Literature folder, then a distinct Research folder.
  await fs.rename(path.join(library,'Resources/Research'),path.join(library,'Resources/Literature'));
  await fs.mkdir(path.join(library,'Resources/Research'));
  await lib.create('Resources/Literature','Original reference','note','Canonical material');
  await lib.create('Resources/Research','Other reference','note','Separate material');
  const owner=project(indirect);
  let loc=owner;
  for(const dirname of ['Field notes','Wetlands','North marsh','Winter'])loc=await lib.create(loc,dirname,'folder');
  loc=await lib.create(loc,'Readings','note','Paired observations');
  const title='Compare the winter water levels';
  const state=await store.command('task','save',{owner,location:loc,title,description:'Compare paired gauge readings against the transect reference.',
    steps:[{text:'Check the upstream gauge'},{text:'Record the tidal correction'}],due:'2026-12-04',dueTime:'15:45',importance:'Must do'});
  const id=state.tasks.find(t=>t.title===title).id;
  for(const [label,name,extra] of [
    ['Identify the willow specimen',direct,{due:'2026-12-05',importance:'Should do'}],['Map the sample sites',indirect,{due:'2026-12-06'}],
    ['Confirm field permissions','Heather field',{}],['Review the calibration log','Pond archive',{due:'2026-12-15'}],
    ['Collect next season’s samples',indirect,{start:'2027-01-03',due:'2027-01-06'}],['Archive the autumn readings',indirect,{done:true}],
    ['Review missed sampling window','Heather field',{until:'2026-12-03'}],['Draft the quiet-season index','Quiet season',{}]
  ])await store.command('task','save',{title:label,owner:project(name),...extra});
  for(let i=0;i<17;i++)await store.command('task','save',{owner:project(names[i%5]),title:['Check coordinates','Estimate coverage','File observations'][i%3]+' · '+names[i]});
  await store.command('workspace','status',{path:project('Quiet season'),status:'Future'});
  await store.command('workspace','project-order',{path:owner,status:'Active',order:[...names.map(project),'Projects/Previously unavailable']});
  await store.command('plan','add',{kind:'workspace',ref:project(direct)});
  await store.command('plan','add',{kind:'task',ref:id});
  await store.command('settings','save',{theme:'Classic Light',density:'Comfortable',textSize:'Standard',motion:'System'});
  const errors=[];
  const launch=async()=>{
    const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
    app=await _electron.launch({executablePath:createRequire(import.meta.url)('electron'),env,
      args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+profile,path.resolve('build/app')]});
    const page=await app.firstWindow();page.setDefaultTimeout(7500);page.on('pageerror',e=>errors.push(e.message));
    await page.context().setOffline(true);await page.clock.setFixedTime(new Date('2026-12-05T10:00:00+01:00'));
    await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:1440,height:1400});
    return page;
  };
  const stop=async()=>{if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close();app=null;}};
  const page=await launch(),btn=name=>page.getByRole('button',{name,exact:true});
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await btn('Choose a folder').click();await btn('Expand Workspaces').waitFor();
  const {electron,zoom,served}=await identity(page,app);
  const results={electron,zoom,served,fixture:{projects:names.length,tasks:(await disk()).tasks.length}};
  const settle=()=>page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot,.panel-motion-copy'));
  const paints=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  async function shot(name,scope=page){
    await paints();await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(n=>n.decode().catch(()=>{})));});
    await scope.screenshot({path:path.join(out,name+'.png'),animations:'allow'});
  }
  async function command(name){await btn(name).press('Enter');await settle();await paints();}
  const dlg=()=>page.locator('dialog[open]').last();
  async function setting(section,label,value){
    await btn('Settings').click();await dlg().getByRole('button',{name:section,exact:true}).click();
    const field=dlg().getByLabel(label,{exact:true}),options=await field.locator('option').allTextContents();
    if(value)await field.selectOption({label:value});
    await dlg().getByRole('button',{name:'Cancel',exact:true}).click();await paints();return options;
  }
  const ctx={page,app,btn,settle,command,paints,shot,setting,dlg,results,owner,direct,indirect,id,title,disk,library};
  await cardChecks(ctx);await dragChecks(ctx);await preferenceChecks(ctx);await taskChecks(ctx);
  const savedOrder=(await disk()).projectOrder.Active;
  await stop();
  const fresh=await launch();
  const home=fresh.getByRole('button',{name:'Home',exact:true});
  await home.click();await fresh.locator('.project-grid button[data-path]').first().waitFor();
  const reopened=await fresh.locator('.project-grid button[data-plan-tier="2"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.path));
  assert.deepEqual(reopened,savedOrder.filter(p=>reopened.includes(p)));
  assert.ok(reopened.length>12);
  await fresh.getByRole('button',{name:'Settings',exact:true}).click();
  const modal=fresh.getByRole('dialog',{name:'Settings'});
  await modal.getByRole('button',{name:'Workspaces',exact:true}).click();assert.equal(await modal.getByLabel('Project sorting').inputValue(),'Custom');
  await modal.getByRole('button',{name:'Tasks',exact:true}).click();assert.equal(await modal.getByLabel('Group tasks').inputValue(),'No grouping');
  results.restart={customOrder:reopened,projectSorting:'Custom',groupTasks:'No grouping'};
  assert.deepEqual(errors,[]);results.rendererErrors=errors;
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log('Passed Phase 6.1 release, geometry, card drag, task, preference and restart checks.');
}finally{
  if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close().catch(()=>{});}
  await fs.rm(temp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
