import assert from 'node:assert/strict';
import test from 'node:test';
import {agendaHeading,moveMonth,moveDate} from '../renderer/home/agenda-dates.js';
import {monthDays} from '../renderer/calendar/month.js';
import {calendarProjection} from '../renderer/home/calendar-projection.js';
import {workOperations} from '../renderer/work-operations.js';

const project=(events,now)=>calendarProjection({events,tasks:[],scheduledPlans:[],history:[]},now);

test('Monday grids contain exactly one target per civil day and only in-month targets',()=>{
  for(const [month,days,weeks,skip] of [['2027-02',28,4,0],['2028-02',29,5,1],['2028-07',31,6,5],['2026-12',31,5,1]]){
    const grid=monthDays(month+'-01');
    assert.equal(grid.length,weeks);
    assert.ok(grid.every(week=>week.length===7));
    const cells=grid.flat();
    assert.equal(cells.findIndex(Boolean),skip);
    assert.deepEqual(cells.filter(Boolean),Array.from({length:days},(_,i)=>month+'-'+String(i+1).padStart(2,'0')));
    assert.ok(cells.slice(skip+days).every(day=>day===null));
  }
});

test('Calendar movement clamps short months, crosses years and clock changes and respects civil bounds',()=>{
  assert.equal(moveMonth('2026-12-31',1),'2027-01-31');
  assert.equal(moveMonth('2027-03-31',-1),'2027-02-28');
  assert.equal(moveDate('2028-01-31','PageDown'),'2028-02-29');
  assert.equal(moveDate('2028-02-29','PageUp',true),'2027-02-28');
  assert.equal(moveDate('2027-01-01','Home'),'2026-12-28');
  assert.equal(moveDate('2026-12-31','End'),'2027-01-03');
  assert.equal(moveDate('2026-03-29','ArrowRight'),'2026-03-30');
  assert.equal(moveDate('2026-10-25','ArrowDown'),'2026-11-01');
  assert.equal(moveMonth('0000-01-01',-1),null);
  assert.equal(moveMonth('9999-12-31',1),null);
  assert.equal(moveDate('0000-01-01','ArrowLeft'),null);
  assert.equal(moveDate('9999-12-31','ArrowRight'),null);
  assert.equal(moveDate('2026-12-10','Enter'),undefined);
});

test('only a complete work read can establish an empty native Agenda',()=>{
  let state;
  const {calendar}=workOperations(()=>{},()=>state);
  const now=new Date('2026-12-10T10:00:00');
  const complete={events:[],tasks:[],scheduledPlans:[],history:[],plan:null};
  assert.equal(calendar.project(now),null);
  for(const field of ['events','tasks','scheduledPlans','history']){
    state={...complete};delete state[field];
    assert.equal(calendar.project(now),null);
  }
  state=complete;
  assert.deepEqual(calendar.project(now).days,[['2026-12-10',[]]]);
});

const instant=value=>new Date(value).toISOString();
const timed=(id,title,start,end)=>({id,title,allDay:false,start:instant(start),end:instant(end)});
test('Agenda headings use civil-day distance through month, leap and year boundaries',()=>{
  const today='2026-12-30';
  assert.deepEqual(['2025-12-30','2026-12-28','2026-12-29',today,'2026-12-31','2027-01-01','2027-01-05','2027-01-06']
    .map(day=>agendaHeading(day,today)),['Tuesday, 30 Dec 2025','Monday, 28 Dec','Yesterday','Today','Tomorrow','Friday','Tuesday','Wednesday, 6 Jan 2027']);
  assert.equal(agendaHeading('2028-03-01','2028-02-28'),'Wednesday');
  assert.equal(agendaHeading('2028-02-29','2028-03-01'),'Yesterday');
});

test('native Agenda keeps identity, exclusive ends, elapsed state and once-only upcoming starts',()=>{
  const now=new Date('2028-02-29T10:00:00');
  const ongoing=timed('one','Survey','2028-02-29T09:00:00','2028-02-29T11:00:00');
  const events=[ongoing,
    timed('zzz','Beta','2028-02-29T12:00:00','2028-02-29T13:00:00'),
    timed('bbb','Alpha','2028-02-29T12:00:00','2028-02-29T13:00:00'),
    timed('aaa','Alpha','2028-02-29T12:00:00','2028-02-29T13:00:00'),
    timed('midnight','Late watch','2028-02-28T22:00:00','2028-02-29T00:00:00'),
    timed('spans','Night survey','2028-02-29T23:00:00','2028-03-01T04:00:00'),
    {id:'whole',title:'Conference',allDay:true,start:'2028-02-29',end:'2028-03-02'}];
  const {days,nextChange}=project(events,now);
  assert.deepEqual(days.map(([day])=>day),['2028-02-28','2028-02-29','2028-03-01']);
  const today=days[1][1];
  assert.deepEqual(today.map(e=>e.title),['Survey','Alpha','Alpha','Beta','Night survey','Conference']);
  assert.deepEqual(today.slice(1,3).map(e=>e.id),['aaa','bbb']);
  assert.ok(days[0][1][0].elapsed && days[0][1][0].time==='22:00');
  assert.equal(today[0].elapsed,false);assert.equal(today[0].upcoming,false);
  assert.equal(today[5].upcoming,false);assert.equal(today[5].elapsed,false);
  assert.equal(today[4].upcoming,true);assert.equal(today[4].time,'23:00');
  assert.ok(days[2][1].every(e=>e.continuation && !e.time && !e.upcoming));
  assert.equal(nextChange,Date.parse(ongoing.end));
  assert.deepEqual(days[2][1].map(e=>e.title),['Conference','Night survey']);
  const later=project(events,new Date('2028-03-05T12:00:00'));
  assert.ok(later.days.slice(0,-1).every(([,entries])=>entries.every(e=>e.elapsed)));
  assert.deepEqual(later.days.at(-1),['2028-03-05',[]]);
  assert.deepEqual(project([],now).days,[['2028-02-29',[]]]);
});

test('upcoming priority uses actual instants across timed and spanning presentations',()=>{
  const {days}=project([
    timed('overnight','Overnight sampling','2026-03-28T15:00:00','2026-03-29T04:00:00'),
    timed('evening','Late review','2026-03-28T17:00:00','2026-03-28T19:00:00'),
    timed('closing','Closing','2026-03-28T22:00:00','2026-03-28T23:00:00'),
    {id:'weekend',title:'Spring weekend',allDay:true,start:'2026-03-28',end:'2026-03-31'}
  ],new Date('2026-03-28T12:00:00'));
  const upcoming=days.flatMap(([,rows])=>rows).filter(row=>row.upcoming).slice(0,2);
  assert.deepEqual(upcoming.map(e=>e.title),['Overnight sampling','Late review']);
  assert.deepEqual(days.map(([day])=>day),['2026-03-28','2026-03-29','2026-03-30']);
  assert.deepEqual(days[0][1].map(e=>e.title),['Overnight sampling','Late review','Closing','Spring weekend']);
});
