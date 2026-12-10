import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {_electron} from 'playwright-core';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {identity} from '../docs/phase-4h/implementation-review/measure.mjs';

const require=createRequire(import.meta.url);
const temporary=await mkdtemp(path.join(tmpdir(),'itacan-plan-oath-'));
const profile=path.join(temporary,'profile'),library=path.join(temporary,'Library');
const build=path.resolve('build/app');
const evidence=process.argv.includes('--evidence') && await mkdtemp(path.join(tmpdir(),'itacan-plan-oath-evidence-'));
const results={screens:[],events:[],errors:[]};
const base=+new Date(2026,11,5,10,0);
const at=minutes=>base+minutes*60000;
const disk=async()=>JSON.parse(await readFile(path.join(library,'itacan-work.json'),'utf8'));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check,label) {
  for(let i=0;i<80;i++){if(await check())return;await pause(75);}
  throw Error('Timed out waiting for '+label);
}
let app,page,child;
const btn=(name,root=page)=>root.getByRole('button',{name,exact:true});
const dlg=()=>page.locator('dialog[open]').last();
const click=(name,root=dlg())=>btn(name,root).click();
const state=()=>page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));
async function launch(now){
  const env={...process.env,ITACAN_REVIEW_NOW:String(now),ITACAN_REVIEW_APP:build};
  delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:require('electron'),env,args:['--lang=en-US','--user-data-dir='+profile,path.join(temporary,'entry.cjs')]});
  child=app.process();
  page=await app.firstWindow();page.setDefaultTimeout(6500);
  page.on('pageerror',error=>results.errors.push(error.message));
  await page.context().setOffline(true);await page.clock.setFixedTime(new Date(now));
  await page.setViewportSize({width:1260,height:950});
  await btn('Planner').waitFor();
  await app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));
}
async function interrupt(){
  const exited=once(child,'exit');
  const pid=await app.evaluate(()=>process.pid);
  process.kill(pid,'SIGKILL');await exited;app=null;
}
async function shot(name){
  if(!evidence)return;
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  await page.screenshot({path:path.join(evidence,name+'.png')});results.screens.push(name);
}
async function advance(minutes,running=false){
  await page.clock.setFixedTime(new Date(at(minutes)));
  await app.evaluate(({powerMonitor},{instant,running})=>{
    globalThis.setReviewTime(instant,running);powerMonitor.emit('resume');
  },{instant:at(minutes),running});
}
async function chooseTheme(){
  await click('Settings',page);
  for(const [field,value] of [['Theme','Classic Dark'],['Density','Compact'],['Text size','Large']])
    await dlg().getByLabel(field,{exact:true}).selectOption({label:value});
  await click('Close dialog');
}
async function closeWindow(){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());}
async function makeOath(ids,minutes){
  await click('The Oath',page);
  for(const id of ids) await dlg().locator('[data-entry="'+id+'"]').press('Space');
  await click('Custom');await dlg().getByLabel('Custom minutes').fill(String(minutes));
}
async function take(){await click('Review your Oath');await click('Take the Oath');}

