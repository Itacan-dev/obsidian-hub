const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const {isDeepStrictEqual} = require('node:util');

const {includesPath,workspaceIncludes,taskInWorkspace} = require('../contracts/workspace.cjs');
const {oathOwners,historicalOathOwners,oathAllows,oathAllowsTask,oathReview} = require('../contracts/oath-scope.cjs');
function localDay(stamp, timeZone) {
  return new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone}).format(stamp);
}
function stamp(ms) { return new Date(ms).toISOString(); }

function focusScopes(entries) {
  const available = entries.filter(entry => !entry.missing);
  const owners = [...new Set(available.map(entry => entry.owner))];
  const files = available.filter(entry => entry.kind === 'note' || entry.kind === 'file').map(entry => entry.ref);
  const taskIds = available.filter(entry => entry.kind === 'task').map(entry => entry.ref);
  return {owners,files,taskIds,owner:owners[0] || ''};
}

function applyFocus(oath,entries) {
  Object.assign(oath, focusScopes(entries), {focusEntries:entries});
}

function validateTimeOath(oath,historical=false) {
  const text = value => typeof value === 'string' && value.length > 0;
  const instant = value => text(value) && Number.isFinite(Date.parse(value));
  const workspace = value => typeof value === 'string' && /^(Projects|Resources)\/[^/]+$/.test(value);
  const items = entries => Array.isArray(entries) && entries.every(e => e && text(e.id) && workspace(e.owner) &&
    ['workspace','task','file','note'].includes(e.kind) && text(e.ref) && typeof e.label === 'string') &&
    new Set(entries.map(e=>e.id)).size === entries.length;
  if (!oath || oath.model !== 'plan-time' || oath.mode !== 'regular' || oath.condition !== 'duration' ||
      !text(oath.id) || !text(oath.planId) || !text(oath.pledgePlanId) || !items(oath.pledgedEntries) ||
      !oath.pledgedEntries.length || !items(oath.focusEntries) || !instant(oath.startedAt) ||
      oath.startsAt !== oath.startedAt || !Number.isInteger(oath.minutes) || oath.minutes < 1 || oath.minutes > 60 ||
      Date.parse(oath.endsAt) !== Date.parse(oath.startedAt) + oath.minutes*60000 ||
      (oath.fulfilledAt != null && oath.fulfilledAt !== oath.endsAt) || !text(oath.timeZone) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(oath.day) || oath.originalOwner !== oath.pledgedEntries[0].owner) return false;
  const scope = focusScopes(oath.focusEntries);
  if (oath.workspaceRoutes !== undefined && (!historical || !Array.isArray(oath.workspaceRoutes) ||
      oath.workspaceRoutes.length !== new Set(oath.pledgedEntries.map(entry=>entry.owner)).size ||
      !oath.workspaceRoutes.every(route=>route==='' || workspace(route)))) return false;
  if (scope.owner !== oath.owner || ['owners','taskIds','files'].some(k =>
    !Array.isArray(oath[k]) || oath[k].length !== scope[k].length || scope[k].some((item,i)=>item!==oath[k][i]))) return false;
  if (!historical) return oath.status === 'active' && !oath.endedAt;
  return ['fulfilled','broken'].includes(oath.status) && instant(oath.endedAt) &&
    (oath.status === 'fulfilled') === !!oath.fulfilledAt && Number.isFinite(oath.activeMs) &&
    oath.activeMs >= 0 && oath.activeMs <= oath.minutes*60000;
}

async function resolveItem(state,entry,library,handoff) {
  if (entry.missing) return null;
  const task = entry.kind === 'task' && state.tasks.find(item => item.id === entry.ref);
  if (entry.kind === 'task' && (!task || !task.owner || (!handoff && task.done))) return null;
  const owner = task ? task.owner : entry.ref.split('/').slice(0,2).join('/');
  if (!/^(Projects|Resources)\/[^/]+$/.test(owner)) return null;
  try {
    if (!(await fs.stat(await library.resolve(owner))).isDirectory()) return null;
    if (entry.kind === 'note') await library.notePath(entry.ref);
    if (entry.kind === 'file') await library.attachmentPath(entry.ref);
    if (entry.kind === 'workspace' && owner !== entry.ref) return null;
  } catch (error) {
    if (handoff && error.code === 'ENOENT') return null;
    throw error;
  }
  return {id:entry.id,kind:entry.kind,ref:entry.ref,label:task ? task.title : entry.label,owner};
}

