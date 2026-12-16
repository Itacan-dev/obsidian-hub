const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const { atomicReplace } = require('./library.cjs');
const { taskAction } = require('./tasks.cjs');
const { eventAction } = require('./events.cjs');
const { saveReports, recordTaskChanges, moveProgress } = require('./progress.cjs');
const { today, expired, finish, planAction, reconcilePlans, nextPlanBoundary } = require('./plan.cjs');

const { setPlaylist, rewriteMusicRefs } = require('./music.cjs');
const { protectFormat, protectWorkFormat } = require('./library-format.cjs');
const { validateStoredWork } = require('./work-format.cjs');
const { workspaceContext } = require('../contracts/workspace.cjs');
const { finishedEntryOwner } = require('../contracts/project-history.cjs');
const { oathAllows, oathAllowsEventChanges } = require('../contracts/oath-scope.cjs');
const { recoverMove, serialize } = require('./recovery.cjs');
const {migrateResearchFolder} = require('./research-resource.cjs');
const { oathAction, advanceOath, refreshOathSources, moveOath } = require('./oath.cjs');
const { roadmapAction, moveRoadmaps } = require('./project-planning.cjs');
const { migrateAppearance } = require('../contracts/preferences.cjs');
const { setPreferences } = require('./settings.cjs');
const { workspaceAction, relinkDestination, rewriteWorkspaceRefs } = require('./workspaces.cjs');
const { updateLayout } = require('./presets.cjs');
const { categoryAction, rewriteCategoryRefs } = require('./project-categories.cjs');
const { captureAction, inboxAction, fileCapturesAsTasks } = require('./capture-state.cjs');

