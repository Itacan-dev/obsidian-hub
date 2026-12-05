import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,readFile,unlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {oathAllows,oathAllowsTask,oathReview} from '../contracts/oath-scope.cjs';

const start=Date.parse('2026-09-07T08:00:00Z'), minute=60000;
const iso=t=>new Date(t).toISOString();
const operation=()=>crypto.randomUUID();

async function fixture(t) {
  const root=await mkdtemp(path.join(tmpdir(),'itacan-timed-oath-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const library=await openLibrary(root,true);
  const clock={time:start,now(){return clock.time;}};
  const open=()=>new LibraryWork(library,false,{now:clock.now});
  const store=open();
  const owner=await library.create('Projects','Survey','folder');
  const other=await library.create('Projects','Archive','folder');
  const folder=await library.create('Resources/Knowledge','Archive','folder');
  const note=await library.create(owner,'Scope','note');
  await store.command('workspace','attach',{project:owner,folder});
  const task=(await store.command('task','save',{owner,title:'Observe'})).tasks[0];
  const plan=(await store.command('plan','start',{newId:operation(),operationId:operation(),note:'Morning',
    items:[{kind:'task',ref:task.id},{kind:'workspace',ref:other},{kind:'note',ref:note}]})).plan;
  const schedule=async (at,name,items=[])=>{
    const ts=iso(at);
    const id=operation();
    await store.command('plan','schedule',{operationId:operation(),newId:id,assignedAt:ts,timeZone:'UTC',
      day:ts.slice(0,10),localTime:ts.slice(11,16),note:name,items});
    return id;
  };
  const terms=(minutes,nextStart=null,entryIds=plan.entries.map(e=>e.id))=>({planId:plan.id,expectedRevision:plan.revision,
    entryIds,review:oathReview(store.latest,plan,entryIds),minutes,nextStart,operationId:operation()});
  return {root,store,open,clock,owner,other,folder,note,task,plan,schedule,terms};
}

test('Take revalidates the Plan, source, minutes and next assignment in the portable library',async t=>{
  const {store,plan,task,schedule,terms,note,root}=await fixture(t);
  const at=start+25*minute;
  await schedule(at,'Next');
  const take=extra=>store.command('oath','start',{...terms(25,iso(at)),...extra});
  for (const [invalid,expected] of [
    [{minutes:0},/1–60/],[{minutes:61},/1–60/],[{minutes:1.5},/whole minutes/],
    [{minutes:26},/beyond/],[{entryIds:[]},/eligible/],[{entryIds:['another']},/Selected items/],
    [{nextStart:null},/next scheduled Plan changed/],[{planId:'changed'},/active Plan changed/],
    [{expectedRevision:plan.revision+1},/active Plan changed/],[{startsAt:iso(at)},/immediate/]
  ]) await assert.rejects(take(invalid),expected);
  await store.command('task','complete',{id:task.id,done:true});
  await assert.rejects(take({}),/Selected items/);
  await store.command('task','complete',{id:task.id,done:false});
  const prior=terms(25,iso(at));
  await store.command('task','save',{...task,title:'New task identity'});
  await assert.rejects(store.command('oath','start',prior),/workspace access changed/);
  await unlink(path.join(root,note));
  await assert.rejects(take({}),/ENOENT|unavailable/);
  const state=await store.transaction();
  assert.equal(state.oath ?? null,null);
  assert.equal(state.plan.id,plan.id);
});

test('same Regular Oath survives restart and clock reversal, completes by time, applies per-Plan choices and records one outcome',async t=>{
  const {store,open,clock,owner,other,folder,task,plan,schedule,terms}=await fixture(t);
  const deadline=start+25*minute;
  const A=await schedule(deadline,'Continue morning');
  const B=await schedule(deadline+minute,'Afternoon note');
  const C=await schedule(deadline+2*minute,'Next task',[{kind:'workspace',ref:'Resources/Research'}]);
  const request=terms(25,iso(deadline));
  const {oath}=await store.command('oath','start',request);
  assert.deepEqual((await store.command('oath','start',request)).oath,oath);
  assert.deepEqual(oath.owners,[owner,other]);
  const bound=await store.command('task','complete',{id:task.id,done:true});
  assert.equal(bound.oath.fulfilledAt,undefined);
  assert.equal(oathAllows(bound,folder+'/Article.md'),true);
  assert.equal(oathAllows(bound,'Resources/Knowledge/Other.md'),false);
  assert.equal(oathAllowsTask(bound,{owner:'Resources/Research'}),false);
  await assert.rejects(schedule(deadline-minute,'Overlap'),/Oath/);
  await assert.rejects(store.command('oath','end',{id:oath.id,operationId:operation()}),/Break Oath/);
  clock.time+=10*minute;
  assert.deepEqual((await open().transaction()).oath,oath);
  clock.time=deadline;
  const reopened=open();
  const atDeadline=await reopened.transaction();
  assert.equal(atDeadline.oath.fulfilledAt,iso(deadline));
  assert.equal(atDeadline.plan.id,plan.id);
  const choose=(action,id,revision)=>reopened.command('oath',action,{id:oath.id,planId:id,expectedRevision:revision,operationId:operation()});
  await choose('continue',A,0);
  clock.time-=minute;
  const rollback=await open().transaction();
  assert.equal(rollback.oath.fulfilledAt,iso(deadline));
  assert.equal(rollback.scheduledPlans.find(p=>p.id===A).deferredOathId,oath.id);
  clock.time=deadline+minute;
  const updated=await choose('update',B,0);
  assert.equal(updated.oath.planId,B);
  assert.equal(updated.oath.pledgePlanId,plan.id);
  assert.deepEqual(updated.oath.pledgedEntries,oath.pledgedEntries);
  assert.deepEqual(updated.oath.focusEntries,[]);
  assert.equal(oathAllows(updated,owner),false);
  assert.equal(updated.history.find(p=>p.id===plan.id).finished,iso(clock.time));
  assert.equal(updated.history.find(p=>p.id===A).reason,'Never activated');
  clock.time+=minute;
  await choose('continue',C,0);
  await assert.rejects(choose('update',C,0),/choice has changed/);
  const end={id:oath.id,operationId:operation()};
  const ended=await reopened.command('oath','end',end);
  assert.equal(ended.plan.id,C);
  assert.equal(ended.oathHistory.length,1);
  assert.equal(ended.oathHistory[0].activeMs,25*minute);
  assert.equal(ended.oathHistory[0].endedAt,iso(clock.time));
  assert.deepEqual((await open().command('oath','end',end)).oathHistory,ended.oathHistory);
  assert.deepEqual(ended.activity,bound.activity);
});

test('fulfillment during unexpected closure uses its promised deadline even with a missing source',async t=>{
  const {store,open,clock,root,note,plan,terms}=await fixture(t);
  const {oath}=await store.command('oath','start',terms(1,null,[plan.entries.find(e=>e.ref===note).id]));
  await unlink(path.join(root,note));
  clock.time+=10*minute;
  const reopened=open();
  const {oath:restored}=await reopened.transaction();
  assert.equal(restored.id,oath.id);
  assert.equal(restored.fulfilledAt,oath.endsAt);
  assert.equal(restored.fulfillmentObservedAt,iso(clock.time));
  assert.equal(restored.focusEntries.find(e=>e.ref===note).missing,true);
  assert.deepEqual(restored.pledgedEntries,oath.pledgedEntries);
  await writeFile(path.join(root,note),'A replacement at the original path');
  const afterReplacement=await reopened.transaction();
  assert.deepEqual(afterReplacement.oath.owners,[]);
  assert.equal(oathAllows(afterReplacement,note),false);
  await assert.rejects(reopened.command('oath','break',{id:oath.id,operationId:operation()}),/fulfilled/);
  const ended=await reopened.command('oath','end',{id:oath.id,operationId:operation()});
  assert.equal(ended.oath,null);
  assert.equal(ended.oathHistory[0].activeMs,minute);
});

test('an outstanding legacy commitment keeps original terms until closure and protects its metadata',async t=>{
  const {store,open,clock,owner,task}=await fixture(t);
  const future=start+120*minute;
  const legacy={id:'legacy',mode:'regular',status:'scheduled',owner,originalOwner:owner,condition:'duration',
    day:'2026-09-07',timeZone:'UTC',startsAt:iso(future),startedAt:null,endsAt:iso(future+120*minute),
    taskIds:[task.id],selected:[{id:task.id,title:task.title}],rests:[]};
  const original=JSON.stringify({version:1,tasks:[task],inbox:[],history:[],oath:legacy});
  await writeFile(store.file,original);
  const reopened=open();
  assert.deepEqual((await reopened.transaction()).oath,legacy);
  await assert.rejects(reopened.command('oath','start',{}),/existing Oath/);
  assert.equal(await readFile(store.file,'utf8'),original);
  clock.time=future+minute;
  const missed=await open().transaction();
  assert.equal(missed.version,2);
  assert.equal(missed.oathHistory[0].status,'missed');
  assert.equal(missed.oathHistory[0].endsAt,legacy.endsAt);
});
