// Build in the ordinary checkout. --before records Phase 5.1 using the same fixture.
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

const out=path.dirname(fileURLToPath(import.meta.url));
const before=process.argv.includes('--before');
const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-panel-'));
const dir=path.join(tmp,'Field station'), project='Projects/Canopy survey';
let app;
try {
  await fs.mkdir(dir);
  const lib=await storage.openLibrary(dir,true);
  const store=new work.LibraryWork(lib);
  for(const name of ['Canopy survey','Soil archive','Map collection','Evening observations','Wetland survey','River archive'])
    await lib.create('Projects',name,'folder');
  for(const name of ['Measurements','Transects','Photos']) await lib.create(project,name,'folder');
  for(const name of ['Canopy','Ground layer']) await lib.create(project+'/Measurements',name,'note');
  for(const title of ['Calibrate the light meter','Compare paired readings','Review the north transect'])
    await store.command('task','save',{owner:project,title,due:'2026-12-04'});
  await store.command('settings','save',{theme:'Classic Light'});
  const env={...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:createRequire(import.meta.url)('electron'),env,
    args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(tmp,'profile'),path.resolve('build/app')]});
  const page=await app.firstWindow();
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date('2026-12-04T10:00:00+01:00'));
  const btn=name=>page.getByRole('button',{name,exact:true});
  await app.evaluate(({dialog},p)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[p]});},dir);
  await btn('Choose a folder').click();
  await btn('New project').waitFor();
  const {electron,zoom,served}=await identity(page,app);
  if(before){
    const saved=JSON.parse(await fs.readFile(path.join(out,'before.json'),'utf8'));
    assert.deepEqual(served,saved.served,'The retained comparison belongs to the approved Phase 5.1 build');
  }
  const record={electron,zoom,served,screens:{}};
  async function settle(){
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(image=>image.decode().catch(()=>{})));
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    });
  }
  async function screen(kind){
    if(!await page.locator('.home.dashboard').count()){
      await btn('Home').click();await btn('New project').waitFor();
    }
    if(kind!=='Home'){
      await btn(kind==='Project'?'Canopy survey':'Literature').click();
      await page.locator('.files').waitFor();
    }
    await page.locator('#view').evaluate(node=>node.scrollTop=0);
    await settle();
  }
  async function geometry(){
    return page.evaluate(()=>{
      const rect=node=>{
        const {x,y,width,height}=node.getBoundingClientRect();
        return [x,y,width,height].map(v=>Math.round(v*100)/100);
      };
      const grid=document.querySelector('.dashboard-panels');
      const panels={};
      for(const node of grid.querySelectorAll(':scope > .panel,.workspace-summary > .panel')){
        const head=node.firstElementChild, title=head.querySelector('h2').textContent;
        const body=node.querySelector('.project-grid,.calendar-agenda,.folder-browser,.task-list,.progress-years') || node.querySelector('.plan-panel > .scroll-body');
        const [x,y,w,h]=rect(node);
        panels[title==='Projects'?'Workspaces':title]={box:[x,y,w,h],header:rect(head),bodyTop:rect(body)[1]-y};
      }
      const css=getComputedStyle(grid);
      return {tracks:css.gridTemplateRows,gap:css.rowGap,panels,bar:rect(document.querySelector('#capture-bar'))};
    });
  }
  for(const [width,height] of [[1440,1400],[960,850],[560,770]]){
    await page.setViewportSize({width,height});
    for(const kind of ['Home','Project','Resource']){
      await screen(kind);
      record.screens[width+'-'+kind]=await geometry();
    }
  }
  if(!before){
    const {checks}=await import('./checks.mjs');
    await checks({page,btn,screen,settle,geometry,record,out,dir,project});
  }
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,before?'before.json':'results.json'),JSON.stringify(record,null,2)+'\n');
  console.log(before?'Recorded Phase 5.1 body positions.':'Passed Phase 5.2 renderer checks.');
} finally {
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(window=>window.destroy())).catch(()=>{});
    await app.close().catch(()=>{});
  }
  await fs.rm(tmp,{recursive:true,force:true,maxRetries:6,retryDelay:200});
}