function empty() {
  return { version: 2, tasks: [], events: [], inbox: [], plan: null, scheduledPlans: [], history: [], presets: [], lastLayout: null };
}
function rewriteRefs(state, from, to) {
  const renamedWorkspace=!!to && from.split('/').length===2 && to.split('/').length===2;
  function rewrite(value) {
    if (value !== from && !value?.startsWith(from + '/')) return value;
    return to ? to + value.slice(from.length) : '';
  }
  moveProgress(state,from,to);
  rewriteMusicRefs(state,from,to);
  moveOath(state,from,to);
  moveRoadmaps(state,from,to);
  rewriteWorkspaceRefs(state,from,to);
  rewriteCategoryRefs(state,from,to);
  for (const cover of Object.values(state.settings?.covers || {})) {
    if (cover.path) cover.path = rewrite(cover.path);
  }
  if (state.workspaceLayouts) state.workspaceLayouts = Object.fromEntries(
    Object.entries(state.workspaceLayouts).filter(([key])=>rewrite(key)).map(([key,value])=>[rewrite(key),value]));
  for(const [status,order] of Object.entries(state.projectOrder || {}))
    state.projectOrder[status]=order.map(rewrite).filter(Boolean);
  if (state.explorers) {
    const views = {};
    for (const [path,view] of Object.entries(state.explorers)) {
      if (rewrite(path)) {
        views[rewrite(path)] = {...view,folder:rewrite(view.folder),expanded:view.expanded.map(rewrite).filter(Boolean)};
        if(view.order) views[rewrite(path)].order=view.order.map(rewrite).filter(p=>p && (renamedWorkspace || p.slice(0,p.lastIndexOf('/'))===rewrite(path)));
      }
    }
    state.explorers = views;
  }
  if (state.lastFolder) state.lastFolder = rewrite(state.lastFolder);
  if (state.projectStatus?.[from]) {
    const status = state.projectStatus[from];
    delete state.projectStatus[from];
    if (to) state.projectStatus[to] = status;
  }
  for (const task of state.tasks) {
    if (task.owner && !rewrite(task.owner)) task.missingOwner = task.owner;
    task.owner = rewrite(task.owner);
    if (task.location && rewrite(task.location) !== task.location) {
      if (!rewrite(task.location)) task.missingLocation = task.location;
      task.location = rewrite(task.location);
      if (task.location && !renamedWorkspace) task.owner = workspaceContext(state,task.location,task.owner);
    }
  }
  for (const plan of [state.plan,...state.scheduledPlans || []].filter(Boolean)) {
    let changed=false;
    for (const entry of plan.entries) {
      if (entry.kind === 'task' || entry.missing) continue;
      const ref = rewrite(entry.ref);
      if (ref===entry.ref) continue;
      changed=true;
      if (!ref) entry.missing = true;
      else {
        const name=ref.split('/').at(-1);
        if (name!==entry.ref.split('/').at(-1)) entry.label=name;
        entry.ref=ref;
      }
    }
    if (changed && state.version===2) plan.revision=(plan.revision || 0)+1;
  }
  for (const plan of state.history) for (const entry of plan.entries) {
    // A managed move may be the last time an old direct file reference
    // and its captured route agree. Retain only provable attribution.
    if (plan.reason==='Finished' && !entry.owner && rewrite(entry.ref)!==entry.ref) {
      const owner=finishedEntryOwner(entry);
      if (owner?.startsWith('Projects/')) entry.owner=owner;
    }
    // Recorded ownership follows a workspace rename, never an individual
    // source's reassignment. A replacement at a trashed path is a new owner.
    if (entry.owner===from && !entry.removedWorkspace) {
      if (to) entry.owner=to;
      else entry.removedWorkspace=true;
    }
    if (entry.kind === 'task' || entry.missing) continue;
    const ref = rewrite(entry.ref);
    if (ref===entry.ref) continue;
    entry.route ||= entry.ref;
    if (ref) entry.ref = ref; else entry.missing = true;
  }
  for (const layout of new Set([state.lastLayout, ...Object.values(state.workspaceLayouts || {}), ...state.presets.map(p => p.layout)].filter(Boolean))) {
    if (layout.workspace) layout.workspace = rewrite(layout.workspace);
    if (layout.explorer) {
      if(layout.explorer.order) layout.explorer.order=layout.explorer.order.map(rewrite).filter(Boolean);
      layout.explorer.folder = rewrite(layout.explorer.folder);
      layout.explorer.expanded = layout.explorer.expanded.map(rewrite).filter(Boolean);
    }
    if (layout.folder) layout.folder = rewrite(layout.folder);
    if (layout.expanded) layout.expanded = layout.expanded.map(rewrite).filter(Boolean);
    for (const pane of layout.panes) {
      if (pane.views) pane.views=Object.fromEntries(Object.entries(pane.views).filter(([file])=>rewrite(file)).map(([file,prefs])=>{
        if (typeof prefs?.workspace==='string') prefs.workspace=rewrite(prefs.workspace);
        return [rewrite(file),prefs];
      }));
      pane.tabs = pane.tabs.map(rewrite).filter(Boolean);
      if (pane.file) pane.file = rewrite(pane.file) || pane.tabs[0] || '';
    }
    if (!to) {
      layout.panes = layout.panes.filter(p => p.file);
      if (!layout.panes.length) layout.panes.push({ file: '', tabs: [], edit: false });
      layout.active = Math.min(layout.active, layout.panes.length - 1);
    }
  }
}

// Coordinated task changes share one commit with dependent progress, Oath and capture records.
async function applyTaskChange(state, action, data, library,now) {
  const capture = action === 'save' && data.captureId;
  if (capture && !state.inbox.some(item => item.id === capture && item.text)) throw Error('Capture already resolved.');
  const before = structuredClone(state.tasks.find(task => task.id === data.id));
  const saved = await taskAction(state, action, data, library);
  const after = action === 'save' ? saved : state.tasks.find(task => task.id === data.id);
  recordTaskChanges(state, before, after, action==='save' && data.expected ? data.steps : undefined);
  advanceOath(state,{now});
  if (data.quick) state.quickText = '';
  if (capture) state.inbox = state.inbox.filter(item => item.id !== capture);
}

