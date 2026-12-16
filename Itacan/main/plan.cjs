const { randomUUID } = require('node:crypto');
const { findTask } = require('./tasks.cjs');
const fs = require('node:fs/promises');
const {civilDay,localInstants} = require('../contracts/plan-time.cjs');
const {oathAllows,oathAllowsTask} = require('../contracts/oath-scope.cjs');
const {physicalWorkspace} = require('../contracts/workspace.cjs');

function today(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}
function expired(plan,now=Date.now()) {
  return plan && (plan.endsAt ? now >= Date.parse(plan.endsAt) : plan.day !== today(new Date(now)));
}
// An attached task's route can be in a Resource. Only the logical owner
// observed at Finish can establish its Project. Never infer it on a later read.
function capturedEntries(state,plan,known,finished) {
  return plan.entries.map(entry => {
    const task = !entry.missing && entry.kind === 'task' && state.tasks.find(item => item.id === entry.ref);
    const owner=entry.kind==='task' ? task?.owner : !entry.missing && physicalWorkspace(entry.ref);
    return {...entry,label:task?.title || entry.label,route:task?.location || task?.owner || entry.ref,
      ...(known && task ? {done:task.done} : {}),
      ...(finished && owner ? {owner} : {})};
  });
}
function finish(state, manual = false,now=Date.now()) {
  if (!state.plan) return;
  if (!manual && !state.plan.entries.length && !state.plan.note.trim()) {
    state.plan=null;
    return;
  }
  const ended = new Date(state.plan.day+'T00:00:00');
  ended.setDate(ended.getDate()+1);
  const dayEnd = state.plan.endsAt || ended.toISOString();
  const entries = capturedEntries(state,state.plan,manual,manual);
  state.finishedPreview = manual ? state.plan.id : null;
  state.history.unshift({ ...state.plan, entries, reason: manual ? 'Finished' : 'Day ended',
    ...(manual ? {finishedDay:today(new Date(now))} : {}), finished: manual ? new Date(now).toISOString() : dayEnd });
  state.plan = null;
}
function active(state,time=Date.now()) {
  if (state.plan) return state.plan;
  const now=new Date(time), end=new Date(now);
  end.setHours(24,0,0,0);
  return state.plan={id:randomUUID(),day:today(now),started:now.toISOString(),endsAt:end.toISOString(),
    timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,note:'',entries:[]};
}
async function dailyAction(state, action, data, library,now) {
  if (!data.planId && expired(state.plan,now)) finish(state,false,now);
  if (data.expectEmpty && state.plan) throw Error('A Plan is now active. Reopen this action.');
  if (data.planId && state.plan?.id !== data.planId) throw Error('This Plan has ended. Reopen Plan to see its history.');
  if (data.planId && expired(state.plan,now) && !['note','abandon'].includes(action)) throw Error('This Plan has ended. Close the picker to view its history.');
  if (action === 'hide') { state.finishedPreview = null; return; }
  if (action === 'finish') return finish(state,true,now);
  const plan = active(state,now);
  if (action === 'start') return;
  if (action === 'abandon') {
    if (!plan.entries.length && !plan.note.trim()) state.plan = null;
    return;
  }
  return editEntries(state,plan,action,data,library);
}
async function editEntries(state, plan, action, data, library) {
  if (action === 'note') {
    if (typeof data.note !== 'string') throw Error('Enter a valid Plan note.');
    plan.note = data.note;
    return;
  }
  if (action === 'addMany') {
    if (!Array.isArray(data.items)) throw Error('Choose Plan items.');
    for (const item of data.items) await editEntries(state,plan,'add',item,library);
    return;
  }
  if (action === 'add') {
    const { kind, ref } = data;
    let label;
    if (typeof ref !== 'string') throw Error('Invalid Plan entry.');
    if (kind === 'task') {
      const task = findTask(state,ref);
      if (state.version === 2 && (task.done || !task.owner || task.missingOwner)) throw Error('Choose an available open task.');
      if (!oathAllowsTask(state,task)) {
        throw Error('This task is outside the Oath.');
      }
      label = task.title;
    }
    else if (kind === 'note') { await library.notePath(ref); label = ref.split('/').at(-1); }
    else if (kind === 'file') { await library.attachmentPath(ref); label = ref.split('/').at(-1); }
    else if (kind === 'workspace' && ref.split('/').length === 2) {
      if (!(await fs.stat(await library.resolve(ref))).isDirectory()) throw Error('Choose a workspace.');
      label = ref.split('/').at(-1);
    }
    else throw Error('Invalid Plan entry.');
    if (kind !== 'task' && !oathAllows(state,ref)) throw Error('This item is outside the Oath.');
    if (!plan.entries.some(e => !e.missing && e.kind === kind && e.ref === ref)) plan.entries.push({ id: randomUUID(), kind, ref, label });
    return;
  }
  const index = plan.entries.findIndex(e => e.id === data.id);
  if (index < 0) throw Error('Plan entry is unavailable.');
  if (action === 'relink') {
    const entry = plan.entries[index];
    if (!['note','file'].includes(entry.kind)) throw Error('Choose a file entry.');
    if (!oathAllows(state,data.ref)) throw Error('This destination is outside the Oath.');
    const kind = /\.md$/i.test(data.ref) ? 'note' : 'file';
    if (kind === 'note') await library.notePath(data.ref); else await library.attachmentPath(data.ref);
    if (plan.entries.some(e => e.id!==entry.id && !e.missing && e.ref===data.ref)) throw Error('Already in plan.');
    Object.assign(entry,{kind,ref:data.ref,label:data.ref.split('/').at(-1),missing:false}); return;
  }
  if (action === 'move') {
    if (!Number.isInteger(data.to)) throw Error('Choose a position.');
    const [entry] = plan.entries.splice(index,1);
    plan.entries.splice(Math.max(0,Math.min(plan.entries.length,data.to)),0,entry); return;
  }
  if (action === 'remove') plan.entries.splice(index, 1);
  else if (action === 'up' || action === 'down') {
    const to = index + (action === 'up' ? -1 : 1);
    if (to >= 0 && to < plan.entries.length) plan.entries.splice(to, 0, plan.entries.splice(index, 1)[0]);
  } else throw Error('Unknown Plan action.');
}
const stamp = ms => new Date(ms).toISOString();
const populated = plan => !!(plan.note.trim() || plan.entries.length);
const stampOf = plan => plan.assignedAt || plan.started;
const systemZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
function assignedStart(data) {
  if (typeof data.timeZone !== 'string' || !data.timeZone || typeof data.assignedAt !== 'string' ||
      !localInstants(data.day,data.localTime,data.timeZone).includes(data.assignedAt)) {
    throw Error('Choose a valid local starting time and offset.');
  }
  return {assignedAt:data.assignedAt,timeZone:data.timeZone,day:data.day};
}
function checkStart(state, assignment, except) {
  const others = [state.plan,...state.scheduledPlans,...state.history];
  if (others.some(plan => plan && plan !== except && Date.parse(stampOf(plan)) === Date.parse(assignment.assignedAt))) {
    throw Error('Another Plan already has this starting time.');
  }
  const oath = state.oath;
  if (oath?.model === 'plan-time' && !oath.fulfilledAt && Date.parse(assignment.assignedAt) < Date.parse(oath.endsAt)) {
    throw Error('The Plan would start before the Oath is fulfilled.');
  }
}
function dayEnd(plan) {
  if (plan.endsAt) return Date.parse(plan.endsAt);
  const end = new Date(plan.day+'T00:00:00');
  end.setDate(end.getDate()+1);
  return +end;
}
function activate(state,plan,now) {
  const end = new Date(now);
  end.setHours(24,0,0,0);
  Object.assign(plan,{started:stamp(now),activeDay:today(new Date(now)),activationZone:systemZone(),endsAt:stamp(end)});
  delete plan.deferredOathId;
  state.plan = plan;
  state.finishedPreview = null;
}
function archive(state,plan,reason,end,now,known) {
  const entries = capturedEntries(state,plan,known,reason==='Finished');
  const record = {...plan,occurrenceId:randomUUID(),entries,reason,finished:stamp(end),recordedAt:stamp(now)};
  if (reason==='Finished') record.finishedDay=today(new Date(now));
  delete record.provisional;
  delete record.deferredOathId;
  state.history.unshift(record);
}
function endActive(state,reason,at,now,known) {
  const previous = state.plan;
  if (!previous) return;
  if (populated(previous) || reason === 'Finished' || reason === 'Rescheduled') {
    archive(state,previous,reason,Math.max(at,Date.parse(previous.started)||at),now,known);
  }
  state.finishedPreview = reason === 'Finished' ? previous.id : null;
  state.plan = null;
}
function duePlans(state,now) {
  return state.scheduledPlans.filter(p=>Date.parse(p.assignedAt)<=now).sort((a,b)=>a.assignedAt.localeCompare(b.assignedAt));
}
function applyDue(state,chosen,now,protectedEnd) {
  const at = Date.parse(chosen.assignedAt);
  const replaced = duePlans(state,now).filter(p=>Date.parse(p.assignedAt)<=at);
  const previous = state.plan;
  if (previous) {
    const midnight = dayEnd(previous), first = Date.parse(replaced[0].assignedAt);
    const end = protectedEnd ? now : Math.min(midnight,first);
    endActive(state,!protectedEnd && midnight<=first ? 'Day ended':'Time ran out',end,now,protectedEnd || end===now);
  }
  for (const skipped of replaced) {
    if (skipped !== chosen) archive(state,skipped,'Never activated',Date.parse(skipped.assignedAt),now,false);
  }
  const superseded = new Set(replaced.map(p=>p.id));
  state.scheduledPlans = state.scheduledPlans.filter(p=>!superseded.has(p.id));
  chosen.revision++;
  activate(state,chosen,now);
}
function reconcilePlans(state,now,{recover=false,released=false}={}) {
  if (state.version !== 2 || state.oath?.model === 'plan-time') return false;
  const cleanup = recover && state.plan?.provisional && !populated(state.plan);
  if (cleanup) state.plan = null;
  const due = duePlans(state,now);
  if (due.length) { applyDue(state,due.at(-1),now,released); return true; }
  if (state.plan && now>=dayEnd(state.plan)) {
    endActive(state,'Day ended',released?now:dayEnd(state.plan),now,released);
    return true;
  }
  return !!cleanup;
}
function nextPlanBoundary(state,now=Date.now()) {
  if (!state) return Infinity;
  const bound = state.oath?.model === 'plan-time';
  const times = (state.scheduledPlans || []).map(p=>Date.parse(p.assignedAt)).filter(t=>!bound || t>now);
  if (state.plan && !bound) times.push(dayEnd(state.plan));
  return Math.min(Infinity,...times);
}
function chooseDuePlan(state,{oathId,planId,expectedRevision},now,update) {
  const oath = state.oath, target = state.scheduledPlans.find(plan=>plan.id===planId);
  if (!oath?.fulfilledAt || oath.id!==oathId || !target || target.revision!==expectedRevision ||
      target.deferredOathId===oathId || Date.parse(target.assignedAt)>now) throw Error('The scheduled Plan choice has changed.');
  if (!update) { target.deferredOathId=oathId; return; }
  applyDue(state,target,now,true);
  return target;
}
function planById(state,data) {
  const plan = [state.plan,...state.scheduledPlans].find(p=>p && p.id===data.planId);
  if (!plan) throw Error('This Plan has ended or moved. Reopen Planner.');
  if (data.expectedRevision !== (plan.revision || 0)) throw Error('The Plan changed. Review it before retrying.');
  return plan;
}
async function planAction(state,action,data,library,now=Date.now()) {
  if (state.version !== 2) {
    if (['schedule','reschedule','replace','delete'].includes(action)) throw Error('Finish the existing Oath before scheduling Plans.');
    return dailyAction(state,action,data,library,now);
  }
  if (action === 'hide') {
    if (!data.planId || data.planId!==state.finishedPreview) throw Error('This finished preview has changed.');
    state.finishedPreview=null;
    return;
  }
  const bound = state.oath?.model === 'plan-time';
  if (['start','schedule','replace'].includes(action)) {
    if (typeof data.newId!=='string' || !data.newId || data.newId.length>160 ||
        [state.plan,...state.scheduledPlans,...state.history].some(p=>p?.id===data.newId) ||
        state.lifecycleReceipts?.some(receipt=>receipt.createdPlan===data.newId)) {
      throw Error('This Plan identity is unavailable. Reopen Planner.');
    }
    if (action==='start' && state.plan) throw Error('An active Plan already exists. Review the replacement.');
    if (action==='replace' && (bound || planById(state,data)!==state.plan)) throw Error('The active Plan cannot be replaced.');
    const assignment = action==='schedule' ? assignedStart(data) : {assignedAt:stamp(now),timeZone:systemZone(),day:today(new Date(now))};
    if (action==='schedule' && Date.parse(assignment.assignedAt)<=now) throw Error('Choose a future starting time.');
    checkStart(state,assignment);
    const plan = {id:data.newId,...assignment,revision:0,note:data.note??'',entries:[]};
    if (typeof plan.note!=='string') throw Error('Enter a valid Plan note.');
    await editEntries(state,plan,'addMany',{items:data.items??[]},library);
    if (!populated(plan) && action!=='start') throw Error('Enter a note or choose an item before committing this Plan.');
    if (action==='schedule') state.scheduledPlans.push(plan);
    else {
      if (action==='replace') endActive(state,'Replaced',now,now,true);
      if (!populated(plan)) plan.provisional=true;
      activate(state,plan,now);
    }
    state.scheduledPlans.sort((a,b)=>a.assignedAt.localeCompare(b.assignedAt));
    return;
  }
  const plan = planById(state,data), active = plan===state.plan, protectedPlan=active && bound;
  if (protectedPlan && ['finish','delete','reschedule','abandon'].includes(action)) throw Error('End the Oath before changing its bound Plan.');
  if (action==='abandon') {
    if (active && plan.provisional && !populated(plan)) state.plan=null;
    return;
  }
  if (action==='finish') {
    if (!active) throw Error('Only the active Plan can finish.');
    endActive(state,'Finished',now,now,true);
    return;
  }
  if (action==='delete') {
    if (active) state.plan=null;
    else state.scheduledPlans=state.scheduledPlans.filter(p=>p!==plan);
    return;
  }
  if (action==='reschedule') {
    const assigned = assignedStart(data), future = Date.parse(assigned.assignedAt)>now;
    if (assigned.assignedAt===plan.assignedAt && assigned.timeZone===plan.timeZone) return;
    if (!future && (!active || assigned.day!==civilDay(now,assigned.timeZone))) throw Error('Choose a future starting time.');
    if (future && !populated(plan)) throw Error('Enter a note or choose an item before scheduling.');
    checkStart(state,assigned,plan);
    if (future && active) {
      endActive(state,'Rescheduled',now,now,true);
      delete plan.started; delete plan.endsAt; delete plan.activeDay; delete plan.activationZone;
      state.scheduledPlans.push(plan);
    }
    Object.assign(plan,assigned);
    delete plan.deferredOathId;
    state.scheduledPlans.sort((a,b)=>a.assignedAt.localeCompare(b.assignedAt));
  } else {
    const count = plan.entries.length;
    await editEntries(state,plan,action,data,library);
    if (!active && !populated(plan)) throw Error('Keep scheduled content or cancel the appointment.');
    if (protectedPlan && count && !plan.entries.length) throw Error('Keep at least one item in the bound Plan.');
    if (populated(plan)) delete plan.provisional;
  }
  plan.revision = (plan.revision || 0)+1;
}
module.exports = { today, expired, finish, planAction, nextPlanBoundary, reconcilePlans, chooseDuePlan };
