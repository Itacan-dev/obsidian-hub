import test from 'node:test';
import assert from 'node:assert/strict';
import {compactPlanState,sameCompactView} from '../renderer/plan/compact-state.js';

const day='2026-12-15',zone='Europe/Stockholm';
const time=(hour,date=day)=>date+'T'+hour+':00.000Z';
const assigned=(id,assignedAt)=>({id,assignedAt,day:assignedAt.slice(0,10),timeZone:zone,entries:[],revision:1});
const earlier={...assigned('previous',time('07:00')),finished:time('08:00'),occurrenceId:'first'};
const current={...assigned('current',time('08:30')),started:time('08:30'),note:'One note'};
const next=assigned('next',time('13:30')),later=assigned('later',time('15:00'));
const tomorrow=assigned('tomorrow',time('13:00','2026-12-16'));
const initial={version:2,history:[],plan:null,tasks:[],scheduledPlans:[]};
const project=(values={},at=time('09:00'),local=zone)=>compactPlanState({...initial,...values},Date.parse(at),local);

test('Missing, filtered or unreconciled data cannot advertise availability',()=>{
  assert.equal(compactPlanState(undefined).kind,'loading');
  for(const key of ['tasks','history','scheduledPlans'])assert.equal(project({[key]:undefined}).kind,'unavailable');
  assert.equal(project({oath:{status:'active'},scheduledPlans:[next]}).kind,'unavailable');
  assert.equal(project({scheduledPlans:[next,current]}).kind,'loading');
  assert.equal(project({scheduledPlans:[next]},next.assignedAt).kind,'loading');
  assert.equal(project({plan:{...current,endsAt:time('09:00')}}).kind,'loading');
  assert.equal(project({finishedPreview:'lost'}).kind,'loading');
});
test('CP-01 B and CP-02 A ignore tomorrow until local rollover',()=>{
  for(const scheduledPlans of [[],[tomorrow]]){
    assert.equal(project({scheduledPlans}).kind,'open');
    assert.equal(project({history:[earlier],scheduledPlans}).kind,'past');
  }
  assert.equal(project({scheduledPlans:[tomorrow]},time('23:00')).kind,'upcoming');
});
test('History uses local assignment, late wake and day-only records independently of outcome',()=>{
  for(const p of [{day},{...earlier,reason:'Never activated'},{...earlier,reason:'Rescheduled'},
    {...earlier,assignedAt:time('21:00','2026-12-14'),started:time('01:00')}]){
    assert.equal(project({history:[p]}).kind,'past');
  }
  assert.equal(project({history:[{day:'2026-12-14',finished:time('23:00','2026-12-14'),recordedAt:time('08:00')}]}).kind,'open');
});
test('Committed active, cleared active, creation and preview take precedence over a later start',()=>{
  const values={scheduledPlans:[next],history:[earlier],finishedPreview:earlier.id};
  assert.equal(project(values).kind,'preview');
  assert.equal(project(values,time('23:00')).kind,'loading');
  assert.equal(project({...values,plan:{...current,provisional:true}}).kind,'creating');
  for(const note of ['One note','']){
    const v=project({...values,plan:{...current,note}});
    assert.equal(v.kind,'active');assert(v.edit && v.finish);
  }
  assert.equal(project({version:1,plan:current,scheduledPlans:undefined}).kind,'active');
});
test('An Oath protects Finish through fulfillment and timing-only access protects Edit',()=>{
  const oath={status:'active',model:'plan-time',owners:[],files:[],fulfilledAt:time('08:59')};
  const v=project({plan:{...current,entries:[{kind:'task',ref:'filtered'}]},oath,scheduledPlans:[earlier]});
  assert.equal(v.kind,'active');assert(!v.edit && !v.finish);
  assert(project({plan:current,oath}).edit);
});
test('Strict earliest local appointment excludes provisional and deferred bookings',()=>{
  const values={scheduledPlans:[later,{...next,provisional:true},{...next,deferredOathId:'oath'},tomorrow]};
  assert.equal(project(values).plan.id,'later');
  assert.equal(project({scheduledPlans:[later,next]}).plan.id,'next');
  assert.equal(project(values,time('15:30')).kind,'loading');
  assert.equal(project(values,time('10:00')).kind,'upcoming');
});
test('Travel changes local eligibility while recorded assignment and zone survive',()=>{
  const tokyo={...assigned('visit',time('15:30')),day:'2026-12-16',timeZone:'Asia/Tokyo'};
  const values={scheduledPlans:[tokyo]};
  const here=project(values);
  assert.equal(here.plan,tokyo);assert.match(here.time,/4:30|16:30/);
  assert.equal(project(values,time('09:00'),'Asia/Tokyo').kind,'open');
  assert.equal(project(values,time('15:01'),'Asia/Tokyo').kind,'upcoming');
});
test('Focus and scroll follow an occurrence across edits but never through rescheduling or replacement',()=>{
  const a=project({plan:current});
  assert(sameCompactView(a,project({plan:{...current,note:'Updated',revision:2}})));
  assert(!sameCompactView(a,project({plan:{...current,started:time('08:31')}})));
  assert(!sameCompactView(a,project({plan:{...current,assignedAt:time('08:31')}})));
  const preview=p=>project({history:[p],finishedPreview:p.id});
  assert(!sameCompactView(preview(earlier),preview({...earlier,occurrenceId:'second'})));
  assert(!sameCompactView(project(),project({},time('23:00'))));
});
