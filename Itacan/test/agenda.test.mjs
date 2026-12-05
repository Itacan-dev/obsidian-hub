import assert from 'node:assert/strict';
import test from 'node:test';
import {agendaDays,agendaHeading} from '../renderer/home/agenda-dates.js';

const instant=value=>new Date(value).toISOString();
const timed=(id,title,start,end)=>({id,title,start:instant(start),end:instant(end)});
test('Agenda headings use civil-day distance through month, leap and year boundaries',()=>{
  const today='2026-12-30';
  assert.deepEqual(['2025-12-30','2026-12-28','2026-12-29',today,'2026-12-31','2027-01-01','2027-01-05','2027-01-06']
    .map(day=>agendaHeading(day,today)),['Tuesday, 30 Dec 2025','Monday, 28 Dec','Yesterday','Today','Tomorrow','Friday','Tuesday','Wednesday, 6 Jan 2027']);
  assert.equal(agendaHeading('2028-03-01','2028-02-28'),'Wednesday');
  assert.equal(agendaHeading('2028-02-29','2028-03-01'),'Yesterday');
});

test('external occurrences keep identity, exclusive ends, elapsed state and once-only upcoming starts',()=>{
  const now=new Date('2028-02-29T10:00:00');
  const ongoing=timed('one','Changed title','2028-02-29T09:00:00','2028-02-29T11:00:00');
  const events=[{...ongoing,title:'Original title'},ongoing,
    timed('zzz','Beta','2028-02-29T12:00:00','2028-02-29T13:00:00'),
    timed('bbb','Alpha','2028-02-29T12:00:00','2028-02-29T13:00:00'),
    timed('aaa','Alpha','2028-02-29T12:00:00','2028-02-29T13:00:00'),
    {...ongoing,calendarId:'Calendar two',title:'Other calendar'},
    timed('midnight','Late watch','2028-02-28T22:00:00','2028-02-29T00:00:00'),
    timed('spans','Night survey','2028-02-29T23:00:00','2028-03-01T04:00:00'),
    {id:'whole',title:'Conference',allDay:true,start:'2028-02-29',end:'2028-03-02'},
    {id:'bad',title:'Invalid date',allDay:true,start:'2028-02-30',end:'2028-03-02'}];
  const {days,nextChange}=agendaDays(events,now);
  assert.deepEqual(days.map(([day])=>day),['2028-02-28','2028-02-29','2028-03-01']);
  assert.deepEqual(days[1][1].map(e=>e.title),['Changed title','Other calendar','Alpha','Alpha','Beta','Conference','Night survey']);
  assert.deepEqual(days[1][1].slice(2,4).map(e=>JSON.parse(e.key)[2]),['aaa','bbb']);
  assert.ok(days[0][1][0].elapsed && !days[0][1][0].untimed);
  assert.equal(days[1][1][0].elapsed,false);assert.equal(days[1][1][0].upcoming,false);
  assert.equal(days[1][1][5].upcoming,false);assert.equal(days[1][1][5].elapsed,false);
  assert.equal(days[1][1][6].upcoming,true);assert.equal(days[1][1][6].untimed,true);
  assert.equal(nextChange,Date.parse(ongoing.end));
  assert.deepEqual(days[2][1].map(e=>e.title),['Conference','Night survey']);
  const later=agendaDays(events,new Date('2028-03-05T12:00:00'));
  assert.ok(later.days.slice(0,-1).every(([,entries])=>entries.every(e=>e.elapsed)));
  assert.deepEqual(later.days.at(-1),['2028-03-05',[]]);
  assert.deepEqual(agendaDays([],now).days,[]);
});

test('upcoming priority uses actual instants across timed and spanning presentations',()=>{
  const {upcoming,days}=agendaDays([
    timed('overnight','Overnight sampling','2026-03-28T15:00:00','2026-03-29T04:00:00'),
    timed('evening','Late review','2026-03-28T17:00:00','2026-03-28T19:00:00'),
    timed('closing','Closing','2026-03-28T22:00:00','2026-03-28T23:00:00'),
    {id:'weekend',title:'Spring weekend',allDay:true,start:'2026-03-28',end:'2026-03-31'}
  ],new Date('2026-03-28T12:00:00'));
  assert.deepEqual(upcoming.map(e=>e.title),['Overnight sampling','Late review']);
  assert.deepEqual(days.map(([day])=>day),['2026-03-28','2026-03-29','2026-03-30']);
  assert.deepEqual(days[0][1].map(e=>e.title),['Late review','Closing','Overnight sampling','Spring weekend']);
});
