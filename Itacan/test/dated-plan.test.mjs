import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {moveItem} from '../main/files.cjs';
import {localInstants} from '../contracts/plan-time.cjs';
import {oathReview} from '../contracts/oath-scope.cjs';

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const day='2026-03-24';
function appointment(clock,date=day,timeZone=zone) {
  const [assignedAt]=localInstants(date,clock,timeZone);
  return {assignedAt,timeZone,day:date,localTime:clock};
}
async function fixture(t) {
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-dated-plan-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const library=await openLibrary(root,true);
  let time=Date.parse(appointment('09:00').assignedAt);
  const reopen=()=>new LibraryWork(library,undefined,{now:()=>time});
  const store=reopen();
  const send=(action,payload)=>store.command('plan',action,{operationId:randomUUID(),...payload});
  const start=(note='',items=[])=>send('start',{newId:randomUUID(),note,items});
  const schedule=(clock,note,date=day)=>send('schedule',{newId:randomUUID(),...appointment(clock,date),note});
  return {store,reopen,root,library,send,start,schedule,set(clock,date=day){time=Date.parse(appointment(clock,date).assignedAt);}};
}
const target = plan => ({planId:plan.id,expectedRevision:plan.revision || 0});

test('creation has explicit targets, empty cleanup, atomic replacement and stale guards',async t=>{
  const f=await fixture(t);
  let {plan}=await f.start();
  assert.ok(plan.provisional);
  assert.equal((await f.reopen().transaction()).plan,null);
  ({plan}=await f.start('Morning'));
  await assert.rejects(f.send('note',{note:'No target'}),/ended/);
  await assert.rejects(f.send('start',{newId:randomUUID()}),/active Plan/);
  f.set('09:01');
  await assert.rejects(f.send('replace',{...target(plan),newId:randomUUID(),note:'  '}),/note or choose/);
  assert.equal((await f.store.transaction()).plan.id,plan.id);
  const changed=await f.send('note',{...target(plan),note:'Revised'});
  await assert.rejects(f.send('replace',{...target(plan),newId:randomUUID(),note:'late'}),/changed/);
  const data={...target(changed.plan),newId:randomUUID(),note:'New',operationId:randomUUID()};
  const committed=await f.send('replace',data);
  assert.equal(committed.history[0].reason,'Replaced');
  assert.equal(committed.history[0].note,'Revised');
  const retry=await f.reopen().command('plan','replace',data);
  assert.equal(retry.revision,committed.revision);
  assert.equal(retry.plan.id,data.newId);
  assert.equal(retry.history.length,1);
  await assert.rejects(f.send('replace',{...data,note:'Different'}),/different terms/);
});

test('concurrent schedule, DST gap/fold, civil date and duplicate instants',async t=>{
  const f=await fixture(t);
  const raced=await Promise.allSettled([f.schedule('11:00','A'),f.schedule('11:00','B')]);
  assert.equal(raced.filter(x=>x.status==='fulfilled').length,1);
  const [scheduled]=(await f.store.transaction()).scheduledPlans;
  const payload={...target(scheduled),note:''};
  await assert.rejects(f.send('note',payload),/Keep scheduled content/);
  assert.equal((await f.store.transaction()).scheduledPlans[0].note,scheduled.note);
  assert.deepEqual(localInstants('2026-03-29','02:30','Europe/Stockholm'),[]);
  assert.deepEqual(localInstants('2026-10-25','02:30','Europe/Stockholm'),
    ['2026-10-25T00:30:00.000Z','2026-10-25T01:30:00.000Z']);
  const entry={timeZone:'Europe/Stockholm',day:'2026-10-25',localTime:'02:30',note:'Repeated hour'};
  for (const assignedAt of localInstants(entry.day,entry.localTime,entry.timeZone))
    await f.send('schedule',{...entry,newId:randomUUID(),assignedAt});
  await assert.rejects(f.send('schedule',{...entry,newId:randomUUID(),localTime:'05:30',assignedAt:'2026-10-25T00:30:00.000Z'}),/local starting time/);
  await assert.rejects(f.send('schedule',{newId:randomUUID(),...appointment('00:30','2026-10-25','UTC'),note:'Duplicate in another zone'}),/already has/);
  await f.send('delete',target(scheduled));
  await assert.rejects(f.send('schedule',{newId:scheduled.id,...appointment('11:00'),note:'Stale recreation'}),/identity is unavailable/);
  assert.equal((await f.store.transaction()).scheduledPlans.length,2);
});

