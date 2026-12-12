import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID as uuid} from 'node:crypto';
import {openLibrary} from '../main/library.cjs';
import {moveItem} from '../main/files.cjs';
import {LibraryWork} from '../main/work.cjs';
import {oathReview} from '../contracts/oath-scope.cjs';
import {localInstants} from '../contracts/plan-time.cjs';
import {eventRangeInput} from '../contracts/calendar-time.cjs';
import {calendarProjection} from '../renderer/home/calendar-projection.js';
import {workOperations} from '../renderer/work-operations.js';

const zone='Europe/Stockholm',day='2026-03-24',owner='Resources/Research';
const originalZone=process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone;
test.beforeEach(()=>{process.env.TZ=zone;});
test.after(()=>{process.env.TZ=originalZone;});

const point=(time,date=day)=>({day:date,time});
const timed=(start='11:00',end='12:00',date=day)=>({title:'Visit',allDay:false,start:point(start,date),end:point(end,date)});
const whole=(startDay=day,endDay=startDay)=>({title:'Trip',allDay:true,startDay,endDay});
const target=event=>({id:event.id,expectedRevision:event.revision});
const planTarget=p=>({planId:p.id,expectedRevision:p.revision});
const when=(localTime,date=day,timeZone=zone)=>({day:date,localTime,timeZone,assignedAt:localInstants(date,localTime,timeZone)[0]});
const taskRef=t=>({kind:'task',ref:t.id});
const flat=view=>view.days.flatMap(([,rows])=>rows);
async function fixture(t) {
  const root=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-calendar-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const library=await openLibrary(root,true);
  let clock=Date.parse(when('09:00').assignedAt);
  const reopen=()=>new LibraryWork(library,false,{now:()=>clock});
  const store=reopen(),read=()=>fs.readFile(store.file,'utf8');
  const ops=workOperations((group,action,data)=>store.command(group,action,data),()=>store.latest);
  const event=(action,data)=>store.command('event',action,{operationId:uuid(),...data});
  const plan=(action,data)=>store.command('plan',action,{operationId:uuid(),...data});
  const oath=(action,data)=>store.command('oath',action,{operationId:uuid(),...data});
  const start=(note,items=[])=>plan('start',{newId:uuid(),note,items});
  const schedule=(time,note,items=[],date=day)=>plan('schedule',{newId:uuid(),...when(time,date),note,items});
  const task=async data=>(await ops.tasks.save({owner,title:'Deadline',...data})).tasks.at(-1);
  const view=()=>ops.calendar.project(new Date(clock));
  const rows=kind=>flat(view()).filter(r=>!kind || r.kind===kind);
  const set=(time,date=day)=>{clock=Date.parse(when(time,date).assignedAt);};
  return {library,store,read,ops,event,plan,oath,start,schedule,task,reopen,view,rows,set};
}

test('event commands retain identity across restart, edit and kind changes without copying work or creating evidence',async t=>{
  const f=await fixture(t),{events}=f.ops;
  const input={...timed(),title:'  Visit  ',location:'Room 4',description:'First line\nSecond line',operationId:uuid()};
  await events.create(input);
  const first=events.list()[0];
  assert.equal(first.title,'Visit');
  assert.equal(first.timeZone,zone);
  assert.equal(first.start,'2026-03-24T10:00:00.000Z');
  assert.equal(first.description,input.description);
  assert.equal(first.location,input.location);
  await events.create({...input,operationId:uuid()});
  assert.notEqual(events.list()[1].id,first.id);
  const update={...target(first),operationId:uuid(),...whole('2024-02-29')};
  await events.edit(update);
  const edited=events.find(first.id);
  assert.deepEqual(edited,{id:first.id,revision:1,title:'Trip',allDay:true,start:'2024-02-29',end:'2024-03-01'});
  assert.equal(f.rows('event')[0].elapsed,true);
  const restarted=await f.reopen().transaction();
  assert.deepEqual(restarted.events,events.list());
  await assert.rejects(f.event('edit',{...target(first),...timed()}),/changed/);
  await assert.rejects(f.event('delete',target(first)),/changed/);
  await events.remove({...target(edited),operationId:uuid()});
  assert.equal(events.find(first.id),undefined);
  await assert.rejects(f.event('edit',{...target(edited),...timed()}),/deleted/);
  const disk=JSON.parse(await f.read());
  assert.equal(disk.events.length,1);
  for (const key of ['tasks','history','scheduledPlans','activity','reports','oathHistory']) assert.deepEqual(disk[key] || [],[]);
  assert.ok(!disk.plan && !disk.oath);
  assert.deepEqual(disk.events,events.list());
});

