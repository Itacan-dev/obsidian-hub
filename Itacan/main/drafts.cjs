const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { atomicReplace, intendedRevision, validName, formerResearchRoot, researchRoot } = require('./library.cjs');
const { regularText } = require('./recovery.cjs');

class DeviceDrafts {
  constructor(profile) {
    this.directory = path.join(profile,'recovery-drafts');
    this.queue = Promise.resolve();
  }
  file(library,relative) {
    const parts = relative.split('/');
    if (parts.length < 3 || !['Projects','Resources'].includes(parts[0]) || !/\.md$/i.test(relative)) throw Error('Invalid draft path.');
    parts.forEach(validName);
    const key = createHash('sha256').update(library.root+'\0'+relative).digest('hex');
    return path.join(this.directory,key+'.json');
  }
  async read(library,relative) {
    const raw = await regularText(this.file(library,relative));
    if (raw===null) return null;
    const draft = JSON.parse(raw);
    if (draft.path !== relative || typeof draft.text !== 'string' || typeof draft.revision !== 'string') throw Error('Invalid recovery draft.');
    return draft;
  }
  async hasResearchDraft(library) {
    await this.queue;
    const names=await fs.readdir(this.directory).catch(error=>{if(error.code==='ENOENT')return [];throw error;});
    for (const name of names.filter(name=>name.endsWith('.json'))) {
      let draft;
      try { draft=JSON.parse(await regularText(path.join(this.directory,name))); }
      catch { return true; } // Its library cannot be established safely.
      if (!draft || typeof draft.path!=='string') return true;
      if (draft.root && draft.root!==library.root) continue;
      const owner=draft.path.split('/',2).join('/').toLowerCase();
      if ([formerResearchRoot,researchRoot].some(root=>root.toLowerCase()===owner) &&
          name===path.basename(this.file(library,draft.path))) return true;
    }
    return false;
  }
  get(library,relative) {
    return this.enqueue(async()=>{
      const current=await this.read(library,relative);
      if (!library.researchFolderMigrated || !relative.startsWith(researchRoot+'/')) return current;
      // Another device may have migrated the portable library while this profile was offline.
      const former=formerResearchRoot+relative.slice(researchRoot.length);
      if (await library.researchLinkPath(former)!==relative) return current;
      const previous=await this.read(library,former);
      if (!previous) return current;
      if (current && (current.text!==previous.text || current.revision!==previous.revision))
        throw Error('This device has different recovery drafts for both Research locations. Preserve and review both drafts before editing.');
      const restored={...previous,path:relative};
      if (!current) await atomicReplace(this.file(library,relative),JSON.stringify(restored),0o600,async()=>{
        if (await this.read(library,relative)) throw Error('The destination draft changed. Reopen the document.');
      });
      const check=await this.read(library,former);
      if (check?.text!==previous.text || check.revision!==previous.revision) throw Error('The original recovery draft changed. Reopen the document.');
      await fs.unlink(this.file(library,former));
      return current || restored;
    });
  }
  // Folder operations can include notes not mounted in the renderer. Inspect
  // only this Library's records and verify that each path owns its device key.
  async under(library,relative,folder) {
    try { return await this.readBranch(library,relative,folder); }
    catch { throw Error('Recovery drafts could not be verified. Preserve the records for review.'); }
  }
  async readBranch(library,relative,folder) {
    if (!folder) {
      const draft=await this.read(library,relative);
      return draft ? [draft] : [];
    }
    const names=await fs.readdir(this.directory).catch(error=>{if(error.code==='ENOENT') return []; throw error;});
    const result=[];
    for (const name of names.filter(n=>/^[a-f0-9]{64}\.json$/.test(n))) {
      const draft=JSON.parse(await regularText(path.join(this.directory,name)));
      if (draft?.root!==library.root || !draft.path?.startsWith(relative+'/')) continue;
      if (name!==path.basename(this.file(library,draft.path))) throw Error('Invalid recovery draft key.');
      result.push(await this.read(library,draft.path));
    }
    return result;
  }
  planMove(library,source,target,folder) {
    return this.enqueue(async()=>{
      if ((await this.under(library,target,folder)).length)
        throw Error('A recovery draft already uses this destination. Preserve it and choose another name.');
      return this.under(library,source,folder);
    });
  }
  stageMove(library,{source,target,transfer},originals,authorize) {
    return this.enqueue(async()=>{
      authorize?.();
      for (const original of originals) {
        const next=target+original.path.slice(source.length);
        const copy={...original,path:next,transfer};
        try {
          await atomicReplace(this.file(library,next),JSON.stringify(copy),0o600,async()=>{
            if (await this.read(library,next)) throw Error('Recovery draft changed.');
            authorize?.();
          });
        } catch { throw Error('The recovery draft could not be transferred. The original file has not moved.'); }
      }
    });
  }
  finishMove(library,{source,target,folder,transfer},applied) {
    return this.enqueue(async()=>{
      // Only retire a key if its counterpart is still the exact staged copy.
      // An interrupted cleanup can resume with fewer records to retire.
      const keep=applied ? target : source;
      const remove=applied ? source : target;
      for (const item of await this.under(library,remove,folder)) {
        if (!applied && item.transfer!==transfer) continue;
        const [other]=await this.under(library,keep+item.path.slice(remove.length),false);
        const [original,copy]=applied ? [item,other] : [other,item];
        if (!original || !copy || JSON.stringify({...original,path:copy.path,transfer})!==JSON.stringify(copy))
          throw Error('The recovery drafts changed during the move. Preserve both records for review.');
        try { await fs.unlink(this.file(library,item.path)); }
        catch { throw Error('A recovery draft could not be retired. Preserve both records and reopen the Library.'); }
      }
    });
  }
  enqueue(write) {
    const result = this.queue.then(write);
    this.queue = result.catch(()=>{});
    return result;
  }
  put(library,relative,draft,authorize) {
    const file = this.file(library,relative);
    const write = async () => {
      // Session or scope may have changed while waiting for the device queue.
      authorize?.();
      if (draft === null) return fs.rm(file,{force:true});
      if (typeof draft?.text !== 'string' || typeof draft.revision !== 'string') throw Error('Invalid recovery draft.');
      await fs.mkdir(this.directory,{recursive:true});
      const record={path:relative,root:library.root,text:draft.text,revision:draft.revision,
        intendedRevision:intendedRevision(draft.text,draft.format)};
      await atomicReplace(file,JSON.stringify(record),0o600,authorize);
    };
    return this.enqueue(write);
  }
}
module.exports = { DeviceDrafts };
