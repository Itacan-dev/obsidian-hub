import { el, button, icon, report, dashboardDate } from '../ui/elements.js';
import workspacePaths from '../../contracts/workspace.cjs';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {panelExpansion} from '../ui/panel-expansion.js';
import { menu, menuTrigger, onContext } from '../ui/menu.js';
import { progressPanel } from '../progress/panel.js';
import { roadmapPanel } from '../roadmap/panel.js';
import { taskPanel } from '../tasks/tasks.js';
import { pickPath } from '../ui/forms.js';
import { askName, confirmAction } from '../ui/dialog.js';
import { contextSearch } from '../ui/context-search.js';
import { explorerScope, filePlanCommand, fileTree, placements } from './tree.js';
import { fileFamily, treeLabels } from './tree-identity.js';
import { fileDrag } from './file-drag.js';
import { filePreview } from './file-preview.js';
import { relativeFolders, workspaceName } from './context.js';
import { paintExplorerMarker } from '../plan/marker.js';

const fileDate=new Intl.DateTimeFormat(undefined,{calendar:'gregory',day:'2-digit',month:'short',year:'numeric',
  hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const preciseDate=new Intl.DateTimeFormat(undefined,{dateStyle:'long',timeStyle:'long'});
function timestamp(value) {
  const cell=el('small','muted');
  if (!Number.isFinite(value)) {cell.textContent='—';return cell;}
  const parts=Object.fromEntries(fileDate.formatToParts(value).map(part=>[part.type,part.value]));
  cell.textContent=parts.day+' '+parts.month+' '+parts.year+', '+parts.hour+':'+parts.minute;
  cell.title=preciseDate.format(value);
  return cell;
}

export async function workspaceView(library, folder, ctx, route = {}) {
  const owner = ctx.workspaces.contextFor(folder,route.workspace);
  const go = (path,options={}) => ctx.openFolder(path,{workspace:owner,reveal:false,...options});
  const root = el('section','workspace dashboard view-width');
  const isProject = owner.startsWith('Projects/');
  const cover = el('div','dashboard-cover workspace-cover');
  const title = el('header','dashboard-heading');
  const titleBox = el('div');
  titleBox.append(el('h1','',workspaceName(owner)),el('p','context-label',isProject ? 'Project' : 'Resource'));
  title.append(titleBox,dashboardDate());
  root.append(cover,title);
  const work = el('div','workspace-work dashboard-panels');
  const files = el('section','files panel');
  let creating=false;
  const createButton=menuTrigger(panelCreate('Create note or folder',()=>{
    if(!creating) menu(createButton,creationItems(folder),{name:'Create in folder'});
  }));
  const heading=panelHeader('Files',{create:createButton});
  const browser = el('div','folder-browser');
  const content = el('div','folder-contents');
  const location = el('nav','folder-crumbs');
  location.setAttribute('aria-label','Folder location');

  const list = el('div','file-list scrollport scroll-measure scroll-vertical');
  list.setAttribute('role','listbox'); list.setAttribute('aria-label','Folder contents'); list.setAttribute('aria-multiselectable','true');
  list.tabIndex=0;
  const selected = new Set();
  let anchor = null;

  let entries = [],changingFolder=false;
  const belongs=path=>[owner,...ctx.workspaces.attachments(owner)].some(base=>path===base || path.startsWith(base+'/'));
  const permitted=path=>belongs(path) && ctx.allowsPath(path);
  const chosenFile=()=>!changingFolder && selected.size===1 ? entries.find(entry=>selected.has(entry.path) && entry.kind!=='folder')?.path : undefined;
  const preview=filePreview(ctx,library.session,owner,()=>({path:chosenFile(),count:changingFolder?0:selected.size}),permitted,layoutPanes);
  function layoutPanes(){
    if(!browser.clientWidth)return;
    const style=getComputedStyle(browser), em=parseFloat(style.fontSize);
    // Keep the native allocation for the grid and heading. Chromium rounds
    // the outer and inner widths separately at fractional display scales.
    const nativeWidth=parseFloat(style.getPropertyValue('--scrollbar-native'));
    const inner=Number.isFinite(nativeWidth) ? Math.round(list.getBoundingClientRect().width-nativeWidth) : list.clientWidth;
    const gutter=(list.offsetWidth-inner)+'px';
    if(browser.style.getPropertyValue('--files-list-gutter')!==gutter)browser.style.setProperty('--files-list-gutter',gutter);
    const min=part=>parseFloat(style.getPropertyValue('--files-'+part+'-min-em'))*em;
    const pair=min('tree')+parseFloat(style.getPropertyValue('--files-contents-min'));
    browser.dataset.layout=browser.clientWidth<pair?'stacked':
      !preview.pane.hidden && browser.clientWidth<pair+min('preview')?'preview-below':'columns';
  }
  const regionSize=new ResizeObserver(layoutPanes);
  regionSize.observe(browser);
  const stored = ctx.workspaces.explorer(owner) || {};
  const order=[...(stored.order || [])];
  const expanded = [...(stored.expanded || [])];
  let sort = stored.sort || 'name', direction = stored.direction || 1;
  const saveView = () => ctx.workspaces.saveExplorer({path:owner,expanded,sort,direction,width:stored.width,folder,order});
  const drag=fileDrag(async (paths,parent)=>{
    let next=folder;
    if(paths.length>1) {
      const entries=await window.itacan.entries(library.session,parent);
      const occupied=new Set(entries.map(entry=>entry.name));
      const collision=paths.find(path=>occupied.has(path.split('/').at(-1)));
      if(collision)throw Error('An item already has the name '+collision.split('/').at(-1)+'.');
    }
    try {
      for(const path of paths) {
        const name=path.split('/').at(-1);
        await ctx.changeFile(path,parent,name);
        if(path===folder || folder.startsWith(path+'/'))next=parent+'/'+name+folder.slice(path.length);
      }
    } finally {await go(next,{refreshTree:true,retainSelection:true});}
  },async (files,parent)=>{
    ctx.install(await window.itacan.importFiles(library.session,parent,files,owner),'files');
    await go(folder,{refreshTree:true,retainSelection:true});
  },parent=>workspacePaths.canAddToFolder(owner,parent,'import'));
  drag.target(list,()=>folder);
  let planLevels=new Map();
  function updateListPlan(levels){
    planLevels=levels;
    for(const row of list.querySelectorAll('.file-row'))paintExplorerMarker(row,levels.get(row.dataset.path),row.lastElementChild);
  }
  const tree = fileTree(ctx,owner,{foldersOnly:true,expanded,selected:folder,select:go,changed:saveView,folderMenu,fileDrag:drag,
    folderOrder:order,reorderFolders:saveView,onPlanChange:updateListPlan});
  async function create(kind, parent = folder) {
    if(creating || !workspacePaths.canAddToFolder(owner,parent,kind)) return;
    creating=true;
    createButton.setAttribute('aria-busy','true');
    const origin=folder;
    try {
      const base = kind === 'note' ? 'New note' : 'New folder';
      const existing = await window.itacan.entries(library.session,parent);
      const names = new Set(existing.map(item => item.name));
      let name = base, counter = 1;
      while (names.has(name+(kind==='note'?'.md':''))) name = base+' ('+(++counter)+')';
      const path = await window.itacan.create(library.session,parent,name,kind,undefined,undefined,{workspace:owner});
      if(root.isConnected && folder===origin) await go(parent,{rename:path,selected:path,refreshTree:true});
    } finally {
      creating=false;
      createButton.removeAttribute('aria-busy');
    }
  }
  function rename(path) {
    const row = [...list.children].find(row=>row.dataset.path===path);
    if (!row) return;
    const name = path.split('/').at(-1), parent = path.split('/').slice(0,-1).join('/');
    const note = entries.find(e=>e.path===path)?.kind==='note';
    const input = el('input','text-input');
    input.value = name;
    input.setAttribute('aria-label','Item name');
    row.before(input); row.hidden = true; input.focus();
    input.setSelectionRange(0,note ? name.length-3 : name.length);
    let finished = false;
    async function finish(cancel) {
      if (finished) return;
      finished = true;
      const value = input.value.trim();
      const next = value && note && !/\.md$/i.test(value) ? value+name.slice(-3) : value;
      if (!cancel && next && next!==name) {
        try {
          await ctx.changeFile(path,parent,next);
          await go(parent,{selected:parent+'/'+next,refreshTree:true});
          return;
        } catch (error) { finished=false; report(error); input.focus(); return; }
      }
      input.remove(); row.hidden=false; row.focus();
    }
    input.onkeydown=e=>{
      if (!['Escape','Enter'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation(); void finish(e.key==='Escape');
    };
    input.onblur=()=>void finish(false);
  }
  function canDelete(paths){
    const oath=ctx.oaths.current();
    if(!oath)return true;
    const contains=value=>paths.some(path=>value===path || value?.startsWith(path+'/'));
    if(oath.model!=='plan-time')return !contains(oath.owner);
    return !oath.focusEntries.some(entry=>!entry.missing && (contains(entry.owner) ||
      (entry.kind==='task' ? contains(ctx.tasks.list().find(task=>task.id===entry.ref)?.location) : contains(entry.ref))));
  }
  async function manage(action, paths) {
    if(action==='Delete' && !canDelete(paths))return;
    const first = paths[0], parent = first.split('/').slice(0,-1).join('/');
    const destination = action === 'Move' ? await pickPath(ctx,'Move to folder','folder') : parent;
    if (!destination) return;
    let name = first.split('/').at(-1);
    if (action === 'Rename') {
      if (entries.some(e=>e.path===first)) return rename(first);
      if (first!==owner) return go(parent,{rename:first,selected:first});
      name = await askName('Rename workspace',name,'Rename');
    }
    if (!name || action === 'Delete' && !await confirmAction('Delete selection?',paths.join('\n'),'Delete',{destructive:true})) return;
    try {
      for (const path of paths) {
        if (!await ctx.changeFile(path,destination,action === 'Rename' ? name : path.split('/').at(-1),action === 'Delete')) break;
      }
    } finally {
      if (paths.includes(owner)) await ctx.refresh();
      else await go(paths.includes(folder) ? parent : folder,{refreshTree:true});
    }
  }
  const manageOptions = paths => ['Rename','Move','Delete'].filter(a => a !== 'Rename' || paths.length === 1)
    .filter(a => a !== 'Move' || paths[0] !== owner).map(label => ({
      label,disabled:label==='Delete' && !canDelete(paths),run:() => manage(label,paths)
    }));
  function clip(paths,cut) {
    ctx.fileClipboard = {paths:[...paths],cut};
  }
  async function paste(parent) {
    const clip = ctx.fileClipboard;
    if (!clip) return;
    try {
      for (const path of [...clip.paths]) {
        if (clip.cut) {
          await ctx.changeFile(path,parent,path.split('/').at(-1));
          clip.paths.splice(clip.paths.indexOf(path),1);
        } else await window.itacan.copyItem(library.session,path,parent);
      }
    } finally { await go(folder,{refreshTree:true}); }
  }
  function creationItems(path){
    return [
      {label:'New note',disabled:creating || !workspacePaths.canAddToFolder(owner,path,'note'),run:()=>create('note',path)},
      {label:'New folder',disabled:creating,run:()=>create('folder',path)}
    ];
  }
  function folderMenu(path) {
    const attached = ctx.workspaces.attachments(owner)?.includes(path);
    return [
      ...creationItems(path),
      {label:'Paste',disabled:!ctx.fileClipboard?.paths.length,run:()=>paste(path)},
      {label:'Show in system explorer',run:()=>window.itacan.revealItem(library.session,path)},
      ...(attached ? [{label:'Detach from Project',run:async()=>{
        await ctx.workspaces.detachFolder({project:owner,folder:path});
        await go(owner,{refreshTree:true});
      }}] : path!==owner ? manageOptions([path]) : [])
    ];
  }
  function fileOptions(entry) {
    const paths=[...selected];
    const eligible=entries.filter(e=>selected.has(e.path) && permitted(e.path));
    const items = [preview.command(chosenFile()),filePlanCommand(ctx,eligible,'Add selected files to plan')];
    if (paths.length===1) {
      if (entry.kind==='note' || entry.openable) items.push(...placements(ctx,entry,owner));
      else items.push({label:'Open',run:()=>open(entry),disabled:entry.kind==='file' && !entry.openable});
      if (entry.kind==='folder') items.push(...folderMenu(entry.path).slice(0,3));
      items.push({label:'Show in system explorer',run:()=>window.itacan.revealItem(library.session,entry.path)});
    }
    return [...items,...manageOptions(paths),
      {label:'Cut',run:()=>clip(paths,true)},{label:'Copy',run:()=>clip(paths,false)},
      {label:paths.length===1?'Copy path':'Copy paths',run:()=>window.itacan.copyPaths(library.session,paths)}];
  }
  const open = entry => entry.kind === 'folder' ? go(entry.path,{reveal:true}) :
    (entry.kind === 'note' || entry.openable) && ctx.openNote(entry.path,undefined,'','replace',owner);
  function sync() {
    for (const row of list.querySelectorAll('.file-row')) row.setAttribute('aria-selected',String(selected.has(row.dataset.path)));
    preview.refresh();
  }
  function render() {
    list.replaceChildren();
    entries.sort((a,b) => Number(b.kind==='folder')-Number(a.kind==='folder') || direction * (sort==='name' ?
      a.name.localeCompare(b.name,undefined,{numeric:true}) : a[sort]-b[sort]));
    const labels=treeLabels(entries);
    for (const [index,entry] of entries.entries()) {
      const row = el('button','file-row');
      row.setAttribute('role','option'); row.dataset.path = entry.path;
      row.setAttribute('aria-label',entry.name);
      const identity=labels.get(entry);
      const name=el('span','file-name');
      const label=el('span','',identity.name);
      if (identity.name!==entry.name) label.append(el('span','file-suffix',entry.name.slice(identity.name.length)));
      name.append(icon(entry.kind==='folder'?'folder':fileFamily(entry.name)),label);
      name.title=identity.description;
      const modified=timestamp(entry.mtime),created=timestamp(entry.ctime);
      row.append(name,modified,created);
      row.setAttribute('aria-description',entry.kind==='folder'?entry.path:
        entry.path+'. Modified '+modified.title+'. Created '+created.title+'.');
      paintExplorerMarker(row,planLevels.get(entry.path),created);
      drag.source(row,()=>{
        if(!selected.has(entry.path)){selected.clear();selected.add(entry.path);anchor=index;sync();}
        return [...selected];
      });
      if(entry.kind==='folder') drag.target(row,entry.path);
      if(entry.kind==='note' || entry.openable) row.onauxclick=e=>{
        if(e.button===1){e.preventDefault();ctx.openNote(entry.path,undefined,'','split',owner).catch(report);}
      };
      row.onclick = e => {
        if (e.shiftKey && anchor !== null) {
          if (!e.ctrlKey) selected.clear();
          for (const item of entries.slice(Math.min(anchor,index),Math.max(anchor,index)+1)) selected.add(item.path);
        } else {
          if (!e.ctrlKey && !e.metaKey) selected.clear();
          if (selected.has(entry.path)) selected.delete(entry.path); else selected.add(entry.path);
          anchor = index;
        }
        sync();
      };
      row.ondblclick = e => {
        if (!(e?.ctrlKey || e?.metaKey || e?.shiftKey)) Promise.resolve(open(entry)).catch(report);
      };
      row.onkeydown = e => {
        if (e.key === 'Enter') { e.preventDefault(); row.ondblclick(); }
        if (e.key === 'Delete') manage('Delete',selected.size ? [...selected] : [entry.path]).catch(report);
      };
      onContext(row,() => {
        if (!selected.has(entry.path)) { selected.clear(); selected.add(entry.path); sync(); }
        return fileOptions(entry);
      },{name:entry.name+' actions',resolveFocus:()=>list.querySelector('[data-path="'+CSS.escape(entry.path)+'"]'),fallback:()=>createButton});
      list.append(row);
    }
    sync();
    if (!entries.length) list.append(el('p','empty','This folder is empty.'));
  }
  onContext(content,()=>[preview.command(),...folderMenu(folder)],{
    name:'Folder contents actions',fallback:()=>list
  });
  files.onkeydown=e=>{
    if (e.defaultPrevented || e.target.closest('input')) return;
    const mod=e.ctrlKey || e.metaKey, key=e.key.toLowerCase();
    if (tree.root.contains(e.target)) {
      const path=e.target.closest('[data-tree-path]')?.dataset.treePath || owner;
      if (mod && e.shiftKey && key==='n') create('folder',path).catch(report);
      else if (mod && key==='v') paste(path).catch(report);
      else return;
      e.preventDefault();
      return;
    }
    if (!content.contains(e.target)) return;
    if (mod && key==='a') { for(const entry of entries) selected.add(entry.path); sync(); }
    else if (mod && (key==='x' || key==='c') && selected.size) clip(selected,key==='x');
    else if (mod && key==='v') paste(folder).catch(report);
    else if (mod && e.shiftKey && key==='n') create('folder').catch(report);
    else if (key==='f2' && selected.size===1) rename([...selected][0]);
    else if (key==='escape' && selected.size && list.contains(e.target)) { selected.clear(); sync(); }
    else if (['ArrowUp','ArrowDown','Home','End'].includes(e.key) && e.target.closest('.file-row')) {
      const rows=[...list.children], index=rows.indexOf(e.target.closest('.file-row'));
      const to=e.key==='Home'?0:e.key==='End'?rows.length-1:Math.max(0,Math.min(rows.length-1,index+(e.key==='ArrowDown'?1:-1)));
      rows[to].dispatchEvent(new MouseEvent('click',{shiftKey:e.shiftKey})); rows[to].focus();
    } else return;
    e.preventDefault();
  };
  const columns = el('div','file-columns');
  columns.setAttribute('role','group');
  columns.setAttribute('aria-label','Sort files');
  function updateColumns(){
    for(const control of columns.children){
      const active=control.dataset.key===sort;
      const order=direction===1?'ascending':'descending';
      const state=active?'Sorted '+order+'. Activate to reverse.':'Sort by '+control.firstChild.textContent+'.';
      control.title=state;
      control.setAttribute('aria-description',state);
      const mark=control.lastElementChild;
      mark.hidden=!active;
      mark.replaceChildren();
      if(active) mark.append(icon(direction===1?'sortAscending':'sortDescending'));
    }
  }
  async function applySort(key, order) {
    sort = key;
    direction = order;
    anchor = null;
    render();
    updateColumns();
    await saveView();
  }
  for (const [key,label] of [['name','Name'],['mtime','Modified'],['ctime','Created']]) {
    const defaultOrder = key === 'name' ? 1 : -1;
    const control=button(label, () => applySort(key, sort === key ? -direction : defaultOrder), {appearance:'quiet'});
    control.dataset.key=key;
    const mark=el('span');
    mark.setAttribute('aria-hidden','true');
    control.append(mark);
    columns.append(control);
  }
  updateColumns();
  if (isProject) onContext(titleBox,()=>manageOptions([owner]),{name:workspaceName(owner)+' actions',fallback:()=>createButton});
  const table=el('div','file-table');
  table.append(columns,list);
  columns.addEventListener('focusin',({target})=>{
    if(target.matches(':focus-visible') && table.scrollWidth>table.clientWidth)
      target.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
  });
  content.append(location,table);
  browser.append(tree.root,content,preview.pane); files.append(heading.root,browser);
  const tasks = taskPanel(ctx,owner);
  const third=isProject?roadmapPanel(ctx,owner,name=>expansion.request(name),route.roadmapVisit):progressPanel(ctx,owner);
  work.append(files,tasks.root,third.root); root.append(contextSearch(ctx,owner),work);
  const expansion=panelExpansion(work,[
    {name:'Files',root:files,header:heading,setExpanded:preview.setExpanded},
    {name:'Tasks',root:tasks.root,header:tasks.header,replacement:tasks.list,setExpanded:tasks.setExpanded},
    {name:isProject?'Roadmap':'Progress',root:third.root,header:third.header,replacement:third.replacement,setExpanded:third.setExpanded}
  ]);
  let folderRequest=0, revealRoute=false;
  let associations=JSON.stringify(ctx.workspaces.attachments(owner));
  let scope=explorerScope(ctx);
  async function openFolder(path, options) {
    const ticket=++folderRequest;
    if(!permitted(path))throw Error('This folder is unavailable in the current workspace.');
    changingFolder=path!==folder;
    if(changingFolder){preview.invalidate();preview.refresh();}
    let rows,returnFile;
    try {
      try { rows=await window.itacan.entries(library.session,path,true); }
      catch(error){
        if(options.fromDesk && !options.requireReturnFile && path!==owner && ticket===folderRequest && permitted(owner)){
          return openFolder(owner,{...options,returnFile:undefined});
        }
        throw error;
      }
      if(options.returnFile && permitted(options.returnFile) &&
          rows.some(entry=>entry.path===options.returnFile && (entry.kind==='note' || entry.openable))){
        // A directory listing can survive a locked file or a change in read access.
        returnFile=await window.itacan.documentPath(library.session,options.returnFile,true).catch(()=>undefined);
      }
      if(options.requireReturnFile && returnFile!==options.returnFile) {
        throw Error('This document is unavailable in the current workspace.');
      }
      if(ticket!==folderRequest || !permitted(path) || library.session!==ctx.library?.session)return;
      if (ctx.workspaces.lastFolder() !== path || ctx.workspaces.lastWorkspace() !== owner ||
          isProject && ctx.workspaces.recentProjects()[0] !== owner) {
        await ctx.workspaces.visit({path,workspace:owner,dashboard:true});
      }
    }catch(error){
      if(ticket===folderRequest){changingFolder=false;preview.refresh();}
      throw error;
    }
    if(ticket!==folderRequest || !permitted(path) || library.session!==ctx.library?.session)return;
    changingFolder=false;
    const prior=entries.find(entry=>entry.path===chosenFile());
    const changed = path !== folder;
    folder = path;
    entries = rows;
    if (!options.retainSelection || changed) selected.clear();
    else for(const path of selected) if(!rows.some(row=>row.path===path)) selected.delete(path);
    if (options.selected) selected.add(options.selected);
    if (returnFile && returnFile===options.returnFile && permitted(returnFile)) selected.add(returnFile);
    anchor = null;
    if (changed || !location.childElementCount) {
      revealRoute=true;
      const home=button('',()=>go(owner),{appearance:'quiet',symbol:'folder'});
      home.title='Return to '+workspaceName(owner);
      home.setAttribute('aria-label',home.title);
      location.replaceChildren();
      if(folder===owner)location.append(el('span','type-card','Contents'));
      else {
        location.append(home);
        for(const {label,path:target} of relativeFolders(owner,folder,ctx.workspaces.attachments(owner))) {
          const item=button(label,()=>go(target,{reveal:true}),{appearance:'quiet'});
          if(target===folder)item.setAttribute('aria-current','location');
          location.append(icon('pathSeparator'),item);
        }
      }
    }
    if(folder===owner) createButton.setAttribute('aria-description','Create notes inside a workspace folder');
    else createButton.removeAttribute('aria-description');
    if (options.refreshTree) {
      // Same-workspace moves reuse this screen after installing rewritten
      // records. Refresh the bound actions as well as the Files listing.
      tasks.refresh();
      const saved=ctx.workspaces.explorer(owner);
      if(saved?.order)order.splice(0,order.length,...saved.order);
      if(saved?.expanded)expanded.splice(0,expanded.length,...saved.expanded);
      await Promise.all([tree.refresh(),tree.refreshPlan()]);third.refresh('files');
    }
    tree.setSelected(folder);
    const top=list.scrollTop;
    render();
    if(options.returnFile && selected.has(options.returnFile))anchor=entries.findIndex(entry=>entry.path===options.returnFile);
    if(prior && chosenFile()===prior.path && prior.mtime!==entries.find(entry=>entry.path===prior.path)?.mtime)preview.refresh(true);
    list.scrollTop=changed?0:top;
    if (changed || options.reveal) await tree.reveal(folder).catch(report);
  }
  function dispose(){
    ++folderRequest;tree.dispose();expansion.dispose();preview.dispose();
    regionSize.disconnect();heading.dispose();tasks.dispose();third.dispose();
  }
  try {
    await openFolder(folder,route);
    if(route.requireReturnFile && (ctx.library?.session!==library.session || !permitted(route.returnFile) ||
       !permitted(folder) || !selected.has(route.returnFile))) {
      throw Error('This document is unavailable in the current workspace.');
    }
  } catch(error) {
    dispose();
    throw error;
  }
  return {root,owner,openFolder,roadmapVisit:third.visit,reportDay:third.selectedDay,workUnavailable:third.workUnavailable,
    refreshRoadmap:isProject?third.refresh:undefined,
    refreshTree:()=>Promise.all([tree.refresh(),tree.refreshPlan()]),refresh(group, action, id) {
    if(group==='settings')layoutPanes();
    const nextAssociations=JSON.stringify(ctx.workspaces.attachments(owner)),nextScope=explorerScope(ctx);
    const associationChanged=associations!==nextAssociations,scopeChanged=scope!==nextScope;
    associations=nextAssociations;scope=nextScope;
    if(!permitted(folder)){
      ++folderRequest;entries=[];selected.clear();list.replaceChildren();location.replaceChildren();
      tree.clear();
      preview.refresh(true);
      if(ctx.allowsPath(owner) && folder!==owner){
        folder=owner;
        void go(owner,{refreshTree:true}).catch(report);
      }
    }else{
      preview.refresh(scopeChanged || associationChanged || group==='files' && !!id && id===chosenFile());
      if(associationChanged || scopeChanged || group==='files'){
        void tree.refresh().catch(report);
      }
    }
    if(!group || ['task','plan','oath','files'].includes(group) || associationChanged || scopeChanged)void tree.refreshPlan().catch(report);
    third.refresh(group);
    if (!group || ['task','plan','oath','settings'].includes(group) || associationChanged || scopeChanged ||
        group==='workspace' && action==='relink-document') tasks.refresh();
  },dispose,mounted(options, lostFocus) {
    if(options.roadmapVisit)third.mounted?.();
    if (options.rename) rename(options.rename);
    else if (options.selected) [...list.children].find(row=>row.dataset.path===options.selected)?.focus();
    else if (options.fromDesk) list.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
    else if (lostFocus) (location.querySelector('[aria-current]') || tree.header).focus({preventScroll:true});
    if(revealRoute || options.reveal) location.querySelector('[aria-current]')?.scrollIntoView({block:'nearest',inline:'end',container:'nearest'});
    revealRoute=false;
  }};
}
