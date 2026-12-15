import { el, button, icon, report } from '../ui/elements.js';
import { panelHeader, panelCreate } from '../ui/panel-header.js';
import workspacePaths from '../../contracts/workspace.cjs';
import { inSavedOrder,reorderRows } from '../ui/reorder.js';
import { menu, menuTrigger, onContext } from '../ui/menu.js';
import { workspaceName, relativeFolders } from './context.js';
import { fileFamily, treeLabels } from './tree-identity.js';
import { treeNavigation } from './tree-navigation.js';
import { addToCurrentPlan } from '../plan/plan-actions.js';
import { paintExplorerMarker } from '../plan/marker.js';

export function explorerScope(ctx) {
  const oath=ctx.oaths.current();
  return oath?.status==='active' ? JSON.stringify([oath.id,ctx.oathRoots(),oath.files]) : '';
}

export function filePlanCommand(ctx, entries, label) {
  const active=ctx.plans.current();
  const items=entries.filter(e=>(e.kind==='note' || e.openable) && ctx.allowsPath(e.path) &&
    !active?.entries.some(member=>!member.missing && member.kind===e.kind && member.ref===e.path));
  return {label,disabled:!items.length,run:()=>addToCurrentPlan(ctx,items.map(e=>({kind:e.kind,ref:e.path})),active)};
}

