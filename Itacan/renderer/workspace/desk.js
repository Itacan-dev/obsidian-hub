import {el, button, report, icon} from '../ui/elements.js';
import { splitLayout, splitPane, mountSplits } from './splits.js';
import { resizeDivider } from './divider.js';
import { bindContext, onContext } from '../ui/menu.js';
import { pickPath } from '../ui/forms.js';
import { mediaView } from '../document/media.js';
import { documentView } from '../document/document.js';
import {fileDrag,fileDragType} from './file-drag.js';
import {nameTab, tabQualifiers, watchTab} from './tab-labels.js';
import {paneDrop} from './pane-drop.js';
import { explorerScope, fileTree } from './tree.js';
import { taskPanel } from '../tasks/tasks.js';
import { railPanels } from './rail-panels.js';
import { presetMenu } from './presets.js';
import workspacePaths from '../../contracts/workspace.cjs';

function viewMode(pane,file) {
  return (pane.file===file ? pane.edit : undefined) ?? pane.views?.[file]?.editing ?? false;
}

export function addTab(layout, file, intent, placement, defaultMode) {
  const pane = layout.panes[layout.active];
  const split = placement === 'split' || placement === 'below';
  // A split of the current file inherits its mode. A different file in a
  // new pane gets the preference, even if a sibling tab already has a view.
  const existing = split ? pane.file===file : pane.tabs.includes(file);
  const edit = intent ?? (existing ? viewMode(pane,file) : defaultMode);
  if (split) {
    const next={file,tabs:[file],edit};
    splitPane(layout,layout.panes[layout.active],next,placement==='below'?'column':'row');
    layout.panes.splice(++layout.active,0,next);
    return true;
  }
  if (pane.file === file && pane.edit === edit) return false;
  if (!pane.tabs.includes(file)) {
    if (placement === 'replace' && pane.file) {
      pane.tabs.splice(pane.tabs.indexOf(pane.file),1,file);
      delete pane.views?.[pane.file];
    }
    else pane.tabs.push(file);
  }
  pane.file = file;
  pane.edit = edit;
  return true;
}

// Move only this strip. Its start padding also clears the closed rail toggle.
function revealTab(tabs) {
  const tab=tabs.querySelector('[aria-pressed=true]')?.parentElement;
  if (!tab || !tabs.clientWidth) return;
  const strip=tabs.getBoundingClientRect(), box=tab.getBoundingClientRect();
  const style=getComputedStyle(tabs);
  const left=strip.left+parseFloat(style.paddingLeft);
  const right=strip.left+tabs.clientWidth-parseFloat(style.paddingRight);
  if (box.left<left) tabs.scrollLeft+=Math.floor(box.left-left);
  else if (box.right>right) tabs.scrollLeft+=Math.ceil(box.right-right);
}

// Only Markdown has live editor effects that cannot travel in pane.views.
const positionsByPane = new WeakMap();

