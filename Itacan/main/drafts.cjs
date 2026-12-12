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