export function placements(ctx, entry, workspace) {
  const open = placement => ctx.openNote(entry.path,undefined,'',placement,workspace);
  return [{label:'Open',run:()=>open('replace')},{label:'Open in…',items:[
    {label:'New tab',run:()=>open('tab')},{label:'Right split',run:()=>open('split')},{label:'Split below',run:()=>open('below')}
  ]}];
}
export function fileTree(ctx, workspace, {
  foldersOnly=false, expanded=[], selected, changed=()=>{}, activeFile, folderMenu,
  fileDrag, folderOrder=[], reorderFolders, onPlanChange, onFilterChange, select=foldersOnly ? ctx.openFolder : null,
  label=workspaceName(workspace)+' files'
} = {}) {
  const rail = el('aside','file-tree panel');
  const filter = el('input','text-input');
  filter.type = 'search';
  filter.placeholder = 'Filter files...';
  filter.setAttribute('aria-label','Filter workspace files and folders by name');
  const tree = el('div','tree-rows');
  // Only the Desk supplies a dedicated inset outside the tree controls.
  if (!foldersOnly) tree.classList.add('scrollport','scroll-measure','scroll-vertical');
  tree.setAttribute('role','tree');
  tree.setAttribute('aria-label',label);
  const header = foldersOnly ? button('',()=>ctx.openFolder(workspace,{workspace}),{
    variant:'type-body',symbol:'folder'
  }) : el('h1','type-card');
  header.append(el('span',foldersOnly?'tree-label':'rail-name',workspaceName(workspace)));
  header.title = workspaceName(workspace);
  if (foldersOnly) {
    header.dataset.folder=workspace;
    fileDrag?.target(header,workspace);
    rail.append(header);
  }

  const editor = el('div','rail-create');
  const fallback = () => foldersOnly ? header : filter;
  const searchDisclosure = new Map();
  const treeId = crypto.randomUUID();
  const session = ctx.library.session;
  let generation = 0, groupId = 0, disposed = false;
  const available = () => !disposed && ctx.library?.session===session && ctx.allowsPath(workspace);
  let planLevels=new Map(),planRequest=0;
  function paintPlan(container){
    paintExplorerMarker(header,planLevels.get(workspace));
    for(const row of container.querySelectorAll('[data-tree-path]')){
      paintExplorerMarker(row,planLevels.get(row.dataset.treePath));
    }
  }
  async function refreshPlan(){
    const ticket=++planRequest;
    let markers=[];
    if(available() && ctx.plans.current()?.entries.length){
      try {markers=await window.itacan.explorerPlanRelevance(session,workspace);}
      catch(error){if(ticket===planRequest && available())report(error);}
    }
    if(ticket!==planRequest || disposed || ctx.library?.session!==session)return;
    planLevels=new Map(available()?markers:[]);
    paintPlan(tree);
    onPlanChange?.(planLevels);
  }
  let writing = Promise.resolve();
  function persist(values, update, save) {
    // Disclosure and order share one saved explorer record. A failed operation
    // restores its own array before a later request can modify either one.
    const action = writing.then(async () => {
      if (!available()) return;
      const before = values.slice();
      if (update(values)===false) return;
      const requested = values.slice();
      try { await save(); }
      catch (error) {
        // A refresh may have installed a newer durable record during the write.
        if (values.length===requested.length && values.every((path,i)=>path===requested[i])) {
          values.splice(0,values.length,...before);
        }
        throw error;
      }
    });
    writing = action.catch(()=>{});
    return action;
  }
  let create,creationMenu,editing,heading;
  const permitted=parent=>available() && ctx.allowsPath(parent) && ctx.workspaces.contextFor(parent,workspace)===workspace;
  const destination=parent=>workspacePaths.includesPath(workspace,parent) ? parent : parent+' via '+workspaceName(workspace);
  function closeCreation() {
    if (creationMenu?.matches(':popover-open')) creationMenu.hidePopover();
    creationMenu=editing=undefined;
    editor.replaceChildren();
  }
  function checkTarget(parent,file) {
    if (!permitted(parent) || file && (file!==activeFile() || !ctx.allowsPath(file) ||
        file.slice(0,file.lastIndexOf('/'))!==parent))
      throw Error('The creation destination is no longer available. Choose a folder again.');
  }
  function createAt(kind,parent,origin,file) {
    checkTarget(parent,file);
    closeCreation();
    const request=editing={parent,file};
    const label=kind==='note'?'Note name':'Folder name';
    const input=el('input','text-input'); input.placeholder=label; input.setAttribute('aria-label',label);
    function finish(){
      if (editing!==request) return;
      closeCreation();
      (origin?.isConnected ? origin : fallback()).focus();
    }
    const commit=button('Create',async()=>{
      const name=input.value.trim();
      if (!name) return input.focus();
      if(editing!==request)return;
      checkTarget(parent,file);
      await window.itacan.create(session,parent,name,kind,undefined,undefined,{workspace,file});
      if (!available()) return;
      filter.value=lastQuery=''; searchDisclosure.clear(); finish();
      try {
        if (parent!==workspace && !expanded.includes(parent)) {
          await persist(expanded,items=>{ if (!items.includes(parent)) items.push(parent); },changed);
        }
      } finally { await render(); }
    });
    input.onkeydown=e=>{
      if(e.key==='Enter') {e.preventDefault();commit.click();}
      if(e.key==='Escape') {e.preventDefault();finish();}
    };
    editor.replaceChildren(el('strong','type-meta','Create in '+destination(parent)),input,commit,button('Cancel',finish));
    input.focus();
  }
  function creationItems(parent,origin,file) {
    return ['note','folder'].map(kind=>({
      label:kind==='note'?'New note':'New folder',
      disabled:!permitted(parent) || !workspacePaths.canAddToFolder(workspace,parent,kind),
      run:()=>createAt(kind,parent,origin,file)
    }));
  }
  function openCreation() {
    const file=activeFile();
    if (!file) throw Error('Open a document to choose a creation destination.');
    const parent=file.slice(0,file.lastIndexOf('/'));
    checkTarget(parent,file);
    const name='Create in '+destination(parent);
    creationMenu=menu(create,creationItems(parent,create,file),{name});
    creationMenu?.prepend(el('div','type-meta muted rail-destination',name));
  }
  function bindFolder(control,path) {
    if (folderMenu) onContext(control,()=>folderMenu(path),menuOptions(path));
    else onContext(control,()=>[
      ...creationItems(path,control),
      {label:'Open workspace',run:()=>ctx.openFolder(path,{workspace,reveal:true})}
    ],menuOptions(path));
  }
  function menuOptions(name) {
    return {name:name+' actions',resolveFocus:()=>navigation.current(),fallback};
  }
  const navigation = treeNavigation(tree,row=>{
    const folder = row.querySelector('[data-folder]')?.dataset.folder;
    const file = row.querySelector('button[data-path]');
    if (folder) Promise.resolve(select ? select(folder) : ctx.openFolder(folder,{workspace,reveal:true})).catch(report);
    else if (file) file.click();
    else row.dispatchEvent(new KeyboardEvent('keydown',{key:'F10',shiftKey:true,bubbles:true}));
  },(row,index,rows)=>moveRoot(row,index,rows,true).catch(report),fallback);
  const status=el('p','empty');
  status.setAttribute('role','status');
  status.hidden=true;
  if (foldersOnly) bindFolder(header,workspace);
  else {
    create=menuTrigger(panelCreate('Create note or folder',openCreation));
    heading=panelHeader('Files',{create});
    rail.append(heading.root,editor,status);
    // Keep a deep label in view even when the indented row is wider than
    // the list, or the short rail adds a second vertical scroll boundary.
    tree.addEventListener('focusin',event=>{
      if (event.target.matches('.tree-line:focus-visible'))
        event.target.querySelector('.tree-entry').scrollIntoView({block:'nearest',inline:'nearest'});
    });
    rail.setAttribute('aria-label',label);
  }
  rail.append(tree);

  function makeRow(entry,identity,depth,doorway) {
    const group = el('div','tree-group');
    group.setAttribute('role','none');
    const row = el('div','tree-line');
    row.setAttribute('role','treeitem');
    row.setAttribute('aria-level',String(depth+1));
    row.setAttribute('aria-label',[identity.name,identity.origin].filter(Boolean).join(' · '));
    row.setAttribute('aria-description',identity.description);
    row.style.setProperty('--tree-depth',depth);
    row.dataset.treePath = entry.path;
    if (doorway) row.dataset.doorway = doorway;
    row.tabIndex = -1;
    group.append(row);
    return {group,row};
  }
  function entryControl(identity,symbol,run) {
    const control = run ? button('',run,{appearance:'quiet',variant:'type-body',symbol}) :
      el('span','type-body');
    if (!run) control.append(icon(symbol));
    control.classList.add('tree-entry');
    if (run) control.tabIndex = -1;
    control.title = identity.description;
    const caption = el('span','tree-caption');
    caption.append(el('span','tree-label',identity.name));
    if (identity.origin) caption.append(el('span','tree-origin',' · '+identity.origin));
    control.append(caption);
    return control;
  }
  function emptySlot() {
    const slot = el('span','tree-disclosure-space');
    slot.setAttribute('aria-hidden','true');
    return slot;
  }
  // A fixed route, excluded from match counts and folder reordering.
  function rootRow() {
    const identity={name:'Root',description:'Open '+workspace};
    const {group,row}=makeRow({path:workspace},identity,0);
    const control=entryControl(identity,'treeFolderOpen',()=>ctx.openFolder(workspace,{workspace,reveal:true}));
    control.dataset.folder=workspace;
    row.setAttribute('aria-label','Workspace root');
    bindFolder(row,workspace);
    fileDrag?.target(control,workspace);
    row.append(emptySlot(),control);
    return group;
  }
  function documentRow(entry,identity,depth,doorway) {
    const {group,row} = makeRow(entry,identity,depth,doorway);
    const opens = entry.kind==='note' || entry.openable;
    const open = placement => ctx.openNote(entry.path,undefined,'',placement,workspace);
    const control = entryControl(identity,fileFamily(entry.name),opens ? ()=>open('replace') : null);
    control.dataset.path = entry.path;
    if (opens) control.setAttribute('aria-label',entry.name);
    fileDrag?.source(control,()=>[entry.path]);
    if (opens) {
      control.onauxclick=e=>{if(e.button===1){e.preventDefault();open('split').catch(report);}};
      onContext(row,()=>[...placements(ctx,entry,workspace),filePlanCommand(ctx,[entry],'Add to Plan')],menuOptions(entry.name));
    } else {
      row.setAttribute('aria-description',identity.description+'. Use the context menu for file actions.');
      onContext(row,()=>[
        {label:'Show in system explorer',run:()=>window.itacan.revealItem(session,entry.path)},
        {label:'Copy path',run:()=>window.itacan.copyPaths(session,[entry.path])}
      ],menuOptions(entry.name));
    }
    row.append(emptySlot(),control);
    return group;
  }
  async function toggle(path,open,search) {
    if (search) {
      searchDisclosure.set(path,!open);
    } else {
      await persist(expanded,items=>{
        const at=items.indexOf(path);
        if (open && at>=0) items.splice(at,1);
        if (!open && at<0) items.push(path);
      },changed);
    }
    await render();
  }
  function folderRow(entry,identity,depth,doorway,branch,open,search) {
    const {group,row} = makeRow(entry,identity,depth,doorway);
    let disclosure;
    if (branch) {
      disclosure = button('',()=>toggle(entry.path,open,search),{
        appearance:'quiet',variant:'icon-command',symbol:open?'discloseOpen':'discloseClosed'
      });
      disclosure.tabIndex = -1;
      disclosure.dataset.toggle = entry.path;
      disclosure.setAttribute('aria-label',(open ? 'Collapse ' : 'Expand ')+identity.name);
      disclosure.setAttribute('aria-expanded',String(open));
      row.setAttribute('aria-expanded',String(open));
    }
    function navigate() {
      if (select) return select(entry.path);
      if (disclosure) return disclosure.click();
      return ctx.openFolder(entry.path,{workspace,reveal:true});
    }
    const control = entryControl(identity,open ? 'treeFolderOpen' : 'treeFolderClosed',navigate);
    control.dataset.folder = entry.path;
    bindFolder(row,entry.path);
    fileDrag?.target(control,entry.path);
    if (!entry.shared) fileDrag?.source(control,()=>[entry.path]);
    row.append(disclosure || emptySlot(),control);
    if (!depth && reorderFolders && !search && !entry.shared) {
      row.dataset.root = entry.path;
      row.setAttribute('aria-keyshortcuts','Alt+ArrowUp Alt+ArrowDown');
      const handle = el('span','button quiet icon-command','↕');
      handle.draggable = true;
      handle.dataset.reorder = '';
      handle.title = 'Drag to reorder, or press Alt+Up or Alt+Down on this row';
      handle.setAttribute('aria-hidden','true');
      row.append(handle);
    }
    let nested;
    if (open) {
      nested = el('div','tree-children');
      nested.setAttribute('role','group');
      nested.style.setProperty('--tree-depth',depth);
      nested.id = treeId+'-'+(++groupId);
      row.setAttribute('aria-owns',nested.id);
      group.append(nested);
    }
    return {group,nested};
  }
  const eligible = entry => ctx.allowsPath(entry.path) && (!foldersOnly || entry.kind==='folder');
  async function render() {
    const ticket = ++generation;
    status.hidden=true;
    if (!available()) return clear();
    const stale = ()=>ticket!==generation || !available();
    const search = filter.value.trim().toLowerCase();
    const attachments = ctx.workspaces.attachments(workspace);
    let physical;
    try { physical = await window.itacan.entries(session,workspace); }
    catch (error) {
      if (stale()) return;
      clear();
      status.textContent='Files unavailable.';
      status.hidden=false;
      throw error;
    }
    const entries = physical.concat(
      attachments.map(path=>({path,name:workspaceName(path),kind:'folder',shared:true}))
    ).filter(eligible);
    // Inspect only the direct entries of each visible folder. Reuse that same
    // listing to draw its children. Only an explicit rail search walks closed branches.
    async function populate(parent,siblings,depth,query,doorway) {
      const labels = treeLabels(siblings);
      for (const entry of siblings) {
        if (stale()) return;
        // The rail has always supported searching an attachment by its Resource
        // and relative path as well as by the folder's own name.
        const searchable = entry.shared ? entry.path.split('/').slice(1).join('/').replace('/',' / ') : entry.name;
        const matches = !query || searchable.toLowerCase().includes(query);
        if (entry.kind !== 'folder') {
          if (matches) parent.append(documentRow(entry,labels.get(entry),depth,doorway));
          continue;
        }
        let children, unavailable;
        try { children = (await window.itacan.entries(session,entry.path)).filter(eligible); }
        catch (error) { unavailable = error; }
        if (stale()) return;
        const branch = !!unavailable || children.length>0;
        const forced = !!query;
        const open = branch && (searchDisclosure.get(entry.path) ?? (forced || expanded.includes(entry.path)));
        const origin = entry.shared ? entry.path : doorway;
        const {group,nested} = folderRow(entry,labels.get(entry),depth,origin,branch,open,search);
        // Keep matching ancestors in search results even when manually collapsed.
        const target = nested || (forced && !matches ? document.createDocumentFragment() : null);
        if (target && children) await populate(target,children,depth+1,matches ? '' : query,origin);
        if (nested && unavailable) {
          nested.append(el('p','empty',entry.shared ? 'Resource folder unavailable. Reconnect its files or detach it from this Project.' :
            'Folder unavailable. '+unavailable.message));
        }
        if (matches || target?.childElementCount || unavailable) parent.append(group);
      }
    }
    const fragment = document.createDocumentFragment();
    await populate(fragment,inSavedOrder(entries,folderOrder),0,search,'');
    if (stale()) return;
    const now = ctx.workspaces.attachments(workspace);
    if (now.length !== attachments.length || now.some((path,i)=>path!==attachments[i])) return;
    if (!foldersOnly) {
      if (search && !fragment.childElementCount) {
        status.textContent='No matching files or folders.';
        status.hidden=false;
      }
      fragment.prepend(rootRow());
    }
    markCurrent(fragment);
    paintPlan(fragment);
    navigation.replace(fragment);
  }
  function markCurrent(container) {
    const path = foldersOnly ? selected : activeFile?.();
    const kind = foldersOnly ? 'location' : 'page';
    const doorway = relativeFolders(workspace,path || workspace,ctx.workspaces.attachments(workspace))[0]?.path;
    for (const row of container.querySelectorAll('[role=treeitem]')) {
      const control = row.querySelector('.tree-entry');
      const current = row.dataset.treePath===path && (!row.dataset.doorway || row.dataset.doorway===doorway);
      for (const target of [row,control]) {
        if (current) target.setAttribute('aria-current',kind);
        else target.removeAttribute('aria-current');
      }
    }
    if (foldersOnly && selected===workspace) header.setAttribute('aria-current','location');
    else header.removeAttribute('aria-current');
  }
  async function moveRoot(row,index,rows,keyboard=false) {
    const source = row.dataset.root, anchor = rows[index].dataset.root;
    const direction = Math.sign(index-rows.indexOf(row));
    try {
      await persist(folderOrder,items=>{
        const roots = [...tree.querySelectorAll('[data-root]')].map(item=>({path:item.dataset.root}));
        const order = inSavedOrder(roots,items).map(item=>item.path);
        const from = order.indexOf(source);
        if (from<0) return false;
        order.splice(from,1);
        // Keyboard gestures request one step. A drop retains the before/after
        // relation to its destination even if a preceding write just completed.
        let to = from+direction;
        if (!keyboard) {
          const target = order.indexOf(anchor);
          if (target<0) return false;
          to = target+Number(direction>0);
        }
        if (to<0 || to>order.length || to===from) return false;
        order.splice(to,0,source);
        items.splice(0,items.length,...order);
      },reorderFolders);
    }
    finally { await render(); }
  }
  if (reorderFolders) reorderRows(tree,'[data-root]',moveRoot);
  async function reveal(path) {
    const ancestors = relativeFolders(workspace,path,ctx.workspaces.attachments(workspace)).slice(0,-1);
    if (ancestors.every(item=>expanded.includes(item.path))) return;
    await persist(expanded,items=>{
      for (const ancestor of ancestors) if (!items.includes(ancestor.path)) items.push(ancestor.path);
    },changed);
    await render();
  }
  let lastQuery='';
  filter.oninput = event => {
    if (event.isTrusted && lastQuery!==filter.value) onFilterChange?.();
    lastQuery=filter.value;
    tree.scrollTo(0,0);
    searchDisclosure.clear();
    render().catch(report);
  };
  function clear(){
    ++generation;
    ++planRequest;
    planLevels.clear();
    paintExplorerMarker(header);
    status.hidden=true;
    navigation.replace(document.createDocumentFragment());
    if (editing) report('The creation destination changed. Choose a folder again.');
    closeCreation();
  }
  void render().catch(report);
  void refreshPlan().catch(report);
  return {
    root:rail,header,heading,filter,tree,refresh:render,refreshPlan,reveal,clear,closeCreation,
    setSelected(path){
      if(editing?.file && editing.file!==path) closeCreation();
      selected=path;
      markCurrent(tree);
    },
    dispose(){disposed=true;++generation;closeCreation();}
  };
}