async function takeTimedOath(state,data,library,now) {
  if (data.mode != null && data.mode !== 'regular') throw Error('Only Regular Oaths are available in this build.');
  if (state.oath) throw Error('Finish the existing Oath first.');
  if (state.version !== 2) throw Error('Open the upgraded library before starting a new Oath.');
  if (data.startsAt != null || data.condition != null) throw Error('Choose an immediate time-only commitment.');
  const plan = state.plan;
  if (!plan || plan.id !== data.planId || (plan.revision || 0) !== data.expectedRevision)
    throw Error('The active Plan changed. Review your selection again.');
  if (!Number.isInteger(data.minutes) || data.minutes < 1 || data.minutes > 60) throw Error('Choose 1–60 whole minutes.');
  if (!Array.isArray(data.entryIds) || !data.entryIds.length || new Set(data.entryIds).size !== data.entryIds.length)
    throw Error('Choose at least one eligible Plan item.');
  const next = state.scheduledPlans?.[0]?.assignedAt || null;
  if (next && Number(now) + data.minutes*60000 > Date.parse(next)) throw Error('The commitment would extend beyond the next scheduled Plan.');
  if (data.nextStart !== next) throw Error('The next scheduled Plan changed. Review the ending time again.');
  const selectedIds = new Set(data.entryIds);
  const entries = [];
  for (const entry of plan.entries.filter(e=>selectedIds.has(e.id))) {
    const item = await resolveItem(state,entry,library,false);
    if (item) entries.push(item);
  }
  if (entries.length !== selectedIds.size) throw Error('Selected items changed or became unavailable. Review your selection.');
  const review=oathReview(state,plan,data.entryIds);
  if (!isDeepStrictEqual(review,data.review)) throw Error('Selected work or workspace access changed. Review the current terms.');
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const oath = {id:randomUUID(),model:'plan-time',mode:'regular',status:'active',condition:'duration',
    pledgePlanId:plan.id,planId:plan.id,pledgedEntries:structuredClone(entries),originalOwner:entries[0].owner,
    pledgePlanNote:plan.note,pledgePlanStart:plan.assignedAt || plan.started || null,pledgedScopes:review.workspaces,
    minutes:data.minutes,startedAt:stamp(now),startsAt:stamp(now),endsAt:stamp(Number(now)+data.minutes*60000),
    day:localDay(now,timeZone),timeZone};
  applyFocus(oath,entries);
  state.oath = oath;
}

// An observed missing source stays unavailable for this focus session even
// if a different document subsequently appears at the same portable path.
async function refreshOathSources(state,library) {
  const oath=state.oath;
  if (oath?.model!=='plan-time') return false;
  let changed=false;
  for (const entry of oath.focusEntries) {
    if (entry.missing) continue;
    let live;
    try { live=await resolveItem(state,entry,library,true); }
    catch { live=null; }
    if (!live || live.owner!==entry.owner) {
      entry.missing=true;
      changed=true;
    }
  }
  if (changed) applyFocus(oath,oath.focusEntries);
  return changed;
}
function tasksComplete(state, oath) {
  return oath.taskIds.every(id => state.tasks.some(t => t.id === id && t.done));
}
function closeRest(oath, now) {
  if (!oath.restUntil) return;
  const interval = oath.rests.at(-1);
  interval.end = stamp(Math.min(now, Date.parse(oath.restUntil)));
  delete oath.restUntil;
  oath.status = 'active';
}
function finishOath(state, outcome, at) {
  const oath = state.oath;
  closeRest(oath,at);
  const restMs = oath.rests.reduce((ms,r) => ms + Math.max(0,Date.parse(r.end)-Date.parse(r.start)),0);
  const activeMs = oath.startedAt && outcome !== 'interrupted' ? Math.max(0,at-Date.parse(oath.startedAt)-restMs) : 0;
  const record = {...oath,status:outcome,endedAt:stamp(at),activeMs:outcome==='interrupted' ? null : activeMs};
  (state.oathHistory ||= []).unshift(record);
  state.oath = null;
}

