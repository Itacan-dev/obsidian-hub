import {el,button,icon,report} from './elements.js';
import {menu,menuTrigger} from './menu.js';
import {showDialog} from './dialog.js';
import {relativeFolders,workspaceName} from '../workspace/context.js';
import {projectImage,resourceImage} from '../workspace/artwork.js';

function eligibleFile(kind,item) {
  if (kind==='audio') return /\.(mp3|m4a|aac|wav|ogg|flac|opus)$/i.test(item.name);
  if (kind==='image') return /\.(png|jpe?g|gif|avif|webp)$/i.test(item.name);
  if (kind==='note') return item.kind==='note';
  return ['location','document'].includes(kind) && (item.kind==='note' || item.openable);
}

// All consumers browse through a logical workspace and submit a physical path.
// Operations supply their own confirmation and any additional placement fields.
export async function pickPath(ctx,title,kind,start='',{
  fields,onSelect,confirm='Choose',commit,description,current,preferWorkspace=false,eligible=()=>true
}={}) {
  const session=ctx.library.session;
  const allowed=path=>ctx.library?.session===session && ctx.allowsPath(path);
  const choices=()=>ctx.library?.session===session ?
    [...ctx.library.projects,...ctx.library.resources,...(ctx.library.extraResources || [])].filter(w=>allowed(w.path)) : [];
  const foldersAllowed=kind==='location' || kind==='folder';
  const body=el('div','path-picker destination-picker');
  if (preferWorkspace || kind==='location') body.classList.add('task-location-picker');
  const workspace=menuTrigger(button('',openWorkspaces,{appearance:'quiet',variant:'destination-workspace'}));
  body.append(el('h3','type-section','Workspace'),workspace);
  const crumbs=el('nav','folder-crumbs destination-crumbs');
  crumbs.setAttribute('aria-label','Location');
  body.append(crumbs);
  const search=el('input','text-input');search.type='search';
  search.setAttribute('aria-label','Filter');search.placeholder='Filter destinations…';body.append(search);
  const list=el('div','picker-list scrollport scroll-measure scroll-vertical');
  list.setAttribute('role','group');list.setAttribute('aria-label','Destinations');
  body.append(list);
  if (fields) body.append(fields);
  let owner='',folder='',selected='',rows=[],generation=0,busy=false,loaded=false,workspaceMenu;
  const belongs=(path,logical)=>!!logical && ctx.workspaces.contextFor(path,logical)===logical;
  const target=()=>selected || (foldersAllowed ? folder : '');
  function valid() {
    const path=target();
    return loaded && !busy && path && allowed(owner) && allowed(path) && belongs(path,owner) && eligible(path,owner);
  }
  function syncConfirm() {
    const submit=body.closest('dialog')?.querySelector('[data-submit-action]');
    if (submit) submit.disabled=!valid();
  }
  function openWorkspaces() {
    workspaceMenu=menu(workspace,choices().map(w=>({label:w.name+' · '+(w.path.startsWith('Projects/')?'Project':'Resource'),
      checked:w.path===owner,run:()=>load(w.path,w.path)})),{name:'Choose workspace'});
  }
  function showWorkspace() {
    const project=owner.startsWith('Projects/'),name=owner && workspaceName(owner);
    const category=project && ctx.categories.forProject(owner);
    const picture=project ? projectImage(category,session) : resourceImage(name);
    const copy=el('span','destination-identity');
    copy.append(el('strong','type-card',name || 'Choose workspace'));
    if(owner) copy.append(el('small','muted',project?['Project',category?.name].filter(Boolean).join(' · '):'Resource'));
    workspace.replaceChildren(picture || icon('folder'),copy,icon('discloseOpen'));
    workspace.setAttribute('aria-label',name?'Change workspace, '+name:'Choose workspace');
    workspace.disabled=!choices().length;
  }
  function showRoute() {
    crumbs.replaceChildren();
    crumbs.hidden=!owner;
    if(!owner)return;
    const root=button('',()=>load(owner,owner),{appearance:'quiet',symbol:'folder'});
    root.title='Return to '+workspaceName(owner);root.setAttribute('aria-label',root.title);
    if(folder===owner && !selected) root.setAttribute('aria-current','location');
    crumbs.append(root);
    for(const part of relativeFolders(owner,folder,ctx.workspaces.attachments(owner))) {
      const control=button(part.label,()=>load(part.path,owner),{appearance:'quiet'});
      if(part.path===folder && !selected)control.setAttribute('aria-current','location');
      crumbs.append(icon('pathSeparator'),control);
    }
    if(selected) {
      const file=el('span','destination-file',workspaceName(selected));
      file.setAttribute('aria-current','location');
      crumbs.append(icon('pathSeparator'),file);
    }
    crumbs.scrollLeft=crumbs.scrollWidth;
  }
  function paintSelection() {
    for(const row of list.querySelectorAll('[aria-pressed]')) row.setAttribute('aria-pressed',String(row.dataset.path===selected));
    showRoute();syncConfirm();
  }
  async function selectFile(path) {
    const ticket=++generation;
    selected=path;busy=!!onSelect;paintSelection();
    try { await onSelect?.(path || null); }
    catch(error) {
      if(ticket!==generation)return;
      selected='';paintSelection();throw error;
    } finally { if(ticket===generation){busy=false;syncConfirm();} }
  }
  function drawList() {
    list.replaceChildren();
    const filter=search.value.toLocaleLowerCase();
    for(const item of rows.filter(i=>i.name.toLocaleLowerCase().includes(filter))) {
      const isFolder=item.kind==='folder';
      const row=button(item.name,isFolder?()=>load(item.path,owner || item.path):()=>selectFile(item.path),
        {appearance:'quiet',symbol:item.kind});
      row.dataset.path=item.path;
      if(isFolder)row.append(icon('discloseClosed'));
      if(!isFolder) row.setAttribute('aria-pressed',String(item.path===selected));
      list.append(row);
    }
    if(!list.childElementCount) list.append(el('p','muted',folder?'No matching destinations in this folder.':'No matching workspaces.'));
  }
  async function load(path,logical,initialItem) {
    if(path && (!allowed(path) || !allowed(logical) || !belongs(path,logical))) throw Error('This location is unavailable.');
    const ticket=++generation;
    const restore=list.contains(document.activeElement) || crumbs.contains(document.activeElement);
    busy=true;loaded=false;selected='';list.inert=true;syncConfirm();
    try {
      await onSelect?.(null);
      const entries=path ? await window.itacan.entries(session,path) : choices();
      if(ticket!==generation || ctx.library?.session!==session)return;
      if(path && (!allowed(path) || !belongs(path,logical))) throw Error('This location is unavailable.');
      if(path===logical && path) {
        for(const link of ctx.workspaces.attachments(logical).filter(allowed)) {
          entries.push({kind:'folder',name:link.split('/').slice(1).join(' / '),path:link});
        }
      }
      owner=logical;folder=path;search.value='';loaded=true;
      rows=entries.filter(item=>allowed(item.path) && (item.kind==='folder' || eligibleFile(kind,item) && eligible(item.path,owner)));
      showWorkspace();showRoute();drawList();list.scrollTop=0;
      const initial=initialItem && rows.find(item=>item.path===initialItem);
      if(initial?.kind==='folder') return load(initial.path,owner);
      if(initial){list.inert=false;return selectFile(initial.path);}
    } catch(error) {
      if(ticket!==generation)return;
      if(initialItem && path!==logical && /ENOENT|ENOTDIR/.test(error.message)) return load(logical,logical);
      selected='';rows=[];loaded=false;owner=logical;folder=path;showWorkspace();showRoute();
      list.replaceChildren(button('Retry loading folder',()=>load(path,logical)));
      throw error;
    } finally {
      if(ticket===generation){
        busy=false;list.inert=false;syncConfirm();
        if(restore)(list.querySelector('button') || search).focus({preventScroll:true});
      }
    }
  }
  search.oninput=()=>{
    if(selected && !workspaceName(selected).toLocaleLowerCase().includes(search.value.toLocaleLowerCase())) {
      void selectFile('').catch(report);
    }
    drawList();
  };
  list.onkeydown=event=>{
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
    const buttons=[...list.querySelectorAll('button')],i=buttons.indexOf(event.target);
    if(i<0)return;
    event.preventDefault();
    const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:i+(event.key==='ArrowDown'?1:-1);
    buttons[Math.max(0,Math.min(buttons.length-1,next))].focus();
  };
  workspace.onkeydown=e=>{
    if(e.key==='ArrowDown'){e.preventDefault();openWorkspaces();}
  };
  function scope() {
    const oath=ctx.oaths.current();
    return JSON.stringify([ctx.library?.session,oath?.id,oath?.status,oath?.taskIds,oath?.files,ctx.oathOwners(),
      choices().map(w=>[w.path,ctx.workspaces.attachments(w.path)])]);
  }
  function initialOwner() {
    const options=choices();
    return options.find(w=>w.path===start)?.path ||
      ((preferWorkspace || kind==='location') && (options.find(w=>w.path===ctx.workspaces.lastWorkspace()) || options[0])?.path) || '';
  }
  let previous=scope();
  function scopeChanged() {
    const next=scope();
    if(next===previous)return;
    previous=next;
    if(workspaceMenu?.matches(':popover-open'))workspaceMenu.hidePopover();
    const logical=choices().find(w=>w.path===owner)?.path || initialOwner();
    const path=folder && logical && allowed(folder) && belongs(folder,logical)?folder:logical;
    rows=[];owner=logical;folder=path;selected='';
    showWorkspace();showRoute();drawList();void load(path,logical).catch(report);
  }
  const first=initialOwner();
  const linked=first && current && current!==first && allowed(current) && belongs(current,first);
  const direct=linked && ctx.workspaces.attachments(first).includes(current);
  const parent=direct?current:linked?current.slice(0,current.lastIndexOf('/')):first;
  showWorkspace();
  let chosen;
  const answer=showDialog({title,symbol:'windowLocation',description,content:body,actions:[
    {label:'Cancel',value:null},{label:confirm,primary:true,get value(){return chosen;},async run(){
      if(!valid())throw Error('Choose an available destination.');
      chosen=target();await commit?.(chosen,owner);
    }}
  ]});
  document.addEventListener('itacan-work-updated',scopeChanged);
  void load(parent,first,linked && !direct ? current : undefined).catch(report);
  try {return await answer;} finally {
    generation++;document.removeEventListener('itacan-work-updated',scopeChanged);
  }
}
