const fs = require('node:fs/promises');
const { today } = require('./plan.cjs');
const { validDay } = require('../contracts/calendar-time.cjs');
const { oathAllows } = require('../contracts/oath-scope.cjs');
const { isArchivedReport, liveReport, recordedWork, snapshot } = require('../contracts/report-evidence.cjs');

function recordActivity(state, action, path, details = {}) {
  const at = new Date();
  const events = state.activity ||= [];
  const owner = details.owner || path.split('/').slice(0,2).join('/');
  const event = {day:today(at), at:at.toISOString(), action, owner, path, title:path.split('/').at(-1), ...details};
  if (action === 'edited') {
    const previous = events.findIndex(e => e.action === action && e.path === path && e.day === event.day &&
      !e.removed && e.owner === owner && at - Date.parse(e.at) < 600000);
    if (previous !== -1) events.splice(previous,1);
  }
  events.unshift(event);
}

function recordTaskChanges(state, before, task, editedSteps) {
  if (!task) return;
  const details = {owner:task.owner, taskId:task.id, title:task.title};
  const path = task.location || task.owner;
  function transition(action,wasDone,done,step) {
    if (!!wasDone===!!done) return;
    if(done) recordActivity(state,action,path,{...details,...(step?{step:step.text,stepId:step.id}:{})});
    else {
      const previous=state.activity?.find(e=>e.action===action && e.taskId===task.id && !e.reopened && (!step || e.stepId===step.id));
      if(previous) {
        previous.reopened=true;
        previous.reopenedOn=today();
      }
    }
  }
  transition('task',before?.done,task.done);
  task.steps.forEach((step,index)=>{
    // Older steps can lack IDs. The live editor retains their original slots
    // through reordering. New draft rows have no previous completion state.
    const original=before?.steps?.[editedSteps ? editedSteps[index]?.originalIndex : index];
    const prior=before?.steps?.find(s=>s.id && s.id===step.id) || (!original?.id && original);
    transition('step',prior?.done,step.done,step);
  });
}

async function saveReports(state, {day,entries}, library) {
  if (entries.some(entry=>!oathAllows(state,entry.owner))) {
    throw Error('This report includes a workspace outside the active Oath.');
  }
  const current=today();
  if (!validDay(day) || day<'0001-01-01' || day>current) throw Error('Choose today or an earlier date.');
  const reports = state.reports ||= [];
  const isToday=day===current;
  let recorded;
  const owners=new Set();
  for (const {owner,score,summary,expected} of entries) {
    if (owners.has(owner)) throw Error('Duplicate report workspace.');
    owners.add(owner);
    if (typeof owner !== 'string' || owner.split('/').length !== 2) throw Error('Choose a workspace.');
    if (score !== null && (!Number.isInteger(score) || score < 0 || score > 4)) throw Error('Choose a rating from 0 to 4.');
    if (typeof summary !== 'string' || summary.length > 1000) throw Error('Use up to 1000 characters for the reflection.');
    const occurrences=reports.filter(r=>r.owner===owner && r.day===day);
    const previous=liveReport(occurrences,owner,day);
    if ((previous?.updated || null) !== expected) throw Error('This report changed. Reopen it to review the latest version.');
    const folder=await library.resolve(owner);
    // On case-insensitive volumes a spelling alias must not create another
    // report identity for the same live workspace.
    if (!(await fs.stat(folder)).isDirectory() || library.relativePath(await fs.realpath(folder))!==owner) {
      throw Error('The workspace is unavailable.');
    }
    const note = summary.trim();
    if (score === null && !note) {
      // Clearing the live owner/day must not make an older duplicate reappear.
      for (const record of occurrences) {
        if (!isArchivedReport(record)) reports.splice(reports.indexOf(record),1);
      }
    } else {
      const stamp=new Date(occurrences.reduce((at,r)=>Math.max(at,(Date.parse(r.updated) || 0)+1),Date.now())).toISOString();
      const report=previous || {day,owner,created:stamp};
      // Editing an older snapshot, including one without evidence, never reads current activity.
      if (!previous || isToday) {
        recorded ??= recordedWork(state.activity || [],day);
        report.evidence=recorded.filter(event=>event.owner===owner).map(snapshot);
      }
      Object.assign(report,{score,summary:note,updated:stamp});
      if (!previous) reports.push(report);
    }
  }
}

function moveProgress(state, from, to) {
  const matches = p => p === from || p?.startsWith(from+'/');
  const liveReports=(state.reports || []).filter(r=>!isArchivedReport(r));
  const categoryId=!to && state.projectCategoriesByPath?.[from];
  const category=categoryId && state.projectCategories?.find(c=>c.id===categoryId);
  if (category) for (const report of liveReports) {
    if (report.owner===from) report.archivedCategory={id:category.id,name:category.name};
  }
  for (const record of [...state.activity || [], ...liveReports]) {
    if (record.removedWorkspace) continue;
    if (matches(record.owner)) {
      if (to) record.owner = to + record.owner.slice(from.length);
      else {record.removed = true;record.removedWorkspace = true;}
    }
    if (!record.removed && matches(record.path)) {
      if (to) {
        record.recordedPath ??= record.path;
        record.path = to + record.path.slice(from.length);
      }
      else record.removed = true;
    }
  }
}
// Statistics reads note metadata only when its window is opened.
async function statisticsNotes(library) {
  const home=await library.home();
  const notes=[];
  async function visit(folder,owner) {
    for (const entry of await library.entries(folder,2,true)) {
      if (entry.kind==='folder') await visit(entry.path,owner);
      else if (entry.kind==='note') notes.push({path:entry.path,owner,day:today(new Date(entry.ctime))});
    }
  }
  for (const space of [...home.projects,...home.resources,...home.extraResources]) await visit(space.path,space.path);
  return notes;
}
module.exports = {statisticsNotes,recordActivity,recordTaskChanges,saveReports,moveProgress};
