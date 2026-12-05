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
import {review} from './transitions.mjs';

const out=path.dirname(fileURLToPath(import.meta.url));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-expansion-'));
const library=path.join(temp,'Field station');
let app;
try {
  await fs.mkdir(library);
  const lib=await storage.openLibrary(library,true);
  const store=new work.LibraryWork(lib),projects=[];
  for(const area of ['Canopy','Estuary','Meadow','Woodland','Highland','Pond','Coastal','Wetland']){
    for(const study of ['survey','archive','transects','observations']){
      const name=area+' '+study;
      await lib.create('Projects',name,'folder');
      projects.push('Projects/'+name);
    }
  }
  const workItems=['Compare paired readings','Calibrate the light meter','Annotate canopy photographs','Review the field notebook','Record ground cover','Check the observation dates'];
  for(let i=0;i<48;i++){
    await store.command('task','save',{owner:projects[Math.floor(i/6)],title:workItems[i%6]+' · '+projects[Math.floor(i/6)].split('/')[1],
      steps:i%6===0?[{text:'Check the transect reference'},{text:'Record the observed difference'}]:[],
      start:i===46?'2027-03-05':'',done:i===47,importance:i===0?'Must do':''});
  }
  await store.command('settings','save',{theme:'Classic Light',motion:'System'});
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:createRequire(import.meta.url)('electron'),env,
    args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(temp,'profile'),path.resolve('build/app')]});
  const page=await app.firstWindow();
  page.setDefaultTimeout(7500);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date('2026-12-05T10:00:00+01:00'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:1440,height:1400});
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await page.getByRole('button',{name:'Choose a folder',exact:true}).click();
  await page.getByRole('button',{name:'Expand Workspaces',exact:true}).waitFor();
  const {electron,zoom,served}=await identity(page,app);
  const results={electron,zoom,served,fixture:{projects:32,tasks:48},motion:{}};
  await review(page,out,results);
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log('Passed Phase 5.4 production renderer checks.');
} finally {
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(win=>win.destroy())).catch(()=>{});
    await app.close().catch(()=>{});
  }
  await fs.rm(temp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
