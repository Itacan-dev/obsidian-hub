import {el,button,icon,quietIconCommand} from '../ui/elements.js';
import {showDialog,confirmAction} from '../ui/dialog.js';
import {menu,menuTrigger,bindContext} from '../ui/menu.js';
import {fileAttachments,fileCapturedText} from './actions.js';
import {attachmentRow,captureSymbol,captureTiles} from './presentation.js';

export function inbox(ctx) {
  const body=el('div','inbox'),toolbar=el('div','inbox-toolbar');
  const search=el('input','text-input');search.type='search';search.placeholder='Search Inbox…';search.setAttribute('aria-label','Search Inbox');
  const summary=el('div','inbox-selection'),status=el('span','muted');
  status.setAttribute('role','status');
  const columns=el('div','inbox-columns'),list=el('section','inbox-list scrollport scroll-measure scroll-vertical'),
    detail=el('section','inbox-detail scrollport scroll-measure scroll-vertical');
  list.setAttribute('aria-label','Captured items');detail.setAttribute('aria-label','Item details');
  const selected=new Set(),drafts=new Map();
  let filter='All',sort=ctx.inbox.sort(),anchor,busy=false;
  const textOf=i=>drafts.get(i.id)?.text ?? i.text ?? '';
  const matches=()=>{const query=search.value.toLowerCase();return ctx.inbox.list().filter(i=>(i.name || textOf(i)).toLowerCase().includes(query));};
  function visible() {
    const items=matches().filter(i=>filter==='All' || (filter==='Files')===!!i.name);
    if(sort==='Type')items.sort((a,b)=>Number(!!a.name)-Number(!!b.name));
    else items.sort((a,b)=>(sort==='Oldest'?1:-1)*(a.created || '').localeCompare(b.created || ''));
    return items;
  }
  const eligible=()=>visible().filter(i=>selected.has(i.id));
  const rowFor=id=>[...list.children].find(r=>r.dataset.id===id);
  const titleOf=i=>i.name || textOf(i).split('\n')[0] || 'Text';
  const sortNames={Newest:'Newest first',Oldest:'Oldest first',Type:'Item type'};
  const filterButton=menuTrigger(quietIconCommand('Filter items','filterCaptures',()=>{
    const all=matches(),files=all.filter(i=>i.name).length;
    menu(filterButton,[['All',all.length],['Texts',all.length-files],['Files',files]].map(([type,count])=>({
      label:type+' ('+count+')',checked:filter===type,run(){filter=type;render(true);}
    })),{name:'Filter items'});
  }));
  const sortButton=menuTrigger(quietIconCommand('Sort by','sortCaptures',()=>menu(sortButton,Object.entries(sortNames).map(([key,label])=>({
    label,checked:sort===key,run:()=>act(async()=>{await ctx.inbox.setSort({sort:key});sort=key;})
  })),{name:'Inbox sort order'})));
  const clear=button('Clear selection',()=>{selected.clear();anchor=null;render();search.focus();},{appearance:'quiet'});
  const narrow=matchMedia('(max-width:680px)');
  let page='list',returnId,listTop=0,detailTop=0;
  const view=button('View selection',()=>enterDetail());
  const back=button('Back to items',()=>returnToList(),{symbol:'backToItems'});
  summary.append(back,status,view,clear);toolbar.append(search,filterButton,sortButton);columns.append(list,detail);body.append(toolbar,summary,columns);
  function layout(){
    const single=narrow.matches,processing=single && page==='detail';
    body.dataset.layout=single?page:'ordinary';
    toolbar.hidden=list.hidden=processing;
    detail.hidden=single && !processing;
    view.hidden=!single || processing;
    back.hidden=!processing;
  }
  function enterDetail(item){
    if(item && !selected.has(item.id))select(item,{});
    if(view.disabled)return;
    returnId=item?.id || returnId;
    listTop=list.scrollTop;page='detail';layout();
    detail.scrollTop=detailTop;
    (detail.querySelector('textarea,button:enabled') || back).focus({preventScroll:true});
  }
  function returnToList(){
    detailTop=detail.scrollTop;page='list';layout();list.scrollTop=listTop;
    (rowFor(returnId) || list.querySelector('[aria-pressed=true]') || search).focus({preventScroll:true});
  }
  list.addEventListener('focusin',e=>{if(e.target.dataset.id)returnId=e.target.dataset.id;});
  function resized(){
    const focused=document.activeElement;
    if(narrow.matches){
      if(detail.contains(focused))page='detail';
      else if(list.contains(focused) || toolbar.contains(focused))page='list';
      if(view.disabled)page='list';
      listTop=list.scrollTop;detailTop=detail.scrollTop;
    }
    layout();
    if(!narrow.matches){
      if(page==='detail')list.scrollTop=listTop;
      if(focused===back)(detail.querySelector('textarea,button:enabled') || search).focus({preventScroll:true});
      if(focused===view)(rowFor(returnId) || search).focus({preventScroll:true});
    }
  }
  layout();narrow.addEventListener('change',resized);
  search.oninput=()=>render(true);

  async function saveEdits(ids) {
    for(const id of ids) {
      if(!drafts.has(id))continue;
      const {text}=drafts.get(id);
      if(ctx.inbox.list().some(i=>i.id===id && i.text!==text))await ctx.inbox.edit({id,text});
      if(drafts.get(id)?.text===text)drafts.delete(id);
    }
  }
  async function act(operation) {
    if(busy)return;
    const opener=document.activeElement,wasInDetail=detail.contains(opener);
    const command=opener?.getAttribute('aria-label') || opener?.textContent,rowId=opener?.closest('.inbox-row')?.dataset.id;
    busy=true;body.inert=true;
    try {await operation();}
    finally {
      busy=false;body.inert=false;
      const hadSelection=selected.size>0;
      prune();
      if(hadSelection && !selected.size && visible().length)selected.add(visible()[0].id);
      render();
      if(body.closest('dialog[open]') && (!opener?.isConnected || !body.contains(document.activeElement))) {
        const equivalent=wasInDetail && [...detail.querySelectorAll('button:enabled,textarea')].find(b=>(b.getAttribute('aria-label') || b.textContent)===command);
        const target=[equivalent,rowFor(rowId),opener,list.querySelector('[aria-pressed=true]'),back,search]
          .find(node=>node && body.contains(node) && !node.disabled && node.getClientRects().length);
        target?.focus({preventScroll:true});
      }
    }
  }
  function prune() {
    const live=new Set(ctx.inbox.list().map(i=>i.id));
    for(const id of selected)if(!live.has(id))selected.delete(id);
    for(const id of drafts.keys())if(!live.has(id))drafts.delete(id);
    if(!live.has(anchor))anchor=null;
  }
  function select(item,event) {
    const items=visible(),multi=event.ctrlKey || event.metaKey;
    const origin=items.find(i=>i.id===anchor) || items.find(i=>selected.has(i.id));
    const range=event.shiftKey && origin;
    if((multi || range) && ctx.inbox.list().some(i=>selected.has(i.id) && !!i.name!==!!item.name))return;
    if(range) {
      if(!multi)for(const i of items)selected.delete(i.id);
      const a=items.indexOf(origin),b=items.findIndex(i=>i.id===item.id);
      for(const i of items.slice(Math.min(a,b),Math.max(a,b)+1))if(!!i.name===!!item.name)selected.add(i.id);
    } else {
      if(!multi)selected.clear();
      if(multi && selected.has(item.id))selected.delete(item.id);else selected.add(item.id);
      anchor=item.id;
    }
    render(!item.name);
    if(!list.hidden)rowFor(item.id)?.focus();
    else (detail.querySelector('button:enabled') || back).focus({preventScroll:true});
  }
  function renderList(items) {
    const top=list.scrollTop,focused=list.contains(document.activeElement) && document.activeElement.dataset.id;
    const rows=items.map((item,index)=>{
      const row=el('button','inbox-row');row.type='button';row.dataset.id=item.id;
      const name=titleOf(item);row.setAttribute('aria-label',name);row.setAttribute('aria-pressed',String(selected.has(item.id)));
      const date=new Date(item.created);
      const stamp=el('time','muted',Number.isFinite(date.getTime())?date.toLocaleString():'Time unavailable');
      if(item.created)stamp.dateTime=item.created;
      stamp.id='capture-time-'+item.id;row.setAttribute('aria-describedby',stamp.id);
      const title=el('span','inbox-item-title',name);title.title=name;
      row.append(icon(captureSymbol(item.name)),title,stamp);
      row.onclick=e=>select(item,e);
      bindContext(row,event=>{
        if(!selected.has(item.id))select(item,{});
        const current=rowFor(item.id),commands=[...detail.querySelectorAll('.capture-destinations button,.inbox-delete')];
        if(current && commands.length)menu(current,commands.map(b=>({label:b.textContent,disabled:b.disabled,run:()=>b.click()})),{
          name:current.getAttribute('aria-label')+' actions',event,resolveFocus:()=>rowFor(item.id),fallback:()=>search
        });
      });
      row.onkeydown=e=>{
        if(e.key==='Enter' && narrow.matches){e.preventDefault();enterDetail(item);return;}
        if(e.key==='Escape' && selected.size>1){e.preventDefault();e.stopPropagation();select(item,{});return;}
        if(e.key==='Delete'){e.preventDefault();if(selected.has(item.id))detail.querySelector('.inbox-delete')?.click();return;}
        const multi=e.ctrlKey || e.metaKey;
        if(e.key===' ' && multi){e.preventDefault();select(item,e);return;}
        if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        e.preventDefault();
        const next=items[e.key==='Home'?0:e.key==='End'?items.length-1:index+(e.key==='ArrowUp'?-1:1)];
        if(next){if(multi && !e.shiftKey)rowFor(next.id)?.focus();else select(next,e);}
      };
      return row;
    });
    list.replaceChildren(...(rows.length?rows:[el('p','empty','No matching items.')]));
    if(focused)rowFor(focused)?.focus({preventScroll:true});
    list.scrollTop=top;
  }
  function render(keepMatchingDetail=false) {
    const items=visible(),picks=items.filter(i=>selected.has(i.id)),hidden=selected.size-picks.length;
    renderList(items);
    view.disabled=!picks.length;
    if(!picks.length && page==='detail'){if(list.hidden)returnToList();else page='list';}
    status.textContent=selected.size?selected.size+' selected'+(hidden?' · '+hidden+' hidden':''):'No selection';
    clear.disabled=!selected.size;
    filterButton.title='Filter items · '+filter;filterButton.dataset.filtered=String(filter!=='All');
    filterButton.setAttribute('aria-description',filter);sortButton.title='Sort by · '+sortNames[sort];
    const previous=detail.dataset.ids,ids=JSON.stringify(picks.map(i=>i.id));
    if(previous!==ids)detailTop=0;
    if(keepMatchingDetail && picks.length && ids===previous)return;
    const oldEditor=detail.querySelector('textarea'),oldDraft=oldEditor && drafts.get(oldEditor.dataset.id);
    if(oldDraft)oldDraft.position=[oldEditor.selectionStart,oldEditor.selectionEnd,oldEditor.scrollTop];
    const top=previous===ids?detail.scrollTop:0;
    detail.dataset.ids=ids;detail.replaceChildren();
    if(!picks.length){detail.append(el('p','empty',hidden?'No selected items are visible.':items.length?'Select an item to organize.':'No captures to show.'));return;}
    const first=picks[0],bulk=picks.length>1;
    detail.append(el('h3','type-section',bulk?picks.length+(first.name?' files selected':' texts selected'):first.name?'File':'Text'));
    if(first.name) {
      const available=new Set(),pending=new Set(picks.map(i=>i.id));
      const actions=el('div','actions capture-destinations');
      const file=button('Add file to…',()=>act(()=>fileAttachments(ctx,eligible().filter(i=>available.has(i.id)),false)),{symbol:'fileAttachments',variant:'inbox-file-command'});
      file.disabled=true;
      for(const item of picks)detail.append(attachmentRow(ctx,item,{open:!bulk,remove:bulk?()=>select(item,{ctrlKey:true}):undefined,
        onAvailable(canFile){
          pending.delete(item.id);
          if(canFile)available.add(item.id);else available.delete(item.id);
          const count=available.size;
          file.disabled=!!pending.size || !count;
          file.lastChild.data=bulk && count?'Add '+count+(count===1?' file':' files')+' to…':bulk?'Add files to…':'Add file to…';
        }
      }));
      actions.append(file);detail.append(actions);
    } else {
      const ready=picks.filter(i=>textOf(i).trim());
      const tiles=captureTiles(ready.length || 1,kind=>act(async()=>{
        const ids=eligible().filter(i=>textOf(i).trim()).map(i=>i.id);
        if(!ids.length)return;
        await saveEdits(ids);
        const live=ctx.inbox.list(),records=ids.map(id=>live.find(i=>i.id===id));
        if(records.some(i=>!i))throw Error('A selected capture is no longer available.');
        await fileCapturedText(ctx,kind,records);
      }));
      for(const control of tiles.children)control.disabled=!ready.length;
      if(!bulk){
        const edit=el('textarea','text-input inbox-text');edit.setAttribute('aria-label','Captured text');
        edit.value=textOf(first);detail.append(edit);
        edit.dataset.id=first.id;
        const position=drafts.get(first.id)?.position;
        if(position){edit.setSelectionRange(position[0],position[1]);edit.scrollTop=position[2];}
        edit.oninput=()=>{
          if(edit.value===first.text)drafts.delete(first.id);else drafts.set(first.id,{text:edit.value});
          for(const control of tiles.children)control.disabled=!edit.value.trim();
          // Keep the text editor and its caret mounted while the query still matches.
          if(edit.value.toLowerCase().includes(search.value.toLowerCase())){
            const row=rowFor(first.id),name=titleOf(first),title=row.querySelector('.inbox-item-title');
            row.setAttribute('aria-label',name);title.textContent=title.title=name;
          } else {render();search.focus();}
        };
      }
      if(bulk && ready.length<picks.length)detail.append(el('small','muted','Only selected items with text can be filed.'));
      detail.append(tiles);
    }
    if(!bulk){
      const commands=el('div','inbox-management');
      commands.append(button('Delete',()=>act(async()=>{
        if(!eligible().some(i=>i.id===first.id))return;
        if(!await confirmAction('Remove captures?',first.name || textOf(first),'Remove',{destructive:true}))return;
        if(first.name)await fileAttachments(ctx,[first],false,true);else await ctx.inbox.remove({id:first.id});
      }),{appearance:'destructive-entry',variant:'inbox-delete'}));
      detail.append(commands);
    }
    detail.scrollTop=top;
  }
  const initial=visible()[0];if(initial){selected.add(initial.id);anchor=initial.id;}
  render();
  const changed=()=>{
    if(busy)return;
    prune();
    const editor=detail.querySelector('textarea'),focused=editor && editor===document.activeElement;
    const start=editor?.selectionStart,end=editor?.selectionEnd;
    render(!!editor && drafts.has(editor.dataset.id));
    if(focused){const next=detail.querySelector('textarea');next?.focus({preventScroll:true});next?.setSelectionRange(start,end);}
  };
  document.addEventListener('itacan-work-updated',changed);
  return showDialog({title:'Inbox',symbol:'windowInbox',description:'Saved items awaiting organisation',content:body,wide:true,
    beforeClose:async()=>{
      if(busy)throw Error('Finish the current Inbox action first.');
      busy=true;
      try {await saveEdits([...drafts.keys()]);}
      catch(error){
        const id=drafts.keys().next().value;
        search.value='';filter='All';selected.clear();selected.add(id);anchor=id;render();
        if(narrow.matches)enterDetail();
        requestAnimationFrame(()=>detail.querySelector('textarea')?.focus());throw error;
      } finally {busy=false;}
    },actions:[{label:'Close',value:true}]}).finally(()=>{
      document.removeEventListener('itacan-work-updated',changed);narrow.removeEventListener('change',resized);
    });
}
