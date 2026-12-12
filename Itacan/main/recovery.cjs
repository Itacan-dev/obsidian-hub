const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { atomicReplace, validName, researchRoot, formerResearchRoot } = require('./library.cjs');
const { validateStoredWork } = require('./work-format.cjs');
const { managedArtwork, artworkPath } = require('./category-artwork.cjs');

const digest = value => value === null ? null : createHash('sha256').update(value).digest('hex');
const serialize = value => JSON.stringify(value, null, 2) + '\n';
const journalName = '.itacan-pending.json';

async function regularText(file) {
  try {
    if (!(await fs.lstat(file)).isFile()) throw Error('Expected a regular file at ' + path.basename(file));
    return await fs.readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

// Initialization must preserve a missing endpoint for move recovery to inspect.
async function pendingResearchMove(library) {
  try {
    const raw=await regularText(path.join(library.root,journalName));
    if (raw===null) return false;
    const pending=JSON.parse(raw);
    return pending.source===formerResearchRoot && pending.target===researchRoot;
  } catch {
    return true; // The work reader will report the unreadable journal.
  }
}

const ambiguous = () => Error('An interrupted library operation needs review. Preserve the library and its .itacan-pending.json file before proceeding.');
const objectId = stat => [stat.dev,stat.ino,stat.birthtimeNs].join('/');

async function endpoint(library, relative) {
  // Resolve the parent even when the final item is absent. Trash is an internal root.
  const parts = relative.split('/');
  const name = validName(parts.pop());
  const parent = parts.join('/');
  let directory;
  if (parent === 'Trash' || parent === '.itacan-staging' && name === 'Project') {
    directory = path.join(library.root, parent);
    if (!(await fs.lstat(directory)).isDirectory()) throw Error('Invalid library transaction directory.');
  } else directory = await library.resolve(parent, 1);
  const file=path.join(directory,name);
  try {
    const stat=await fs.lstat(file,{bigint:true});
    if (!stat.isDirectory() && !stat.isFile()) throw Error('Unexpected file type during move recovery.');
    return {file,stat,id:objectId(stat)};
  } catch (error) {
    if (error.code === 'ENOENT') return {file,id:null};
    throw error;
  }
}

async function identity(library,relative) {
  return (await endpoint(library,relative)).id;
}

async function prepareRecord(library,raw,next,source,target,drafts,authorize) {
  const file=path.join(library.root,journalName);
  const entry=await endpoint(library,source);
  if (!entry.id) throw Error('The item to move is missing.');
  const record={version:1,source,target,identity:entry.id,before:digest(raw),after:serialize(next)};
  const folder=entry.stat.isDirectory();
  const originals=drafts && (folder || /\.md$/i.test(source)) && await drafts.planMove(library,source,target,folder);
  if (originals?.length) {
    // The portable journal contains no profile paths, draft text or draft hashes.
    record.transfer=randomUUID();
    record.folder=folder;
  }
  // A note edited in place can keep the same object identity.
  if (entry.stat.isFile() && /\.md$/i.test(source)) record.noteRevision=digest(await fs.readFile(entry.file));
  await atomicReplace(file,serialize(record),undefined,async()=>{
    if (await regularText(file)!==null) throw Error('Another library move is pending.');
  });
  if (record.transfer) await drafts.stageMove(library,record,originals,authorize);
  return record;
}

async function prepareMove(library,raw,next,source,target) {
  return (await prepareRecord(library,raw,next,source,target)).identity;
}

async function matches(entry,record) {
  return entry.id===record.identity && (record.noteRevision===undefined ||
    entry.stat.isFile() && digest(await fs.readFile(entry.file))===record.noteRevision);
}

// Only the caller that actually observed a successful rename may record a
// changed creation time. Recovery has no live handle and requires an exact match.
async function renamePrepared(library,record,rollback=false,authorize) {
  const [from,to]=rollback ? [record.target,record.source] : [record.source,record.target];
  const journal=path.join(library.root,journalName);
  const [source,target]=await Promise.all([endpoint(library,from),endpoint(library,to)]);
  if (target.id!==null || !await matches(source,record) || await regularText(journal)!==serialize(record)) {
    if (rollback) return; // Never move a substituted or modified object back.
    throw Error('The source or destination changed before the move. Both paths have been preserved.');
  }
  const handle=source.stat.isFile() ? await fs.open(source.file,'r') : null;
  try {
    if (handle && objectId(await handle.stat({bigint:true}))!==record.identity) throw ambiguous();
    const [current,occupied]=await Promise.all([identity(library,from),identity(library,to)]);
    if (current!==record.identity || occupied!==null) throw ambiguous();
    authorize?.();
    await fs.rename(source.file,target.file);
    const [absent,moved]=await Promise.all([identity(library,from),endpoint(library,to)]);
    if (absent!==null || !moved.id) throw ambiguous();
    const observed={...record,identity:moved.id};
    if (handle) {
      const pinned=await handle.stat({bigint:true});
      if (pinned.dev!==source.stat.dev || pinned.ino!==source.stat.ino ||
          objectId(pinned)!==moved.id || !moved.stat.isFile()) throw ambiguous();
    }
    if (!await matches(moved,observed) || await regularText(journal)!==serialize(record)) throw ambiguous();
    if (moved.id!==record.identity) {
      if (!handle || !source.stat.ino) throw ambiguous();
      await atomicReplace(journal,serialize(observed),undefined,async()=>{
        if (await regularText(journal)!==serialize(record) || await identity(library,from)!==null ||
            !await matches(await endpoint(library,to),observed)) throw ambiguous();
      });
      record.identity=moved.id;
      if (await regularText(journal)!==serialize(record) ||
          await movePosition(library,record)!==(rollback?'unchanged':'applied')) throw ambiguous();
    }
  } finally { await handle?.close(); }
}

async function moveWithJournal(library,raw,next,source,target,drafts,authorize) {
  const record=await prepareRecord(library,raw,next,source,target,drafts,authorize);
  await renamePrepared(library,record,false,authorize);
  return ()=>renamePrepared(library,record,true);
}

async function fileDigest(library,relative) {
  try {
    const file = managedArtwork.test(relative) ? await artworkPath(library,relative) : await library.resolve(relative,3);
    if (!(await fs.lstat(file)).isFile()) throw Error('Expected a regular destination file.');
    return digest(await fs.readFile(file));
  } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

async function prepareFiling(library,raw,state,target,original,written) {
  if (await fileDigest(library,target) !== original) {
    const error = Error(original === null ? 'An item already has that name.' : 'The note changed on disk.');
    if (original === null) error.code = 'EEXIST';
    throw error;
  }
  const record = {version:1,kind:'filing',target,original,written,before:digest(raw),
    after:serialize({...state,revision:(state.revision || 0)+1})};
  const file = path.join(library.root,journalName);
  await atomicReplace(file,serialize(record),undefined,async()=>{
    if (await regularText(file) !== null) throw Error('Another library operation is pending.');
  });
}

async function movePosition(library,p) {
  if (!p.identity) throw ambiguous();
  const [source,target]=await Promise.all([endpoint(library,p.source),endpoint(library,p.target)]);
  if (source.id===null && await matches(target,p)) return 'applied';
  if (target.id===null && await matches(source,p)) return 'unchanged';
  throw ambiguous();
}

async function recoverMove(library,expectWorkFile=false,drafts) {
  if (await fs.realpath(library.root) !== library.root) throw Error('The library moved. Choose its folder again.');
  const file = path.join(library.root,journalName);
  const raw = await regularText(file);
  if (raw === null) return;
  const p = JSON.parse(raw);
  if (p.version !== 1 || typeof p.after !== 'string') throw ambiguous();
  let applied, unchanged;
  if (p.kind === 'filing') {
    const bytes = await fileDigest(library,p.target);
    applied = bytes === p.written;
    unchanged = bytes === p.original;
  } else {
    applied=await movePosition(library,p)==='applied';
    unchanged=!applied;
  }
  async function checkMove(expectedWork) {
    if (await regularText(file)!==raw) throw ambiguous();
    if (p.kind!=='filing' && await movePosition(library,p)!==(applied?'applied':'unchanged')) throw ambiguous();
    if (await regularText(work)!==expectedWork) throw ambiguous();
  }
  const work = path.join(library.root,'itacan-work.json');
  const stored = await regularText(work);
  if (expectWorkFile && stored===null) throw ambiguous();
  if (applied) {
    try { validateStoredWork(JSON.parse(p.after)); }
    catch { throw ambiguous(); }
    if (stored !== p.after) {
      if (digest(stored) !== p.before) throw ambiguous();
      // The digest ties this journal to its original bytes. Also verify the
      // current reader supports them before replacing any existing work file.
      if (stored !== null) {
        try { validateStoredWork(JSON.parse(stored)); }
        catch { throw ambiguous(); }
      }
      await atomicReplace(work,p.after,undefined,()=>checkMove(stored));
    }
  } else if (!unchanged || digest(stored) !== p.before) throw ambiguous();
  const expected=applied?p.after:stored;
  await checkMove(expected);
  if (p.transfer && p.kind!=='filing' && drafts) {
    await drafts.finishMove(library,p,applied);
    await checkMove(expected);
  }
  await fs.unlink(file);
}

module.exports = { moveWithJournal, prepareMove, prepareFiling, digest, identity, recoverMove, regularText, serialize, pendingResearchMove };