test('Location is plain text even when it matches a managed path, and elapsed time never writes activity',async t=>{
  const f=await fixture(t);
  const location=await f.library.create(owner,'Meeting room','note');
  const {events:[saved]}=await f.event('create',{...timed(),location});
  await moveItem(f.store,location,owner,'New room.md',false);
  assert.deepEqual(f.ops.events.list(),[saved]);
  const before=await f.read();
  f.set('12:00');
  assert.equal(f.rows('event')[0].elapsed,true);
  await f.store.transaction();
  assert.equal(await f.read(),before);
});

test('rejects invalid event inputs, DST gaps, unresolved folds and nonpositive absolute intervals',async t=>{
  const f=await fixture(t);
  for (const data of [{...whole(),title:'  '},whole('2026-02-29'),whole(day,'2026-03-23'),
    timed('12:00','12:00'),timed('12:01','12:00'),timed('','12:00'),timed('23:59','24:00'),
    timed('02:30','04:00','2026-03-29'),timed('01:30','02:15','2026-03-29'),
    {...timed(),timeZone:'America/New_York'},{...whole(),location:{path:owner}}])
    await assert.rejects(f.event('create',data),/event|text/);
  const fold=timed('02:30','02:30','2026-10-25');
  const [early,late]=localInstants(fold.start.day,'02:30',zone);
  await assert.rejects(f.event('create',fold),/offset/);
  fold.start.instant=early;
  await assert.rejects(f.event('create',fold),/offset/);
  fold.end.instant=late;
  const {events:[saved]}=await f.event('create',fold);
  assert.equal(Date.parse(saved.end)-Date.parse(saved.start),3600000);
  assert.deepEqual(eventRangeInput(saved),{allDay:false,timeZone:zone,start:fold.start,end:fold.end});
  await assert.rejects(f.event('create',{...fold,start:fold.end,end:fold.start}),/after/);
  await assert.rejects(f.event('create',{...fold,end:{...fold.end,instant:'2026-10-25T02:30:00Z'}}),/offset/);
});

test('civil ranges preserve inclusive dates, leap day and year crossings, even after travel',async t=>{
  const f=await fixture(t);
  for (const [first,last,exclusive] of [['2028-02-28','2028-03-01','2028-03-02'],['2026-12-31','2027-01-01','2027-01-02'],
    ['2026-03-29','2026-03-29','2026-03-30'],['2026-10-25','2026-10-25','2026-10-26']]) {
    const data=whole(first,last);
    const saved=(await f.event('create',data)).events.at(-1);
    assert.deepEqual(eventRangeInput(saved),{allDay:true,startDay:first,endDay:last});
    assert.equal(saved.end,exclusive);
  }
  const dates=f.rows().map(r=>r.day);
  assert.deepEqual(dates,['2026-03-29','2026-10-25','2026-12-31','2027-01-01','2028-02-28','2028-02-29','2028-03-01']);
  f.set('12:00','2026-03-29');
  assert.equal(f.rows()[0].elapsed,false);
  assert.equal(f.rows()[0].upcoming,false);
  assert.equal(f.view().nextChange,Date.parse('2026-03-29T22:00:00Z'));
  process.env.TZ='America/Los_Angeles';
  assert.deepEqual(f.rows().map(r=>r.day),dates);
});

test('timed spans count actual occupied days, expose real starts and exclude the midnight endpoint',async t=>{
  const f=await fixture(t);
  for (const [date,end,hours] of [['2026-03-28','2026-03-31',48],['2026-10-24','2026-10-27',50]]) {
    const data={...timed('23:00','23:30',date),end:point('00:00',end)};
    const {events:[event]}=await f.event('create',data);
    assert.equal((Date.parse(event.end)-Date.parse(event.start))/3600000,hours);
    const rows=f.rows();
    assert.deepEqual(rows.map(r=>r.continuation),[false,true,true]);
    assert.deepEqual(rows.map(r=>r.time),['23:00',undefined,undefined]);
    assert.ok(rows.every(r=>r.id===event.id && r.day<end));
    assert.equal(new Set(rows.map(r=>r.key)).size,3);
    f.set('00:00',end);
    assert.ok(f.rows().every(r=>r.elapsed));
    await f.event('delete',target(event));
    assert.equal(f.rows().length,0);
  }
});

