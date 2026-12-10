export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const strokes = {
  paperclip: 'm21 11-9.5 9.5a6 6 0 0 1-8.5-8.5l10-10a4 4 0 0 1 5.7 5.7l-10 10a2 2 0 0 1-2.8-2.8l9.4-9.4',
  folderInput: 'M3 9V5h6l2 2h9v13H3v-3 M2 13h12m-4-4 4 4-4 4',
  check: 'm4 12 5 5L20 6',
  calendar: 'M3 5h18v16H3z M7 3v5m10-5v5M3 11h18',
  flag: 'M5 21V4q4-3 8 0t7 0v9q-4 3-7 0t-8 0',
  lines: 'M4 6h16M4 12h16M4 18h10',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v6 M12 7h.01',
  repeat: 'm17 2 4 4-4 4M21 6H7a4 4 0 0 0-4 4m4 12-4-4 4-4m-4 4h14a4 4 0 0 0 4-4',
  folderPlus: 'M3 7V5h7l2 2h9v12H3ZM12 10v6m-3-3h6',
  notePlus: 'M6 3h8l4 4v14H6ZM12 10v6m-3-3h6',
  folder: 'M3 7V5h7l2 2h9v12H3Z',
  note: 'M6 3h8l4 4v14H6Z M14 3v5h4 M9 12h6 M9 16h6',
  plus: 'M12 5v14 M5 12h14',
  'list-plus': 'M3 5h16M3 11h10M3 17h7m8-5v9m-4.5-4.5h9',
  trash: 'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15 M10 10v7m4-7v7',
  timer: 'M9 2h6m-3 0v3m6 1 2-2 M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M12 9v5l3 2',
  scroll: 'M5 4h12a3 3 0 0 1 3 3v1h-5V7a3 3 0 0 1 2-3 M5 4a3 3 0 0 1 3 3v11a3 3 0 0 1-6 0v-1h12v1a3 3 0 0 0 6 0V8 M5 21h12',
  'calendar-days': 'M5 4h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM7 2v4m10-4v4M3 10h18m-14 4h.01M12 14h.01M17 14h.01M7 17h.01M12 17h.01',
  goal: 'M12 13V2l7 4-7 4 M20 11a8 8 0 1 1-13-5 M16 12a4 4 0 1 1-8 0',
  'list-todo': 'M3 4h4v4H3z M11 6h10 M2.5 15l2 2 4-5 M11 15h10',
  'folder-kanban': 'M3 5h6l2 2h9q1 0 1 2v10q0 1-2 1H5q-2 0-2-2z M7 11v4m5-4v6m5-6v2',
  rocket: 'M12 16l-4-4c2-6 7-10 13-10 0 6-4 11-9 14ZM8 12H3c1-4 4-6 8-6m1 10v5c4-1 6-4 6-8 M6 16q-3 0-3 5 5 0 5-3 M17 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  'folder-tree': 'M3 3v15h6M3 7h6 M10 3h4l2 2h5v5H10z M10 14h4l2 2h5v5H10z',
  'maximize-2': 'M15 3h6v6m0-6-7 7 M9 21H3v-6m0 6 7-7',
  'minimize-2': 'M21 3l-7 7m0-6v6h6 M3 21l7-7m0 6v-6H4',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  chevron: 'm9 5 7 7-7 7',
  close: 'm6 6 12 12 M18 6 6 18',
  down: 'm5 9 7 7 7-7',
  left: 'm15 5-7 7 7 7',
  sortArrows: 'M7 20V4m-4 4 4-4 4 4 M17 4v16m-4-4 4 4 4-4',
  filter: 'M3 5h18l-7 8v5l-4 2v-7z',
  image: 'M3 4h18v16H3z M4 17l5-6 4 4 3-3 4 5 M15 8h1',
  table: 'M3 4h18v16H3z M3 9h18 M3 14h18 M10 9v11',
  pdf: 'M5 3h10l4 4v14H5z M14 3v5h5 M8 17q4-6 4-8-1 6 4 7-5-2-8 1',
  arrowUp: 'M12 19V5m-6 6 6-6 6 6',
  arrowDown: 'M12 5v14m-6-6 6 6 6-6',
  pagePen: 'M13 21H4V3h9l4 4v2 M12 3v5h5 M10 19l1-4 8-8 3 3-8 8z',
  panelOpen: 'M3 4h18v16H3z M9 4v16 M13 9l3 3-3 3',
  panelClose: 'M3 4h18v16H3z M9 4v16 M17 9l-3 3 3 3',
  file: 'M6 3h8l4 4v14H6Z M14 3v5h4',
  shieldUser: 'M12 2 3.5 5.5V12c0 4.5 4 8.3 8.5 10 4.5-1.7 8.5-5.5 8.5-10V5.5Z M14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0 M7.5 16q4.5-5 9 0',
  bolt: 'm14 2-11 12h8l-1 8 11-13h-8z',
  inboxTray: 'M3 14 6 5h12l3 9v6H3z M3 14h5l2 3h4l2-3h5',
  clipboardPen: 'M9 4H5v17h10 M15 4h3v4 M9 2h6v4H9z M11 18l1-4 7-7 3 3-7 7z',
  chartColumns: 'M5 20V10m7 10V4m7 16v-7',
  clipboardCheck: 'M9 4H5v17h14V4h-4 M9 2h6v4H9z M8 13l3 3 5-6',
  gear: 'm10 3 .6-1h2.8l.6 2 2 .9 2-.6 2 2-.8 2.1 1 2 1.8.6v2.8l-2 .6-.9 2 .6 2-2 2-2.1-.8-2 1-.6 1.8h-2.8l-.6-2-2-.9-2 .6-2-2 .8-2.1-1-2-1.8-.6v-2.8l2-.6.9-2-.6-2 2-2 2.1.8 2-1z M15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0'
};
// The action owner chooses intent. Each mapping pairs one drawing with one size role.
const icons = {
  chooseCaptureFiles: ['paperclip','command'],
  fileAttachments: ['folderInput','command'],
  backToItems: ['left','command'],
  currentSort: ['check', 'command'],
  add: ['plus', 'command'],
  panelCalendar: ['calendar-days','panel'],
  panelPlan: ['goal','panel'],
  planFinished: ['check','object'],
  planHistory: ['calendar-days','object'],
  planScheduled: ['timer','object'],
  panelTasks: ['list-todo','panel'],
  panelWorkspaces: ['folder-kanban','panel'],
  panelProgress: ['rocket','panel'],
  panelFiles: ['folder-tree','panel'],
  expandPanel: ['maximize-2','command'],
  collapsePanel: ['minimize-2','command'],
  createNote: ['notePlus', 'command'],
  createFolder: ['folderPlus', 'command'],
  appendToNote: ['pagePen', 'command'],
  sortFiles: ['sortArrows', 'command'],
  filterCaptures: ['filter','command'],
  sortCaptures: ['sortArrows','command'],
  captureTask: ['list-todo','command'],
  discardStagedAttachment: ['close','compact-command'],
  deselectInboxAttachment: ['close','compact-command'],
  capturedImage: ['image','object'],
  capturedTable: ['table','object'],
  capturedPdf: ['pdf','object'],
  sortAscending: ['arrowUp','compact-command'],
  sortDescending: ['arrowDown','compact-command'],
  setDate: ['calendar', 'command'],
  importance: ['flag', 'command'],
  description: ['lines', 'command'],
  taskDescription: ['info','compact-command'],
  taskConfigured: ['check','compact-command'],
  removeTaskStep: ['close','compact-command'],
  windowTask: ['list-todo','window'],
  recurrence: ['repeat', 'command'],
  openItem: ['arrow', 'command'],
  dismissWindow: ['close', 'command'],
  windowName: ['pagePen','window'],
  windowOath: ['shieldUser','window'],
  windowPlanner: ['goal','window'],
  windowPlanPicker: ['list-plus','window'],
  deletePlan: ['trash','command'],
  removePlanItem: ['close','compact-command'],
  editPlan: ['pagePen','compact-command'],
  pathSeparator: ['chevron','disclosure'],
  oathDuration: ['timer','object'],
  oathConditions: ['shieldUser','object'],
  oathEnding: ['check','object'],
  oathDeclaration: ['scroll','window'],
  windowProject: ['folderPlus','window'],
  windowProjectCategory: ['folder-kanban','window'],
  windowInbox: ['inboxTray','window'],
  windowStatistics: ['chartColumns','window'],
  windowQuickAdd: ['bolt','window'],
  windowLocation: ['folder','window'],
  windowFilePreview: ['file','window'],
  windowReport: ['clipboardCheck','window'],
  windowSettings: ['gear','window'],
  closeDocument: ['close', 'compact-command'],
  showRail: ['panelOpen', 'command'],
  hideRail: ['panelClose', 'command'],
  previousPeriod: ['left', 'compact-command'],
  nextPeriod: ['chevron', 'compact-command'],
  discloseClosed: ['chevron', 'disclosure'],
  discloseOpen: ['down', 'disclosure'],
  folder: ['folder', 'object'],
  note: ['note', 'object'],
  file: ['file', 'object'],
  oath: ['shieldUser','bar-command'],
  quickAdd: ['bolt','bar-command'],
  inbox: ['inboxTray','bar-command'],
  logProgress: ['clipboardPen','bar-command'],
  settings: ['gear','bar-command']
};

