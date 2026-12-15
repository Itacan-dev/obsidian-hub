// Only actions recorded by the task, document and workspace writers can supply evidence.
const actions = new Set(['task','step','created','edited','renamed','moved','deleted','project-created','project-renamed','project-deleted']);

const isArchivedReport = report => !!(report.removed || report.removedWorkspace);

function recordedWork(activity, day) {
  return activity.filter(event => event.day === day && actions.has(event.action) && !event.removedWorkspace &&
    (!event.reopened || event.reopenedOn > day));
}

function snapshot({at,action,path,recordedPath,title,taskId,step,stepId}) {
  return {at,action,path:recordedPath || path,title,...(taskId ? {taskId} : {}),...(step ? {step} : {}),...(stepId ? {stepId} : {})};
}

module.exports = {isArchivedReport,recordedWork,snapshot};