test('a timed interval skips a missing device date while a civil range retains it',async t=>{
  const f=await fixture(t);
  const first='2011-12-29',missing='2011-12-30',last='2011-12-31';
  process.env.TZ='Pacific/Apia';
  const saved=(await f.event('create',{...timed(),start:point('23:30',first),end:point('01:00',last)})).events[0];
  assert.deepEqual(f.rows().map(r=>r.day),[first,last]);
  assert.equal(Date.parse(saved.end)-Date.parse(saved.start),90*60000);
  await f.event('edit',{...target(saved),...whole(first,last)});
  assert.deepEqual(f.rows().map(r=>r.day),[first,missing,last]);
  assert.ok(f.rows().every(r=>r.id===saved.id && !r.time));
});

test('failure before replacement, lost acknowledgement, duplicate submission and stale retries',async t=>{
  const f=await fixture(t),input={...whole(),operationId:uuid()};
  await f.event('create',timed());
  const before=await f.read(),rename=fs.rename.bind(fs);
  const fail=after=>t.mock.method(fs,'rename',async(a,b)=>{
    if (b!==f.store.file) return rename(a,b);
    if (after) await rename(a,b);
    throw Error('Simulated disk failure');
  });
  let fault=fail(false);
  await assert.rejects(f.event('create',input),/disk failure/);
  fault.mock.restore();
  assert.equal(await f.read(),before);
  fault=fail(true);
  await assert.rejects(f.event('create',input),/disk failure/);
  fault.mock.restore();
  const recovered=await f.reopen().command('event','create',input);
  assert.equal(recovered.events.length,2);
  const event=recovered.events[1];
  const edit={...target(event),...timed(),operationId:uuid()};
  await Promise.all([f.event('edit',edit),f.event('edit',edit)]);
  assert.equal(f.ops.events.find(event.id).revision,1);
  await assert.rejects(f.event('edit',{...edit,title:'Changed'}),/different terms/);
  const remove={...target(f.ops.events.find(event.id)),operationId:uuid()};
  await f.event('delete',remove);
  const retry=await f.reopen().command('event','delete',remove);
  assert.equal(retry.events.length,1);
  assert.equal((await f.reopen().command('event','create',input)).events.length,1);
});

test('absent events need no migration and invalid or duplicate records are protected on read',async t=>{
  const f=await fixture(t);
  await f.task({});
  const saved=JSON.parse(await f.read());
  delete saved.events;
  const raw=JSON.stringify(saved);
  await fs.writeFile(f.store.file,raw);
  assert.deepEqual((await f.reopen().transaction()).events,[]);
  assert.equal(await f.read(),raw);
  const {events:[one]}=await f.event('create',timed());
  for (const events of [null,[one,one],[{...one,timeZone:'Unknown/Country'}],[{...one,end:one.start}],[{...one,title:''}]]) {
    const bad=JSON.stringify({...saved,events});
    await fs.writeFile(f.store.file,bad);
    await assert.rejects(f.reopen().transaction(),/event/);
    assert.equal(await f.read(),bad);
  }
});

