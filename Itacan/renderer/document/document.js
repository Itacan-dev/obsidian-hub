import { el, button, report } from '../ui/elements.js';
import { askName, confirmAction } from '../ui/dialog.js';
import { renderPreview, scrollToHeading, followLink } from './preview.js';
import { documentHeader, saveFeedback } from './header.js';
import { makeEditor, applyChanges, setPresentation } from './editor.js';

export function documentView(buffer, pane, { openNote, anchor, position, changedMode, pickCopyFolder, command, saveShortcut }) {
  const root = el('section', 'document-pane');
  const saveDocument=()=>command(()=>{
    if (!disposed && saveFeedback(buffer).canSave) return buffer.save();
  },root);
  const {toolbar,controls,name,syncSave}=documentHeader(buffer.path,command,()=>[
    ...[['Read',false],['Live Preview','live'],['Edit',true]].map(([label,value])=>({
      label,checked:pane.edit===value,run:()=>command(()=>mode(value),root)
    })),
    {label:'Save',name:'Save',separator:true,shortcut:saveShortcut(),disabled:save.disabled,run:saveDocument}
  ]);
  function follow(href) {
    const path=buffer.path,contents=editor.state.doc;
    const valid=()=>!disposed && pane.edit==='live' && buffer.path===path && editor.state.doc===contents;
    const navigate=(...args)=>command(()=>valid() && openNote(...args),root);
    command(()=>valid() && followLink(href,path,buffer.session,navigate,anchor=>navigate(path,false,anchor)),root).catch(report);
  }
  const inlineTitle = el('div','reading-title',name);
  inlineTitle.setAttribute('aria-hidden','true');
  const actions = el('div', 'actions');
  const preview = el('article', 'prose scrollport scroll-measure scroll-vertical');
  const source = el('div', 'source');
  let editor;
  let disposed = false;
  const save = button('Save', saveDocument, { appearance: 'primary' });
  const status = el('span', 'save-status');
  status.setAttribute('role','status');
  const copy = button('Save a copy', async () => {
    const parts = buffer.path.split('/');
    const name = await askName('Save a copy', parts.pop().replace(/\.md$/i, '') + ' copy','Save copy',undefined,buffer.access.signal);
    if (!name || !buffer.available()) return;
    const draft = buffer.text;
    let parent=parts.join('/');
    if(buffer.failed) {
      const available=await window.itacan.entries(buffer.session,parent).then(()=>true,()=>false);
      if(!available) {
        parent=await pickCopyFolder();
        if(!parent)return;
      }
    }
    if (!buffer.available() || buffer.pending) return;
    const path = await window.itacan.create(buffer.session,parent,name,'note',draft,buffer.path);
    if (!buffer.available()) return;
    if (buffer.text === draft && !buffer.pending) {
      const disk = await window.itacan.readNote(buffer.session, buffer.path).catch(() => null);
      if (!buffer.available() || buffer.text!==draft || buffer.pending) return;
      if (disk) buffer.reload(disk);
      else {
        buffer.unconfirmed=null;
        buffer.copied=draft;
        buffer.failed='Original unavailable';
        buffer.recovered=false;
        buffer.notify();
      }
      await buffer.clearDraft().catch(()=>{});
    }
    if (buffer.available()) await openNote(path);
  });
  const reload=button('Reload from disk',async()=>{
    if(buffer.dirty && !await confirmAction('Reload from disk?', 'This replaces the open draft with the saved file.', 'Reload',{destructive:true,signal:buffer.access.signal}))return;
    if (!buffer.available() || buffer.pending) return;
    const draft=buffer.text;
    const record=await window.itacan.readNote(buffer.session,buffer.path);
    if (!buffer.available() || buffer.pending) return;
    if (draft!==buffer.text) throw Error('The draft changed. Review it before reloading.');
    buffer.reload(record);
    await buffer.clearDraft();
  },{appearance:'quiet'});
  actions.append(status,copy,reload);
  controls.append(actions);
  controls.classList.add('note-actions');
  root.append(toolbar, preview, source);
  // Read stays mounted behind the editor. Revoke both completed and pending
  // image requests when an Oath loses a Resource but still permits the note.
  let readImages=[];
  function checkImages(){
    for(const {image,src,path} of readImages){
      const allowed=path && buffer.available() && buffer.documents.permitted(path);
      if(!allowed)image.removeAttribute('src');
      else if(!image.hasAttribute('src'))image.src=src;
    }
  }
  document.addEventListener('itacan-work-updated',checkImages);
  let displayed;
  function update(origin,changes) {
    if (disposed) return;
    if (editor && origin !== editor) {
      if(changes)applyChanges(editor,changes);
      else if(editor.state.doc.toString()!==buffer.text)applyChanges(editor,{from:0,to:editor.state.doc.length,insert:buffer.text});
    }
    if (!pane.edit && displayed !== buffer.text) {
      renderPreview(preview, buffer.text, buffer.path, buffer.session, openNote, report);
      // Only a leading, top-level Markdown heading can replace the generated title.
      const first=preview.firstElementChild;
      if (!first?.matches('h1,h2,h3,h4,h5,h6') || first.querySelector('img,.katex') || first.textContent.trim()!==name) {
        preview.prepend(inlineTitle);
      }
      readImages=Array.from(preview.querySelectorAll('img[src]'),image=>{
        const src=image.src;
        let path;
        try { path=decodeURIComponent(new URL(src).pathname.slice(1)); }
        catch { /* Invalid encoded paths have no authorized source. */ }
        return {image,src,path};
      });
      checkImages();
      displayed = buffer.text;
    }
    const {state,label,canSave,exceptional}=saveFeedback(buffer);
    const direct=!buffer.automatic || exceptional && canSave;
    save.disabled=!canSave;
    syncSave(save.disabled);
    if (direct && !save.parentNode) actions.append(save);
    if (!direct) save.remove();
    controls.hidden=!direct && !exceptional;
    controls.classList.toggle('has-problem',exceptional);
    status.dataset.state=state;
    status.hidden=!exceptional;
    const message=state==='saved' ? '' : label;
    if(status.textContent!==message) status.textContent=message;
    copy.disabled = reload.disabled = !!buffer.pending;
    copy.hidden = !buffer.failed;
    reload.hidden = !buffer.failed;
  }
  function rememberPosition() {
    if (!root.isConnected) return;
    if (!preview.hidden) position.read = preview.scrollTop;
    else if (editor) {
      position.edit = editor.scrollSnapshot();
      position.editTop = editor.scrollDOM.scrollTop;
      const {anchor,head} = editor.state.selection.main;
      position.selection = {anchor,head};
    }
  }
  function restorePosition() {
    if (!pane.edit) preview.scrollTop = position.read;
    else if (position.edit) editor.dispatch({effects:position.edit});
    else if (position.editTop) editor.requestMeasure({read:()=>position.editTop,write:top=>{editor.scrollDOM.scrollTop=top;}});
  }
  let editorIsLive;
  function mode(editing, persist = true) {
    const switching = !!editing !== preview.hidden;
    if (switching) rememberPosition();
    const changed = pane.edit !== editing;
    pane.edit = editing;
    source.classList.toggle('is-live',editing==='live');
    source.hidden = !editing;
    preview.hidden = editing;
    if (editing) {
      if (!editor) {
        editor=makeEditor(source,buffer,position.selection,editing==='live',follow);
        editor.scrollDOM.classList.add('scrollport','scroll-measure','scroll-vertical');
      }
      else if ((editing==='live')!==editorIsLive) setPresentation(editor,buffer,editing==='live',follow);
      editorIsLive=editing==='live';
    }
    update();
    if (editing && persist) editor.focus();
    if (switching && root.isConnected) restorePosition();
    if (persist && changed) changedMode();
  }
  function reveal(fragment) {
    if (typeof fragment==='object' && fragment?.line) {
      mode(true,false);
      const line=editor.state.doc.line(Math.min(editor.state.doc.lines,Math.max(1,fragment.line)));
      editor.dispatch({selection:{anchor:line.from,head:line.to},scrollIntoView:true});
    } else if(fragment)scrollToHeading(preview,fragment);
  }
  buffer.listeners.add(update);
  mode(pane.edit, false);
  return {
    root, save:saveDocument, snapshot() {
      rememberPosition();
      return {editing:preview.hidden ? (editorIsLive ? 'live' : true) : false,read:position.read,editTop:position.editTop,selection:position.selection};
    }, display(editing, fragment) {
      mode(editing, false);
      reveal(fragment);
    }, mounted(focus) {
      if (focus && pane.edit) editor?.focus();
      restorePosition();
      reveal(anchor);
    },
    dispose() {
      rememberPosition();
      disposed=true;
      document.removeEventListener('itacan-work-updated',checkImages);
      buffer.listeners.delete(update);
      editor?.destroy();
    }
  };
}
