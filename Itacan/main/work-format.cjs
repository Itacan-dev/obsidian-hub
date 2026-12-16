const {choices} = require('../contracts/preferences.cjs');
const {managedArtwork} = require('./category-artwork.cjs');
const {civilDay} = require('../contracts/plan-time.cjs');
const {validEvent} = require('./events.cjs');
const {validRoadmaps} = require('./project-planning.cjs');
const {validDay} = require('../contracts/calendar-time.cjs');
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string';
const strings = value => Array.isArray(value) && value.every(text);
const timestamp = value => text(value) && Number.isFinite(Date.parse(value));
const explorer = value => record(value) && strings(value.expanded) &&
  (value.folder === undefined || text(value.folder)) && (value.order === undefined || strings(value.order));

function validLayout(layout) {
  if (!record(layout) || !Array.isArray(layout.panes) || !Number.isInteger(layout.active) || !layout.panes[layout.active]) return false;
  if (layout.expanded !== undefined && !strings(layout.expanded) || layout.explorer !== undefined && !explorer(layout.explorer)) return false;
  if ([layout.workspace,layout.folder].some(path => path !== undefined && !text(path))) return false;
  return layout.panes.every(pane => record(pane) && strings(pane.tabs) && (pane.file == null || text(pane.file)) &&
    (pane.file ? pane.tabs.includes(pane.file) : !pane.tabs.length) &&
    (pane.views === undefined || record(pane.views)));
}

function plan(value) {
  if (!record(value) || !text(value.id) || !text(value.note) || !/^\d{4}-\d\d-\d\d$/.test(value.day)) return false;
  if(value.finishedDay!==undefined && (!validDay(value.finishedDay) || value.finishedDay<'0001-01-01'))return false;
  const day = new Date(value.day + 'T00:00:00Z');
  if (!Number.isFinite(+day) || day.toISOString().slice(0,10) !== value.day) return false;
  // Version 0.2 Plans only had id, day, note and entries before they finished.
  if ([value.started,value.endsAt,value.finished,value.assignedAt,value.recordedAt].some(at => at !== undefined && !timestamp(at))) return false;
  if (value.revision !== undefined && (!Number.isSafeInteger(value.revision) || value.revision<0) ||
      value.occurrenceId !== undefined && !text(value.occurrenceId)) return false;
  return Array.isArray(value.entries) && value.entries.every(entry => record(entry) && text(entry.id) &&
    (entry.owner===undefined || text(entry.owner) && /^(Projects|Resources)\/[^/]+$/.test(entry.owner)) &&
    (entry.removedWorkspace===undefined || typeof entry.removedWorkspace==='boolean') &&
    ['task','note','file','workspace'].includes(entry.kind) && text(entry.ref) && text(entry.label));
}

function oath(value) {
  if (value?.model==='plan-time') return require('./oath.cjs').validateTimeOath(value,!!value.endedAt);
  return record(value) && text(value.id) && text(value.owner) && text(value.day) && timestamp(value.startsAt) &&
    ['manual','duration','tasks'].includes(value.condition) && strings(value.taskIds) &&
    Array.isArray(value.selected) && value.selected.every(task => record(task) && text(task.id) && text(task.title)) &&
    Array.isArray(value.rests) && value.rests.every(rest => record(rest) && timestamp(rest.start) &&
      (rest.end === undefined || timestamp(rest.end))) &&
    (value.startedAt == null || timestamp(value.startedAt)) && (value.endsAt === undefined || timestamp(value.endsAt));
}
function scheduledPlan(value) {
  if (!plan(value) || !timestamp(value.assignedAt) || value.assignedAt!==new Date(value.assignedAt).toISOString() ||
      typeof value.timeZone!=='string' || value.started!=null || value.endsAt!=null ||
      !Number.isSafeInteger(value.revision) || !value.entries.length && !value.note.trim()) return false;
  try {return civilDay(Date.parse(value.assignedAt),value.timeZone)===value.day;}
  catch {return false;}
}

