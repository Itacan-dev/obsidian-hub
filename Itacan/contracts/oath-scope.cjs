const {workspaceIncludes, taskInWorkspace} = require('./workspace.cjs');

function oathOwners(oath) {
  if (!oath) return [];
  return oath.model === 'plan-time' ? oath.owners : [oath.owner];
}

// History filters use today's routes. Pledged entries still describe the terms at signing.
function historicalOathOwners(record) {
  if (!record.pledgedEntries) return [record.owner];
  return record.workspaceRoutes ?? [...new Set(record.pledgedEntries.map(entry=>entry.owner))];
}

function oathAllows(state, path) {
  const oath = state?.oath;
  return oath?.status !== 'active' || oathOwners(oath).some(owner => workspaceIncludes(state, owner, path)) ||
    (oath.model === 'plan-time' && oath.files.includes(path));
}

function oathAllowsTask(state, task) {
  const oath = state?.oath;
  return oath?.status !== 'active' || oathOwners(oath).some(owner => taskInWorkspace(state, owner, task));
}

// Event inspection remains available. Fulfillment alone does not release scope.
function oathAllowsEventChanges(state) {
  return !!state && state.oath?.status !== 'active';
}

// Planner retains the appointment during an Oath. Calendar can name it only
// when every referenced item is within scope, even on a filtered work read.
function oathPlanAccess(state,plan) {
  if (state.oath?.status!=='active') return 'full';
  if (plan.finished) return 'hidden';
  for (const entry of plan.entries) {
    if (entry.missing) return 'timing';
    if (entry.kind==='task') {
      const task=state.tasks.find(t=>t.id===entry.ref);
      if (!task || !oathAllowsTask(state,task)) return 'timing';
    } else if (!oathAllows(state,entry.ref)) return 'timing';
  }
  return 'full';
}

// A task can move or be renamed without editing the Plan that references it.
function oathReview(state,plan,entryIds) {
  const selected=new Set(entryIds);
  const items=plan.entries.filter(e=>selected.has(e.id)).map(entry=>{
    const task=entry.kind==='task' && state.tasks.find(t=>t.id===entry.ref);
    return {id:entry.id,label:task?.title || entry.label,owner:task?.owner || entry.ref.split('/').slice(0,2).join('/')};
  });
  const workspaces=[...new Set(items.map(item=>item.owner))].map(owner=>({
    owner,folders:[...(state.sharedFolders?.[owner] || [])].sort()
  }));
  return {items,workspaces};
}

module.exports = {oathOwners, historicalOathOwners, oathAllows, oathAllowsTask, oathAllowsEventChanges, oathPlanAccess, oathReview};