test('travel preserves the appointment instant and the active 23/25-hour local day',async t=>{
  const original=process.env.TZ;
  // Node on Windows retains the last CRT timezone if TZ is simply deleted.
  t.after(()=>{process.env.TZ=original || zone;});
  for (const [date,hours] of [['2026-03-29',23],['2026-10-25',25]]) {
    process.env.TZ='Europe/Stockholm';
    const f=await fixture(t);
    let ms=Date.parse(localInstants(date,'00:00','Europe/Stockholm')[0]);
    const store=new LibraryWork(f.library,undefined,{now:()=>ms});
    const {plan}=await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Before travel'});
    assert.equal(Date.parse(plan.endsAt)-ms,hours*3600000);
    const next=new Date(Date.parse(date+'T12:00Z')+86400000).toISOString().slice(0,10);
    const assignment=appointment('09:00',next,'Europe/Stockholm');
    await store.command('plan','schedule',{operationId:randomUUID(),newId:randomUUID(),...assignment,note:'Appointment'});
    process.env.TZ='America/New_York';
    ms=Date.parse(plan.endsAt)-1;
    assert.equal((await store.transaction()).plan.id,plan.id);
    ms++;
    const ended=await store.transaction();
    assert.equal(ended.plan,null);
    assert.equal(ended.history[0].finished,plan.endsAt);
    ms=Date.parse(assignment.assignedAt)+3600000;
    const active=(await store.transaction()).plan;
    assert.equal(active.assignedAt,assignment.assignedAt);
    assert.equal(active.timeZone,'Europe/Stockholm');
    assert.equal(active.activationZone,'America/New_York');
    const localEnd=new Date(ms);
    localEnd.setHours(24,0,0,0);
    assert.equal(active.endsAt,localEnd.toISOString());
  }
});

test('active rescheduling retains distinct snapshots even if the later assignment is cancelled or missed',async t=>{
  const f=await fixture(t);
  const first=(await f.start('Work')).plan;
  f.set('10:00');
  let state=await f.send('reschedule',{...target(first),...appointment('14:00')});
  assert.equal(state.plan,null);
  assert.equal(state.history[0].started,first.started);
  assert.equal(state.history[0].finished,appointment('10:00').assignedAt);
  assert.ok(state.history[0].occurrenceId);
  assert.equal(state.scheduledPlans[0].started,undefined);
  await f.schedule('15:00','Later');
  f.set('16:00');
  state=await f.reopen().transaction();
  assert.equal(state.plan.note,'Later');
  assert.equal(state.plan.started,appointment('16:00').assignedAt);
  assert.equal(state.history[0].reason,'Never activated');
  assert.equal(state.history[0].id,first.id);
  assert.equal(state.history[0].started,undefined);
  assert.equal(new Set(state.history.map(p=>p.occurrenceId)).size,2);
  assert.equal(state.history[1].reason,'Rescheduled');
  f.set('16:10');
  state=await f.send('reschedule',{...target(state.plan),...appointment('18:00')});
  const last=state.scheduledPlans[0];
  state=await f.send('delete',target(last));
  assert.equal(state.history.find(p=>p.id===last.id).note,'Later');
  assert.equal(state.history.find(p=>p.id===last.id).finished,appointment('16:10').assignedAt);
});

test('midnight priority, wake across days, backward clock and a rejected stale write',async t=>{
  const f=await fixture(t);
  const old=(await f.start('Overnight')).plan;
  const tomorrow='2026-03-25', next='2026-03-26';
  await f.schedule('00:00','Midnight',tomorrow);
  await f.schedule('07:00','Morning',tomorrow);
  f.set('08:00',next);
  await assert.rejects(f.send('finish',target(old)),/ended/);
  let state=await f.reopen().transaction();
  assert.deepEqual(state.history.map(p=>p.reason),['Never activated','Day ended']);
  assert.equal(state.history[1].finished,appointment('00:00',tomorrow).assignedAt);
  assert.equal(state.plan.day,tomorrow);
  assert.equal(state.plan.activeDay,next);
  assert.equal(state.plan.endsAt,appointment('00:00','2026-03-27').assignedAt);
  const actual=state.plan.started;
  f.set('06:00',tomorrow);
  state=await f.schedule('06:30','New assignment',tomorrow);
  assert.equal(state.plan.started,actual);
  f.set('06:30',tomorrow);
  state=await f.store.transaction();
  assert.equal(state.plan.note,'New assignment');
  assert.equal(state.history[0].finished,actual);
  assert.equal(state.scheduledPlans.length,0);
});