function validateStoredWork(state) {
  if (!record(state) || ![1,2].includes(state.version) || !Array.isArray(state.tasks) || !Array.isArray(state.inbox)) throw Error('Unknown library work format.');
  function invalid(field) { throw Error('Invalid library ' + field + '. Preserve the work file for recovery.'); }
  if(state.roadmaps!==undefined && !validRoadmaps(state.roadmaps))invalid('Project roadmaps');
  const categories = state.projectCategories === undefined ? [] : state.projectCategories;
  if (!Array.isArray(categories) || categories.some(category => !record(category) || !text(category.id) || !category.id ||
      !text(category.name) || !category.name.trim() || !(category.artwork === '' || managedArtwork.test(category.artwork)) ||
      !strings(category.folders) || category.folders.some(folder => !/^Resources\/[^/]+\/[^/]+/.test(folder))) ||
      new Set(categories.map(category => category.id)).size !== categories.length ||
      new Set(categories.map(category => category.name.normalize('NFC').toLowerCase())).size !== categories.length) invalid('Project categories');
  if (state.projectCategoriesByPath !== undefined && (!record(state.projectCategoriesByPath) ||
      Object.entries(state.projectCategoriesByPath).some(([project,id]) => !/^Projects\/[^/]+$/.test(project) || !text(id) || !id)))
    invalid('Project category membership');
  if (state.revision !== undefined && (!Number.isSafeInteger(state.revision) || state.revision < 0)) invalid('revision');
  if (state.researchFolderMigrated !== undefined && state.researchFolderMigrated !== true) invalid('Research migration receipt');
  if (state.recentProjects !== undefined && (!strings(state.recentProjects) ||
      state.recentProjects.some(project=>!/^Projects\/[^/]+$/.test(project)) ||
      new Set(state.recentProjects).size !== state.recentProjects.length)) invalid('recent Projects');
  for (const key of ['projectSort','homeTaskGrouping','workspaceTaskGrouping']) {
    if (state.settings?.[key] !== undefined && !choices[key].includes(state.settings[key])) invalid(key);
  }
  if (state.lastLayout != null && !validLayout(state.lastLayout)) invalid('last layout');
  if (state.settings?.filesPreviewOpen !== undefined && typeof state.settings.filesPreviewOpen !== 'boolean') invalid('Files preview preference');
  if (state.plan != null && !plan(state.plan)) invalid('Plan');
  if (state.version === 2) {
    if (!Array.isArray(state.scheduledPlans) || state.scheduledPlans.some((p,i)=>!scheduledPlan(p) ||
        i>0 && state.scheduledPlans[i-1].assignedAt>p.assignedAt)) invalid('scheduled Plans');
    const editable = [state.plan,...state.scheduledPlans].filter(Boolean);
    if (new Set(editable.map(p=>p.id)).size!==editable.length) invalid('duplicate Plan IDs');
    const starts = editable.map(p=>p.assignedAt || p.started).filter(Boolean).map(Date.parse);
    if (new Set(starts).size!==starts.length) invalid('duplicate Plan starts');
    if (state.oath && (state.oath.model!=='plan-time' || state.oath.planId!==state.plan?.id)) invalid('bound Oath');
  } else if (state.oath?.model==='plan-time' || state.scheduledPlans!==undefined) invalid('work format version');
  if (state.lifecycleReceipts!==undefined && (!Array.isArray(state.lifecycleReceipts) ||
      state.lifecycleReceipts.some(receipt=>!record(receipt) || !text(receipt.id) || !text(receipt.digest)))) invalid('lifecycle receipts');
  if (state.oath != null && (!oath(state.oath) || !['scheduled','active','rest'].includes(state.oath.status) ||
      state.oath.status === 'rest' && (!timestamp(state.oath.restUntil) || !state.oath.rests.length))) invalid('Oath');
  const capture = item => record(item) && text(item.id) && (text(item.text) || text(item.name));
  const lists = {
    events: validEvent,
    tasks: item => record(item) && text(item.id) && text(item.title) && text(item.owner) && Array.isArray(item.steps) &&
      item.steps.every(step => record(step) && text(step.text)),
    inbox: capture, quickFiles: capture,
    history: item => plan(item) && timestamp(item.finished),
    presets: item => record(item) && text(item.name) && validLayout(item.layout),
    reports: item => record(item) && text(item.day) && text(item.owner) && text(item.updated),
    activity: item => record(item) && text(item.day) && text(item.owner) && text(item.action),
    oathHistory: item => oath(item) && timestamp(item.endedAt) && text(item.status),
    playlist: text
  };
  for (const [field,valid] of Object.entries(lists)) {
    if (state[field] !== undefined && (!Array.isArray(state[field]) || !state[field].every(valid))) invalid(field);
  }
  if (state.events && new Set(state.events.map(event=>event.id)).size!==state.events.length) invalid('duplicate event IDs');
  const maps = {workspaceLayouts:validLayout, explorers:explorer, sharedFolders:strings, projectOrder:strings};
  for (const [field,valid] of Object.entries(maps)) {
    if (state[field] !== undefined && (!record(state[field]) || !Object.values(state[field]).every(valid))) invalid(field);
  }
}

module.exports = {validateStoredWork,validLayout};
