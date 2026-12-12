import access from '../../contracts/oath-scope.cjs';
import calendarTime from '../../contracts/calendar-time.cjs';
import planTime from '../../contracts/plan-time.cjs';
import {taskInstant} from '../tasks/task-presentation.js';
import {civilDay} from './agenda-dates.js';

const {shiftDay,validDay}=calendarTime;
const alphabet=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
const localClock=date=>[date.getHours(),date.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
const order=(a,b)=>(a.at ?? Infinity)-(b.at ?? Infinity) || alphabet.compare(a.title,b.title) ||
  (a.key<b.key ? -1 : a.key>b.key ? 1 : 0);

// Read one committed work snapshot. The library, never this query, advances Plans and Oaths.
export function calendarProjection(state,now=new Date()) {
  const clock=+now,today=civilDay(now),groups=new Map([[today,[]]]);
  const midnight=new Date(clock);
  midnight.setHours(24,0,0,0);
  let nextChange=+midnight;
  function boundary(at) {
    if (at>clock && at<nextChange) nextChange=at;
  }
  function add(row) {
    // The primary row survives edits and activation. Only continuations need a day suffix.
    row.key=JSON.stringify([row.kind,row.id,row.occurrenceId ?? (row.continuation ? row.day : null)]);
    if (!groups.has(row.day)) groups.set(row.day,[]);
    groups.get(row.day).push(row);
  }

  for (const event of state.events || []) {
    const {id,title,allDay,start,end}=event;
    if (allDay) {
      for (let day=start;day<end;day=shiftDay(day,1)) {
        add({kind:'event',id,title,day,allDay,continuation:day!==start,
          elapsed:end<=today,upcoming:day===start && start>today});
      }
      continue;
    }
    const at=Date.parse(start),until=Date.parse(end);
    boundary(at);boundary(until);
    // Visit actual local days up to the exclusive end. Local midnight can move
    // or skip a date entirely when the zone's offset changes.
    for (const date=new Date(at);+date<until;date.setHours(24,0,0,0)) {
      const continuation=+date!==at;
      add({kind:'event',id,title,day:civilDay(date),allDay,continuation,elapsed:until<=clock,
        upcoming:!continuation && at>clock,...(!continuation ? {at,time:localClock(date)} : {})});
    }
  }

  for (const task of state.tasks) {
    if (task.done || !validDay(task.due) || !access.oathAllowsTask(state,task)) continue;
    const due=taskInstant(task.due,task.dueTime,true);
    if (!Number.isFinite(due)) continue;
    boundary(due+1);
    add({kind:'task',id:task.id,title:task.title,day:task.due,overdue:due<clock,
      upcoming:task.dueTime ? due>clock : due>=clock,
      ...(task.dueTime ? {at:due,time:task.dueTime} : {})});
  }

  function appointment(plan,status) {
    if (!plan || plan.provisional || !plan.assignedAt) return;
    const permission=access.oathPlanAccess(state,plan);
    if (permission==='hidden') return;
    const at=Date.parse(plan.assignedAt),date=new Date(at);
    const note=permission==='full' && plan.note.split(/\r\n?|\n/).map(line=>line.trim()).find(Boolean);
    if (status==='scheduled') {
      if (state.oath && plan.deferredOathId===state.oath.id) status='deferred';
      else if (at<=clock) status='due';
      else boundary(at);
    }
    add({kind:'plan',id:plan.id,day:civilDay(date),at,time:localClock(date),
      title:note || 'Scheduled Plan',status,upcoming:status==='scheduled',
      ...(permission==='timing' ? {timingOnly:true} : {}),
      ...(status==='historical' ? {occurrenceId:planTime.planKey(plan),reason:plan.reason} : {})});
  }
  appointment(state.plan,'active');
  for (const plan of state.scheduledPlans || []) appointment(plan,'scheduled');
  for (const plan of state.history || []) appointment(plan,'historical');

  for (const rows of groups.values()) rows.sort(order);
  return {today,days:[...groups].sort(([a],[b])=>a.localeCompare(b)),nextChange};
}
