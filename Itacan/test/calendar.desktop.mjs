// Run from Itacan after npm run build. Only the native folder chooser is substituted.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID as uuid} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {oathReview} from '../contracts/oath-scope.cjs';
import {calendarProjection} from '../renderer/home/calendar-projection.js';

const temp=await mkdtemp(path.join(await realpath(tmpdir()),'itacan-event-bridge-'));
const first=path.join(temp,'First'),second=path.join(temp,'Second');
const date='2026-03-24';
const input={allDay:true,startDay:date,endDay:date,title:'Station visit',description:'Field notes',location:'Room 4'};
let app;
try {
  await mkdir(first);await mkdir(second);
  // A real persisted Oath will already be fulfilled on the second library's first read.
  const before=Date.now()-180000,store=new LibraryWork(await openLibrary(second,true),false,{now:()=>before});
  const owner='Resources/Research';
  const hidden=(await store.command('task','save',{owner:'Resources/Knowledge',title:'Private',due:date})).tasks[0];
  const item=(await store.command('event','create',{...input,operationId:uuid()})).events[0];
  const state=await store.command('plan','start',{newId:uuid(),operationId:uuid(),items:[{kind:'workspace',ref:owner}]});
  const entryIds=[state.plan.entries[0].id];
  const {oath}=await store.command('oath','start',{operationId:uuid(),planId:state.plan.id,expectedRevision:0,entryIds,
    review:oathReview(state,state.plan,entryIds),minutes:1,nextStart:null});

  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+path.join(temp,'profile'),path.resolve('build/app')]});
  const page=await app.firstWindow(),errors=[];
  page.setDefaultTimeout(8000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().setOffline(true);
  const choose=dir=>app.evaluate(({dialog},value)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[value]});},dir);
  const work=id=>page.evaluate(id=>window.itacan.work(id),id);
  const command=(id,action,data)=>page.evaluate(({id,action,data})=>window.itacan.event(id,action,data),
    {id,action,data:{operationId:uuid(),...data}});
  await choose(first);
  await page.getByRole('button',{name:'Choose a folder'}).click();
  await page.locator('.calendar-agenda').waitFor();
  const a=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  const {events:[created]}=await command(a,'create',input);
  const {events:[edited]}=await command(a,'edit',{...input,id:created.id,expectedRevision:0,title:'Edited'});
  assert.equal(edited.id,created.id);
  assert.equal(edited.title,'Edited');
  await assert.rejects(command(a,'delete',{id:created.id,expectedRevision:0}),/changed/);
  const file=path.join(first,'itacan-work.json'),saved=await readFile(file,'utf8');
  assert.deepEqual(JSON.parse(saved).events,[edited]);
  console.log('Passed event create, edit, persistent identity and stale deletion through the built bridge.');

  await choose(second);
  const b=await page.evaluate(async()=>(await window.itacan.chooseLibrary()).session);
  assert.notEqual(a,b);
  await assert.rejects(work(a),/library changed/);
  await assert.rejects(command(a,'create',input),/library changed/);
  const restricted=await work(b);
  assert.equal(restricted.oath.fulfilledAt,oath.endsAt);
  assert.deepEqual(restricted.events,[item]);
  assert.ok(!restricted.tasks.some(t=>t.id===hidden.id));
  const view=calendarProjection(restricted);
  assert.ok(!JSON.stringify(view).includes(hidden.id));
  for (const action of ['create','edit','delete'])
    await assert.rejects(command(b,action,{...input,id:item.id,expectedRevision:0}),/read-only/);
  assert.deepEqual((await work(b)).events,[item]);
  await page.evaluate(({b,data})=>window.itacan.oath(b,'end',data),{b,data:{id:oath.id,operationId:uuid()}});
  assert.deepEqual((await command(b,'delete',{id:item.id,expectedRevision:0})).events,[]);
  assert.equal(await readFile(file,'utf8'),saved);
  console.log('Passed session isolation, fulfilled Oath inspection, denied writes, scoped tasks and release.');

  await choose(first);
  const c=await page.evaluate(async()=>(await window.itacan.chooseLibrary()).session);
  assert.notEqual(c,a);
  assert.deepEqual((await work(c)).events,[edited]);
  await assert.rejects(command(a,'delete',{id:edited.id,expectedRevision:1}),/library changed/);
  await page.reload();await page.locator('.calendar-agenda').waitFor();
  assert.equal(await page.locator('.event-agenda').count(),1);
  assert.equal(await page.locator('.calendar-panel .panel-actions button').count(),2);
  assert.equal(await page.locator('.agenda-entry[data-kind=event] .agenda-title').innerText(),'Edited');
  assert.deepEqual(errors,[]);
  console.log('Passed library return and native Home Calendar with zero renderer errors.');
} finally {
  if (app) {
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await app.close();
  }
  await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