test('deadlines ignore Start and workspace status, keep their day and revision, and follow live edits',async t=>{
  const f=await fixture(t),{tasks}=f.ops;
  const project=await f.library.create('Projects','Field','folder');
  await f.task({owner:project,start:day});
  const tomorrow='2026-03-25';
  const dateOnly=await f.task({owner:project,title:'Field visit',start:tomorrow,due:tomorrow});
  const timed=await f.task({owner:project,due:day,dueTime:'10:00'});
  for (const status of ['Active','Future','Shelved']) {
    await f.store.command('workspace','status',{path:project,status});
    assert.deepEqual(f.rows().map(r=>r.id),[timed.id,dateOnly.id]);
  }
  const at=Date.parse(when('10:00').assignedAt);
  assert.equal(f.view().nextChange,at+1);
  assert.equal(flat(calendarProjection(f.store.latest,new Date(at)))[0].overdue,false);
  assert.equal(flat(calendarProjection(f.store.latest,new Date(at+1)))[0].overdue,true);
  f.set('23:59',tomorrow);
  assert.deepEqual(f.rows().map(r=>[r.overdue,r.day,r.time]),[[true,day,'10:00'],[false,tomorrow,undefined]]);
  f.set('00:00','2026-03-26');
  assert.equal(f.rows()[1].overdue,true);
  await tasks.setCompleted({id:dateOnly.id,done:true,expected:dateOnly});
  assert.equal(f.rows().length,1);
  const completed=tasks.find(dateOnly.id);
  await tasks.save({...completed,due:'2026-03-27',expected:completed});
  await tasks.setCompleted({id:dateOnly.id,done:false,expected:tasks.find(dateOnly.id)});
  assert.equal(f.rows()[1].day,'2026-03-27');
  await tasks.save({...timed,due:'',dueTime:'',expected:timed});
  await tasks.remove({id:dateOnly.id,expected:tasks.find(dateOnly.id)});
  assert.deepEqual(f.view().days,[['2026-03-26',[]]]);
});

test('one chronology keeps equal instants distinct, sorts ties, and places date-only rows and continuations last',async t=>{
  const f=await fixture(t);
  const same={...timed(),title:'Same'};
  await f.event('create',same);
  await f.event('create',same);
  await f.event('create',{...timed(),title:'Alpha'});
  await f.task({title:'Same',due:day,dueTime:'11:00'});
  await f.task({title:'Untimed',due:day});
  await f.schedule('11:00','   \n Same  \nDetail');
  await f.event('create',{...whole(),title:'All day'});
  await f.event('create',{...timed(),title:'Night',start:point('23:45','2026-03-23'),end:point('10:00')});
  await f.task({title:'Earlier',due:day,dueTime:'09:45'});
  const view=f.view(),rows=view.days[1][1];
  assert.deepEqual(rows.map(r=>r.title),['Earlier','Alpha','Same','Same','Same','Same','All day','Night','Untimed']);
  assert.deepEqual(rows.slice(2,6).map(r=>r.kind),['event','event','plan','task']);
  assert.ok(rows[2].key<rows[3].key);
  assert.equal(rows[7].continuation,true);
  assert.equal(rows[7].upcoming,false);
  assert.equal(new Set(flat(view).map(r=>r.key)).size,flat(view).length);
  assert.equal(view.nextChange,Date.parse(when('09:45').assignedAt)+1);
  assert.deepEqual(f.view(),view);
  f.set('10:00');
  assert.equal(f.rows().find(r=>r.title==='Night').elapsed,true);
  assert.equal(f.rows().filter(r=>r.title==='Night' && r.upcoming).length,0);
  assert.equal(f.view().nextChange,Date.parse(when('11:00').assignedAt));
  f.set('11:00');
  assert.ok(f.rows('event').every(r=>!r.upcoming));
  const disk=JSON.parse(await f.read());
  assert.equal(disk.events.length,5);
  assert.equal(disk.tasks.length,3);
  assert.equal(disk.scheduledPlans.length,1);
  assert.equal(disk.events.some(e=>'kind' in e || 'taskId' in e || 'planId' in e),false);
  assert.equal(disk.activity,undefined);
});

test('travel changes timed and Plan chronology while task dates stay civil and event edits keep their entry zone',async t=>{
  const f=await fixture(t);
  const next='2026-03-25';
  const {events:[saved]}=await f.event('create',timed('00:15','01:45',next));
  await f.task({due:next,dueTime:'00:15'});
  await f.schedule('00:15','Trip',[],next);
  assert.deepEqual(f.rows().map(r=>r.day),[next,next,next]);
  process.env.TZ='America/New_York';
  assert.deepEqual(f.rows().map(r=>[r.kind,r.day,r.time]),[['plan',day,'19:15'],['event',day,'19:15'],['task',next,'00:15']]);
  const {events:[edited]}=await f.event('edit',{...target(saved),title:'Renamed',...eventRangeInput(saved)});
  assert.equal(edited.timeZone,zone);
  assert.equal(edited.start,saved.start);
  assert.equal(edited.end,saved.end);
});