class LibraryWork {
  constructor(library, systemIsDark, {now=()=>Date.now(),onState,drafts}={}) {
    this.systemIsDark = systemIsDark;
    this.library = library;
    this.file = path.join(library.root, 'itacan-work.json');
    this.queue = Promise.resolve();
    this.firstRead = true;
    this.seenWorkFile = false;
    this.now=now;
    this.onState=onState;
    this.drafts=drafts;
  }
  async load() {
    if (await fs.realpath(this.library.root) !== this.library.root) throw Error('The library moved. Choose its folder again.');
    try {
      if (!(await fs.lstat(this.file)).isFile()) throw Error('Invalid library work file.');
      this.seenWorkFile = true;
      const raw = await fs.readFile(this.file, 'utf8');
      const state = JSON.parse(raw);
      validateStoredWork(state);
      state.events ??= [];
      state.history ??= [];
      state.presets ??= [];
      return { raw, state };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (this.seenWorkFile) throw Error('The library work file is missing. Restore it or wait for synchronization, then retry.');
      return {raw:null,state:empty()};
    }
  }
  publish(state) {
    this.firstRead=false;
    this.latest=state;
    // Notification is downstream of persistence. A window being destroyed
    // during publication cannot turn a durable commit into a failed write.
    try { this.onState?.(state); }
    catch (error) { console.error('Unable to notify the window about library work.',error); }
  }
  async persist(state,raw) {
    if (state.revision===Number.MAX_SAFE_INTEGER) throw Error('Library revision exhausted. Preserve the work file for recovery.');
    await protectFormat(this.library,raw,atomicReplace);
    if (state.version===2) await protectWorkFormat(this.library,raw,atomicReplace);
    validateStoredWork(state);
    state.revision=(state.revision || 0)+1;
    const next=serialize(state);
    try {
      await atomicReplace(this.file,next,undefined,async()=>{
        const current=await fs.readFile(this.file,'utf8').catch(error=>{if(error.code!=='ENOENT')throw error;return null;});
        if (current!==null) this.seenWorkFile=true;
        if (current!==raw) throw Error('Library data changed on disk. Reopen this view and retry.');
      });
    } catch (error) {
      // The first rename may have succeeded before a lost acknowledgement.
      if (!this.seenWorkFile) {
        this.seenWorkFile=await fs.lstat(this.file).then(entry=>entry.isFile(),()=>false);
      }
      throw error;
    }
    this.seenWorkFile=true;
    return next;
  }
  transaction(change,pendingNote) {
    const run = async () => {
      await recoverMove(this.library,this.seenWorkFile,this.drafts);
      let {state,raw}=await this.load();
      const now=this.now();
      const appearanceChanged=migrateAppearance(state.settings,this.systemIsDark);
      const oathChanged=advanceOath(state,{recover:this.firstRead,now});
      const scopeChanged=state.oath?.model==='plan-time' &&
        await refreshOathSources(state,this.library);
      enableDatedPlans(state);
      const previewExpired=state.finishedPreview && state.history.find(p=>p.id===state.finishedPreview)?.day!==today(new Date(now));
      if (previewExpired) state.finishedPreview=null;
      // Flush only an edit to the exact revision about to be archived. A
      // closed/changed target can never write a buffered note to its successor.
      let flushed=false, flushError;
      if (pendingNote && state.version===2 && state.plan?.id===pendingNote.planId &&
          pendingNote.expectedRevision===(state.plan.revision || 0) && !state.oath &&
          nextPlanBoundary(state,now)<=now) {
        try {
          await change(state,raw,now);
          flushed=true;
        } catch (error) { flushError=error; }
      }
      let planChanged=reconcilePlans(state,now,{recover:this.firstRead});
      if (state.version===1 && !change && expired(state.plan,now)) {finish(state,false,now);planChanged=true;}
      // Persist clock boundaries before running a fallible user command. Its
      // failure cannot discard a legitimate deadline or repeat first-open recovery.
      if (appearanceChanged || oathChanged || scopeChanged || planChanged || previewExpired || flushed) {
        raw=await this.persist(state,raw);
        if (change && !flushed) this.publish(structuredClone(state));
      }
      if (flushError) throw flushError;
      // Capture any elapsed Plan interval under the name it actually held at the boundary.
      if (this.library.checkResearchFolder) {
        raw=await migrateResearchFolder(this.library,raw,state,this.drafts,rewriteRefs);
        this.seenWorkFile ||= raw!==null;
        this.library.checkResearchFolder=false;
      }
      this.library.researchFolderMigrated=state.researchFolderMigrated===true;
      if (!change || flushed) {this.publish(state);return state;}
      if (state.revision===Number.MAX_SAFE_INTEGER) throw Error('Library revision exhausted. Preserve the work file for recovery.');
      this.firstRead=false;
      const before=serialize(state), bound=state.oath?.model==='plan-time';
      // File commands may journal the next work state before touching a
      // document. Protect original metadata before those external effects.
      await protectFormat(this.library,raw,atomicReplace);
      if (state.version===2) await protectWorkFormat(this.library,raw,atomicReplace);
      let effects;
      let advanced=false;
      try {
        effects=await change(state,raw,now);
        enableDatedPlans(state);
        if (bound && !state.oath) reconcilePlans(state,now,{released:true});
        if (serialize(state)!==before) {
          advanced=true;
          await this.persist(state,raw);
        }
      } catch (error) {
        const rollback = typeof effects === 'function' ? effects : effects?.rollback;
        // A filesystem can report an error after its rename succeeded. The
        // matching metadata and the prepared file operation must stay together.
        const applied=rollback && advanced && await fs.readFile(this.file,'utf8').catch(readError=>{
          if (readError.code!=='ENOENT') throw readError;
          return null;
        })===serialize(state);
        if (!applied) {
          if (rollback) await rollback();
          throw error;
        }
      }
      this.publish(state);
      await effects?.afterCommit?.();
      return state;
    };
    const result = this.queue.then(run);
    this.queue = result.catch(() => { });
    return result;
  }
  command(group, action, data = {}) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Invalid operation arguments.');
    return this.transaction(async (state,raw,now) => {
      switch (group) {
        case 'event':
          if (!oathAllowsEventChanges(state)) throw Error('Events are read-only during an active Oath.');
          return runOnce(state,group,action,data,()=>eventAction(state,action,data));
        case 'category': return categoryAction(state,raw,action,data,this.library);
        case 'workspace':
          if (action === 'relink-document') {
            if (!oathAllows(state,data.from) || !oathAllows(state,data.to)) throw Error('This document is outside the Oath.');
            const destination = await relinkDestination(this.library, data);
            rewriteRefs(state, data.from, destination);
          } else await workspaceAction(state, action, data, this.library);
          return;
        case 'layout': return updateLayout(state, action, data);
        case 'capture': return captureAction(state, action, data);
        case 'inbox': return inboxAction(state, action, data);
        case 'plan':
        case 'oath': {
          if (state.version===1 && group==='oath' && action==='start') throw Error('Finish the existing Oath before taking another.');
          const execute=()=>group==='plan' ? planAction(state,action,data,this.library,now) : oathAction(state,action,data,this.library,now);
          if (state.version!==2 || group==='plan' && action==='hide') return execute();
          return runOnce(state,group,action,data,execute);
        }
        case 'roadmap': return roadmapAction(state, action, data, this.library,now);
        case 'music':
          if (action === 'setPlaylist') return setPlaylist(state,data,this.library);
          break;
        case 'settings':
          if (action === 'save') return setPreferences(state, data, this.library);
          break;
        case 'progress':
          if (action === 'save') return saveReports(state, data, this.library);
          break;
        case 'task':
          if (action === 'captures') return fileCapturesAsTasks(state, data, this.library);
          return applyTaskChange(state, action, data, this.library,now);
      }
      throw Error('Unknown library operation.');
    },group==='plan' && action==='note' ? data : null);
  }
}
function enableDatedPlans(state) {
  if (state.version!==1 || state.oath) return;
  state.version=2;
  state.scheduledPlans=[];
  if (state.plan) {
    state.plan.revision=0;
    if (state.plan.started) state.plan.assignedAt=state.plan.started;
  }
}
async function runOnce(state,group,action,data,execute) {
  const id=data.operationId || data.opId;
  if (typeof id!=='string' || !id || id.length>160) throw Error('Reopen this operation and retry with its operation ID.');
  const terms=JSON.stringify([group,action,data],(_key,value)=>value && typeof value==='object' && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]])) : value);
  const digest=createHash('sha256').update(terms).digest('hex');
  const receipts=state.lifecycleReceipts || [];
  const previous=receipts.find(r=>r.id===id);
  if (previous) {
    if (previous.digest!==digest) throw Error('This operation ID was used for different terms.');
    return;
  }
  await execute();
  // Durable receipts for transitions, and one last edit receipt per object.
  // Older edits remain guarded by their original revision.
  const editing=group==='plan' && ['note','add','addMany','remove','relink','move','down','up'].includes(action);
  const prior=editing ? receipts.findIndex(r=>r.edit===data.planId) : -1;
  if (prior>=0) receipts.splice(prior,1);
  const creating=group==='plan' && ['start','schedule','replace'].includes(action);
  receipts.push({id,digest,...(editing?{edit:data.planId}:{}),...(creating?{createdPlan:data.newId}:{})});
  state.lifecycleReceipts=receipts;
}
module.exports = { LibraryWork, rewriteRefs };
