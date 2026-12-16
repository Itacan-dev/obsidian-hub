import {workOperations} from './work-operations.js';
import {installScrollbars} from './ui/scrollbar.js';
import { createProgressReport,progressEditor,localDay,observeWorkspace,pendingWorkspaces,startReportSession } from './progress/report.js';
import { homeView } from './home/home.js';
import { workspaceView } from './workspace/workspace.js';
import { Documents } from './document/buffers.js';
import { quickAdd, inbox } from './capture/capture.js';
import { menuTrigger } from './ui/menu.js';
import { presetMenu } from './workspace/presets.js';
import { quietIconCommand, button, report } from './ui/elements.js';
import './ui/shared.css';
import './home/home.css';
import './workspace/workspace.css';
import './workspace/desk.css';
import './document/document.css';
import './tasks/tasks.css';
import './calendar/event-editor.css';
import './capture/capture.css';
import './plan/plan.css';
import './progress/progress.css';
import './settings/settings.css';
import './ui/panel-expansion.css';

import { recoveryView } from './workspace/recovery.js';
import preferences from '../contracts/preferences.cjs';
import { settingsDialog, applyPreferences, matchCommand, shortcutLabel } from './settings/settings.js';
import { musicButton } from './music/music.js';
import { oathControl, confirmBreak } from './oath/oath.js';
import oathScope from '../contracts/oath-scope.cjs';
import oathLayouts from '../contracts/oath-layout.cjs';

const api = window.itacan;
const disposeScrollbars=installScrollbars(api.onScrollbarPolicy);
window.addEventListener('pagehide',disposeScrollbars,{once:true});
const frame = document.querySelector('#application');
const view = document.querySelector('#view');
const bar = document.querySelector('#navigation');
const tools = document.querySelector('#capture-bar');
let library, state, documents, layout, screen;
let roadmapVisit;
let navigating = false;
let recovering = false;

function receiveWork(next) {
  state=next;
  if(roadmapVisit?.scope!==ctx.roadmaps.scope())roadmapVisit=undefined;
  screen?.refreshRoadmap?.();
  documents?.refreshSaving();
}
// An unrelated write can cross a scheduled boundary, including an Oath
// entering or leaving its restricted phase without changing its ID.
function commitmentChanged(next) {
  return state?.plan?.id!==next.plan?.id || state?.oath?.id!==next.oath?.id ||
    state?.oath?.status!==next.oath?.status;
}

