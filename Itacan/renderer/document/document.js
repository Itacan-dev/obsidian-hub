import { el, button, report } from '../ui/elements.js';
import { askName, confirmAction } from '../ui/dialog.js';
import { renderPreview, scrollToHeading } from './preview.js';
import { makeEditor, applyChanges, setPresentation } from './editor.js';

export function documentView(buffer, pane, { openNote, anchor, position, changedMode, pickCopyFolder }) {
  const root = el('section', 'document-pane panel');
  const heading = el('h1', 'note-name');
  const parts = buffer.path.replace(/\.md$/i,'').split('/');
  const name = parts.pop();
  heading.setAttribute('aria-label',name);
  if (parts.length) heading.append(el('span','note-path',parts.join(' / ')+' / '));
  heading.append(el('span','note-leaf',name));
  heading.tabIndex=0;
  heading.title = heading.textContent;
  const inlineTitle = el('div','reading-title',name);
  inlineTitle.setAttribute('aria-hidden','true');
  const toolbar = el('header', 'document-tools');
  const modes = el('div', 'switcher mode-choices');
  modes.setAttribute('role','group');
  modes.setAttribute('aria-label','Document mode');
  const actions = el('div', 'actions');
  const preview = el('article', 'prose');
  const source = el('div', 'source');
  let editor;
  let disposed = false;
  const read = button('Read', () => mode(false));
  const edit = button('Edit', () => mode(true));
  const live = button('Live Preview',()=>mode('live'));
  modes.append(read,live,edit);
  const save = button('Save', () => buffer.save(), { appearance: 'primary' });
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
    if (buffer.available()) await openNote(path, true);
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
  actions.append(status,copy,reload,save);
  toolbar.append(heading, modes, actions);
  root.append(toolbar, preview, source);
  let displayed;
  function update(origin,changes) {
    if (disposed) return;
    if (editor && origin !== editor) {
      if(changes)applyChanges(editor,changes);
      else if(editor.state.doc.toString()!==buffer.text)applyChanges(editor,{from:0,to:editor.state.doc.length,insert:buffer.text});
    }
    if (!pane.edit && displayed !== buffer.text) {
      renderPreview(preview, buffer.text, buffer.path, buffer.session, openNote, report);
      preview.prepend(inlineTitle);
      displayed = buffer.text;
    }
    save.disabled = !buffer.dirty && !buffer.draftError;
    status.dataset.state = buffer.failed ? 'error' : buffer.draftError || buffer.recovered ? 'warning' : buffer.pending || buffer.dirty ? 'pending' : 'saved';
    const message = buffer.failed || (buffer.recovered ? 'Recovered draft' : buffer.pending ? 'Saving…' : buffer.dirty ? 'Unsaved changes' : 'Saved');
    const label = buffer.draftError ? message + ' · ' + buffer.draftError : message;
    if(status.textContent!==label) status.textContent=label;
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
    read.setAttribute('aria-pressed', String(!editing));
    edit.setAttribute('aria-pressed', String(editing===true));
    live.setAttribute('aria-pressed',String(editing==='live'));
    source.classList.toggle('is-live',editing==='live');
    source.hidden = !editing;
    preview.hidden = editing;
    if (editing) {
      if (!editor) editor=makeEditor(source,buffer,position.selection,editing==='live');
      else if ((editing==='live')!==editorIsLive) setPresentation(editor,buffer,editing==='live');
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
    root, snapshot() {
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
    dispose() { rememberPosition(); disposed = true; buffer.listeners.delete(update); editor?.destroy(); }
  };
}