export async function deskView(ctx, anchor) {
  const { layout, documents } = ctx;
  const root = el('section', 'desk');
  const grid = el('div', 'desk-grid');
  const panes = el('div', 'panes scrollport scroll-measure scroll-native');
  const hosts = new Map();
  const tabSubscriptions=[];
  function stopWatchingTabs(){
    for(const stop of tabSubscriptions.splice(0))stop();
  }
  function documentCommand(pane,path) {
    const {session}=documents;
    const initialOwner=ctx.workspaces.contextFor(path,layout.workspace);
    const doorway=()=>pane.views?.[path]?.workspace || initialOwner;
    return async (action,origin)=>{
      const owner=doorway(),view=hosts.get(pane)?.view;
      function check(){
        if(disposed || ctx.documents!==documents || ctx.layout!==layout || ctx.library?.session!==session ||
           current()!==pane || pane.file!==path || !view || hosts.get(pane)?.view!==view ||
           !view.root.contains(origin) || !origin.isConnected ||
           !documents.permitted(path) || !ctx.allowsPath(owner) || doorway()!==owner ||
           ctx.workspaces.contextFor(path,owner)!==owner) {
          throw Error('This document is unavailable in the current workspace.');
        }
      }
      check();
      if(typeof action==='function'){
        // Attached files also depend on a live Project relationship. The
        // buffer and main process retain all save and recovery decisions.
        if(!path.startsWith(owner+'/')){
          await ctx.reloadWork();
          check();
        }
        return action();
      }
      const resolved=await window.itacan.documentPath(session,path,true).catch(()=>null);
      check();
      if(resolved!==path)throw Error('This document is unavailable.');
      await ctx.reloadWork();
      check();
      if(action==='copy')return window.itacan.copyPaths(session,[path]);
      const parent=path.slice(0,path.lastIndexOf('/'));
      return ctx.openFolder(parent,{workspace:owner,fromDesk:true,returnFile:path,requireReturnFile:true});
    };
  }
  const rail = el('aside','desk-rail');
  rail.id='workspace-rail';
  rail.setAttribute('aria-label','Workspace rail');
  const railHeading = el('header','rail-heading');
  const navigationHost = el('div','rail-navigation');
  const content = el('div','rail-content scrollport scroll-measure scroll-native');
  const panels = el('div','rail-panels');
  rail.append(railHeading,content);
  let region,tasks,explorer,workspace,attachments,scope=explorerScope(ctx);
  function saveView(pane,part) {
    const views=pane.views ||= {};
    const position=part.view.snapshot();
    // An explicit route can update the selected mode before syncDesk paints it.
    if (pane.file===part.file && 'editing' in position) position.editing=pane.edit;
    views[part.file]={...views[part.file],...position};
  }
  function snapshot() {
    splitLayout(layout);
    locateWorkspace();
    for (const [pane,part] of hosts) {
      if (part.view && pane.tabs.includes(part.file)) saveView(pane,part);
      if (pane.views) for (const file of Object.keys(pane.views)) if (!pane.tabs.includes(file)) delete pane.views[file];
    }
    return structuredClone(layout);
  }
  const remember = () => ctx.presets.remember({layout:snapshot()});
  const current = () => layout.panes[layout.active];
  const railDrag=fileDrag(async (paths,parent)=>{
    await remember();
    for(const path of paths) await ctx.changeFile(path,parent,path.split('/').at(-1));
    await ctx.showDesk();
  },async (files,parent)=>{
    ctx.install(await window.itacan.importFiles(ctx.library.session,parent,files,workspace),'files');
  },parent=>workspacePaths.canAddToFolder(workspace,parent,'import'));
  function locateWorkspace() {
    const pane=current(), file=pane.file;
    const folder = file ? ctx.workspaces.contextFor(file,pane.views?.[file]?.workspace || layout.workspace) : layout.workspace;
    if (!folder) return;
    layout.workspace=folder;
    if (ctx.workspaces.contextFor(layout.folder,folder)!==folder) {
      const saved=ctx.workspaces.explorer(folder)?.folder;
      layout.folder=ctx.workspaces.contextFor(saved,folder)===folder ? saved : folder;
    }
    return folder;
  }
  function showContext() {
    const folder=locateWorkspace();
    if(!folder)return;
    const associations=JSON.stringify(ctx.workspaces.attachments(folder));
    if (folder !== workspace) {
      if (workspace && associations!==attachments) explorer.clear();
      workspace = folder;
      attachments=associations;
      if (!layout.expanded) {
        const parts=(current().file || '').split('/');
        layout.expanded=parts.slice(2,-1).map((_,i)=>parts.slice(0,i+3).join('/'))
          .filter(path=>ctx.workspaces.contextFor(path,folder)===folder);
      }
      const order=[...(ctx.workspaces.explorer(folder)?.order || [])];
      const reorderFolders=()=>ctx.workspaces.saveExplorer({
        expanded:[],folder,...ctx.workspaces.explorer(folder),path:folder,order
      });
      explorer?.dispose();
      explorer=fileTree(ctx,folder,{expanded:layout.expanded,fileDrag:railDrag,folderOrder:order,reorderFolders,
        activeFile:()=>current().file,changed:remember,onFilterChange:()=>region.filterChanged()});
      tasks?.dispose();
      tasks = taskPanel(ctx,folder,()=>current().file);
      railHeading.replaceChildren(explorer.header,el('p','context-label',folder.startsWith('Projects/')?'Project':'Resource'));
      content.replaceChildren(navigationHost,explorer.filter,panels);
      region=railPanels(panels,explorer,tasks);
    }else if(associations!==attachments){
      attachments=associations;
      explorer.clear();
      region.forget();
      void Promise.all([explorer.refresh(),explorer.refreshPlan()]).catch(report);
    }
    for (const [pane, part] of hosts) {
      part.host.classList.toggle('selected-pane',pane===current());
      if (pane===current()) part.tabs.setAttribute('aria-description','Active pane');
      else part.tabs.removeAttribute('aria-description');
    }
    explorer.setSelected(current().file);
    ctx.noteBreadcrumb(current().file);
  }
  function activate(pane,file) {
    pane.edit=viewMode(pane,file);
    pane.file=file;
    layout.active=layout.panes.indexOf(pane);
  }
  function removeTab(pane,file) {
    const active=current(), index=pane.tabs.indexOf(file);
    if(index<0)return;
    pane.tabs.splice(index,1);
    if (pane.file===file) activate(pane,pane.tabs[Math.min(index,pane.tabs.length-1)] || '');
    if (!pane.tabs.length && layout.panes.length>1) layout.panes.splice(layout.panes.indexOf(pane),1);
    layout.active=layout.panes.includes(active)?layout.panes.indexOf(active):Math.min(layout.active,layout.panes.length-1);
  }
  async function closeTabs(pane,files) {
    const origin=document.activeElement;
    const closing=files.filter(file=>!layout.panes.some(p=>p!==pane && p.tabs.includes(file))).map(file=>documents.open.get(file)).filter(Boolean);
    if (!await documents.allowClose(closing)) return;
    for (const buffer of closing) documents.open.delete(buffer.path);
    for (const file of files) removeTab(pane,file);
    await remember(); await ctx.showDesk();
    if(!origin.isConnected && root.isConnected) hosts.get(current())?.tabs.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }
  const tabType='application/x-itacan-tab';
  let drag,disposed=false;
  let textSize=document.documentElement.dataset.textSize;
  // Ignore height changes from keyboard focus and ordinary content refreshes.
  const widths=new WeakMap();
  const tabSize=new ResizeObserver(entries=>{
    for(const {target,contentRect} of entries){
      if (!contentRect.width || widths.get(target)===contentRect.width) continue;
      widths.set(target,contentRect.width);
      if (!drag) revealTab(target);
    }
  });
  async function moveTab(from,file,to,index,edge) {
    if(from===to && !edge && from.tabs.indexOf(file)===index)return;
    if(!from)file=(await documents.get(file)).path;
    snapshot();
    // Resolve a Files drop before replacing its destination with an empty pane.
    const source=to.file===file ? to : current();
    const prefs=from ? from.views?.[file] : {
      workspace:ctx.workspaces.contextFor(file,workspace),
      editing:edge && source.file===file ? viewMode(source,file) : ctx.newDocumentMode
    };
    if(edge) {
      const next={tabs:[],file:'',edit:false};
      const before=edge==='left' || edge==='top';
      splitPane(layout,to,next,edge==='left' || edge==='right'?'row':'column',before);
      layout.panes.splice(layout.panes.indexOf(to)+Number(!before),0,next);
      to=next;index=0;
    }
    if (from===to) {
      to.tabs.splice(to.tabs.indexOf(file),1);
      to.tabs.splice(index,0,file);
    } else {
      if(from)removeTab(from,file);
      if (!to.tabs.includes(file)) {
        to.tabs.splice(index,0,file);
        if(prefs)(to.views ||= {})[file]=prefs;
      }
    }
    activate(to,file);await remember();await ctx.showDesk();
    const target=hosts.get(to);
    if(target)revealTab(target.tabs);
  }
  function bindTab(tab,pane,path) {
    tab.draggable=true;
    tab.ondragstart=e=>{drag={pane,path};e.dataTransfer.setData(tabType,path);e.dataTransfer.effectAllowed='move';};
    tab.ondragend=()=>{drag=null;};
    tab.onmousedown=e=>{if(e.button===1)e.preventDefault();};
    tab.onauxclick=e=>{if(e.button===1){e.preventDefault();closeTabs(pane,[path]).catch(report);}};
    onContext(tab,()=>{
      const editing=viewMode(pane,path);
      const options=[{label:'Close tab',run:()=>closeTabs(pane,[path])},
        {label:'Close pane',run:()=>closeTabs(pane,[...pane.tabs])},
        {label:'Split right',run:()=>ctx.openNote(path,editing,'','split',pane.views?.[path]?.workspace)},
        {label:'Split below',run:()=>ctx.openNote(path,editing,'','below',pane.views?.[path]?.workspace)}];
      for(const [index,target] of layout.panes.entries())if(target!==pane)
        options.push({label:'Move to pane '+(index+1),run:()=>moveTab(pane,path,target,target.tabs.length)});
      for(const [delta,label] of [[-1,'Move tab earlier'],[1,'Move tab later']]){
        const at=pane.tabs.indexOf(path)+delta;
        if(at>=0 && at<pane.tabs.length)options.push({label,run:()=>moveTab(pane,path,pane,at)});
      }
      return options;
    },{name:path.split('/').at(-1)+' tab actions',resolveFocus:()=>document.querySelector('.pane[data-pane-id="'+CSS.escape(pane.id)+'"] .document-tab button[data-path="'+CSS.escape(path)+'"]'),fallback:()=>document.querySelector('.document-tab button')});
  }
  function createPane(pane) {
    const host = el('div', 'pane');
    host.dataset.paneId=pane.id;
    const tabs = el('div', 'tabs');
    tabs.setAttribute('role','group');
    host.append(tabs);
    tabSize.observe(tabs);
    function select() {
      const index = layout.panes.indexOf(pane);
      if (layout.active === index || index < 0) return;
      layout.active = index;
      showContext();
      void remember().catch(report);
    }
    const observe=e=>{if(e.isTrusted)ctx.observeWorkspace(pane.file);};
    for(const type of ['pointerdown','wheel','keydown']) host.addEventListener(type,observe,{passive:true});
    host.addEventListener('pointerdown', select);
    host.addEventListener('focusin', select);
    tabs.addEventListener('focusin',event=>{
      const surface=host.querySelector('.document-pane');
      if(surface)surface.dataset.disclosure=event.target.closest('.document-tab').dataset.file;
    });
    tabs.addEventListener('focusout',()=>host.querySelector('[data-disclosure]')?.removeAttribute('data-disclosure'));
    function dragged(event) {
      const types=event.dataTransfer.types;
      if(types.includes(tabType))return drag;
      if(types.includes(fileDragType) && railDrag.paths.length===1 && /\.(?:md|pdf|png|jpe?g|webp|gif|avif)$/i.test(railDrag.paths[0]))
        return {path:railDrag.paths[0]};
    }
    const clearDrop=paneDrop(host,pane,dragged,(source,to,index,edge)=>{
      drag=null;railDrag.finish();
      return moveTab(source.pane,source.path,to,index,edge);
    });
    const positions = positionsByPane.get(pane) || new Map();
    positionsByPane.set(pane, positions);
    const part = { host, tabs, positions, clearDrop };
    hosts.set(pane, part);
    return part;
  }
  async function syncDesk(anchor,opening=false) {
    const changed=new Set(),renamed=new Set();
    const qualifiers=tabQualifiers(layout.panes);
    for (const [pane, part] of hosts) {
      if (layout.panes.includes(pane)) continue;
      tabSize.unobserve(part.tabs);
      part.view?.dispose(); part.host.remove(); hosts.delete(pane);
    }
    for (const pane of layout.panes) {
      const part = hosts.get(pane) || createPane(pane);
      part.tabs.setAttribute('aria-label','Open documents in pane '+(layout.panes.indexOf(pane)+1));
      for (const wrap of [...part.tabs.children]) {
        if (!pane.tabs.includes(wrap.dataset.file)) {
          part.positions.delete(wrap.dataset.file);wrap.remove();
        }
      }
      for (const [index,path] of pane.tabs.entries()) {
        let wrap=[...part.tabs.children].find(w=>w.dataset.file===path);
        if(!wrap) {
          wrap=el('div','document-tab');wrap.dataset.file=path;
          const tab=button('',async()=>{
            if (pane.file===path) return revealTab(part.tabs);
            activate(pane,path);await remember();await ctx.showDesk();
          });
          bindTab(tab,pane,path);
          const close=button('',()=>closeTabs(pane,[path]),{appearance:'quiet',variant:'tab-close',symbol:'closeDocument'});
          wrap.append(tab,close);
        }
        const tab=wrap.firstElementChild,qualifier=qualifiers.get(path);
        if(!tab.dataset.path || tab.querySelector('.tab-folder')?.textContent!==qualifier) {
          nameTab(tab,path,qualifier);
          renamed.add(part);
        }
        if(part.tabs.children[index]!==wrap)part.tabs.insertBefore(wrap,part.tabs.children[index] || null);
        wrap.firstElementChild.setAttribute('aria-pressed',String(path===pane.file));
      }
      if (part.file === pane.file && part.view) {
        if (pane === current()) part.view.display(pane.edit, anchor);
        continue;
      }
      let next, content;
      try {
        const buffer = await documents.get(pane.file);
        if (disposed || !documents.permitted(pane.file)) return;
        const saved=pane.views?.[pane.file];
        const command=documentCommand(pane,pane.file);
        if (buffer.kind) {
          // Media snapshots are complete. A second cached copy can go stale.
          next=mediaView(buffer,saved || {},undefined,command);
        } else {
          const position=part.positions.get(pane.file) || {...saved,read:saved?.read || 0};
          part.positions.set(pane.file,position);
          pane.edit=viewMode(pane,pane.file);
          next=documentView(buffer,pane,{command,saveShortcut:ctx.saveShortcut,
            openNote:ctx.openNote, pickCopyFolder:()=>pickPath(ctx,'Choose a folder for the recovered copy','folder'), anchor: pane === current() ? anchor : '', position,
            changedMode: () => void remember().catch(report)
          });
        }
        content = next.root;
      } catch (error) {
        if (disposed || !documents.permitted(pane.file)) return;
        content = el('section','empty');
        const path=pane.file;
        content.append(el('p','','Document unavailable · '+path+' · '+error.message),button('Relink document',async()=>{
          let file,workspace;
          const selected=await pickPath(ctx,'Relink document','document',pane.views?.[path]?.workspace || layout.workspace,{
            description:'Choose a replacement of the same document type.',
            eligible:target=>workspacePaths.documentKind(target)===workspacePaths.documentKind(path),
            async commit(target,owner) {
              file=(await documents.get(target)).path;
              await ctx.relinkDocument(path,file);
              workspace=owner;
            }
          });
          if (!selected)return;
          for(const other of layout.panes) {
            other.tabs=[...new Set(other.tabs.map(tab=>tab===path?file:tab))];
            if(other.file===path)other.file=file;
            if(other.views?.[path]){other.views[file]=other.views[path];delete other.views[path];}
          }
          pane.views ||= {};pane.views[file]={...pane.views[file],workspace};
          activate(pane,file);await remember();await ctx.showDesk();
        }));
      }
      if (part.view && pane.tabs.includes(part.file)) saveView(pane,part);
      part.view?.dispose();
      if (part.host.lastElementChild === part.tabs) part.host.append(content);
      else part.host.lastElementChild.replaceWith(content);
      part.view = next;
      part.file = pane.file;
      changed.add(part);
    }
    // A second pane may just have loaded a buffer for an inactive tab.
    stopWatchingTabs();
    for(const {tabs} of hosts.values()) {
      for(const tab of tabs.querySelectorAll('button[data-path]')) {
        tabSubscriptions.push(watchTab(tab,documents.open.get(tab.dataset.path)));
      }
    }
    arrange();
    // Restore offsets only after a new split has its final viewport.
    if(root.isConnected) {
      for(const part of changed) part.view?.mounted();
      // Files can explicitly reopen the already selected document.
      for(const [pane,part] of hosts) {
        if(!drag && (changed.has(part) || renamed.has(part) || (opening && pane===current()))) revealTab(part.tabs);
      }
    }
    showContext();
  }
  root.addEventListener('dragend',()=>{drag=null;for(const part of hosts.values())part.clearDrop();});
  let renderedTree,renderedPanes=[];
  function arrange(){
    const tree=splitLayout(layout);
    if(tree===renderedTree && renderedPanes.length===layout.panes.length &&
       layout.panes.every((p,i)=>p===renderedPanes[i]))return;
    const elements=new Map(layout.panes.map(p=>[p.id,hosts.get(p).host]));
    // Reparenting disconnects live hosts and Chromium resets their scrollers.
    const retain=[...hosts.values()].map(({tabs,view})=>{
      const left=tabs.scrollLeft,place=view?.preserveScroll?.();
      return ()=>{tabs.scrollLeft=left;place?.();};
    });
    mountSplits(tree,elements,panes,remember);
    for(const restore of retain)restore();
    renderedTree=tree;renderedPanes=[...layout.panes];
  }
  let railPreview;
  const railToggle = button('', async () => {
    if (railPreview) return;
    layout.railClosed = !layout.railClosed; styleRail(); await remember();
  },{appearance:'quiet', variant:'icon-button rail-toggle'});
  railToggle.setAttribute('aria-controls',rail.id);
  railToggle.setAttribute('aria-description','Open the context menu for document presets.');
  bindContext(railToggle,event=>presetMenu(ctx,railToggle,true,event));
  function describeWidth(){
    const width=rail.offsetWidth;
    divider.setAttribute('aria-valuenow',String(width));
    divider.setAttribute('aria-valuemax',String(fullRail.offsetWidth));
    divider.setAttribute('aria-valuetext',width ? width+' pixels' : 'Closed');
  }
  function styleRail() {
    const {railClosed,railWidth}=railPreview || layout;
    if (railClosed && rail.contains(document.activeElement)) railToggle.focus({preventScroll:true});
    grid.classList.toggle('closed-rail',!!railClosed);
    if (railWidth) grid.style.setProperty('--rail-width',railWidth+'px');
    else grid.style.removeProperty('--rail-width');
    railToggle.setAttribute('aria-expanded',String(!railClosed));
    const intent = railClosed ? 'showRail' : 'hideRail';
    if (railToggle.firstElementChild?.dataset.intent !== intent) railToggle.replaceChildren(icon(intent));
    railToggle.title = railClosed ? 'Show workspace rail' : 'Hide workspace rail';
    railToggle.setAttribute('aria-label',railToggle.title);
    describeWidth();
  }
  // CSS measures the responsive full rail. Only a deliberate adjustment is saved.
  const fullRail=el('div','rail-measure');
  grid.append(fullRail);
  const railMinimum=()=>parseFloat(getComputedStyle(fullRail).minWidth);
  function beginRailDrag(event) {
    const focus=document.activeElement;
    if (rail.contains(focus)) event.preventDefault();
    railPreview={railClosed:!!layout.railClosed,railWidth:layout.railWidth};
    return {
      accept() {
        layout.railClosed=railPreview.railClosed;
        if (railPreview.railWidth === undefined) delete layout.railWidth;
        else layout.railWidth=railPreview.railWidth;
        railPreview=undefined;
      },
      cancel() {
        railPreview=undefined;
        styleRail();
        if (focus?.isConnected && [divider,railToggle].includes(document.activeElement)) {
          focus.focus({preventScroll:true});
        }
      }
    };
  }
  function previewRailWidth(width) {
    const css=getComputedStyle(grid);
    if (width <= parseFloat(css.getPropertyValue('--desk-rail-collapse'))) railPreview.railClosed=true;
    else if (width >= parseFloat(css.getPropertyValue('--desk-rail-reopen'))) railPreview.railClosed=false;
    const ceiling=fullRail.offsetWidth;
    if (railPreview.railClosed || (width >= ceiling && (layout.railWidth ?? Infinity) >= ceiling)) {
      railPreview.railWidth=layout.railWidth;
    } else {
      railPreview.railWidth=Math.round(Math.max(railMinimum(),Math.min(width,ceiling)));
    }
    styleRail();
  }
  const divider = resizeDivider('Workspace rail width', () => rail.offsetWidth,
    previewRailWidth, remember, {beginDrag:beginRailDrag,keydown:railKey});
  divider.setAttribute('aria-valuemin','0');
  divider.setAttribute('aria-controls',rail.id);
  divider.setAttribute('aria-description','Left arrow reduces or closes. Right arrow reopens or restores full width. Home closes. End restores full width.');
  const railSize=new ResizeObserver(describeWidth);
  railSize.observe(fullRail);
  railSize.observe(rail);
  function railKey(e) {
    const full=fullRail.offsetWidth, half=Math.max(railMinimum(),Math.round(full/2));
    const sizes={Home:0,End:full,ArrowLeft:rail.offsetWidth>half+1?half:0,ArrowRight:full};
    if (!(e.key in sizes)) return;
    e.preventDefault();
    if (railPreview) return;
    const reopenPreferred=layout.railClosed && e.key==='ArrowRight';
    const width=sizes[e.key];
    layout.railClosed=width===0;
    if(width && !reopenPreferred) {
      if(width===full) delete layout.railWidth;
      else layout.railWidth=width;
    }
    styleRail();
    if(layout.railClosed) railToggle.focus();
    remember().catch(report);
  }
  divider.ondblclick=()=>{
    if(layout.railClosed) layout.railClosed=false;
    else delete layout.railWidth;
    styleRail();remember().catch(report);
  };
  styleRail();
  grid.append(rail,divider,panes,railToggle); root.append(grid);
  await syncDesk(anchor);
  return {
    root, navigationHost, syncDesk, snapshot, refreshTree:()=>Promise.all([explorer.refresh(),explorer.refreshPlan()]),
    get currentDocument(){return hosts.get(current())?.view ? current().file : undefined;},
    closeTab:()=>closeTabs(current(),[current().file]),
    cycleTab:async step=>{
      const pane=current(), count=pane.tabs.length;
      if(count<2)return;
      activate(pane,pane.tabs[(pane.tabs.indexOf(pane.file)+step+count)%count]);
      await remember();await ctx.showDesk();
    },
    refresh(group,action,id) {
      // Wider preceding labels can displace the selection without resizing the strip.
      if (textSize!==document.documentElement.dataset.textSize) {
        textSize=document.documentElement.dataset.textSize;
        if(!drag)for(const {tabs} of hosts.values()) revealTab(tabs);
      }
      const nextScope=explorerScope(ctx),scopeChanged=scope!==nextScope;
      scope=nextScope;
      if (scopeChanged) {
        explorer?.clear();
        region?.forget();
      }
      if (!group || group==='workspace' || group==='oath' || scopeChanged) showContext();
      if (group==='files' || scopeChanged) void explorer?.refresh().catch(report);
      if (!group || scopeChanged || ['files','oath','task','plan'].includes(group)) void explorer?.refreshPlan().catch(report);
      if (!group || scopeChanged || ['task','plan','oath','workspace'].includes(group)) tasks?.refresh();
    }, save: () => hosts.get(current())?.view?.save?.(),
    mounted: () => {
      for (const [pane,part] of hosts) {
        part.view?.mounted(pane === current());
        revealTab(part.tabs);
      }
    },
    dispose: () => { disposed=true;stopWatchingTabs();tabSize.disconnect();railSize.disconnect();explorer?.dispose();tasks?.dispose();for (const part of hosts.values()) part.view?.dispose(); }
  };
}
