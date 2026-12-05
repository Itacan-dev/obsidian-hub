// Run from Itacan after npm run build. ITACAN_REVIEW_OUTPUT can select the replay evidence directory.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {_electron} from 'playwright-core';
import electron from 'electron';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {createItem} from '../../../main/files.cjs';
import {oathReview} from '../../../contracts/oath-scope.cjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {populatedCalendar,calendarChecks} from './calendar.mjs';
import {seedProgress,progressChecks} from './progress.mjs';
import {historyChecks} from './history.mjs';
import {motionChecks} from './motion.mjs';

// A replay keeps the approved Phase 6.2 captures intact, even without an explicit destination.
const out=process.env.ITACAN_REVIEW_OUTPUT ? path.resolve(process.env.ITACAN_REVIEW_OUTPUT) :
  await fs.mkdtemp(path.join(os.tmpdir(),'itacan-6-2-evidence-'));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-calendar-progress-'));
const profile=path.join(temp,'profile'),library=path.join(temp,'Field station');
const disk=async()=>JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));
const fixed=new Date(2026,11,5,10,0);
const results={},errors=[];
let app,page;
async function seed(){
  await fs.mkdir(library);
  let now=+fixed;
  const lib=await openLibrary(library,true),store=new LibraryWork(lib,false,{now:()=>now});
  const {projectCategories:[category]}=await store.command('category','save',{name:'Field studies',folders:[]});
  for(const name of ['Forest survey','Coastal survey','Wetland acoustics','Bird census'])
    await store.command('category','create-project',{name,categoryId:category.id});
  const owner='Projects/Forest survey';
  const note=await createItem(store,owner,'Field notes','note','# Field notes\n\nRecord canopy cover along the northern transect.\n');
  const state=await store.command('task','save',{owner,title:'Check the upstream gauge',due:'2026-12-05',location:note,steps:[{text:'Read the gauge'}]});
  const created=await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),
    items:[{kind:'note',ref:note}],note:'Compare the field observations with the sampling plan.'});
  const plan=created.plan,entryIds=[plan.entries[0].id];
  const {oath}=await store.command('oath','start',{planId:plan.id,expectedRevision:plan.revision,
    operationId:randomUUID(),minutes:1,nextStart:null,entryIds,review:oathReview(created,plan,entryIds)});
  await store.command('task','complete',{id:state.tasks[0].id,done:true});
  now+=60000;
  await store.command('oath','end',{id:oath.id,operationId:randomUUID()});
  await store.command('plan','finish',{planId:plan.id,expectedRevision:plan.revision,operationId:randomUUID()});
  await store.command('plan','hide',{planId:plan.id});
  for(const [name,title,day] of [['Forest survey','Compare the transect readings','2026-12-05'],['Coastal survey','Identify the shoreline samples','2026-12-06'],['Bird census','Review the winter count','2026-12-08']])
    await store.command('task','save',{owner:'Projects/'+name,title,due:day,importance:'Should do',steps:[{text:'Check the field notes'}]});
  await store.command('settings','save',{theme:'Classic Light',density:'Comfortable',textSize:'Standard',motion:'System'});
  await seedProgress(store);
}
const btn=name=>page.getByRole('button',{name,exact:true});
const dlg=()=>page.locator('dialog[open]').last();
const paints=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const settle=()=>page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot,.panel-motion-copy'));
async function command(name){await btn(name).press('Enter');await settle();await paints();}
async function shot(name,scope=page){
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));});
  await paints();await scope.screenshot({path:path.join(out,name+'.png'),animations:'allow'});
}
async function theme(name,density='Comfortable',textSize='Standard'){
  await btn('Settings').click();
  for(const [label,value] of [['Theme',name],['Density',density],['Text size',textSize]])
    await dlg().getByLabel(label,{exact:true}).selectOption(value);
  await dlg().getByRole('button',{name:'Save settings',exact:true}).click();
  await page.locator('dialog[open]').waitFor({state:'hidden'});await paints();
}
const setCalendar=async snapshot=>{await page.evaluate(value=>window.replaceReviewOccurrences(value),snapshot);await paints();};
const resetClock=async()=>{
  await page.clock.setSystemTime(fixed);
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await paints();
};
try{
  await fs.mkdir(out,{recursive:true});
  console.log('Phase 6.2 replay output',out);
  await seed();
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+profile,path.resolve('build/app')]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));await page.context().setOffline(true);
  await page.clock.install({time:fixed});
  await page.setViewportSize({width:1440,height:1400});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await btn('Choose a folder').click();await btn('Expand Progress').waitFor();
  const {electron:version,zoom,served}=await identity(page,app);
  Object.assign(results,{electron:version,zoom,served});
  const legacy=page.locator('.calendar-panel');
  assert.equal(await legacy.locator('.event-agenda-list').count(),0);
  await legacy.getByRole('button',{name:/Compare the transect readings/}).click();
  await dlg().getByRole('button',{name:'Cancel',exact:true}).click();
  await command('Expand Progress');
  const ordinaryDestinations=await page.getByRole('navigation',{name:'Expanded panels'}).getByRole('button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
  assert.deepEqual(ordinaryDestinations,['Plan','Tasks','Workspaces','Progress']);await command('Collapse Progress');
  results.compatibility={openedExistingTask:true,ordinaryDestinations};
  await page.locator('#view').evaluate(n=>n.scrollTop=0);await shot('home-ordinary');
  await theme('Classic Dark');await page.locator('#view').evaluate(n=>n.scrollTop=0);await shot('home-ordinary-dark');
  // Supply only the external-event input. The original HTML, JS, CSS, preload,
  // main process, library, Home and expansion owner are used for both runs.
  await page.addInitScript(initial=>{
    let records=initial;
    const listeners=new Set();
    window.itacanCalendar={snapshot:()=>records,subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn);}};
    window.replaceReviewOccurrences=next=>{records=next;for(const listener of listeners)listener();};
  },populatedCalendar());
  await page.reload();await btn('Expand Calendar').waitFor();await resetClock();
  assert.deepEqual((await identity(page,app)).served,served);
  const ctx={page,app,btn,dlg,shot,theme,results,paints,command,settle,setCalendar,resetClock,library,disk};
  for(const name of ['Classic Light','Classic Dark']){
    await theme(name);await page.locator('#view').evaluate(n=>n.scrollTop=0);
    await shot('home-controlled-'+(name.endsWith('Dark')?'dark':'light'));
  }
  const checks={calendar:calendarChecks,progress:progressChecks,history:historyChecks,motion:motionChecks};
  await theme('Classic Light');
  for(const name of process.argv[2]?[process.argv[2]]:Object.keys(checks)){
    await resetClock();await setCalendar(populatedCalendar());await checks[name](ctx);
  }
  assert.deepEqual(errors,[]);results.rendererErrors=errors;
  if(process.argv[2])console.log('Passed focused renderer check',process.argv[2]);
  else {
    await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
    console.log('Passed Phase 6.2 Calendar, Progress, history, Statistics and expansion release checks.');
  }
}catch(error){
  if(page && !page.isClosed())console.error('Open dialogs and notices:',await page.locator('dialog[open], #message:not([hidden])').allTextContents());
  throw error;
}finally{
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await app.close();
  }
  await fs.rm(temp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
