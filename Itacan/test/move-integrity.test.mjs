import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {moveItem, saveDocument} from '../main/files.cjs';
import {openLibrary} from '../main/library.cjs';
import {digest, serialize} from '../main/recovery.cjs';
import {LibraryWork} from '../main/work.cjs';

const owner='Projects/Survey', from=owner+'/Alpha.md', to=owner+'/Beta.md';
const contents='\ufeffField notes\r\nλ\r\n';
const read=file=>fs.readFile(file,'utf8');
const absent=file=>assert.rejects(fs.lstat(file),{code:'ENOENT'});

async function fixture(t) {
  const dir=await fs.mkdtemp(path.join(tmpdir(),'itacan-move-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true,maxRetries:3}));
  const library=await openLibrary(dir,true);
  const {root}=library;
  const store=new LibraryWork(library);
  await library.create('Projects','Survey','folder');
  await library.create(owner,'Alpha','note',contents);
  await store.command('task','save',{title:'Review',owner,location:from});
  return {root,store,library,raw:await read(store.file),source:path.join(root,from),target:path.join(root,to),
    journal:path.join(root,'.itacan-pending.json'),reopen:async()=>new LibraryWork(await openLibrary(root))};
}

// Exit at the selected real rename, before the caller can start rollback
// or run a second transaction.
function interrupt(f,stop,source=from,destination=to,phase='after') {
  const child=spawnSync(process.execPath,['-e',`
    const fs=require('node:fs/promises');
    const {openLibrary}=require('./main/library.cjs');
    const {LibraryWork}=require('./main/work.cjs');
    const {moveItem}=require('./main/files.cjs');
    const [root,source,parent,name,stop,phase]=process.argv.slice(1);
    const rename=fs.rename;
    fs.rename=async(a,b)=>{
      if (b===stop && phase==='before') process.exit(73);
      await rename(a,b);
      if (b===stop) process.exit(73);
    };
    openLibrary(root).then(lib=>moveItem(new LibraryWork(lib),source,parent,name));
  `,f.root,source,owner,path.basename(destination),stop,phase],{cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:10000});
  assert.ifError(child.error);
  assert.equal(child.status,73,child.stderr);
}

// Optional evidence for the review. Read the actual endpoints and work bytes
// independently of the return value or error from moveItem.
async function trace(f,step) {
  if (!process.env.ITACAN_MOVE_TRACE) return;
  const inspect=async file=>{
    const item=await endpoint(file);
    if (!item) return null;
    return {identity:item.slice(0,3).join('/'),digest:Array.isArray(item[3]) ? 'directory' : digest(item[3])};
  };
  const json=async file=>JSON.parse(await read(file).catch(e=>{if(e.code!=='ENOENT')throw e;return null;}));
  const work=await json(f.store.file), record=await json(f.journal);
  console.log(JSON.stringify({step,alpha:await inspect(f.source),beta:await inspect(f.target),
    revision:work?.revision??null,location:work?.tasks[0]?.location??null,journal:record?.identity??null}));
}

for (const stage of ['journal','target','work']) {
  test('stopped move writer immediately after '+stage+' rename recovers once',async t=>{
    const f=await fixture(t);
    interrupt(f,stage==='work' ? f.store.file : f[stage]);
    const pending=JSON.parse(await read(f.journal));
    assert.equal(pending.before,digest(f.raw));
    assert.deepEqual([pending.source,pending.target],[from,to]);
    assert.equal(await read(f.store.file),stage==='work' ? pending.after : f.raw);
    await trace(f,'stop after '+stage);
    const applied=stage!=='journal';
    const expected=applied ? pending.after : f.raw;
    for (let i=0;i<2;i++) {
      const state=await (await f.reopen()).transaction();
      assert.equal(state.tasks[0].location,applied ? to : from);
      assert.equal(state.revision,JSON.parse(f.raw).revision+Number(applied));
      assert.equal((state.activity||[]).filter(a=>a.action==='renamed').length,Number(applied));
      assert.equal(await read(f.store.file),expected);
      assert.equal(await read(applied ? f.target : f.source),contents);
      await absent(applied ? f.source : f.target);
      await absent(f.journal);
    }
    await trace(f,'reopen twice after '+stage);
  });
}

async function endpoint(file) {
  const stat=await fs.lstat(file,{bigint:true}).catch(error=>{if(error.code!=='ENOENT')throw error;});
  if (!stat) return null;
  return [stat.dev,stat.ino,stat.birthtimeNs,stat.isFile() ? await fs.readFile(file) : await fs.readdir(file)];
}
async function expectReview(f) {
  const snapshot=()=>Promise.all([f.source,f.target,f.store.file,f.journal].map(endpoint));
  const before=await snapshot();
  assert.ok(before[3],'pending journal required');
  const store=await f.reopen();
  await assert.rejects(store.transaction(),/needs review.*\.itacan-pending\.json/);
  await assert.rejects(store.command('inbox','add',{text:'Blocked'}),/needs review/);
  assert.equal(store.latest,undefined);
  assert.deepEqual(await snapshot(),before);
}

// Keep the moved object alive under a third name, so a replacement cannot
// accidentally reuse its inode even on filesystems with coarse timestamps.
async function substitute(file,text) {
  await fs.rename(file,file+'.held');
  if (text===null) await fs.mkdir(file);
  else await fs.writeFile(file,text,{flag:'wx'});
  const [original,foreign]=await Promise.all([endpoint(file+'.held'),endpoint(file)]);
  assert.notDeepEqual(original.slice(0,2),foreign.slice(0,2));
}

for (const [label,stage,alter] of [
  ['neither endpoint','target',f=>fs.rename(f.target,f.target+'.held')],
  ['both endpoints','target',f=>fs.writeFile(f.source,'External',{flag:'wx'})],
  ['foreign target with identical bytes','target',f=>substitute(f.target,contents)],
  ['foreign target after committed work','work',f=>substitute(f.target,'Foreign')],
  ['unexpected directory','target',f=>substitute(f.target,null)],
  ['source edited in place','journal',f=>fs.writeFile(f.source,'Edited before rename')],
  ['target edited in place','target',f=>fs.writeFile(f.target,contents.replace('Field','Other'))],
  ['only the recorded birth time differs','target',async f=>{
    const pending=JSON.parse(await read(f.journal));
    const [dev,ino,birth]=pending.identity.split('/');
    pending.identity=[dev,ino,BigInt(birth)+1n].join('/');
    await fs.writeFile(f.journal,serialize(pending));
  }],
  ['unrelated valid work revision','target',f=>fs.writeFile(f.store.file,serialize({...JSON.parse(f.raw),quickText:'External edit'}))],
  ['missing work file','target',f=>fs.unlink(f.store.file)],
  ['new work with unmoved source','journal',async f=>fs.writeFile(f.store.file,JSON.parse(await read(f.journal)).after)]
]) {
  test('interrupted move preserves evidence for '+label,async t=>{
    const f=await fixture(t);
    interrupt(f,stage==='work' ? f.store.file : f[stage]);
    await alter(f);
    try { await expectReview(f); }
    finally { await trace(f,label); }
  });
}

test('a stopped return move needs the entire journaled identity before accepting the target',async t=>{
  const f=await fixture(t);
  await moveItem(f.store,from,owner,'Beta.md');
  const revision=await saveDocument(f.store,to,'Saved notes\nλ\n',digest(contents));
  const original=await endpoint(f.target);
  interrupt(f,f.source,to,from);
  const current=await endpoint(f.source);
  await absent(f.target);
  assert.equal(digest(current[3]),revision);
  assert.deepEqual(current.slice(0,2),original.slice(0,2));
  assert.equal(JSON.parse(await read(f.journal)).identity,original.slice(0,3).join('/'));
  await trace(f,'return interrupted before rename acknowledgement');
  if (current[2]!==original[2]) await expectReview(f);
  else {
    assert.equal((await (await f.reopen()).transaction()).tasks[0].location,from);
    await absent(f.journal);
  }
  await trace(f,'reopen interrupted return');
});

for (const stage of ['before rename','after rename','during rollback']) {
  test('identical bytes in a substituted object '+stage+' cannot satisfy a live move',async t=>{
    const f=await fixture(t);
    const rename=fs.rename;
    const file=stage==='before rename' ? f.source : f.target;
    let injected=false;
    const inject=async()=>{
      await substitute(file,contents);
      injected=true;
    };
    const hook=t.mock.method(fs,'rename',async(a,b)=>{
      if (stage==='during rollback' && b===f.store.file) {
        await inject();
        throw Error('Injected metadata failure');
      }
      await rename(a,b);
      if (stage==='before rename' && b===f.journal || stage==='after rename' && b===f.target) await inject();
    });
    await assert.rejects(moveItem(f.store,from,owner,'Beta.md'));
    hook.mock.restore();
    assert.ok(injected);
    await trace(f,'substitution '+stage);
    assert.equal(await read(file),contents);
    assert.equal(await read(file+'.held'),contents);
    await absent(file===f.source ? f.target : f.source);
    assert.equal(await read(f.store.file),f.raw);
    await expectReview(f);
  });
}

test('failed metadata replacement cannot roll back an externally edited destination',async t=>{
  const f=await fixture(t);
  const rename=fs.rename;
  const hook=t.mock.method(fs,'rename',async(a,b)=>{
    if (b!==f.store.file) return rename(a,b);
    await fs.writeFile(f.target,'Edited during commit');
    throw Error('Injected metadata failure');
  });
  await assert.rejects(moveItem(f.store,from,owner,'Beta.md'),/Injected metadata failure/);
  hook.mock.restore();
  await trace(f,'edit before rollback');
  await absent(f.source);
  assert.equal(await read(f.target),'Edited during commit');
  assert.equal(await read(f.store.file),f.raw);
  await expectReview(f);
});

for (const committed of [false,true]) {
  test('saved rename-back with '+(committed ? 'lost work acknowledgement' : 'failed work replacement'),async t=>{
    const f=await fixture(t);
    await moveItem(f.store,from,owner,'Beta.md');
    const edited=contents.replace('Field','Saved');
    const revision=await saveDocument(f.store,to,'Saved notes\nλ\n',digest(contents));
    assert.equal(revision,digest(edited));
    const raw=await read(f.store.file);
    const before=await endpoint(f.target);
    const rename=fs.rename;
    let injected=false;
    const hook=t.mock.method(fs,'rename',async(a,b)=>{
      if (b!==f.store.file) return rename(a,b);
      if (committed) await rename(a,b);
      injected=true;
      throw Error('Injected metadata failure');
    });
    try {
      const operation=moveItem(f.store,to,owner,'Alpha.md');
      if (committed) await operation;
      else await assert.rejects(operation,/Injected metadata failure/);
    } finally {
      hook.mock.restore();
      await trace(f,committed ? 'lost work acknowledgement' : 'failed work replacement');
    }
    assert.ok(injected);
    const kept=committed ? f.source : f.target;
    assert.equal(await read(kept),edited);
    assert.deepEqual((await endpoint(kept)).slice(0,2),before.slice(0,2));
    await absent(committed ? f.target : f.source);
    if (!committed) assert.equal(await read(f.store.file),raw);
    const state=await (await f.reopen()).transaction();
    assert.equal(state.tasks[0].location,committed ? from : to);
    assert.equal(state.revision,JSON.parse(raw).revision+Number(committed));
    assert.equal(state.activity.filter(a=>a.action==='renamed').length,1+Number(committed));
    await absent(f.journal);
  });
}

test('case-only rename follows actual directory lookup and does not overwrite a collision',async t=>{
  const f=await fixture(t);
  await f.library.create(owner,'Beta','note','Existing');
  await assert.rejects(moveItem(f.store,from,owner,'Beta.md'),/already/);
  assert.equal(await read(f.target),'Existing');
  const lower=path.join(f.root,owner,'alpha.md');
  const aliases=!!await endpoint(lower);
  if (aliases) await assert.rejects(moveItem(f.store,from,owner,'alpha.md'),/already/);
  else await moveItem(f.store,from,owner,'alpha.md');
  const file=aliases ? from : owner+'/alpha.md';
  await trace(f,aliases ? 'case alias refused' : 'distinct case rename');
  assert.deepEqual((await fs.readdir(path.dirname(f.source))).sort(),[path.basename(file),'Beta.md'].sort());
  assert.equal(await read(path.join(f.root,file)),contents);
  assert.equal((await (await f.reopen()).transaction()).tasks[0].location,file);
  await absent(f.journal);
});

test('moving an unreferenced folder finalizes even without any references to rewrite',async t=>{
  const f=await fixture(t);
  const folder=await f.library.create(owner,'Unfiled','folder');
  await f.library.create(folder,'Field','note',contents);
  await moveItem(f.store,folder,'Resources/Knowledge','Filed');
  await absent(f.journal);
  await absent(path.join(f.root,folder));
  assert.equal(await read(path.join(f.root,'Resources/Knowledge/Filed/Field.md')),contents);
  assert.equal((await (await f.reopen()).transaction()).tasks[0].location,from);
});

test('attached Resource file and folder moves preserve the Project doorway until trash',async t=>{
  const f=await fixture(t);
  const {store,library}=f;
  const folder=await library.create('Resources/Research','Shared','folder');
  const nested=await library.create(folder,'Archive','folder');
  await store.command('workspace','attach',{project:owner,folder});
  await store.command('workspace','visit',{path:nested,workspace:owner});
  const start=(await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),
    items:[{kind:'note',ref:from}]})).plan;
  const layout={active:0,workspace:owner,folder:nested,panes:[true,'live'].map(edit=>({
    file:from,tabs:[from],edit,views:{[from]:{workspace:owner,edit}}
  }))};
  await store.command('layout','remember',{layout});
  await store.command('layout','preset',{name:'Survey notes',layout});
  const layouts=state=>[state.lastLayout,state.presets[0].layout,state.workspaceLayouts[owner]];
  const check=async(state,file,directory)=>{
    assert.equal(state.tasks[0].owner,owner);
    assert.equal(state.tasks[0].location,file);
    assert.equal(state.plan.entries[0].id,start.entries[0].id);
    assert.equal(state.plan.entries[0].ref,file);
    assert.equal(state.lastFolder,directory);
    assert.equal(state.lastWorkspace,owner);
    for (const desk of layouts(state)) {
      assert.equal(desk.folder,directory);
      assert.equal(desk.workspace,owner);
      assert.deepEqual(desk.panes.map(p=>p.edit),[true,'live']);
      for (const pane of desk.panes) {
        assert.deepEqual(pane.tabs,[file]);
        assert.equal(pane.file,file);
        assert.deepEqual(pane.views,{[file]:{workspace:owner,edit:pane.edit}});
      }
    }
    assert.equal(await read(path.join(f.root,file)),contents);
    await absent(f.journal);
  };
  await check((await moveItem(store,from,nested,'Field.md')).state,nested+'/Field.md',nested);
  const moved='Resources/Knowledge/Samples', file=moved+'/Archive/Field.md';
  await moveItem(store,folder,'Resources/Knowledge','Samples');
  const reopened=await f.reopen(), state=await reopened.transaction();
  assert.deepEqual(state.sharedFolders[owner],[moved]);
  await check(state,file,moved+'/Archive');
  const {state:after,removed}=await moveItem(reopened,moved,null,null,true);
  assert.equal(path.dirname(removed),path.join(f.root,'Trash'));
  assert.equal(await read(path.join(removed,'Archive','Field.md')),contents);
  assert.deepEqual(after.sharedFolders[owner],[]);
  assert.equal(after.tasks[0].owner,owner);
  assert.equal(after.tasks[0].location,'');
  assert.equal(after.tasks[0].missingLocation,file);
  assert.ok(after.plan.entries[0].missing);
  for (const desk of layouts(after)) assert.deepEqual(desk.panes,[{file:'',tabs:[],edit:false}]);
  await absent(f.journal);
});