test('immediate Plans, active correction, reschedule, cancellation, replacement, deletion and finish retain the right occurrences',async t=>{
  const f=await fixture(t);
  const blank=(await f.start('')).plan;
  assert.deepEqual(f.rows(),[]);
  await f.plan('abandon',planTarget(blank));
  const a=(await f.start(' First note\nDetails')).plan;
  const first=f.rows()[0];
  assert.equal(first.status,'active');
  assert.equal(first.time,'09:00');
  const corrected=(await f.plan('reschedule',{...planTarget(a),...when('08:15')})).plan;
  assert.equal(corrected.started,a.started);
  assert.equal(f.rows()[0].time,'08:15');
  assert.equal(f.rows()[0].key,first.key);
  f.set('10:00');
  const rescheduled=await f.plan('reschedule',{...planTarget(corrected),...when('14:00')});
  const b=rescheduled.scheduledPlans[0];
  await f.plan('note',{...planTarget(b),note:'Changed later'});
  const [history,live]=f.rows();
  assert.equal(history.occurrenceId,rescheduled.history[0].occurrenceId);
  assert.equal(history.reason,'Rescheduled');
  assert.equal(history.title,'First note');
  assert.equal(live.id,history.id);
  assert.equal(live.title,'Changed later');
  assert.equal(live.time,'14:00');
  assert.notEqual(live.key,history.key);
  await f.plan('delete',planTarget(f.store.latest.scheduledPlans[0]));
  assert.deepEqual(f.rows(),[history]);
  const active=(await f.start('Temporary')).plan;
  await f.plan('delete',planTarget(active));
  assert.deepEqual(f.rows(),[history]);
  const old=(await f.start('Old')).plan;
  f.set('10:30');
  const replacement=(await f.plan('replace',{...planTarget(old),newId:uuid(),note:'New'})).plan;
  await f.plan('finish',planTarget(replacement));
  assert.deepEqual(f.rows().map(r=>r.reason),['Rescheduled','Replaced','Finished']);
  assert.ok(f.rows().every(r=>r.status==='historical' && !r.upcoming && !('end' in r)));
});

test('ordinary activation, late wake and midnight retain assigned points including Never activated',async t=>{
  const f=await fixture(t);
  await f.schedule('10:00','First');
  const key=f.rows()[0].key;
  f.set('10:00');
  await f.store.transaction();
  assert.equal(f.rows()[0].status,'active');
  assert.equal(f.rows()[0].key,key);
  const next='2026-03-25';
  await f.schedule('06:00','Missed',[],next);
  await f.schedule('07:30','Early',[],next);
  f.set('09:30',next);
  const state=await f.store.transaction();
  assert.equal(state.plan.started,when('09:30',next).assignedAt);
  assert.deepEqual(f.rows().map(r=>[r.time,r.reason || r.status]),[['10:00','Day ended'],['06:00','Never activated'],['07:30','active']]);
  assert.equal(f.rows()[2].at,Date.parse(state.plan.assignedAt));
});

test('a Plan with one restricted reference exposes timing only and never projects membership as a title',async t=>{
  const f=await fixture(t);
  const other='Resources/Knowledge';
  const allowed=await f.task({title:'No membership summary'});
  const active=(await f.start('Bound',[taskRef(allowed)])).plan;
  await f.schedule('10:00','Restricted line',[taskRef(allowed),{kind:'workspace',ref:other}]);
  await f.schedule('11:00','   ',[taskRef(allowed)]);
  await f.schedule('12:00','Note only');
  const entryIds=[active.entries[0].id];
  await f.oath('start',{...planTarget(active),entryIds,minutes:10,nextStart:when('10:00').assignedAt,
    review:oathReview(f.store.latest,active,entryIds)});
  const rows=f.rows();
  assert.deepEqual(rows.map(r=>r.title),['Bound','Scheduled Plan','Scheduled Plan','Note only']);
  assert.equal(rows[1].timingOnly,true);
  assert.equal(rows[2].timingOnly,undefined);
  assert.doesNotMatch(JSON.stringify(rows),/Restricted|membership|Knowledge/);
});

