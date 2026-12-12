const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { validName } = require('./library.cjs');
const { recordActivity } = require('./progress.cjs');
const { moveWithJournal, prepareFiling, digest } = require('./recovery.cjs');
const { rewriteRefs } = require('./work.cjs');
const { oathAllows } = require('../contracts/oath-scope.cjs');
const {workspaceIncludes,canAddToFolder,physicalWorkspace,includesPath} = require('../contracts/workspace.cjs');

function checkScope(state, ...paths) {
  if (paths.some(file => !oathAllows(state,file))) throw Error('This item is outside the active Oath.');
}

async function privateFolder(library, name) {
  const folder = path.join(library.root, name);
  await fs.mkdir(folder).catch(e => { if (e.code !== 'EEXIST') throw e; });
  if (!(await fs.lstat(folder)).isDirectory()) throw Error('Expected a library directory.');
  return folder;
}
async function moveItem(work, from, parent, name, trash, authorize) {
  const { library } = work;
  let removed;
  await work.transaction(async (data, raw) => {
    authorize?.();
    checkScope(data,from,...(trash ? [] : [parent]));
    const source = await library.resolve(from);
    const parts = from.split('/');
    if (parts.length === 2 && (parts[0] !== 'Projects' || parent !== 'Projects' && !trash)) throw Error('Keep workspaces in their collection.');
    let target, relative;
    if (trash) {
      const folder = await privateFolder(library, 'Trash');
      removed = path.join(folder, randomUUID() + '-' + path.basename(source));
      target = removed;
      relative = '';
    } else {
      validName(name);
      if (/\.md$/i.test(from) && !/\.md$/i.test(name)) throw Error('Keep the .md extension on notes.');
      const directory = await library.resolve(parent, parts.length === 2 ? 1 : 2);
      if (!(await fs.stat(directory)).isDirectory()) throw Error('Choose a folder.');
      target = path.join(directory, name);
      relative = parent + '/' + name;
      if (target === source) return;
      if (parent === from || parent.startsWith(from + '/')) throw Error('Choose a folder outside the item.');
      await fs.lstat(target).then(() => { throw Error('An item already has that name.'); }, e => { if (e.code !== 'ENOENT') throw e; });
    }
    rewriteRefs(data, from, relative);
    if (/\.md$/i.test(from)) recordActivity(data,trash?'deleted':parent===parts.slice(0,-1).join('/')?'renamed':'moved',relative || from,{previous:from,removed:!!trash});
    if (parts.length===2) recordActivity(data,trash?'project-deleted':'project-renamed',relative || from,{removed:!!trash,removedWorkspace:!!trash});
    const destination = library.relativePath(target);
    return moveWithJournal(library,raw,{...data,revision:(data.revision || 0)+1},from,destination,trash ? undefined : work.drafts,authorize);
  });
  const state = await work.transaction();
  return { state, removed };
}
async function copyItem(work, from, parent) {
  const {library}=work;
  return work.transaction(async state => {
    checkScope(state,from,parent);
    return copyInto(state,library,from,parent);
  });
}
async function copyInto(state,library,from,parent) {
  const source = await fs.realpath(await library.resolve(from,3));
  const directory = await fs.realpath(await library.resolve(parent));
  const relative = path.relative(source,directory);
  if (!relative || (relative !== '..' && !relative.startsWith('..'+path.sep) && !path.isAbsolute(relative))) throw Error('Choose a folder outside the item.');
  const base = path.basename(source);
  const target = path.join(directory,base);
  if ((await fs.stat(source)).isFile()) {
    await fs.copyFile(source,target,fs.constants.COPYFILE_EXCL);
    if (!/\.md$/i.test(base)) return;
    recordActivity(state,'created',library.relativePath(target));
    const copied=await fs.stat(target);
    return async ()=>{
      const current=await fs.stat(target);
      if(current.ino===copied.ino && current.size===copied.size && current.mtimeMs===copied.mtimeMs) await fs.unlink(target);
    };
  }
  await fs.mkdir(target);
  try {
    await fs.cp(source,target,{recursive:true,errorOnExist:true,force:false,filter:async entry=>{
      const stat = await fs.lstat(entry);
      if (!(stat.isFile() || stat.isDirectory()) || stat.isSymbolicLink()) throw Error('Only regular files and folders can be copied.');
      return true;
    }});
  } catch (error) { await fs.rm(target,{recursive:true,force:true}); throw error; }
}
async function copyDroppedFile(source,destination) {
  if(typeof source==='string') {
    if(!(await fs.lstat(source)).isFile())throw Error('Choose individual files.');
    return fs.copyFile(source,destination,fs.constants.COPYFILE_EXCL);
  }
  const file=await fs.open(destination,'wx');
  try {await file.writeFile(source.bytes);}
  catch(error){await file.close();await fs.unlink(destination);throw error;}
  await file.close();
}
async function checkDestination(work,state,parent,kind,{workspace,file}) {
  if (typeof workspace!=='string' || physicalWorkspace(workspace)!==workspace ||
      !workspaceIncludes(state,workspace,parent))
    throw Error('This folder is no longer available through the selected workspace.');
  checkScope(state,workspace,parent);
  if (!canAddToFolder(workspace,parent,kind)) throw Error('Choose a folder inside the workspace.');
  // An attached folder can still exist after the Project disappears.
  if (!includesPath(workspace,parent) &&
      !(await fs.stat(await work.library.resolve(workspace,2))).isDirectory())
    throw Error('This workspace is no longer available.');
  if (file) {
    checkScope(state,file);
    if (file.slice(0,file.lastIndexOf('/'))!==parent || !(await fs.stat(await work.library.resolve(file))).isFile())
      throw Error('The active document is no longer in this folder.');
  }
}
async function importFiles(work,parent,files,context) {
  return work.transaction(async state=>{
    checkScope(state,parent);
    if (context) await checkDestination(work,state,parent,'import',context);
    const folder=await work.library.resolve(parent,2), copied=[];
    const rollback=()=>Promise.all(copied.map(file=>fs.unlink(file)));
    try {
      for(const source of files) {
        const name=validName(typeof source==='string'?path.basename(source):source.name);
        const {name:stem,ext}=path.parse(name);
        let counter=1;
        for(;;) {
          const candidate=counter===1?name:stem+' ('+counter+')'+ext;
          const destination=path.join(folder,candidate);
          context?.authorize();
          try {await copyDroppedFile(source,destination);}
          catch(error){if(error.code==='EEXIST'){counter++;continue;}throw error;}
          copied.push(destination);
          if(/\.md$/i.test(name))recordActivity(state,'created',parent+'/'+candidate);
          break;
        }
      }
    } catch(error){await rollback();throw error;}
    return rollback;
  });
}
async function captureFiles(work, paths, text = '', stage = false) {
  const copies = [];
  const cleanup = () => Promise.all(copies.map(file => fs.rm(file, { force: true })));
  return work.transaction(async data => {
    if (stage && data.quickText?.trim()) throw Error('Clear the text before choosing files.');
    const target = stage ? (data.quickFiles ||= []) : data.inbox;
    const folder = await privateFolder(work.library, 'Inbox attachments');
    try {
      for (const source of paths) {
        const name = validName(typeof source === 'string' ? path.basename(source) : source.name);
        const id = randomUUID();
        const dest = path.join(folder, id + '-' + name);
        await copyDroppedFile(source,dest);
        copies.push(dest);
        target.unshift({ id, name, size:(await fs.stat(dest)).size, created: new Date().toISOString() });
      }
      if (text.trim()) data.inbox.unshift({ id: randomUUID(), text, created: new Date().toISOString() });
    } catch (error) { await cleanup(); throw error; }
    return cleanup;
  });
}
async function resolveAttachment(work, id, parent, staged = false) {
  let source;
  await work.transaction(async (data,raw) => {
    if (parent) checkScope(data,parent);
    const records = staged ? data.quickFiles || [] : data.inbox;
    const item = records.find(i => i.id === id);
    if (!item?.name) throw Error('Attachment unavailable.');
    const folder = await privateFolder(work.library, 'Inbox attachments');
    source = path.join(folder, validName(item.id) + '-' + validName(item.name));
    const stat=await fs.lstat(source).catch(error=>{
      if(error.code!=='ENOENT')throw error;
      if(parent)throw Error('Stored copy unavailable. Restore the attachment and try again.');
    });
    if (stat && !stat.isFile()) throw Error('Invalid attachment.');
    if(!stat)source=null;
    records.splice(records.indexOf(item),1);
    let dest;
    if (parent) {
      dest = path.join(await work.library.resolve(parent), item.name);
      const written = digest(await fs.readFile(source));
      await prepareFiling(work.library,raw,data,parent+'/'+item.name,null,written);
      await fs.copyFile(source, dest, fs.constants.COPYFILE_EXCL);
    }
    if (dest) return async () => {
      if (digest(await fs.readFile(dest)) === digest(await fs.readFile(source))) await fs.unlink(dest);
    };
  });
  const state = await work.transaction();
  if(source)await fs.unlink(source).catch(() => { }); // A leftover staging copy is harmless.
  return state;
}
// Resolve Inbox text only after its destination has committed. Roll back that write if
// saving the work file fails. Revision checks also protect edits made outside Itacan.
async function fileText(work, { id, ids = id ? [id] : [], quick, text, folder, name, path: note, draft, revision, offset = draft?.length, marker }) {
  let saved;
  const library = work.library;
  await work.transaction(async (data,raw) => {
    checkScope(data,note || folder);
    if (ids.length) {
      text = ids.map(key => {
        const item = data.inbox.find(i => i.id === key);
        if (!item?.text) throw Error('Capture is no longer available.');
        return item.text;
      }).join('\n\n');
    }
    if (typeof text !== 'string' || !text.trim()) throw Error('Enter capture text.');
    if (ids.length) data.inbox = data.inbox.filter(i => !ids.includes(i.id));
    if (quick) data.quickText = '';
    let rollback;
    if (note) {
      const before = await library.readNote(note);
      if (before.revision !== revision) throw Error('This note changed on disk. Reopen the note before appending.');
      if (!Number.isInteger(offset) || offset<0 || offset>draft.length) throw Error('Select a current note position.');
      const beforeText = draft.slice(0,offset), afterText = draft.slice(offset);
      const gap = marker ? '\n' : '\n\n';
      const left = beforeText ? gap.slice(Math.min(gap.length,beforeText.match(/\n*$/)[0].length)) : '';
      const right = afterText ? gap.slice(Math.min(gap.length,afterText.match(/^\n*/)[0].length)) : '';
      const inserted = marker ? marker+' '+text.replace(/\n/g,'\n  ') : text;
      const content = beforeText+left+inserted+right+afterText;
      recordActivity(data,'edited',before.path);
      const bytes = (before.bom ? '\ufeff' : '') + content.replace(/\r\n|\r|\n/g,before.newline);
      await prepareFiling(library,raw,data,note,revision,digest(bytes));
      saved = { text: content, revision: await library.saveNote(note, content, revision) };
      rollback = () => library.saveNote(note, before.text, saved.revision);
    } else {
      if (quick) {
        const occupied=new Set((await library.entries(folder)).map(item=>item.name.toLowerCase()));
        const base=validName(name);
        for(let suffix=2;occupied.has(name.toLowerCase()+'.md');suffix++) name=base+' '+suffix;
      }
      const target = folder+'/'+validName(/\.md$/i.test(name) ? name : name+'.md');
      recordActivity(data,'created',target);
      await prepareFiling(library,raw,data,target,null,digest(text));
      const created = await library.create(folder, name, 'note', text);
      rollback = async () => {
        if ((await library.readNote(created)).text === text) await fs.unlink(await library.notePath(created));
      };
    }
    return rollback;
  });
  return { state:await work.transaction(), saved };
}
async function createItem(work,parent,name,kind,text,copySource,context) {
  if (typeof parent === 'string' && parent.toLowerCase() === 'projects') throw Error('Choose a category in Create project.');
  let created;
  await work.transaction(async state => {
    checkScope(state,parent);
    if (copySource) checkScope(state,copySource);
    else if (context) await checkDestination(work,state,parent,kind,context);
    context?.authorize();
    created = await work.library.create(parent,name,kind,text);
    if (kind !== 'note') return;
    recordActivity(state,'created',created);
    return async () => {
      if ((await work.library.readNote(created)).text === (text || '')) await fs.unlink(await work.library.notePath(created));
    };
  });
  return created;
}
async function saveDocument(work,file,text,revision,onActivityError = () => {},authorize) {
  let saved;
  let entered=false;
  try {
    await work.transaction(async state => {
      entered=true;
      checkScope(state,file);
      saved = await work.library.saveNote(file,text,revision,authorize);
      recordActivity(state,'edited',file);
    });
  } catch (error) {
    // Preserve an open note when a separately damaged work file prevents activity logging.
    // saveNote still requires the caller's exact document revision on disk.
    if (!entered && error instanceof SyntaxError && work.latest && revision) {
      checkScope(work.latest,file);
      saved=await work.library.saveNote(file,text,revision,authorize);
    }
    if (!saved) throw error;
    onActivityError(error);
  }
  return saved;
}
module.exports = { createItem, saveDocument, copyItem, moveItem, importFiles, captureFiles, resolveAttachment, fileText };