export function icon(name) {
  if (!Object.hasOwn(icons, name)) throw new Error('Unknown icon intent "' + name + '". Check the mapping in renderer/ui/elements.js.');
  const [drawing, role] = icons[name];
  if (!Object.hasOwn(strokes, drawing)) throw new Error('Missing drawing "' + drawing + '" for icon intent "' + name + '".');
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'icon');
  svg.dataset.intent = name;
  svg.dataset.iconRole = role;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', strokes[drawing]);
  svg.append(path);
  return svg;
}

export function report(error) {
  const inline = [...document.querySelectorAll('dialog[open]')].at(-1)?.querySelector('.form-error');
  if (inline) { inline.textContent = error.message || String(error); return; }
  const message = document.querySelector('#message');
  message.textContent = error.message || String(error);
  message.hidden = false;
  message.onclick = () => { message.hidden = true; };
}

export function button(label, action, { appearance = '', variant = '', symbol } = {}) {
  const control = el('button', ['button', appearance, variant].filter(Boolean).join(' '));
  control.type = 'button';
  if (symbol) control.append(icon(symbol));
  control.append(document.createTextNode(label));
  let running = false;
  control.addEventListener('click', async () => {
    if (running) return;
    running = true;
    try { await action(); } catch (error) { report(error); }
    finally { running = false; }
  });
  return control;
}
export function quietIconCommand(label,symbol,action) {
  const control = button('',action,{appearance:'quiet',symbol});
  control.setAttribute('aria-label',label);
  control.title = label;
  return control;
}
export function isoWeek(now) {
  const day = new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
  day.setUTCDate(day.getUTCDate()+4-(day.getUTCDay() || 7));
  return Math.ceil(((day-Date.UTC(day.getUTCFullYear(),0,1))/86400000+1)/7);
}
export function dashboardDate(now = new Date()) {
  const week = isoWeek(now);
  const result = el('div','dashboard-date');
  const date = new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  result.append(el('div','',date.format(now)),el('small','muted','Week '+week));
  return result;
}
