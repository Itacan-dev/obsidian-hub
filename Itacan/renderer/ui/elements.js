import {createElement, icons} from 'lucide';
import {iconNames} from './icon-names.mjs';

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const iconRoles = {
  panelCalendar: 'panel',
  panelPlan: 'panel',
  panelTasks: 'panel',
  panelWorkspaces: 'panel',
  panelProgress: 'panel',
  panelRoadmap: 'panel',
  roadmapOptions: 'compact-command',
  roadmapAdd: 'compact-command',
  roadmapTask: 'object',
  roadmapStep: 'object',
  roadmapPlan: 'object',
  panelFiles: 'panel',
  planFinished: 'object',
  planHistory: 'object',
  planTask: 'object',
  planWorkspace: 'object',
  planClock: 'object',
  planScheduled: 'object',
  capturedImage: 'object',
  capturedTable: 'object',
  capturedPdf: 'object',
  oathDuration: 'object',
  oathConditions: 'object',
  oathEnding: 'object',
  folder: 'object',
  note: 'object',
  file: 'object',
  treeFolderClosed: 'object',
  treeFolderOpen: 'object',
  treeMarkdown: 'object',
  treeImage: 'object',
  treePdf: 'object',
  treeTable: 'object',
  treeFile: 'object',
  discardStagedAttachment: 'compact-command',
  deselectInboxAttachment: 'compact-command',
  sortAscending: 'compact-command',
  sortDescending: 'compact-command',
  taskDescription: 'compact-command',
  taskConfigured: 'compact-command',
  removeTaskStep: 'compact-command',
  removeFieldValue: 'compact-command',
  removePlanItem: 'compact-command',
  editPlan: 'compact-command',
  finishPlan: 'compact-command',
  closeDocument: 'compact-command',
  previousPeriod: 'compact-command',
  nextPeriod: 'compact-command',
  windowTask: 'window',
  windowEvent: 'window',
  windowName: 'window',
  windowOath: 'window',
  windowPlanner: 'window',
  windowPlanPicker: 'window',
  oathDeclaration: 'window',
  windowProject: 'window',
  windowProjectCategory: 'window',
  windowInbox: 'window',
  windowStatistics: 'window',
  windowQuickAdd: 'window',
  windowLocation: 'window',
  windowFilePreview: 'window',
  windowReport: 'window',
  windowSettings: 'window',
  pathSeparator: 'disclosure',
  discloseClosed: 'disclosure',
  discloseOpen: 'disclosure',
  oath: 'bar-command',
  quickAdd: 'bar-command',
  inbox: 'bar-command',
  logProgress: 'bar-command',
  settings: 'bar-command',
};

export function icon(intent) {
  if (!Object.hasOwn(iconNames, intent)) {
    throw new Error('Unknown icon intent "' + intent + '". Check renderer/ui/icon-names.mjs.');
  }
  const name = iconNames[intent];
  const key = typeof name === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)
    ? name.replace(/(^|-)([a-z0-9])/g, (_, separator, letter) => letter.toUpperCase())
    : '';
  if (!Object.hasOwn(icons, key)) {
    throw new Error('Unavailable Lucide icon "' + name + '" for "' + intent + '". Check renderer/ui/icon-names.mjs against the installed lucide version.');
  }
  return createElement(icons[key], {
    class: 'icon', 'aria-hidden': 'true', 'data-intent': intent,
    'data-icon-role': iconRoles[intent] || 'command'
  });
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
