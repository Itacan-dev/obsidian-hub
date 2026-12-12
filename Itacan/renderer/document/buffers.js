import { EditorState, Transaction } from '@codemirror/state';
import { history, undo, redo } from '@codemirror/commands';
import { report } from '../ui/elements.js';
import { showDialog } from '../ui/dialog.js';

export class Documents {
  constructor(session, autosave, permitted) {
    this.autosave = autosave;
    this.permitted = permitted;
    this.session = session;
    this.open = new Map();
  }
  refreshSaving() {
    for (const buffer of this.open.values()) buffer.refreshSaving();
  }
  async protectRestricted() {
    // A scope handoff may have hidden a view without going through allowClose.
    // Never identify a restricted note in an exit prompt.
    for (const buffer of this.open.values()) {
      if (this.permitted(buffer.path)) continue;
      await buffer.settle();
      if (buffer.dirty && buffer.protectedText !== buffer.text) {
        throw Error('A recovery draft could not be saved. Keep Itacan open until access returns and the changes are saved.');
      }
    }
  }
  async get(path) {
    if (!this.permitted(path)) throw Error('This document is unavailable.');
    if (!/\.md$/i.test(path)) {
      const canonical = await window.itacan.documentPath(this.session,path);
      return {path:canonical,session:this.session,kind:/\.pdf$/i.test(canonical)?'pdf':'image'};
    }
    const cached=this.open.get(path);
    if (cached && !cached.dirty && !cached.pending) {
      const revision=cached.revision;
      const record=await window.itacan.readNote(this.session,path);
      if(cached.revision===revision && !cached.dirty && !cached.pending && (cached.failed || record.revision!==revision))cached.reload(record);
    }
    if (!this.open.has(path)) {
      let record;
      try { record=await window.itacan.readNote(this.session,path); }
      catch(error) {
        const draft=await window.itacan.getDraft(this.session,path);
        if(typeof draft?.text!=='string')throw error;
        if (!this.permitted(path)) throw Error('This document is unavailable.');
        if (this.open.has(path)) return this.open.get(path);
        const recovered=new Buffer(this,path,{text:'',revision:draft.revision},draft);
        recovered.saved=null;
        recovered.recovered=true;
        recovered.failed='Save unconfirmed';
        this.open.set(path,recovered);
        return recovered;
      }
      path = record.path;
      if (!this.open.has(path)) {
        const draft = await window.itacan.getDraft(this.session, path);
        if (!this.permitted(path)) throw Error('This document is unavailable.');
        if (!this.open.has(path)) this.open.set(path, new Buffer(this,path,record,draft));
      }
    }
    if (!this.permitted(path)) throw Error('This document is unavailable.');
    return this.open.get(path);
  }
  async revalidate() {
    for (const buffer of this.open.values()) {
      if (buffer.pending || buffer.unconfirmed || !buffer.available()) continue;
      const path=buffer.path;
      const revision = buffer.revision;
      const disk = await window.itacan.readNote(this.session,buffer.path).catch(() => null);
      if (!buffer.available() || path!==buffer.path || buffer.revision!==revision || buffer.pending || buffer.unconfirmed) continue;
      if (disk?.revision===revision && buffer.copied===undefined) {
        if (!buffer.dirty && buffer.failed) {
          buffer.failed=false;
          buffer.notify();
        }
        continue;
      }
      if (!disk || buffer.dirty) {
        buffer.failed = disk ? 'Disk conflict' : 'Save unconfirmed';
        clearTimeout(buffer.timer);
        buffer.notify();
      } else {
        buffer.reload(disk);
      }
    }
  }
  async allowClose(buffers = [...this.open.values()]) {
    const discarded = [];
    for (const buffer of buffers) {
      await buffer.settle();
      if (!this.permitted(buffer.path)) {
        await this.protectRestricted();
        continue;
      }
      if (!buffer.dirty) continue;
      clearTimeout(buffer.timer);
      const choice = await showDialog({
        title: 'Save your changes?', description: buffer.path, signal:buffer.access.signal, actions: [
          { label: 'Cancel', value: null }, { label: 'Discard', value: 'discard' },
          { label: 'Save', value: 'save', primary: true, run: () => buffer.save() }
        ]
      });
      if (!choice) { for (const item of [...discarded,buffer]) item.scheduleSave(); return false; }
      if (choice === 'discard') discarded.push(buffer);
      else if (buffer.dirty) return false;
    }
    for (const buffer of discarded) {
      if (!buffer.available()) return false;
      const text=buffer.text;
      await buffer.clearDraft();
      if (text!==buffer.text || buffer.pending) return false;
      buffer.reset(buffer.copied ?? buffer.saved ?? '');
      buffer.failed = false;
      buffer.unconfirmed = null;
      buffer.recovered = false;
      buffer.notify();
    }
    return true;
  }
  async relocate(from,to) {
    const handoffs=[];
    for (const [path,buffer] of [...this.open]) {
      if (path!==from && !path.startsWith(from+'/')) continue;
      this.open.delete(path);
      clearTimeout(buffer.timer);
      if (!to) {
        handoffs.push(buffer.clearDraft());
        continue;
      }
      buffer.path=to+path.slice(from.length);
      buffer.protectedText=undefined;
      this.open.set(buffer.path,buffer);
      // Keep the old draft until the new key is protected. A failed transfer
      // must not certify the old key as protection for the new path.
      if (buffer.dirty) handoffs.push(buffer.backup(path));
      else handoffs.push(buffer.clearDraft(path));
    }
    await Promise.allSettled(handoffs);
  }
}

