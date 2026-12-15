import { el, button, report } from '../ui/elements.js';
import { field } from '../ui/field.js';
import { showDialog } from '../ui/dialog.js';

export async function pickResourceFolder(ctx, {title, confirm, commit}) {
  const resources = [...ctx.library.resources,...(ctx.library.extraResources || [])];
  const body = el('div', 'path-picker');
  const resource = field(body, 'Resource', 'select', '', []);
  for (const item of resources) {
    const duplicate=resources.filter(candidate=>candidate.name===item.name).length>1;
    resource.add(new Option(duplicate?item.name+' ('+item.path+')':item.name,item.path));
  }
  const trail = el('nav', 'actions');
  const list = el('div', 'picker-list scrollport scroll-edge');
  body.append(trail, list);
  let path, request = 0;
  const source = () => resources.find(item => item.path === resource.value);
  async function enter(folder) {
    const ticket = ++request;
    path = null;
    list.replaceChildren();
    trail.replaceChildren();
    const children = await window.itacan.entries(ctx.library.session,folder);
    if (ticket !== request) return;
    path = folder;
    const root = source().path;
    trail.append(button(source().name, () => enter(root), {appearance:'quiet'}));
    let current = root;
    for (const name of folder.slice(root.length + 1).split('/').filter(Boolean)) {
      current += '/' + name;
      const target = current;
      trail.append(button(name, () => enter(target), {appearance:'quiet'}));
    }
    for (const child of children.filter(item => item.kind === 'folder'))
      list.append(button(child.name, () => enter(child.path), {symbol:'folder'}));
    if (!list.children.length) list.append(el('p','empty','No subfolders.'));
  }
  resource.onchange = () => enter(source().path).catch(report);
  await enter(source().path);
  return showDialog({ title, symbol:'windowLocation', content:body, actions:[
    {label:'Cancel', value:false},
    {label:confirm, primary:true, value:true, run:async () => {
      if (!path || path === source().path) throw Error('Choose a folder inside the Resource.');
      await commit(path);
    }}
  ]});
}

export function attachFolder(ctx, project) {
  return pickResourceFolder(ctx,{title:'Attach Resource folder',confirm:'Attach folder',
    commit:folder=>ctx.workspaces.attachFolder({project,folder})});
}
