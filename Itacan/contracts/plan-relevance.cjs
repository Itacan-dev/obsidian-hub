const {physicalWorkspace,workspaceIncludes} = require('./workspace.cjs');

// Only the active slot contributes. Completing a task keeps its Plan entry
// intact, but removes unfinished-work relevance until the task is reopened.
function activePlanWork(state) {
  const items=[];
  if (!state?.plan?.entries.length) return items;
  const tasks=new Map(state.tasks.map(task=>[task.id,task]));
  for (const entry of state.plan.entries) {
    if (entry.missing) continue;
    if (entry.kind==='task') {
      const task=tasks.get(entry.ref);
      if (!task || task.done || !task.owner) continue;
      const path=!task.missingLocation && workspaceIncludes(state,task.owner,task.location) ? task.location : '';
      items.push({kind:'task',owner:task.owner,path});
    } else {
      items.push({kind:entry.kind,owner:physicalWorkspace(entry.ref),path:entry.ref});
    }
  }
  return items;
}

function workspacePlanTiers(state) {
  const tiers=new Map();
  for (const {kind,owner} of activePlanWork(state)) {
    if (kind==='workspace') tiers.set(owner,0);
    else if (!tiers.has(owner)) tiers.set(owner,1);
  }
  return tiers;
}
module.exports={activePlanWork,workspacePlanTiers};