test('old work metadata protected on marker 2, unsupported formats untouched, stale and failed writes retry',async t=>{
  const f=await fixture(t), old={version:1,tasks:[],inbox:[],history:[],plan:{id:'old',day,note:'Older Plan',entries:[]}};
  const raw=JSON.stringify(old);
  await fs.writeFile(f.store.file,raw);
  let state=await f.store.transaction();
  assert.equal(state.plan.started,undefined);
  const payload={...target(state.plan),note:'Edited',operationId:randomUUID()};
  const rename=fs.rename.bind(fs);
  let fail=true;
  const mock=t.mock.method(fs,'rename',async(a,b)=>{
    if (b===f.store.file && fail) {fail=false;throw Error('Injected replacement failure');}
    return rename(a,b);
  });
  await assert.rejects(f.send('note',payload),/replacement failure/);
  assert.equal(await fs.readFile(f.store.file,'utf8'),raw);
  mock.mock.restore();
  state=await f.send('note',payload);
  assert.equal(state.version,2);
  assert.equal(state.plan.started,undefined);
  assert.equal(await fs.readFile(path.join(f.root,'.itacan-recovery','before-work-format-2-'+createHash('sha256').update(raw).digest('hex')+'.json'),'utf8'),raw);
  assert.equal((await f.reopen().command('plan','note',payload)).revision,state.revision);
  const unknown=JSON.stringify({...state,version:99});
  await fs.writeFile(f.store.file,unknown);
  await assert.rejects(f.reopen().transaction(),/Unknown library work format/);
  await assert.rejects(f.send('note',payload),/Unknown library work format/);
  assert.equal(await fs.readFile(f.store.file,'utf8'),unknown);
});

test('a due successor stays intact after a matching buffered note and a stale late edit',async t=>{
  const f=await fixture(t),old=(await f.start('Before')).plan;
  await f.schedule('10:00','Next');
  f.set('10:00');
  const state=await f.send('note',{...target(old),note:'Final buffered note'});
  assert.equal(state.history[0].note,'Final buffered note');
  assert.equal(state.history[0].reason,'Time ran out');
  assert.equal(state.plan.note,'Next');
  await assert.rejects(f.send('note',{...target(old),note:'Too late'}),/ended/);
});

test('lost response after atomic rename and an external competing write recover without replay',async t=>{
  const f=await fixture(t);
  const create={newId:randomUUID(),operationId:randomUUID(),note:'Saved once'};
  const rename=fs.rename.bind(fs);
  let mock=t.mock.method(fs,'rename',async(a,b)=>{
    await rename(a,b);
    if (b===f.store.file) throw Error('Process interrupted after rename');
  });
  await assert.rejects(f.store.command('plan','start',create),/interrupted after rename/);
  mock.mock.restore();
  const reopened=f.reopen();
  const committed=await reopened.command('plan','start',create);
  assert.equal(committed.plan.id,create.newId);
  assert.equal(committed.lifecycleReceipts.length,1);
  const raw=await fs.readFile(f.store.file,'utf8');
  const external=JSON.parse(raw);
  external.plan.note='External edit';
  external.plan.revision++;
  external.revision++;
  const competing=JSON.stringify(external);
  const open=fs.open.bind(fs);
  let edited=false;
  mock=t.mock.method(fs,'open',async(file,...args)=>{
    if (!edited && path.basename(file).startsWith('.itacan-') && path.extname(file)==='.tmp') {
      edited=true;
      await fs.writeFile(f.store.file,competing);
    }
    return open(file,...args);
  });
  const edit={operationId:randomUUID(),...target(committed.plan),note:'Stale'};
  await assert.rejects(reopened.command('plan','note',edit),/changed on disk/);
  mock.mock.restore();
  assert.equal(await fs.readFile(f.store.file,'utf8'),competing);
  await assert.rejects(f.reopen().command('plan','note',edit),/Plan changed/);
  assert.equal((await f.store.transaction()).plan.note,'External edit');
});