try {
  if(evidence)await mkdir(evidence,{recursive:true});
  await mkdir(profile);await mkdir(library);
  const lib=await openLibrary(library,true),store=new LibraryWork(lib);
  const project=await lib.create('Projects','Fieldwork','folder');
  const shared=await lib.create('Resources/Research','Transects','folder');
  await lib.create(shared,'Readings','note','Water level observations.');
  const privateNote=await lib.create('Resources/Inspiration','Unrelated','note','Unrelated observations.');
  await store.command('workspace','attach',{project,folder:shared});
  await store.command('task','save',{owner:project,title:'Read the gauge'});
  await store.command('layout','preset',{name:'Unrelated desk',layout:{active:0,panes:[{tabs:[privateNote],file:privateNote,edit:false}]}});
  await writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:library}));
  // Only the disposable test entry substitutes the clock. Load the production main and renderer verbatim.
  await writeFile(path.join(temporary,'entry.cjs'),`const {app}=require('electron');
globalThis.reviewTime=Number(process.env.ITACAN_REVIEW_NOW);
const RealDate=Date;let elapsedFrom=null;
globalThis.setReviewTime=(at,running)=>{globalThis.reviewTime=at;elapsedFrom=running?RealDate.now():null;};
const now=()=>globalThis.reviewTime+(elapsedFrom===null?0:RealDate.now()-elapsedFrom);
globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[now()]));}
  static now(){return now();}
};
app.setAppPath(process.env.ITACAN_REVIEW_APP);require(process.env.ITACAN_REVIEW_APP+'/main/app.cjs');`);
  await launch(base);
  const {electron,zoom,served}=await identity(page,app);
  Object.assign(results,{electron,zoom,served});
  await click('Planner',page);await click('New Plan');
  await dlg().getByLabel('Plan note').fill('Morning field observations');
  await until(async()=>(await disk()).plan?.note==='Morning field observations','active note save');
  await click('Add to Plan');
  await btn('Read the gauge',dlg()).press('Space');await click('Workspaces');
  await click('Knowledge');await click('Files');
  await dlg().getByLabel('Workspace',{exact:true}).selectOption('Resources/Research');await click('Transects');
  await click('Readings.md');await shot('picker-light');
  await click('Add selected (3)');
  await until(async()=>(await disk()).plan?.entries.length===3,'picker write');
  const plan=(await disk()).plan;
  assert.equal(plan.entries.length,3);assert.equal((await disk()).tasks[0].done,false);
  for(const [minute,note] of [[1,'Review the field readings'],[2,'Write up findings']]){
    await click('New Plan');
    // The local card is the only one with a Schedule command.
    const card=dlg().locator('article.plan-card').filter({has:page.getByRole('button',{name:'Schedule',exact:true})});
    await card.getByLabel('Plan note').fill(note);
    await card.getByLabel('Starting time',{exact:true}).fill('10:0'+minute);
    await click('Schedule',card);
    await until(async()=>(await disk()).scheduledPlans?.length===minute,'scheduled card');
  }
  await dlg().locator('.planner-body').evaluate(el=>el.scrollTop=0);await shot('planner-light');
  const openCount=await dlg().locator('.plan-card-toggle[aria-expanded=true]').count();assert.ok(openCount>=2);
  const activeId=plan.id;
  await click('New Plan');await dlg().locator('article.plan-card').filter({has:page.getByRole('button',{name:'Start now',exact:true})}).getByLabel('Plan note').fill('Uncommitted replacement');
  await click('Start now');await click('Cancel');
  assert.equal((await disk()).plan.id,activeId);
  await click('Next day');await click('Previous day');
  assert.equal(await dlg().locator('article.plan-card').filter({has:page.getByRole('button',{name:'Start now',exact:true})}).getByLabel('Plan note').inputValue(),'Uncommitted replacement');
  await click('Cancel',dlg().locator('article.plan-card').filter({has:page.getByRole('button',{name:'Start now',exact:true})}));
  await dlg().press('Escape');await chooseTheme();
  await page.setViewportSize({width:710,height:565});await click('Planner',page);
  await dlg().locator('.plan-card-toggle[aria-expanded=false]').first().press('Enter');await shot('planner-constrained-dark');
  const bounds=await dlg().evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,height:el.clientHeight,
    footerBottom:el.querySelector('footer').getBoundingClientRect().bottom,viewport:innerHeight}));
  assert.ok(bounds.scrollWidth<=bounds.width+1 && bounds.footerBottom<=bounds.viewport);results.plannerGeometry=bounds;
  await dlg().press('Escape');await page.setViewportSize({width:1190,height:880});
  await page.getByRole('combobox',{name:'Search Itacan'}).fill('Unrelated');
  await page.getByRole('option',{name:/Unrelated.md/}).first().click();
  await page.locator('.desk').waitFor();
  const selected=plan.entries.filter(e=>['task','workspace'].includes(e.kind)).map(e=>e.id);
  await makeOath(selected,2);assert.ok(await btn('Review your Oath',dlg()).isDisabled());
  await dlg().getByLabel('Custom minutes').fill('1');await shot('oath-make-dark');
  await click('Review your Oath');await shot('oath-review-dark');await click('Take the Oath');
  await until(async()=>!!(await disk()).oath,'Take');
  await page.locator('.desk').waitFor({state:'detached'});
  let bound=await disk();const id=bound.oath.id;assert.equal(bound.oath.endsAt,bound.scheduledPlans[0].assignedAt);
  assert.equal(bound.tasks[0].done,false);
  const check=page.getByRole('checkbox',{name:/Complete Read the gauge/i});await check.first().check();
  await until(async()=>(await disk()).tasks[0].done,'normal Task completion');assert.equal((await disk()).oath.fulfilledAt,undefined);
  const checks=await page.evaluate(async({shared,privateNote})=>{
    const api=window.itacan,session=(await api.home()).library.session;
    const refused=async fn=>{try{await fn();return false;}catch{return true;}};
    return {shared:(await api.readNote(session,shared+'/Readings.md')).text,secondScope:!!await api.entries(session,'Resources/Knowledge'),
      outside:await refused(()=>api.readNote(session,privateNote)),preset:await refused(()=>api.resolveLayout(session,{active:0,panes:[{file:privateNote,tabs:[privateNote]}]})),
      search:(await api.search(session,{query:'Unrelated',phase:'names',token:'restricted'})).length};
  },{shared,privateNote});
  assert.ok(checks.shared && checks.secondScope && checks.outside && checks.preset && checks.search===0);results.permissions=checks;
  const workFile=path.join(library,'itacan-work.json');
  const originalWork=await readFile(workFile);
  try {
    await writeFile(workFile,'{"version":2,"tasks":BROKEN');
    const retained=await page.evaluate(async({shared,privateNote})=>{
      const api=window.itacan,session=(await api.home()).library.session;
      const denied=async action=>{try{await action();return false;}catch{return true;}};
      return {unreadable:await denied(()=>api.work(session)),related:(await api.readNote(session,shared+'/Readings.md')).text,
        denied:await denied(()=>api.readNote(session,privateNote))};
    },{shared,privateNote});
    assert.ok(retained.unreadable && retained.related && retained.denied);
  } finally { await writeFile(workFile,originalWork); }
  assert.equal((await state()).oath.id,id);
  results.events.push('An unreadable work file during use retained the last known Oath access rules');
  await app.evaluate(({app})=>app.quit());await btn('Keep Oath',dlg()).waitFor();assert.ok(await btn('Keep Oath',dlg()).evaluate(el=>el===document.activeElement));
  await shot('keep-or-break');await click('Keep Oath');assert.equal((await disk()).oath.id,id);
  await interrupt();await launch(at(0.5));assert.equal((await state()).oath.id,id);
  assert.ok(await btn('The Oath · 1m').isVisible());results.events.push('Unexpected interruption before deadline retained Oath and permissions');
  await interrupt();await launch(at(1.25));bound=await state();
  assert.equal(bound.oath.fulfilledAt,new Date(at(1)).toISOString());assert.equal(bound.plan.id,activeId);
  assert.equal(bound.oath.fulfillmentObservedAt,new Date(at(1.25)).toISOString());
  await btn('The Oath · Fulfilled').waitFor();await shot('fulfilled-handoff');
  await click('Continue current Plan',page);await until(async()=>(await disk()).scheduledPlans[0].deferredOathId===id,'continued Plan');
  await interrupt();await launch(at(2));await click('Update Plan',page);
  await until(async()=>(await disk()).plan.note==='Write up findings','chosen successor');
  const updated=await disk();assert.equal(updated.oath.id,id);assert.deepEqual(updated.oath.pledgedEntries,bound.oath.pledgedEntries);
  assert.equal(updated.oath.fulfilledAt,bound.oath.endsAt);assert.equal(updated.oath.owners.length,0);
  results.recovery={oathId:id,started:bound.oath.startedAt,deadline:bound.oath.endsAt,fulfilled:updated.oath.fulfilledAt,observed:updated.oath.fulfillmentObservedAt,
    pledgedPlan:updated.oath.pledgePlanId,currentPlan:updated.oath.planId,originalItems:updated.oath.pledgedEntries.map(e=>e.label),
    currentScopes:updated.oath.owners,history:updated.history.map(p=>({reason:p.reason,assigned:p.assignedAt,actual:p.started??null,ended:p.finished,recorded:p.recordedAt}))};
  results.events.push('Recovered fifteen seconds after deadline with original fulfillment instant, retained Continue across restart, updated to note-only successor');
  await click('The Oath · Fulfilled',page);await click('End Oath');await click('Done');
  const ended=await disk();assert.equal(ended.oathHistory[0].activeMs,60000);
  assert.equal(ended.history.filter(p=>p.reason==='Never activated').length,1);
  await click('Settings',page);await click('History');await click('Oaths');await dlg().locator('.history-records summary').first().click();await shot('oath-history');
  await click('Close dialog');
  // A second enrollment exercises deliberate window close all the way to process exit.
  await click('Planner',page);
  const activeCard=dlg().locator('article.plan-card').filter({hasText:'Active Plan'});
  if(await activeCard.locator('.plan-card-toggle').getAttribute('aria-expanded')==='false')await activeCard.locator('.plan-card-toggle').click();
  await click('Add to Plan');await click('Workspaces');await click('Fieldwork');await click('Add selected (1)');
  await until(async()=>(await disk()).plan.entries.length===1,'new item saved');
  const rescheduled=(await disk()).plan.id;
  await activeCard.getByRole('button',{name:/^Change starting time,/}).click();
  await activeCard.getByLabel('Starting time',{exact:true}).fill('10:03');await click('Save starting time',activeCard);await click('Reschedule');
  await until(async()=>(await disk()).plan===null,'empty active slot');
  await click('Previous day');assert.ok(await btn('New Plan',dlg()).isDisabled());
  await click('Next day');await click('Next day');await click('New Plan');
  const tomorrow=dlg().locator('article.plan-card').filter({has:page.getByRole('button',{name:'Schedule',exact:true})});
  assert.equal(await tomorrow.getByLabel('Starting date').inputValue(),'2026-12-06');await click('Cancel',tomorrow);
  await dlg().press('Escape');
  await advance(2.99,true);
  await until(async()=>(await disk()).plan?.id===rescheduled,'main-process automatic activation');
  assert.ok((await disk()).history.some(p=>p.id===rescheduled && p.reason==='Rescheduled' && p.occurrenceId));
  results.events.push('Edited active start in Planner, retained prior interval, observed automatic timed activation of the same ID');
  await advance(3.1);
  const last=(await disk()).plan;await makeOath([last.entries[0].id],1);await take();
  await until(async()=>!!(await disk()).oath,'second Take');
  await page.locator('dialog[open]').waitFor({state:'hidden'});await btn('The Oath · 1m').waitFor();
  await page.locator('.collection-card[data-path="Projects/Fieldwork"]').click();
  await btn('Expand Workspaces').waitFor({state:'detached'});
  await rename(path.join(library,project),path.join(library,'Projects','External rename'));
  await app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));
  await btn('Planner').waitFor();await until(async()=>(await disk()).oath.owners.length===0,'missing source released its scope');
  results.events.push('An observed missing sole source returned its mounted workspace to Home with safe exit available');
  const exit=once(child,'exit');
  await closeWindow();
  await app.evaluate(()=>{
    const fs=process.getBuiltinModule('fs/promises'),rename=fs.rename;
    fs.rename=async(oldPath,newPath)=>{
      if(newPath.endsWith('itacan-work.json')){fs.rename=rename;throw Error('Simulated unavailable work-file destination');}
      return rename(oldPath,newPath);
    };
  });
  await click('Break Oath');await dlg().getByText(/Simulated unavailable work-file destination/).waitFor();
  assert.ok((await disk()).oath);await click('Break Oath');await until(async()=>(await disk()).oathHistory[0].status==='broken','durable Break');
  const prompt=btn('Close without reporting',dlg());
  await Promise.race([exit,prompt.waitFor({timeout:5000}).then(()=>prompt.click()).catch(()=>{})]);
  await Promise.race([exit,pause(8000)]);assert.ok(child.exitCode!==null || child.signalCode);app=null;
  results.events.push('Confirmed Break persisted before requested exit');
  assert.deepEqual(results.errors,[]);
  if(evidence)await writeFile(path.join(evidence,'results.json'),JSON.stringify(results,null,2)+'\n');
  if(evidence)console.log('Replay evidence',evidence);
  console.log(JSON.stringify(results));
}catch(error){
  console.error(error.message);
  if(page && !page.isClosed()) console.error((await page.locator('dialog[open],#message').allTextContents()).join(' ').slice(-1200));
  throw error;
}finally{
  if(app && child.exitCode===null && !child.signalCode)await interrupt().catch(()=>{});
  await rm(temporary,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
