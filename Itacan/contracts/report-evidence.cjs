// Only actions recorded by the task, document and workspace writers can supply evidence.
const actions = new Set(['task','step','created','edited','renamed','moved','deleted','project-created','project-renamed','project-deleted']);

const isArchivedReport = report => !!(report.removed || report.removedWorkspace);
const {validDay} = require('./calendar-time.cjs');

// Older duplicate owner/day records may arrive in any order. Keep the
// editor, source links and Project feed on the same live revision.
function reportsByDay(reports,owner,day) {
  const latest=new Map();
  for(const record of reports) {
    if(record.owner!==owner || (day && record.day!==day) || isArchivedReport(record))continue;
    const previous=latest.get(record.day);
    if(!previous || record.updated>previous.updated)latest.set(record.day,record);
  }
  return latest;
}
const liveReport=(reports,owner,day)=>reportsByDay(reports,owner,day).get(day);

function countsOnRecordedDay(event) {
  return !event.removedWorkspace && (!event.reopened ||
    (validDay(event.reopenedOn) && event.reopenedOn > event.day));
}

function recordedWork(activity, day) {
  return activity.filter(event => event.day === day && actions.has(event.action) && countsOnRecordedDay(event));
}

function snapshot({at,action,path,recordedPath,title,taskId,step,stepId}) {
  return {at,action,path:recordedPath || path,title,...(taskId ? {taskId} : {}),...(step ? {step} : {}),...(stepId ? {stepId} : {})};
}

module.exports = {isArchivedReport,liveReport,reportsByDay,recordedWork,snapshot,countsOnRecordedDay};