test('a first journaled move upgrades marker and work bytes together across rollback and lost acknowledgement',async t=>{
  const f=await fixture(t), owner='Resources/Research';
  const note=await f.library.create(owner,'Field note','note','Original');
  const marker=JSON.stringify({format:'itacan-library',version:1});
  await fs.writeFile(path.join(f.root,'itacan-library.json'),marker);
  const library=await openLibrary(f.root);
  const raw=JSON.stringify({version:1,tasks:[],inbox:[],history:[],plan:{id:'legacy',note:'Keep',day,
    entries:[{id:'entry',kind:'note',ref:note,label:'Field note'}]}});
  await fs.writeFile(f.store.file,raw);
  const store=new LibraryWork(library,undefined,{now:()=>Date.parse(appointment('09:00').assignedAt)});
  const dest=owner+'/Renamed.md';
  const rename=fs.rename.bind(fs);
  let after=false;
  const mock=t.mock.method(fs,'rename',async(a,b)=>{
    if(b!==store.file) return rename(a,b);
    if(after) await rename(a,b);
    throw Error('Interrupted work metadata write');
  });
  await assert.rejects(moveItem(store,note,owner,'Renamed.md'),/Interrupted work metadata write/);
  assert.equal((await library.readNote(note)).text,'Original');
  assert.equal(await fs.readFile(store.file,'utf8'),raw);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(f.root,'.itacan-recovery','before-format-2.json'),'utf8')),{marker,work:raw});
  assert.equal((await store.transaction()).plan.entries[0].ref,note);
  after=true;
  const moved=await moveItem(store,note,owner,'Renamed.md');
  mock.mock.restore();
  assert.equal(moved.state.plan.entries[0].ref,dest);
  assert.equal(moved.state.revision,1);
  assert.equal((await library.readNote(dest)).text,'Original');
  await assert.rejects(library.readNote(note),{code:'ENOENT'});
  const reopened=await new LibraryWork(library,undefined,{now:store.now}).transaction();
  assert.equal(reopened.version,2);
  assert.equal(reopened.plan.started,undefined);
  assert.equal(reopened.plan.entries[0].ref,dest);
  assert.equal(reopened.activity.filter(e=>e.action==='renamed').length,1);
  assert.equal((await fs.readdir(f.root)).includes('.itacan-pending.json'),false);
});

test('a destroyed window callback cannot roll back a committed Plan',async t=>{
  const f=await fixture(t),errors=t.mock.method(console,'error',()=>{});
  const store=new LibraryWork(f.library,undefined,{now:f.store.now,onState:()=>{throw Error('window destroyed');}});
  const payload={operationId:randomUUID(),newId:randomUUID(),note:'Committed'};
  const result=await store.command('plan','start',payload);
  assert.equal(result.plan.id,payload.newId);
  assert.equal(errors.mock.callCount(),1);
  assert.equal((await f.reopen().transaction()).plan.id,payload.newId);
});

test('disappearing established metadata never resets a live Oath or creates an empty replacement',async t=>{
  const f=await fixture(t),owner='Resources/Research';
  const plan=(await f.start('Bound',[{kind:'workspace',ref:owner}])).plan;
  const entryIds=[plan.entries[0].id];
  const {oath}=await f.store.command('oath','start',{operationId:randomUUID(),...target(plan),minutes:25,
    entryIds,review:oathReview(f.store.latest,plan,entryIds),nextStart:null});
  const original=await fs.readFile(f.store.file,'utf8');
  const previouslyOpened=f.reopen();
  await previouslyOpened.transaction();
  const unavailable=path.join(f.root,'original-work');
  await fs.rename(f.store.file,unavailable);
  for (const store of [f.store,previouslyOpened]) {
    await assert.rejects(store.transaction(),/work file is missing/);
    await assert.rejects(store.command('inbox','add',{text:'Retry me'}),/work file is missing/);
    assert.equal(store.latest.oath.id,oath.id);
    assert.equal(store.latest.plan.id,plan.id);
    await assert.rejects(fs.stat(store.file),{code:'ENOENT'});
  }
  assert.equal(await fs.readFile(unavailable,'utf8'),original);
  await fs.rename(unavailable,f.store.file);
  const recovered=await f.store.command('inbox','add',{text:'Retry me'});
  assert.equal(recovered.oath.id,oath.id);
  assert.equal(recovered.plan.id,plan.id);
  assert.equal(recovered.inbox.filter(item=>item.text==='Retry me').length,1);
});