const ctx = {
  get library() { return library; },
  get dashboardWorkspace() { return mode==='folder' ? screen?.owner : undefined; },
  get documents() { return documents; },
  get newDocumentMode() {
    const preferred=state.settings?.editorMode || preferences.defaults.editorMode;
    return preferred==='source' ? true : preferred==='live' ? 'live' : false;
  },
  saveShortcut:()=>shortcutLabel('save',state.settings),
  get layout() { return layout || state?.lastLayout; },
  report,
  allowsPath: path=>allowed(path),
  allowsTask: task=>oathScope.oathAllowsTask(state,task),
  oathOwners: ()=>oathScope.oathOwners(state?.oath),
  oathRoots: ()=>ctx.oathOwners().flatMap(owner=>[owner,...ctx.workspaces.attachments(owner)]),
  observeWorkspace: path=>observeWorkspace(ctx,ctx.workspaces.contextFor(path,screen?.owner || ctx.layout?.workspace)),
  noteBreadcrumb: () => navigation('desk'),
  install(next, group, action, id) {
    if ((next.revision || 0) < (state?.revision || 0)) return;
    const previousOath = state?.oath;
    // Even an event or layout write may reconcile a due or ending Plan.
    const transition=commitmentChanged(next);
    receiveWork(next);
    if (group === 'settings' || !group) applyPreferences(state.settings,library.session);
    if(transition)screen?.refresh?.();
    else screen?.refresh?.(group, action, id);
    if (mode) navigation(mode);
    document.dispatchEvent(new Event('itacan-work-updated'));
    if (state.oath?.status === 'active') {
      const outside = mode==='desk' && !oathLayouts.allowsLayout(state,layout) || mode==='folder' && !allowed(screen?.owner);
      if (outside) {
        screen?.dispose?.();
        screen = null;
        view.replaceChildren();
        layout = null;
      }
      if (state.oath.model!=='plan-time' && (previousOath?.status!=='active' || outside)) {
        setTimeout(()=>ctx.openFolder(state.oath?.owner || state.lastFolder),0);
      } else if (outside) setTimeout(()=>ctx.refresh(),0);
    }
  },
  async reloadWork() {
    const session = library.session,previous=state;
    try {
      const next = await api.work(session);
      if(session!==library?.session || recovering || (next.revision || 0)<(state?.revision || 0))return false;
      ctx.install(next);
      return true;
    } catch (error) {
      if(session===library?.session && state===previous)screen?.workUnavailable?.();
      throw error;
    }
  },
  ...workOperations(async (group, action, data) => {
    const session = library.session;
    if (group==='oath' && ['start','update'].includes(action) && documents) {
      await Promise.all([...documents.open.values()].filter(buffer=>buffer.dirty).map(buffer=>buffer.backups));
    }
    const next = await api[group](session,action,data).catch(async error=>{
      // The rejected draft stays open. Reopening its source must read the current task.
      if(group==='task' && data.expected && session===library?.session) await ctx.reloadWork().catch(report);
      throw error;
    });
    if (session !== library?.session || (next.revision || 0) < (state?.revision || 0)) return state;
    if (group === 'task') {
      const owner=data.owner || data.path || state.tasks.find(t=>t.id===data.id)?.owner;
      ctx.observeWorkspace(owner);
    }
    if (group === 'layout' && mode!=='home' && !commitmentChanged(next)) receiveWork(next);
    else ctx.install(next, group, action, data.id);
    return next;
  }, () => state),
  openFolder: (path, options = {}) => navigate({kind:'folder',path,reveal:true,...options}),
  openNote: (path, editing, anchor = '', placement = 'replace', workspace) => navigate({ kind: 'note', path, editing, anchor, placement, workspace }),
  snapshot: () => screen?.snapshot?.() || ctx.layout,
  chooseLibrary: () => navigate({ kind: 'choose' }),
  get musicControl() { return music.root; },
  chooseSample: () => navigate({ kind: 'choose', sample:true }),
  refresh: () => navigate({ kind: 'home' }),
  showDesk: () => navigate({ kind: 'desk' }),
  restore: async preset => {
    const restored = await api.resolveLayout(library.session, preset.layout);
    if (!oathLayouts.allowsLayout(state,restored)) throw Error('This preset includes content outside the active Oath.');
    const retained = new Set(restored.panes.flatMap(p => p.tabs));
    const closing = [...documents.open.values()].filter(b => allowed(b.path) && !retained.has(b.path));
    if (!await documents.allowClose(closing)) return;
    const explorer = restored.explorer;
    if (explorer && restored.folder) await ctx.workspaces.saveExplorer({...explorer,path:restored.workspace || restored.folder.split('/').slice(0,2).join('/')});
    delete restored.explorer;
    layout = restored;
    if (screen?.syncDesk) { screen.dispose(); screen = null; }
    if (layout.folder) await ctx.workspaces.visit({path:layout.folder,workspace:layout.workspace}).catch(()=>{layout.folder='';});
    await ctx.presets.remember({ layout });
    for (const buffer of closing) documents.open.delete(buffer.path);
    await ctx.showDesk();
  },
  async relinkDocument(from,to) {
    if (!allowed(to)) throw Error('This document is outside the active Oath.');
    await ctx.workspaces.relinkDocument({from,to});
  },
  async changeFile(from, parent, name, trash = false) {
    const affected = [...documents.open.values()].filter(b => b.path === from || b.path.startsWith(from + '/'));
    if (affected.some(buffer=>buffer.moving)) throw Error('A move is already in progress.');
    if (trash && !await documents.allowClose(affected)) return false;
    const session=library.session;
    for (const buffer of affected) {
      buffer.moving=true;
      clearTimeout(buffer.timer);
    }
    try {
      await Promise.all(affected.map(async buffer=>{
        await buffer.settle();
        // The authorized main transaction transfers the durable source record.
        if (!trash && (buffer.dirty || buffer.draftError)) await buffer.backup();
      }));
      const moved=await api.moveItem(session,from,parent,name,trash);
      if(session!==library?.session)return false;
      if(mode==='home')ctx.install(moved,'files');
      else receiveWork(moved);
      await documents.relocate(from, trash ? '' : parent + '/' + name);
    } catch (error) {
      // A failure may follow the disk rename. A missing or changed source
      // must not resume automatic saves against the obsolete path.
      for (const buffer of affected) buffer.moving=false;
      if (session===library?.session) await documents.revalidate(affected);
      throw error;
    } finally {
      for (const buffer of affected) {
        buffer.moving=false;
        // An edit during the move belongs to whichever path actually won.
        if (buffer.available() && buffer.editedDuringMove) {
          buffer.editedDuringMove=false;
          buffer.backup();
        }
        buffer.refreshSaving();
        buffer.scheduleSave();
      }
    }
    if (screen?.syncDesk) {screen.dispose();screen=null;}
    if (state.lastLayout) layout = null;
    library = (await api.home()).library;
    return true;
  }
};
const oathButton = oathControl(ctx);
const music = musicButton(ctx);
api.onNotice(report);
api.onWorkChanged(id=>{ if (library?.session===id) ctx.reloadWork().catch(report); });
function allowed(path) {
  return oathScope.oathAllows(state || {},path);
}
tools.append(oathButton.root,quietIconCommand('Quick Add','quickAdd',()=>quickAdd(ctx)),
  quietIconCommand('Inbox','inbox',()=>inbox(ctx)),quietIconCommand('Log progress','logProgress',()=>
    createProgressReport(ctx,mode==='desk'?deskWorkspaceRoute()?.workspace:ctx.dashboardWorkspace,screen?.reportDay?.())),
  quietIconCommand('Settings','settings',()=>settingsDialog(ctx)));
