import { field } from './field.js';
import { el, button, report } from './elements.js';
import { showDialog } from './dialog.js';
import {workspaceName} from '../workspace/context.js';

// Walk one folder at a time, shared by filing, task references, Plan and moves.
export async function pickPath(ctx, title, kind, start = '', { fields, onSelect, confirm = 'Choose', commit } = {}) {
  const body = el('div', kind === 'location' ? 'path-picker task-location-picker' : 'path-picker');
  const fileOnly = ['note','document','audio','image'].includes(kind);
  const session=ctx.library.session;
  let folder = start, folderOwner, selected = null, generation = 0;
  const header = el('div', 'actions');
  const allowed=path=>ctx.library?.session===session && ctx.allowsPath(path);
  const workspaces=()=>[...ctx.library.projects,...ctx.library.resources,...(ctx.library.extraResources || [])].filter(w=>allowed(w.path));
  const scope=()=>JSON.stringify([ctx.library?.session,ctx.oaths.current()?.id,ctx.oaths.current()?.status,ctx.oathRoots(),ctx.oaths.current()?.files]);
  let priorScope=scope();
  if(folder && !allowed(folder)) folder='';
  let workspace;
  if (kind === 'location') {
    workspace = field(body, 'Workspace', 'select', '', workspaces().map(w=>w.path));
    workspace.onchange = () => load(workspace.value,workspace.value).catch(report);
    folder ||= workspaces()[0]?.path || '';
  }
  const search = field(body, 'Filter', 'search');
  const list = el('div', 'picker-list');
  search.parentElement.before(header); body.append(list);
  if (fields) body.prepend(fields);
  let rows = [];
  function syncConfirm() {
    const submit=body.closest('dialog')?.querySelector('footer [data-submit-action]');
    if(submit)submit.disabled=!(selected || folder && !fileOnly);
  }
  function render() {
    list.replaceChildren();
    for (const item of rows.filter(e => e.name.toLowerCase().includes(search.value.toLowerCase()))) {
      if (item.kind === 'folder') list.append(button(item.name, () => load(item.path), { symbol: 'folder' }));
      const audio = kind === 'audio' && item.kind === 'file' && /\.(mp3|m4a|aac|wav|ogg|flac|opus)$/i.test(item.name);
      const image = kind === 'image' && item.kind === 'file' && /\.(png|jpe?g|gif|avif|webp)$/i.test(item.name);
      if (audio || image || item.kind === 'note' && ['note', 'document', 'location'].includes(kind) || ['document','location'].includes(kind) && item.openable) {
        const row = button(item.name, async () => {
          selected = item.path;
          for (const other of list.querySelectorAll('[aria-pressed]')) other.setAttribute('aria-pressed',String(other === row));
          await onSelect?.(selected);syncConfirm();
        }, { symbol: item.kind });
        row.setAttribute('aria-pressed', String(selected === item.path));
        list.append(row);
      }
    }
  }
  async function load(path, candidate = workspace?.value || folderOwner) {
    const ticket = ++generation;
    const submit = body.closest('dialog')?.querySelector('footer [data-submit-action]');
    const keepFocus = list.contains(document.activeElement) || header.contains(document.activeElement);
    if (submit) submit.disabled = true;
    list.inert = true;
    try {
      const options = path ? await window.itacan.entries(session, path) : workspaces();
      if (ticket !== generation || path && !allowed(path)) return;
      folder = path; selected = null; search.value = '';
      const owner = ctx.workspaces.contextFor(path,candidate);
      folderOwner=owner;
      const attached = ctx.workspaces.attachments(owner).filter(allowed);
      if (path && path===owner && (workspace || ctx.oaths.current()?.status==='active')) {
        for (const target of attached) {
          const parts=target.split('/');
          options.push({kind:'folder',path:target,name:workspaceName(ctx.library,parts.slice(0,2).join('/'))+' / '+parts.slice(2).join('/')});
        }
      }
      rows = options.filter(item=>allowed(item.path)); render(); list.scrollTop = 0;
      header.replaceChildren();
      if (workspace) {
        workspace.value = owner;
        const shared=attached.find(root=>path===root || path.startsWith(root+'/'));
        const parents=owner && allowed(owner)?[owner]:[];
        if (shared) parents.push(shared);
        const root=shared || owner;
        for (const part of path.slice(root.length).split('/').filter(Boolean)) parents.push(parents.at(-1)+'/'+part);
        for (const parent of parents) {
          const crumb = button(parent.split('/').at(-1), () => load(parent,owner), {appearance:'quiet'});
          crumb.disabled = parent===path;
          header.append(crumb);
        }
      } else {
        header.append(el('strong', '', path || 'Workspaces'));
        if (path && path !== start) {
          const parent=attached.includes(path)?owner:path.split('/').slice(0,-1).join('/');
          header.append(button('Back',()=>load(parent.includes('/') && allowed(parent)?parent:'')));
        }
      }
      await onSelect?.(null);
    } catch (error) {
      if (ticket===generation && (!path || allowed(path))) throw error;
    } finally {
      if (ticket === generation) {
        list.inert = false;
        syncConfirm();
        if (keepFocus) (list.firstElementChild || search).focus({preventScroll:true});
      }
    }
  }
  search.oninput = () => {
    if(selected && !selected.split('/').at(-1).toLowerCase().includes(search.value.toLowerCase())) {
      selected=null;Promise.resolve(onSelect?.(null)).catch(report);
    }
    render();syncConfirm();
  };
  await load(folder);
  const answer=showDialog({
    title, symbol:'windowLocation', content: body, actions: [{ label: 'Cancel', value: null }, {
      label: confirm, primary: true, get value() { return selected || folder; },
      async run() {
        if (!(selected || folder && !fileOnly)) throw Error('Select a destination.');
        if (!allowed(selected || folder)) throw Error('This destination is outside the active Oath.');
        await commit?.(selected || folder,workspace?.value);
      }
    }]
  });
  // A handoff can change scope while this window is open, including after fulfillment.
  function scopeChanged(){
    const next=scope();
    if(next===priorScope)return;
    priorScope=next;
    const choices=workspaces();
    if(workspace) workspace.replaceChildren(...choices.map(w=>new Option(w.path,w.path)));
    selected=null;rows=[];render();header.replaceChildren();
    const path=folder && allowed(folder)?folder:workspace?choices[0]?.path:'';
    const logical=folderOwner && allowed(folderOwner) && ctx.workspaces.contextFor(path,folderOwner)===folderOwner
      ? folderOwner : choices.find(w=>path && ctx.workspaces.contextFor(path,w.path)===w.path)?.path;
    folder='';
    load(path || '',logical).catch(report);
  }
  document.addEventListener('itacan-work-updated',scopeChanged);
  scopeChanged();
  syncConfirm();
  try {return await answer;} finally {
    generation++;
    document.removeEventListener('itacan-work-updated',scopeChanged);
  }
}