test('a saved return interrupted before work replacement can use the verified journal identity',async t=>{
  const f=await fixture(t);
  await moveItem(f.store,from,owner,'Beta.md');
  const revision=await saveDocument(f.store,to,'Saved notes\nλ\n',digest(contents));
  const raw=await read(f.store.file);
  interrupt(f,f.store.file,to,from,'before');
  await trace(f,'return interrupted before work replacement');
  const pending=JSON.parse(await read(f.journal));
  assert.equal(await read(f.store.file),raw);
  assert.equal(pending.before,digest(raw));
  assert.equal(pending.identity,(await endpoint(f.source)).slice(0,3).join('/'));
  const state=await (await f.reopen()).transaction();
  assert.equal(state.tasks[0].location,from);
  assert.equal(await read(f.store.file),pending.after);
  assert.equal(digest(await fs.readFile(f.source)),revision);
  await absent(f.target);
  await absent(f.journal);
  await trace(f,'reopen verified return');
});

test('a change during work repair cannot retire the pending journal',async t=>{
  for (const change of ['target replacement','work edit','journal edit']) {
    const f=await fixture(t);
    interrupt(f,f.target);
    const fresh=await f.reopen(), rename=fs.rename;
    let journal=await read(f.journal), work=JSON.parse(journal).after;
    const hook=t.mock.method(fs,'rename',async(a,b)=>{
      await rename(a,b);
      if (b!==f.store.file) return;
      if (change==='target replacement') await substitute(f.target,contents);
      if (change==='work edit') {
        const state=JSON.parse(work);
        state.revision++;
        work=serialize({...state,quickText:'External edit'});
        await fs.writeFile(b,work);
      }
      if (change==='journal edit') {
        const pending=JSON.parse(journal);
        journal=serialize({...pending,identity:pending.identity+'1'});
        await fs.writeFile(f.journal,journal);
      }
    });
    try { await assert.rejects(fresh.transaction(),/needs review/); }
    finally {
      hook.mock.restore();
      await trace(f,change+' during work repair');
    }
    assert.equal(fresh.latest,undefined);
    assert.equal(await read(f.store.file),work);
    assert.equal(await read(f.journal),journal);
    if (change==='target replacement') assert.equal(await read(f.target+'.held'),contents);
    assert.equal(await read(f.target),contents);
    await expectReview(f);
  }
});