// Reconcile at the boundary of the same transaction that changes tasks or the session.
function advanceOath(state, {recover = false, now = Date.now()} = {}) {
  const oath = state.oath;
  if (!oath) return false;
  if (oath.model === 'plan-time') {
    if (oath.fulfilledAt || now < Date.parse(oath.endsAt)) return false;
    oath.fulfilledAt = oath.endsAt;
    oath.fulfillmentObservedAt = stamp(now);
    return true;
  }
  if (recover && oath.status !== 'scheduled') {
    finishOath(state,'interrupted',now);
    return true;
  }
  let changed = false;
  if (oath.status === 'scheduled') {
    if (now < Date.parse(oath.startsAt)) return false;
    if (oath.condition === 'tasks' && tasksComplete(state,oath)) {
      finishOath(state,'fulfilled',Date.parse(oath.startsAt));
      return true;
    }
    if (recover) {
      finishOath(state,'missed',now);
      return true;
    }
    oath.status = 'active';
    oath.startedAt = oath.startsAt;
    changed = true;
  }
  if (oath.restUntil && now >= Date.parse(oath.restUntil)) {
    closeRest(oath,now);
    changed = true;
  }
  if (oath.status === 'active' && oath.condition === 'tasks' && tasksComplete(state,oath)) {
    finishOath(state,'fulfilled',now);
    return true;
  }
  if (oath.endsAt && now >= Date.parse(oath.endsAt)) {
    finishOath(state,'fulfilled',Date.parse(oath.endsAt));
    return true;
  }
  return changed;
}