let mode;
const homeButton = button('Home', () => mode !== 'home' && ctx.refresh());
function deskWorkspaceRoute() {
  const desk=ctx.layout,pane=desk?.panes[desk.active];
  if(!pane)return;
  const workspace=pane.views?.[pane.file]?.workspace || desk.workspace;
  if(!workspace || !allowed(workspace))return;
  const saved=desk.folder;
  const path=ctx.workspaces.contextFor(saved,workspace)===workspace && allowed(saved) ? saved : workspace;
  return {path,workspace,fromDesk:true,returnFile:screen?.currentDocument,reveal:false};
}
const workspaceButton = button('Workspace', () => {
  if (mode === 'folder') return;
  const route=mode==='desk'?deskWorkspaceRoute():{path:state?.lastFolder,workspace:state?.lastWorkspace,reveal:false};
  return route?.path ? ctx.openFolder(route.path,route) : report('Open a Project or Resource first.');
});
function lastDesk() {
  if (mode === 'folder') return state?.workspaceLayouts?.[screen?.owner];
  return ctx.layout;
}
const fileButton = button('Last File',async ()=>{
  if (mode === 'desk') return;
  if (mode === 'folder' && lastDesk()) layout=structuredClone(lastDesk());
  await ctx.showDesk();
});
const presets = menuTrigger(button('Presets', () => presetMenu(ctx, presets, mode === 'desk')));
bar.querySelector('#routes').append(homeButton, workspaceButton, fileButton, presets);
function navigation(kind) {
  mode = kind;
  const dashboard = kind === 'home' || kind === 'folder';
  for (const [control, current, available] of [
    [homeButton, kind === 'home', state?.oath?.status !== 'active' || state.oath.model==='plan-time'],
    [workspaceButton, kind === 'folder', kind==='desk'?!!deskWorkspaceRoute():state?.lastFolder && allowed(state.lastFolder)],
    [fileButton, kind === 'desk', lastDesk()?.panes[lastDesk().active]?.file && oathLayouts.allowsLayout(state,lastDesk())]
  ]) {
    control.disabled = !available || current && !dashboard;
    control.classList.toggle('primary',current && dashboard);
    if (current) control.setAttribute('aria-current', 'page');
    else control.removeAttribute('aria-current');
  }
  presets.disabled = !library;
  tools.hidden = !library || recovering;
  if (recovering) { homeButton.disabled=true; workspaceButton.disabled=true; fileButton.disabled=true; presets.disabled=true; }
  oathButton.refresh(); music.refresh();
}
async function navigate(route) {
  if (navigating) return;
  navigating = true;
  const previousFocus = document.activeElement;
  frame.inert = true;
  try {
    if(mode==='desk' && route.kind==='folder' && !route.fromDesk){
      const desk=deskWorkspaceRoute();
      if(desk && ctx.workspaces.contextFor(route.path,route.workspace)===desk.workspace){
        Object.assign(route,{fromDesk:true,returnFile:desk.returnFile,workspace:desk.workspace});
      }
    }
    document.querySelector('#message').hidden = true;
    if (state?.oath?.model==='plan-time' && route.path && !allowed(route.path)) {
      throw Error('This item is outside the active Oath.');
    }
    if (state?.oath?.status === 'active' && state.oath.model!=='plan-time' && (route.kind === 'home' || route.path && !allowed(route.path))) {
      report('Your active Oath is scoped to '+state.oath.owner+'.');
      route = {kind:'folder',path:state.oath.owner,workspace:state.oath.owner};
    }
    let next;
    if(screen?.snapshot && ['home','folder','choose'].includes(route.kind)) {
      const captured=screen.snapshot();
      if (oathLayouts.allowsLayout(state,captured) && JSON.stringify(captured)!==JSON.stringify(state.lastLayout)) await ctx.presets.remember({layout:captured});
    }
    if (route.kind === 'choose' || route.kind === 'home' || route.kind === 'desk' && !ctx.layout?.panes.some(p => p.file)) {
      let selected;
      if (route.kind === 'choose') {
        if (['active','rest'].includes(state?.oath?.status) && !await confirmBreak(ctx)) return;
        if (documents && !await documents.allowClose()) return;
        selected = await api.chooseLibrary(route.sample ? 'sample' : undefined);
        if (!selected) return;
      } else {
        const result = await api.home();
        selected = result.library;
        if (result.message) report(result.message);
      }
      const changed = selected?.session !== library?.session;
      library = selected;
      if (library) {
        try {
          state = await api.work(library.session);
          if (library.refreshAfterWorkRead) library=(await api.home()).library;
          recovering = false;
        } catch(error) {
          recovering = true;
          documents?.refreshSaving();
          if (changed) {state = null; documents = null; layout = null;}
          screen?.dispose?.();
          screen = recoveryView(library,error,ctx.chooseLibrary);
          screen.navigationHost.append(bar);
          view.replaceChildren(screen.root);
          view.classList.add('scrollport');
          navigation('recovery');
          return true;
        }
        applyPreferences(state.settings,library.session);
        if (changed || !documents) {
          ctx.fileClipboard = null;
          const session=library.session;
          documents = new Documents(session,()=>state?.settings?.saveMode !== 'manual',
            path=>session===library?.session && !recovering && allowed(path));
          startReportSession(documents);
          layout = null;
        } else documents.refreshSaving();
      }
      route = { kind: 'home' };
      next = homeView(library, ctx);
    } else if (route.kind === 'folder') {
      if(route.fromDesk){
        receiveWork(await api.work(library.session));
        if(!allowed(route.workspace))throw Error('This workspace is outside the active Oath.');
        if(!allowed(route.path) || ctx.workspaces.contextFor(route.path,route.workspace)!==route.workspace){
          if(route.requireReturnFile)throw Error('This document is unavailable in the current workspace.');
          route.path=route.workspace;
        }
      }
      const owner = ctx.workspaces.contextFor(route.path,route.workspace);
      route.workspace = owner;
      if(route.fromDesk&&roadmapVisit?.owner===owner)route.roadmapVisit=roadmapVisit;
      if (screen?.owner === owner) {
        if (route.refreshTree) receiveWork(await api.work(library.session));
        await screen.openFolder(route.path, route);
        next = screen;
      } else {
        if(!route.fromDesk)receiveWork(await api.work(library.session));
        next = await workspaceView(library, route.path, ctx, route);
      }
    }
    else {
      const { addTab, deskView } = await import('./workspace/desk.js');
      if (!layout) {
        layout = state.lastLayout && oathLayouts.allowsLayout(state,state.lastLayout) ? await api.resolveLayout(library.session, state.lastLayout) :
          { active: 0, panes: [{ tabs: [], file: '', edit: false }] };
        if (state.lastLayout && oathLayouts.allowsLayout(state,state.lastLayout) && JSON.stringify(layout) !== JSON.stringify(state.lastLayout)) {
          await ctx.presets.remember({ layout });
        }
      }
      if (!oathLayouts.allowsLayout(state,layout)) {
        layout = {active:0,panes:[{file:'',tabs:[],edit:false}]};
        if (screen?.syncDesk) {screen.dispose();screen=null;}
      }
      if (route.kind === 'note') {
        const origin=layout,session=documents;
        const buffer = await session.get(route.path);
        const stillAllowed=()=>layout===origin && session.permitted(buffer.path);
        if (!stillAllowed()) return false;
        const owner = ctx.workspaces.contextFor(buffer.path,route.workspace || screen?.owner || layout.workspace);
        const pane = layout.panes[layout.active];
        const previous = pane.file;
        const replaces = route.placement === 'replace' && previous && !pane.tabs.includes(buffer.path)
          && !layout.panes.some(other => other !== pane && other.tabs.includes(previous));
        const closing = replaces && documents.open.get(previous);
        if (closing && (!await documents.allowClose([closing]) || !stillAllowed())) return false;
        const changed=addTab(layout, buffer.path, route.editing, route.placement, ctx.newDocumentMode);
        const target=layout.panes[layout.active];
        const positions=target.views ||= {};
        const location=positions[buffer.path];
        const changedOwner=location?.workspace!==owner;
        positions[buffer.path]={...location,workspace:owner,...(buffer.kind ? {} : {editing:target.edit})};
        layout.workspace=owner;
        if (changed || changedOwner) {
          const previousFolder=ctx.workspaces.contextFor(state.lastFolder,owner)===owner ? state.lastFolder : owner;
          const stored=state.explorers?.[owner]?.folder;
          layout.folder=ctx.workspaces.contextFor(stored,owner)===owner ? stored : previousFolder;
          if (layout.folder !== state.lastFolder || state.lastWorkspace!==owner) await ctx.workspaces.visit({path:layout.folder,workspace:owner});
          if (!stillAllowed()) return false;
          // Capture any still-open departing view before remembering the new selection.
          await ctx.presets.remember({layout:screen?.snapshot?.() || layout});
          if (!stillAllowed()) return false;
          if (closing) documents.open.delete(previous);
        }
      }
      if (screen?.syncDesk) {
        await screen.syncDesk(route.anchor,route.kind==='note');
        if (!screen?.syncDesk) return false;
        ctx.observeWorkspace(layout.panes[layout.active].file);
        frame.inert = false;
        if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
        return true;
      }
      const opening=layout;
      next = await deskView(ctx, route.anchor);
      if (opening!==layout || !oathLayouts.allowsLayout(state,opening)) {
        next.dispose();
        return false;
      }
      route.path = layout.panes[layout.active].file;
    }
    const sameScreen = next === screen;
    if (!sameScreen) {
      // Desk construction updates the breadcrumb before the old workspace unmounts.
      if(screen?.roadmapVisit&&route.kind==='note')roadmapVisit=screen.roadmapVisit();
      else if(route.kind!=='note')roadmapVisit=undefined;
      screen?.dispose?.();
      screen = next;
      const cover=next.root.querySelector('.dashboard-cover');
      if (cover) cover.after(bar);
      else next.navigationHost.append(bar);
      view.replaceChildren(next.root);
      view.classList.toggle('scrollport',next.root.classList.contains('view-width'));
      view.scrollTop = 0;
    }
    if (route.kind!=='home') ctx.observeWorkspace(route.path);
    navigation(route.kind === 'note' ? 'desk' : route.kind);
    frame.inert = false;
    if ((sameScreen || route.fromDesk && previousFocus===workspaceButton) && previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
    else view.focus({preventScroll:true});
    next.mounted?.(route, sameScreen && !previousFocus?.isConnected);
    return true;
  } catch (error) { report(error); return false; }
  finally { navigating = false; frame.inert = false; }
}

document.addEventListener('keydown',event=>{
  if (navigating || !library || recovering || document.querySelector('dialog[open]')) return;
  const command = matchCommand(event,state?.settings);
  if (!command) return;
  const handlers = {
    settings:()=>settingsDialog(ctx),quickAdd:()=>quickAdd(ctx),
    save:()=>screen?.save?.(),closeTab:()=>screen?.closeTab?.(),
    nextTab:()=>screen?.cycleTab?.(1),previousTab:()=>screen?.cycleTab?.(-1)
  };
  if (handlers[command]) {
    event.preventDefault();
    if (!event.repeat) Promise.resolve(handlers[command]()).catch(report);
  }
});
api.onRequestClose(async () => {
  if (navigating) return api.answerClose(false);
  if (document.querySelector('dialog[open]') && state?.oath?.model!=='plan-time') return api.answerClose(false);
  navigating = true;
  frame.inert = true;
  try {
    if (library && !recovering) await ctx.reloadWork();
    const oath=state?.oath;
    if (['active','rest'].includes(oath?.status) && !oath.fulfilledAt && !await confirmBreak(ctx,{closing:true})) return api.answerClose(false);
    for (const modal of [...document.querySelectorAll('dialog[open]')].reverse()) {
      if (modal.open && !await modal.dismissForExit?.()) return api.answerClose(false);
    }
    if (documents && !await documents.allowClose()) return api.answerClose(false);
    if (screen?.snapshot) {
      const captured=screen.snapshot();
      if(oathLayouts.allowsLayout(state,captured) && JSON.stringify(captured)!==JSON.stringify(state.lastLayout))await ctx.presets.remember({layout:captured});
    }
    if (library && !recovering) {
      await ctx.reloadWork();
      const day=localDay();
      const pending=pendingWorkspaces(ctx,day).filter(allowed);
      if (pending.length && !await progressEditor(ctx,day,null,{pending})) return api.answerClose(false);
    }
    await documents?.protectRestricted();
    await api.answerClose(true);
  } catch(error){report(error);await api.answerClose(false);}
  finally { navigating = false; frame.inert = false; }
});
// Reuse the midnight check for travel and wall-clock changes, including while
// Home stays mounted. Ordinary ticks need no library read.
function deviceClock(){
  return {day:localDay(),zone:Intl.DateTimeFormat().resolvedOptions().timeZone,
    offset:new Date().getTimezoneOffset(),wall:Date.now(),elapsed:performance.now()};
}
let shown=deviceClock(),checkingDay=false;
async function checkDay() {
  if(!library || navigating || recovering || checkingDay || document.querySelector('dialog[open]'))return;
  const now=deviceClock(),bound=state?.oath?.model==='plan-time';
  const due=!bound && (Date.parse(state?.plan?.endsAt)<=now.wall ||
    state?.scheduledPlans?.some(p=>Date.parse(p.assignedAt)<=now.wall));
  const drift=now.wall-shown.wall-(now.elapsed-shown.elapsed);
  if(!due && !screen?.planNeedsRead?.() && now.day===shown.day && now.zone===shown.zone &&
      now.offset===shown.offset && now.wall>=shown.wall && Math.abs(drift)<2000)return;
  checkingDay=true;
  try {if(await ctx.reloadWork())shown=now;}
  finally {checkingDay=false;}
}
function scheduleDay(){
  const next=new Date();next.setHours(24,0,0,0);
  setTimeout(()=>{checkDay().catch(report);scheduleDay();},Math.min(60000,next-Date.now()+100));
}
scheduleDay();
window.addEventListener('focus',()=>{
  checkDay().catch(report);
  documents?.revalidate().catch(report);
  if (!navigating && !recovering && !document.querySelector('dialog[open]')) screen?.refreshTree?.().catch(report);
});
document.addEventListener('close',()=>checkDay().catch(report),true);
void ctx.refresh();
