// Run from the ordinary Itacan checkout after npm run build.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {_electron} from 'playwright-core';
import electron from 'electron';
import storage from '../../../main/library.cjs';
import work from '../../../main/work.cjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {dragChecks} from '../implementation-6-1/drag.mjs';
import {categoryChecks} from './categories.mjs';
import {geometryChecks} from './geometry.mjs';
import {preferenceChecks} from './preferences.mjs';

const out=path.dirname(fileURLToPath(import.meta.url));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-6-1b-'));
const library=path.join(temp,'Field station'),profile=path.join(temp,'profile');
const disk=async()=>JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));
const direct='Northern canopy observation and seasonal habitat survey';
const names=[direct,'River transects','Heather field','Pond archive','Soil chemistry','Wetland acoustics'];
for(const place of ['Alder','Ash','Birch','Cedar'])for(const subject of ['quadrats','stations','measurements'])names.push(place+' '+subject);
const owner=name=>'Projects/'+name,errors=[];
let app,page;
async function close(){
  if(!app)return;
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
  await app.close();app=null;
}
async function launch(){
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+profile,path.resolve('build/app')]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date('2026-12-05T10:00:00+01:00'));
  await page.setViewportSize({width:1440,height:1400});
  await page.emulateMedia({reducedMotion:'no-preference'});
}
const btn=name=>page.getByRole('button',{name,exact:true});
const dlg=()=>page.locator('dialog[open]').last();
const settle=()=>page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot,.panel-motion-copy'));
const paints=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function command(name){await btn(name).press('Enter');await settle();await paints();}
async function shot(name,scope=page){
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));});
  await paints();await scope.screenshot({path:path.join(out,name+'.png'),animations:'allow'});
}
async function theme(name){
  await btn('Settings').click();
  await dlg().getByLabel('Theme',{exact:true}).selectOption(name);
  await dlg().getByRole('button',{name:'Save settings',exact:true}).click();
  await page.locator('dialog[open]').waitFor({state:'hidden'});await paints();
}
async function restart(){
  await close();await launch();await btn('Home').click();await btn('Expand Workspaces').waitFor();
}
try{
  await fs.mkdir(library);
  const lib=await storage.openLibrary(library,true),store=new work.LibraryWork(lib);
  // Pre-cutover directories, with an existing note and an actual folder association.
  for(const name of names)await fs.mkdir(path.join(library,owner(name)));
  await fs.mkdir(path.join(library,'Resources/Research/Papers'));
  await fs.mkdir(path.join(library,'Resources/Knowledge/Maps'));
  await fs.writeFile(path.join(library,owner('River transects'),'Observations.md'),'# Transects\n');
  await store.command('workspace','attach',{project:owner('River transects'),folder:'Resources/Knowledge/Maps'});
  const titles=['Compare the winter water levels','Check field permissions','Map the sample sites','Record the calibration','Collect next season’s samples','Catalogue historical readings'];
  for(const [i,title] of titles.entries()){
    await store.command('task','save',{title,owner:owner(names[i%3]),due:'2026-12-0'+(4+i),importance:i===0?'Must do':'Should do',
      ...(i===0?{description:'Compare paired gauge readings.',steps:[{text:'Check the upstream gauge'}]}:{}),...(i===5?{done:true}:{})});
  }
  await store.command('task','save',{title:'Survey the south pond',owner:owner('Pond archive')});
  await store.command('workspace','project-order',{path:owner(direct),status:'Active',order:[...names.map(owner),'Projects/Previously unavailable']});
  await store.command('plan','add',{kind:'workspace',ref:owner(direct)});
  await store.command('plan','add',{kind:'task',ref:(await disk()).tasks.find(t=>t.owner===owner('River transects')).id});
  await store.command('settings','save',{theme:'Classic Light',density:'Comfortable',textSize:'Standard',motion:'System'});
  await launch();
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await btn('Choose a folder').click();await btn('Expand Workspaces').waitFor();
  const {electron:version,zoom,served}=await identity(page,app);
  const results={electron:version,zoom,served};
  const ctx={get page(){return page;},get app(){return app;},btn,dlg,settle,command,paints,shot,theme,restart,results,library,disk,direct,temp};
  await dragChecks(ctx);
  await categoryChecks(ctx);
  await geometryChecks(ctx);
  await preferenceChecks(ctx);
  assert.deepEqual(errors,[]);results.rendererErrors=errors;
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log('Passed Phase 6.1b packaged renderer, storage integration, geometry, drag and restart checks.');
}catch(error){
  if(page && !page.isClosed())console.error(await page.locator('dialog[open], #message:not([hidden])').allTextContents());
  throw error;
}finally{
  await close();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