test('outstanding legacy commitments keep their terms until resolved independently per library',async t=>{
  const f=await fixture(t), owner='Resources/Research';
  const startsAt=appointment('10:00').assignedAt;
  const oath={id:'legacy',status:'scheduled',owner,originalOwner:owner,mode:'regular',day,timeZone:zone,
    taskIds:['task'],selected:[{id:'task',title:'Legacy task'}],rests:[],condition:'duration',startsAt,
    startedAt:null,endsAt:appointment('12:00').assignedAt};
  const base={version:1,tasks:[{id:'task',owner,title:'Legacy task',done:false,steps:[]}],inbox:[],history:[],
    plan:{id:'old',day,note:'Existing work',entries:[]},oath};
  await fs.writeFile(f.store.file,JSON.stringify(base));
  assert.deepEqual((await f.store.transaction()).oath,oath);
  assert.equal((await f.store.transaction()).version,1);
  assert.equal((await (await fixture(t)).store.transaction()).version,2);
  await assert.rejects(f.schedule('11:00','New'),/existing Oath/);
  await assert.rejects(f.store.command('oath','start',{owner,condition:'manual',taskIds:['task']}),/existing Oath/);
  f.set('10:00');
  assert.equal((await f.store.transaction()).oath.startedAt,startsAt);
  f.set('12:00');
  let state=await f.store.transaction();
  assert.equal(state.version,2);
  assert.equal(state.oathHistory[0].status,'fulfilled');
  assert.equal(state.oathHistory[0].endedAt,oath.endsAt);
  assert.equal(state.oathHistory[0].activeMs,2*60*60*1000);
  assert.equal(state.plan.started,undefined);
  const fixtures=[
    [{...oath,status:'active',startedAt:startsAt},false,'interrupted'],
    [{...oath,status:'rest',condition:'manual',startedAt:startsAt,restUntil:oath.endsAt,rests:[{start:startsAt}]},false,'interrupted'],
    [oath,false,'missed'],
    [{...oath,condition:'tasks',endsAt:undefined},true,'fulfilled']
  ];
  for (const [legacy,done,outcome] of fixtures) {
    await fs.writeFile(f.store.file,JSON.stringify({...base,tasks:[{...base.tasks[0],done}],oath:legacy}));
    state=await f.reopen().transaction();
    assert.equal(state.oathHistory[0].status,outcome);
    if (outcome==='interrupted') assert.equal(state.oathHistory[0].activeMs,null);
    if (outcome==='fulfilled') assert.equal(state.oathHistory[0].endedAt,startsAt);
    assert.equal((await f.reopen().transaction()).oathHistory.length,1);
  }
});

test('due choices, exact fulfillment, Oath restrictions and protected midnight persist across reopen',async t=>{
  const f=await fixture(t),tgt='Resources/Research',later='Resources/Knowledge';
  f.set('23:30');
  const p=(await f.start('Bound',[{kind:'workspace',ref:tgt}])).plan;
  const tomorrow='2026-03-25';
  const early=(await f.schedule('00:00','Review',tomorrow)).scheduledPlans[0];
  const last=(await f.send('schedule',{newId:randomUUID(),...appointment('00:15',tomorrow),note:'Second',items:[{kind:'workspace',ref:later}]})).scheduledPlans.at(-1);
  const entryIds=[p.entries[0].id];
  const {oath}=await f.store.command('oath','start',{operationId:randomUUID(),...target(p),entryIds,
    review:oathReview(f.store.latest,p,entryIds),minutes:30,nextStart:early.assignedAt});
  await assert.rejects(f.send('reschedule',{...target(p),...appointment('01:00',tomorrow)}),/Oath/);
  await assert.rejects(f.send('remove',{...target(p),id:p.entries[0].id}),/Keep at least one/);
  await assert.rejects(f.schedule('23:50','Conflicts'),/before the Oath/);
  f.set('00:00',tomorrow);
  let state=await f.reopen().transaction();
  assert.equal(state.oath.id,oath.id);
  assert.equal(state.oath.fulfilledAt,early.assignedAt);
  assert.equal(state.plan.id,p.id);
  const choose=(action,plan)=>f.store.command('oath',action,{id:oath.id,operationId:randomUUID(),...target(plan)});
  state=await choose('continue',early);
  assert.equal((await f.reopen().transaction()).scheduledPlans[0].deferredOathId,oath.id);
  f.set('00:20',tomorrow);
  state=await choose('update',last);
  assert.equal(state.oath.planId,last.id);
  assert.equal(state.oath.pledgePlanId,p.id);
  assert.deepEqual(state.oath.owners,[later]);
  assert.equal(state.history.find(item=>item.id===early.id).reason,'Never activated');
  assert.equal(state.history.find(item=>item.id===p.id).finished,appointment('00:20',tomorrow).assignedAt);
  assert.equal(state.oath.fulfilledAt,early.assignedAt);
  assert.equal(state.oath.pledgedEntries[0].ref,tgt);
  const after='2026-03-26';
  f.set('08:00',after);
  assert.equal((await f.reopen().transaction()).plan.id,last.id);
  state=await f.store.command('oath','end',{id:oath.id,operationId:randomUUID()});
  assert.equal(state.oath,null);
  assert.equal(state.plan,null);
  assert.equal(state.history[0].finished,appointment('08:00',after).assignedAt);
  assert.equal(state.oathHistory.length,1);
  assert.equal(state.oathHistory[0].activeMs,30*60*1000);
  assert.deepEqual(state.activity || [],[]);
});
