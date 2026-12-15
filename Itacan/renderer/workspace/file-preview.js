import {el} from '../ui/elements.js';
import {showDialog} from '../ui/dialog.js';

// Documents lives for one open library session, including ordinary dashboard navigation.
const overridesBySession=new WeakMap();
const messages={
  missing:'File unavailable.',unreadable:'Could not read this file.',
  restricted:'This file is unavailable during the Oath.',
  oversized:'This file is too large to preview.',unsupported:'Preview unavailable for this file.'
};

function previewBody(ctx,session,permitted) {
  const body=el('div','file-preview-content scrollport scroll-measure scroll-vertical');
  body.tabIndex=0;
  body.setAttribute('role','region');
  body.setAttribute('aria-label','File preview content');
  let generation=0,displayed,imageURL;
  function clear(){
    ++generation;
    displayed=undefined;
    body.replaceChildren();
    delete body.dataset.status;
    if(imageURL){URL.revokeObjectURL(imageURL);imageURL=null;}
  }
  function message(status,text){
    body.dataset.status=status;
    const note=el('p','muted',text);
    note.setAttribute('role','status');
    body.replaceChildren(note);
  }
  async function render(path,force,count=0){
    const allowed=!path || permitted(path);
    if(!force && displayed?.path===path && displayed?.allowed===allowed && displayed?.count===count)return;
    clear();
    displayed={path,allowed,count};
    body.scrollTop=0;
    if(count>1){message('multiple',count+' items selected. Select one file to preview.');return;}
    if(!path){message('empty','Select a file to preview.');return;}
    if(!allowed){message('restricted',messages.restricted);return;}
    const ticket=generation;
    message('loading','Loading preview…');
    let result;
    try {result=await window.itacan.filePreview(session,path);}
    catch {result={status:'unreadable'};}
    if(ticket!==generation || ctx.library?.session!==session)return;
    if(!permitted(path)){message('restricted',messages.restricted);return;}
    if(result.status!=='image' && result.status!=='text'){
      message(result.status,messages[result.status] || messages.unreadable);return;
    }
    const name=path.split('/').at(-1);
    body.dataset.status=result.status;
    body.replaceChildren();
    if(result.status==='text')body.append(el('pre','file-preview-text',result.text));
    else {
      const image=el('img');
      image.alt=name;
      image.onerror=()=>{if(ticket===generation)message('unreadable','Could not preview this image.');};
      imageURL=URL.createObjectURL(new Blob([result.bytes],{type:result.type}));
      image.src=imageURL;
      body.append(image);
    }
  }
  return {body,render,clear};
}

export function filePreview(ctx,session,owner,selection,permitted,layout) {
  const sessionKey=ctx.documents;
  if(!overridesBySession.has(sessionKey))overridesBySession.set(sessionKey,new Map());
  const overrides=overridesBySession.get(sessionKey);
  const enabled=()=>overrides.get(owner) ?? ctx.settings.preferences().filesPreviewOpen ?? true;
  const pane=el('aside','file-preview-pane');
  pane.setAttribute('aria-label','File preview');
  const inline=previewBody(ctx,session,permitted);
  const heading=el('h3','file-preview-heading type-card');
  const filename=el('span','','Preview');
  heading.append(filename);
  pane.append(heading,inline.body);
  pane.hidden=true;
  let expanded=false,modal;
  function fitFilename(){
    if(filename.clientWidth && filename.scrollWidth>filename.clientWidth) {
      heading.tabIndex=0;
      heading.dataset.fullName=filename.textContent;
    } else {
      heading.removeAttribute('tabindex');
      delete heading.dataset.fullName;
    }
  }
  const headingSize=new ResizeObserver(fitFilename);
  headingSize.observe(filename);
  function refresh(force=false){
    const visible=expanded && enabled();
    if(pane.hidden===visible){
      pane.hidden=!visible;
      layout();
    }
    const {path,count}=selection();
    const title=visible && path && permitted(path) ? path.split('/').at(-1) : 'Preview';
    if(filename.textContent!==title)filename.textContent=title;
    filename.title=title;
    fitFilename();
    if(visible)void inline.render(path,force,count);
    else inline.clear();
    if(modal)void modal.reader.render(modal.path,force);
  }
  async function show(path){
    const reader=previewBody(ctx,session,permitted);
    modal={reader,path};
    try {
      const answer=showDialog({title:path.split('/').at(-1),symbol:'windowFilePreview',content:reader.body,wide:true,
        actions:[{label:'Close'}]});
      void reader.render(path);
      await answer;
    } finally {reader.clear();if(modal?.reader===reader)modal=null;}
  }
  function command(path=selection().path){
    if(!expanded)return {label:'Preview file',disabled:!path || !permitted(path),run:()=>show(path)};
    return {label:enabled()?'Hide file preview':'Show file preview',run:()=>{
      overrides.set(owner,!enabled());refresh();
    }};
  }
  function setExpanded(value){
    expanded=value;
    if(value){refresh();return;}
    // The host keeps the outgoing explorer mounted during its continuous close.
    // The preview fades inside this live surface until the host releases the frame.
    return duringClose=>{if(!duringClose)refresh();};
  }
  function invalidate(){
    inline.clear();
    if(modal){
      modal.reader.clear();
      modal.reader.body.closest('dialog[open]')?.close();
      modal=null;
    }
  }
  return {pane,refresh,command,setExpanded,invalidate,dispose(){headingSize.disconnect();invalidate();}};
}