async function oathAction(state, action, data, library, now = Date.now()) {
  if (action === 'start') return takeTimedOath(state,data,library,now);
  const oath = state.oath;
  if (!oath || oath.id !== data.id) throw Error('This Oath has ended. Open The Oath to see its current state.');
  if (oath.model === 'plan-time') {
    advanceOath(state,{now});
    if (action === 'update' || action === 'continue') {
      if (!oath.fulfilledAt) throw Error('The commitment is still in effect.');
      const {chooseDuePlan} = require('./plan.cjs');
      const plan = chooseDuePlan(state,{oathId:oath.id,planId:data.planId,expectedRevision:data.expectedRevision},now,action==='update');
      if (plan) {
        oath.planId = plan.id;
        const entries = [];
        for (const entry of plan.entries) {
          const item = await resolveItem(state,entry,library,true);
          if (item) entries.push(item);
        }
        applyFocus(oath,entries);
      }
      return;
    }
    if (action === 'break' && oath.fulfilledAt) throw Error('This Oath has been fulfilled. Choose End Oath to leave.');
    if (action === 'end' && !oath.fulfilledAt) throw Error('The commitment is still in effect. Use Break Oath to leave early.');
    if (!['end','break'].includes(action)) throw Error('This action is unavailable for a time-only Oath.');
    const outcome = oath.fulfilledAt ? 'fulfilled' : 'broken';
    const elapsed = Math.max(0, Math.min(Number(now),Date.parse(oath.endsAt)) - Date.parse(oath.startedAt));
    (state.oathHistory ||= []).unshift({...oath,status:outcome,endedAt:stamp(Math.max(Number(now),Date.parse(oath.fulfilledAt || oath.startedAt))),activeMs:oath.fulfilledAt?oath.minutes*60000:elapsed});
    state.oath = null;
    return;
  }
  if (action === 'add') {
    const task=state.tasks.find(t=>t.id===data.taskId);
    if (!task || task.done || !taskInWorkspace(state,oath.owner,task)) throw Error('Choose an open task in this workspace.');
    if (!oath.taskIds.includes(task.id)) {
      oath.taskIds.push(task.id);
      oath.selected.push({id:task.id,title:task.title});
    }
    return;
  }
  if (action === 'break') { finishOath(state,'broken',now); return; }
  if (action === 'cancel' && oath.status === 'scheduled') {
    if (localDay(now,oath.timeZone) >= oath.day) throw Error('The scheduled day has begun. Use Break Oath.');
    finishOath(state,'cancelled',now);
    return;
  }
  if (action === 'end' && oath.condition === 'manual' && oath.status === 'active' && data.fulfilled === true) {
    finishOath(state,'fulfilled',now);
    return;
  }
  if (action === 'rest' && oath.condition !== 'duration' && oath.status === 'active') {
    if (!Number.isInteger(data.minutes) || data.minutes < 1 || data.minutes > 60) throw Error('Choose a rest of 1–60 minutes.');
    oath.status = 'rest';
    oath.restUntil = stamp(now + data.minutes*60000);
    oath.rests.push({start:stamp(now)});
    return;
  }
  if (action === 'resume' && oath.status === 'rest') { closeRest(oath,now); return; }
  throw Error('This action is unavailable for the current Oath.');
}
function moveOath(state, from, to) {
  const oath=state.oath;
  if (oath?.model === 'plan-time') {
    const moved = value => includesPath(from,value) ? (to ? to + value.slice(from.length) : '') : value;
    for (const entry of oath.focusEntries) {
      if (entry.missing) continue;
      const owner = moved(entry.owner);
      if (!owner || (entry.kind !== 'task' && !moved(entry.ref))) throw Error('End the Oath before deleting its selected work.');
      if (entry.kind === 'task') {
        const task = state.tasks.find(t=>t.id===entry.ref);
        if (task?.location && includesPath(from,task.location) &&
            !oath.owners.some(scope => [scope,...(state.sharedFolders?.[scope] || [])].some(path=>includesPath(moved(path),moved(task.location))))) {
          throw Error('Keep selected work inside an Oath workspace.');
        }
      } else {
        const ref = moved(entry.ref);
        if (ref !== entry.ref && !oath.owners.some(scope => [scope,...(state.sharedFolders?.[scope] || [])].some(path=>includesPath(moved(path),ref))))
          throw Error('Keep selected work inside an Oath workspace.');
        entry.ref = ref;
      }
      entry.owner = owner;
    }
    applyFocus(oath,oath.focusEntries);
  } else if(oath) {
    const moved=path=>includesPath(from,path) ? (to ? to+path.slice(from.length) : '') : path;
    const owner=moved(oath.owner);
    if (!owner) throw Error('End the Oath before deleting its workspace.');
    const allowed=[owner,...(state.sharedFolders?.[oath.owner] || []).map(moved).filter(Boolean)];
    for(const id of oath.taskIds) {
      const task=state.tasks.find(t=>t.id===id);
      if(!task || ![task.owner,task.location].some(path=>includesPath(from,path)))continue;
      const next=moved(task.location) || moved(task.owner);
      if(!allowed.some(root=>includesPath(root,next))) throw Error('Keep selected work inside the Oath workspace.');
    }
    oath.owner = owner;
  }
  for (const record of state.oathHistory || []) {
    if (record.removedWorkspace) continue;
    if (record.model === 'plan-time') {
      const routes=historicalOathOwners(record);
      if (routes.includes(from)) record.workspaceRoutes=routes.map(owner=>owner===from ? to : owner);
      continue;
    }
    if (record.owner === from) {
      record.originalOwner ||= from;
      record.owner = to || '';
    }
  }
}
module.exports = {oathAction,advanceOath,refreshOathSources,oathOwners,oathAllows,oathAllowsTask,validateTimeOath,moveOath,workspaceIncludes};