class Buffer {
  constructor(documents, path, record, draft) {
    this.documents = documents;
    this.session = documents.session;
    this.path = path;
    this.text = this.saved = record.text.replace(/\r\n?/g, '\n');
    this.revision = record.revision;
    this.format = {bom:record.bom, newline:record.newline};
    this.automatic = documents.autosave();
    this.access = new AbortController();
    this.protectedText = draft?.text;
    this.listeners = new Set();
    this.backups = Promise.resolve();
    this.reset(typeof draft?.text === 'string' ? draft.text : this.saved);
    // Normalized equality alone can hide a BOM or newline conflict on restart.
    const divergent=draft && draft.revision!==record.revision && draft.intendedRevision!==record.revision;
    this.failed=divergent ? 'Disk conflict' : false;
    this.recovered=this.dirty;
    if (this.failed) {
      this.revision = draft.revision;
      this.format = null; // The divergent disk record is not the draft's original format.
    }
  }
  reset(text) {
    this.text = text;
    this.history = EditorState.create({doc:text,extensions:[history()]});
  }
  reload(record) {
    clearTimeout(this.timer);
    this.copied=undefined;
    this.saved = record.text.replace(/\r\n?/g,'\n');
    this.revision = record.revision;
    this.reset(this.saved);
    this.format = {bom:record.bom, newline:record.newline};
    this.unconfirmed = null;
    this.failed = false;
    this.recovered = false;
    this.notify();
  }
  available() {
    return this.documents.open.get(this.path)===this && this.documents.permitted(this.path);
  }
  async settle() {
    // A clean undo may still have a clear queued behind an earlier draft.
    // Finish it before a replacement buffer can reuse this key.
    for (;;) {
      const current=this.pending || this.backups;
      await current.catch(()=>{});
      if (!this.pending && this.backups===current) return;
    }
  }
  backup(previousPath) {
    return this.queueDraft(this.dirty ? {text:this.text, revision:this.revision, format:this.format} : null,this.path,previousPath);
  }
  clearDraft(path=this.path) {
    return this.queueDraft(null,path);
  }
  queueDraft(value,path,previousPath) {
    // Serialize updates and clears. Skip superseded requests for this same key.
    const request = this.latestDraft = {};
    this.backups = this.backups.catch(()=>{}).then(async()=>{
      if (!previousPath && request!==this.latestDraft && path===this.path) return;
      let warning=value ? 'Recovery draft update failed' : 'Recovery draft removal failed';
      try {
        await window.itacan.putDraft(this.session,path,value);
        if (path===this.path) this.protectedText=value?.text;
        if (previousPath && previousPath!==path) {
          warning='Previous recovery draft removal failed';
          await window.itacan.putDraft(this.session,previousPath,null);
        }
        if (request===this.latestDraft && this.draftError) {
          this.draftError='';
          this.notify();
        }
      } catch {
        // A failed operation may have taken effect before its reply was lost.
        if (path===this.path && !previousPath) this.protectedText=undefined;
        if (request===this.latestDraft) {
          this.draftError=warning;
          this.notify();
        }
        throw Error(warning);
      }
    });
    this.backups.catch(report);
    return this.backups;
  }
  refreshSaving() {
    const allowed=this.available(), automatic=this.documents.autosave();
    const wasAllowed=!this.access.signal.aborted;
    if (allowed===wasAllowed && this.automatic===automatic) return;
    if (!allowed) this.access.abort();
    else if (!wasAllowed) {
      this.access=new AbortController();
      if (this.dirty || this.draftError || this.protectedText!==undefined) this.backup();
    }
    this.automatic=automatic;
    this.scheduleSave();
  }
  canAutosave() {
    return this.available() && this.documents.autosave() && this.dirty &&
      !this.moving && !this.pending && !this.failed && !this.recovered;
  }
  scheduleSave() {
    clearTimeout(this.timer);
    if (this.canAutosave()) this.timer=setTimeout(()=>{
      if (this.canAutosave()) this.save().catch(report);
    },1000);
  }
  apply(transaction, source) {
    if (!transaction.docChanged) return;
    // History lives with the document. The other pane maps its own selection through these changes.
    const start = this.history.update({selection:transaction.startState.selection}).state;
    const next = start.update({changes:transaction.changes,selection:transaction.newSelection,
      annotations:Transaction.userEvent.of(transaction.annotation(Transaction.userEvent) || 'input')});
    this.commit(next,source);
  }
  commit(transaction,source) {
    this.history = transaction.state;
    this.text = transaction.newDoc.toString();
    if (!this.dirty) {
      if (this.failed==='Save failed') this.failed=this.copied===undefined ? false : 'Original unavailable';
      this.recovered=false;
    }
    this.notify(source,transaction.changes);
    this.backup();
    this.scheduleSave();
  }
  undo(view, backwards) {
    return (backwards ? undo : redo)({state:this.history,dispatch:transaction=>{
      this.commit(transaction);
      view.dispatch({selection:transaction.newSelection,scrollIntoView:true});
    }});
  }
  get dirty() {
    // Until acknowledgement even undo to the previous baseline needs a draft.
    // A verified copy can discharge the close guard without acknowledging
    // a write to an unavailable original.
    return this.text !== (this.copied ?? this.saved) || this.writing !== undefined ||
      !!this.unconfirmed || this.failed==='Disk conflict';
  }
  notify(source,changes) { for (const listener of this.listeners) listener(source,changes); }
  edit(text, source) {
    if (text === this.text) return;
    this.commit(this.history.update({changes:{from:0,to:this.history.doc.length,insert:text}}),source);
  }
  acceptAppend(record, draft) {
    this.accept(record.text,record.revision);
    this.edit(this.text === draft ? record.text : this.text + record.text.slice(draft.length));
    this.notify();
  }
  accept(text,revision) {
    this.copied=undefined;
    this.saved=text;
    this.revision=revision;
    if (this.format && !text.includes('\n')) this.format.newline='\n';
    this.failed=false;
    this.recovered=false;
    this.unconfirmed=null;
  }
  async verify(text) {
    // A rejected IPC call can follow a successful replacement. Only the exact
    // intended bytes (including the original BOM and line endings) count.
    const disk=this.available() && await window.itacan.verifyNote(this.session,this.path,text,this.format).catch(()=>null);
    if (!disk?.revision || !this.available()) {
      this.unconfirmed={text};
      this.failed='Save unconfirmed';
      throw Error('Save unconfirmed. Keep your draft or save a copy.');
    }
    this.unconfirmed=null;
    if (disk.matches) {
      this.accept(text,disk.revision);
      report('Note verified on disk after a save error. Its activity record may be incomplete.');
      return true;
    }
    if (disk.revision!==this.revision) {
      this.failed='Disk conflict';
      throw Error('This note changed on disk. Save a copy to keep your edits, or reload the disk version.');
    }
    this.failed=false;
    return false;
  }
  async write() {
    if (this.unconfirmed) await this.verify(this.unconfirmed.text);
    if (!this.dirty) return;
    if (!this.available()) throw Error('This document is unavailable.');
    if (!this.format?.newline) {
      // A missing file may have returned since recovery. Trust only the original revision.
      const current=await window.itacan.readNote(this.session,this.path).catch(()=>null);
      if (!current || !this.available()) throw Error('This document is unavailable.');
      if (current.revision!==this.revision) {
        this.failed='Disk conflict';
        throw Error('This note changed on disk. Save a copy or reload the disk version.');
      }
      this.format={bom:current.bom,newline:current.newline};
    }
    const text=this.writing=this.text;
    try {
      const revision=await window.itacan.saveNote(this.session,this.path,text,this.revision);
      if (typeof revision!=='string' || !revision) throw Error('Missing document revision.');
      this.accept(text,revision);
    } catch {
      if (!await this.verify(text)) {
        this.failed=this.text===this.saved && this.copied===undefined ? false : 'Save failed';
        // Operating system errors can include a private path. A notice may
        // outlive the view if an Oath subsequently hides this document.
        throw Error('Save failed. The file is unchanged. Try Save again or save a copy.');
      }
    }
  }
  async save() {
    while (this.pending) await this.pending;
    if (this.moving || !this.available()) throw Error('This document is unavailable.');
    clearTimeout(this.timer);
    if (!this.dirty) return this.clearDraft();
    this.pending=this.write().finally(async()=>{
      this.writing=undefined;
      // Do not turn a separate device-draft failure into a failed note write.
      if (this.available()) await this.backup().catch(()=>{});
      this.pending=null;
      this.notify();
      this.scheduleSave();
    });
    this.notify();
    await this.pending;
  }
}
