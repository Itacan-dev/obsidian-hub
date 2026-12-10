const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const {workspaceIncludes,taskInWorkspace} = require('../contracts/workspace.cjs');
const {oathOwners,oathAllowsTask} = require('../contracts/oath-scope.cjs');

function date(value) {
  if (!value) return '';
  const parsed = new Date(value + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value) throw Error('Choose a valid date.');
  return value;
}
function time(value, day) {
  if (!value) return '';
  if (!day || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw Error('A time needs a date.');
  return value;
}
async function saveTask(state, values, library) {
  const owner = values.owner;
  if (typeof owner !== 'string' || owner.split('/').length !== 2 || !(await fs.stat(await library.resolve(owner))).isDirectory()) throw Error('Choose a workspace.');
  const location = values.location || '';
  if (location) {
    if (!workspaceIncludes(state,owner,location)) throw Error('Choose a location in the task workspace.');
    await library.resolve(location, 3);
  }
  const title = values.title.trim();
  if (!title) throw Error('Give the task a title.');
  const start = date(values.start), due = date(values.due);
  const until = date(values.until), planned = date(values.planned);
  const untilTime = time(values.untilTime,until), plannedTime = time(values.plannedTime,planned);
  const startTime = time(values.startTime, start), dueTime = time(values.dueTime, due);
  if (start && due && start + (startTime || '00:00') > due + (dueTime || '23:59')) throw Error('Start must precede the due date.');
  if (start && until && start + (startTime || '00:00') > until + (untilTime || '23:59')) throw Error('The work window must end after its start.');
  const repeat = values.repeat || '';
  const interval = Number(values.interval || 1);
  if (!['', 'daily', 'weekly'].includes(repeat) || repeat && (!(start || due) || startTime || dueTime ||
    !Number.isInteger(interval) || interval < 1 || interval > 366)) throw Error('Repeating tasks need a date, a whole interval from 1 to 366, and no time.');
  if (!['', 'Should do', 'Must do'].includes(values.importance || '')) throw Error('Unknown importance.');
  const old = values.id ? findTask(state, values.id) : null;
  if (old && state.oath?.taskIds.includes(old.id) &&
      !oathOwners(state.oath).some(scope => taskInWorkspace(state,scope,{owner,location}))) {
    throw Error('Keep this task in the Oath workspace until the commitment ends.');
  }
  const task = {
    id: old?.id || randomUUID(), title, owner, location, description: String(values.description || ''),
    start, due, startTime, dueTime, until, untilTime, planned, plannedTime, importance: values.importance || '', repeat, interval,
    steps: (values.steps || []).map((step, index) => {
      const existing=old?.steps?.find(s=>s.id && s.id===step.id);
      const legacy=!values.expected && old?.steps?.[index];
      const id=existing?.id || (legacy?.text===step.text && legacy.id) || randomUUID();
      return {id, text:step.text.trim(), done:!!step.done};
    }).filter(step => step.text),
    done: old?.done || false, successor: old?.successor || null
  };
  if (old) {
    Object.assign(old, task);
    if (old.missingOwner && owner) delete old.missingOwner;
    if (old.missingLocation && (location || values.expected?.missingLocation && !values.missingLocation)) delete old.missingLocation;
  }
  else state.tasks.push(task);
  if (typeof values.done==='boolean') setCompleted(state,task.id,values.done);
  return old || task;
}
function findTask(state, id) {
  const task = state.tasks.find(item => item.id === id);
  if (!task) throw Error('Task is unavailable.');
  return task;
}
function setCompleted(state, id, done) {
  const task = findTask(state, id);
  if (typeof done !== 'boolean') throw Error('Choose a completion state.');
  if (task.done === done) return;
  task.done = done;
  if (!task.done || !task.repeat || task.successor) return;
  const next = structuredClone(task);
  next.id = randomUUID();
  next.done = false;
  for (const step of next.steps) step.done = false;
  const offset = task.interval * (task.repeat === 'weekly' ? 7 : 1);
  for (const field of ['start', 'due','until','planned']) {
    if (!next[field]) continue;
    const day = new Date(next[field] + 'T00:00:00Z');
    day.setUTCDate(day.getUTCDate() + offset);
    next[field] = day.toISOString().slice(0, 10);
  }
  task.successor = next.id;
  state.tasks.push(next);
}
async function taskAction(state, action, data, library) {
  const current = data.id && findTask(state,data.id);
  const oath = state.oath;
  if (oath?.status==='active') {
    if (current && !oathAllowsTask(state,current) ||
        ['attach','save'].includes(action) && !oathAllowsTask(state,data)) {
      throw Error('Choose a task in the active Oath workspace.');
    }
  }
  if(data.expected && !isDeepStrictEqual(current,data.expected)) throw Error('This task changed. Reopen it to review the latest version.');
  if (action==='attach') {
    if (!current) throw Error('Choose an existing task.');
    await saveTask(state,{...current,owner:data.owner,location:data.location || ''},library);
    delete current.missingLocation;
    return;
  }
  if (action === 'save') return saveTask(state, data, library);
  if (action === 'step') {
    const steps = findTask(state,data.id).steps;
    const step = data.stepId ? steps.find(s => s.id === data.stepId) : steps[data.index];
    if (!step) throw Error('Task step is unavailable.');
    step.id ||= randomUUID();
    step.done = !!data.done;
    return;
  }
  if (action === 'complete') return setCompleted(state,data.id,data.done);
  if (action === 'toggle') return setCompleted(state,data.id,!findTask(state,data.id).done);
  if (action !== 'delete') throw Error('Unknown task action.');
  const task = findTask(state, data.id);
  if (state.oath?.taskIds.includes(task.id)) throw Error('This task is selected for an Oath. End that commitment before deleting it.');
  for (const plan of [state.plan, ...(state.scheduledPlans || [])].filter(Boolean)) {
    for (const entry of plan.entries) {
      if (entry.kind === 'task' && entry.ref === task.id && !entry.missing) {
        entry.missing = true;
        entry.label = task.title;
        if (state.version === 2) plan.revision = (plan.revision || 0) + 1;
      }
    }
  }
  state.tasks = state.tasks.filter(t => t.id !== task.id);
}
module.exports = { taskAction, findTask };