test('Oath projection filters attachments, history and restricted titles through fulfillment, Continue, Update and explicit exit',async t=>{
  const f=await fixture(t);
  const a=await f.library.create('Projects','Primary','folder');
  const b=await f.library.create('Projects','Other','folder');
  const folder=await f.library.create(owner,'Shared','folder');
  await f.store.command('workspace','attach',{project:a,folder});
  await f.store.command('workspace','attach',{project:b,folder});
  const attached=await f.task({location:folder,due:day,title:'Attached'});
  const selected=await f.task({owner:a,due:day,title:'Pledged'});
  const outside=await f.task({owner:b,location:folder,due:'2026-03-26',title:'Private task'});
  const data={...whole(),location:'Library',description:'Meet upstairs'};
  const {events:[saved]}=await f.event('create',data);
  const archived=(await f.start('Private history')).plan;
  await f.plan('finish',planTarget(archived));
  f.set('09:05');
  const active=(await f.start('Bound',[taskRef(selected)])).plan;
  const due=(await f.schedule('09:30','Private note',[taskRef(outside)])).scheduledPlans[0];
  const next=(await f.schedule('09:40','Private scope',[{kind:'workspace',ref:b}])).scheduledPlans[1];
  await f.schedule('09:50','Accessible',[taskRef(attached)]);
  const entryIds=[active.entries[0].id];
  const {oath}=await f.oath('start',{...planTarget(active),minutes:25,nextStart:due.assignedAt,entryIds,
    review:oathReview(f.store.latest,active,entryIds)});
  const choose=(action,p)=>f.oath(action,{id:oath.id,...planTarget(p)});
  async function restricted() {
    assert.equal(f.ops.events.canChange(),false);
    assert.deepEqual(f.ops.events.find(saved.id),saved);
    for (const [action,args] of [['create',data],['edit',{...data,...target(saved)}],['delete',target(saved)]])
      await assert.rejects(f.event(action,args),/read-only/);
    const view=f.view();
    assert.doesNotMatch(JSON.stringify(view),/Private|2026-03-26/);
    assert.ok(!JSON.stringify(view).includes(outside.id));
    assert.deepEqual(view.days.map(([date])=>date),[day]);
    assert.deepEqual(f.rows('task').map(r=>r.title),['Attached','Pledged']);
    assert.deepEqual(f.rows('plan').map(r=>r.title),['Bound','Scheduled Plan','Scheduled Plan','Accessible']);
    assert.ok(f.rows('plan')[1].timingOnly);
    const filtered={...f.store.latest,history:[],tasks:[selected,attached]};
    assert.deepEqual(calendarProjection(filtered,new Date(when(f.store.latest.oath.fulfilledAt?'09:30':'09:05').assignedAt)),view);
  }
  await restricted();
  f.set('09:30');
  const raw=await f.read();
  assert.equal(f.rows('plan')[1].status,'due');
  assert.equal(await f.read(),raw);
  assert.ok(!f.store.latest.oath.fulfilledAt);
  await f.store.transaction();
  assert.ok(f.store.latest.oath.fulfilledAt);
  await restricted();
  await choose('continue',due);
  assert.equal(f.rows('plan')[1].status,'deferred');
  f.set('09:45');
  await f.store.transaction();
  await choose('update',next);
  assert.equal(f.store.latest.oath.pledgePlanId,active.id);
  assert.equal(f.ops.events.canChange(),false);
  assert.deepEqual(f.rows('task').map(r=>r.id),[attached.id,outside.id]);
  assert.deepEqual(f.rows('plan').map(r=>r.title),['Private scope','Accessible']);
  assert.equal(f.rows('plan')[0].time,'09:40');
  f.set('09:55');
  await f.oath('end',{id:oath.id});
  assert.equal(f.ops.events.canChange(),true);
  assert.deepEqual(f.rows('plan').map(r=>r.reason || r.status),['Finished','Time ran out','Never activated','Time ran out','active']);
  assert.equal(f.rows('plan')[2].title,'Private note');
  assert.equal(f.rows('task').length,3);
  const {events:[updated]}=await f.event('edit',{...target(saved),...timed()});
  await f.event('delete',target(updated));
  await f.event('create',data);
  assert.equal(f.ops.events.list().length,1);
});
