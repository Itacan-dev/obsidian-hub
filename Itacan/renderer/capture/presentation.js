import {button,el,icon,quietIconCommand} from '../ui/elements.js';
import {showDialog} from '../ui/dialog.js';
import {mediaView} from '../document/media.js';
import {renderCapturedMarkdown} from '../document/preview.js';

export function captureTiles(count,run) {
  const tiles=el('div','actions capture-destinations capture-tiles');
  for(const [kind,symbol,label] of [
    ['task','captureTask',count===1?'Create task…':'Create '+count+' tasks…'],
    ['note','createNote',count===1?'Create note…':'Create '+count+' notes…'],
    ['append','appendToNote',count===1?'Add to note…':'Add '+count+' texts to note…']
  ]) tiles.append(button(label,()=>run(kind),{symbol}));
  return tiles;
}

function source(ctx,item,staged) {
  const url=new URL('itacan://app/capture/'+(staged?'staged':'inbox')+'/'+encodeURIComponent(item.id));
  url.searchParams.set('library',ctx.library.session);
  return url.href;
}
function allowed(ctx,item) {return ctx.allowsPath('Inbox attachments/'+item.id+'-'+item.name);}
export function captureSymbol(name='') {
  const ext=name.includes('.')?name.split('.').at(-1).toLowerCase():'';
  if(/^(png|jpe?g|webp|gif|avif|bmp)$/.test(ext))return 'capturedImage';
  if(ext==='pdf')return 'capturedPdf';
  if(ext==='csv' || ext==='tsv')return 'capturedTable';
  return !name || ext==='txt' || ext==='md'?'note':'file';
}
function sizeLabel(size) {
  if(size<1024)return size+' B';
  if(size<1048576)return +(size/1024).toFixed(1)+' KB';
  return +(size/1048576).toFixed(1)+' MB';
}

async function openAttachment(ctx,item,url,type) {
  const session=ctx.library.session;
  const valid=()=>ctx.library?.session===session && allowed(ctx,item) && ctx.inbox.list().some(i=>i.id===item.id);
  if(!valid())throw Error('This stored copy is unavailable.');
  const body=el('section','capture-reader');
  body.tabIndex=0;body.setAttribute('aria-label','Read-only attachment content');
  let view;
  if(type.startsWith('image/') || type==='application/pdf') {
    view=mediaView({path:item.name,kind:type==='application/pdf'?'pdf':'image',session},{},url);
    body.append(view.root);
  } else {
    const response=await fetch(url,{cache:'no-store'});
    if(!response.ok)throw Error(response.status===413?'This file exceeds the text preview limit.':'Stored copy unavailable.');
    let text;
    try {text=new TextDecoder('utf-8',{fatal:true}).decode(await response.arrayBuffer());}
    catch {throw Error('This file cannot be displayed as UTF-8 text.');}
    if(!valid())throw Error('This stored copy is unavailable.');
    if(type==='text/markdown') {
      body.classList.add('prose','scrollport','scroll-measure','scroll-vertical');renderCapturedMarkdown(body,text);
    } else body.append(el('pre','file-preview-text',text));
  }
  const done=showDialog({title:item.name,symbol:'windowFilePreview',description:'Stored Inbox attachment · Read only',
    content:body,wide:true,actions:[{label:'Close',value:true}]});
  const revoke=()=>{if(!valid())body.closest('dialog')?.close();};
  document.addEventListener('itacan-work-updated',revoke);
  try {view?.mounted();await done;} finally {
    document.removeEventListener('itacan-work-updated',revoke);view?.dispose();
  }
}

export function attachmentRow(ctx,item,{staged=false,remove,open=false,onAvailable}={}) {
  const row=el('div','capture-attachment');
  const picture=el('span','attachment-picture'),info=el('span','attachment-info');
  const ext=item.name.split('.').length>1?item.name.split('.').at(-1).toUpperCase():'';
  const descriptor=ext?ext+' file':'File';
  picture.append(icon(captureSymbol(item.name)));
  const name=el('span','attachment-name',item.name);name.title=item.name;
  const meta=el('small','muted');
  function describe(size,notice) {
    meta.textContent=[descriptor,Number.isFinite(size)?sizeLabel(size):'',notice].filter(Boolean).join(' · ');
  }
  describe(item.size);info.append(name,meta);row.append(picture,info);
  const url=source(ctx,item,staged);
  const controls=el('div','attachment-commands');
  row.append(controls);
  if(remove)controls.append(quietIconCommand((staged?'Remove ':'Deselect ')+item.name,staged?'discardStagedAttachment':'deselectInboxAttachment',remove));
  if(!allowed(ctx,item)) {describe(item.size,'Open restricted by Oath');onAvailable?.(true);return row;}
  const retry=button('Retry',inspect);
  retry.setAttribute('aria-label','Recheck '+item.name);
  function unavailable() {
    describe(item.size,'Stored copy unavailable');onAvailable?.(false);
    if(!staged)controls.prepend(retry);
  }
  async function inspect() {
    let response;
    try {response=await fetch(url,{method:'HEAD',cache:'no-store'});}
    catch {if(row.isConnected)unavailable();return;}
    if(!row.isConnected)return;
    if(response.status===403){describe(item.size,'Open restricted by Oath');onAvailable?.(true);return;}
    if(!response.ok){unavailable();return;}
    retry.remove();onAvailable?.(true);
    const size=Number(response.headers.get('Content-Length')),type=response.headers.get('Content-Type');
    const oversized=response.headers.get('X-Itacan-Preview')==='oversized';
    describe(size,oversized?'Exceeds the text preview limit':'');
    if(type.startsWith('image/')) {
      const thumb=el('img');thumb.alt='';thumb.onload=()=>picture.replaceChildren(thumb);
      thumb.src=url+'&thumbnail=1';
    }
    if(open && !oversized && type!=='application/octet-stream')controls.prepend(button('Open',()=>openAttachment(ctx,item,url,type)));
  }
  void inspect();
  return row;
}
