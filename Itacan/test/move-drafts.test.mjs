import {spawnSync} from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {openLibrary} from '../main/library.cjs';
import {DeviceDrafts} from '../main/drafts.cjs';
import {moveItem} from '../main/files.cjs';
import {LibraryWork} from '../main/work.cjs';
import {digest} from '../main/recovery.cjs';

const parent='Projects/Trial', alpha=parent+'/Alpha.md', fresh=parent+'/Fresh.md';
const draft={text:'newer edit',revision:digest('A'),format:{bom:false,newline:'\n'}};
async function setup(t) {
  const temp=await fs.mkdtemp(path.join(tmpdir(),'itacan-transfer-'));
  t.after(()=>fs.rm(temp,{recursive:true,force:true,maxRetries:3}));
  const root=await fs.mkdir(path.join(temp,'Library'),{recursive:true});
  const profile=path.join(temp,'profile');
  const library=await openLibrary(root,true);
  await library.create('Projects','Trial','folder');
  await library.create(parent,'Alpha','note','A');
  const device=new DeviceDrafts(profile);
  const work=new LibraryWork(library,false,{drafts:device});
  await work.command('task','save',{title:'Trial',owner:parent,location:alpha});
  await device.put(library,alpha,draft);
  async function reopen() {
    const lib=await openLibrary(root), drafts=new DeviceDrafts(profile);
    const state=await new LibraryWork(lib,false,{drafts}).transaction();
    return {lib,drafts,state};
  }
  return {library,work,device,reopen};
}

test('restart after main finished but before renderer relocation retains the latest draft at the usable key',async t=>{
  const {work,reopen}=await setup(t);
  await moveItem(work,alpha,parent,'Fresh.md');
  // Drop the reply. A new process has no renderer buffer or in-memory mapping.
  const {lib,drafts,state}=await reopen();
  const next=await drafts.get(lib,fresh);
  const saved=await lib.readNote(fresh);
  await lib.create(parent,'Alpha','note','unrelated');
  const previous=await drafts.get(lib,alpha);
  console.log(JSON.stringify({step:'restart before renderer relocation',task:state.tasks[0].location,
    disk:saved.text,newDraft:next?.text??null,oldNameReused:(await lib.readNote(alpha)).text,oldDraft:previous?.text??null}));
  assert.equal(state.tasks[0].location,fresh);
  assert.equal(next?.text,draft.text);
  assert.equal(next.revision,saved.revision);
  assert.equal(next.intendedRevision,digest(draft.text));
  assert.equal(previous,null);
});

test('a different recovery record at the unused name cannot be overwritten by a managed move',async t=>{
  const {library,work,device}=await setup(t);
  await device.put(library,fresh,{...draft,text:'prior recovery'});
  await assert.rejects(moveItem(work,alpha,parent,'Fresh.md'),/draft/i);
  assert.equal((await work.transaction()).tasks[0].location,alpha);
  assert.equal((await device.read(library,fresh)).text,'prior recovery');
  assert.equal((await device.read(library,alpha)).text,draft.text);
  assert.equal((await library.readNote(alpha)).text,'A');
});

test('a folder move carries unopened descendant recovery records and leaves unrelated drafts untouched',async t=>{
  const {library,work,device,reopen}=await setup(t);
  const sub=await library.create(parent,'Notes','folder');
  const note=await library.create(sub,'Field','note','A');
  await device.put(library,note,{...draft,text:'field draft'});
  await moveItem(work,sub,parent,'Archive');
  const {lib,drafts}=await reopen();
  assert.equal((await drafts.get(lib,parent+'/Archive/Field.md'))?.text,'field draft');
  assert.equal(await drafts.get(lib,note),null);
  assert.equal((await drafts.get(lib,alpha)).text,draft.text);
});

for (const stage of ['draft','note','metadata'])test('failure at '+stage+' preserves a recoverable draft with the retained original',async t=>{
  const {library,work,device,reopen}=await setup(t);
  const failAt={draft:device.file(library,fresh),note:path.join(library.root,fresh),metadata:work.file}[stage];
  const rename=fs.rename;
  const hook=t.mock.method(fs,'rename',async(a,b)=>{
    if (b===failAt) throw Error('Injected replacement failure');
    return rename(a,b);
  });
  await assert.rejects(moveItem(work,alpha,parent,'Fresh.md'));
  hook.mock.restore();
  const {lib,drafts,state}=await reopen();
  assert.equal(state.tasks[0].location,alpha);
  assert.equal((await drafts.get(lib,alpha)).text,draft.text);
  assert.equal(await drafts.get(lib,fresh),null);
  assert.equal((await lib.readNote(alpha)).text,'A');
});

for (const stage of ['protected','moved','persisted'])test('stopped writer after '+stage+' leaves one usable draft on restart',async t=>{
  const {library,work,device,reopen}=await setup(t);
  const target={protected:device.file(library,fresh),moved:path.join(library.root,fresh),persisted:work.file}[stage];
  const child=spawnSync(process.execPath,['-e',`
    const fs=require('node:fs/promises');
    const {openLibrary}=require('./main/library.cjs');
    const {LibraryWork}=require('./main/work.cjs');
    const {DeviceDrafts}=require('./main/drafts.cjs');
    const {moveItem}=require('./main/files.cjs');
    const [root,profile,stop,original,parent]=process.argv.slice(1);
    const rename=fs.rename;
    fs.rename=async(a,b)=>{
      await rename(a,b);
      if (b===stop) process.exit(71);
    };
    openLibrary(root).then(lib=>moveItem(new LibraryWork(lib,false,{drafts:new DeviceDrafts(profile)}),original,parent,'Fresh.md'));
  `,library.root,path.dirname(device.directory),target,alpha,parent],{encoding:'utf8',timeout:15000});
  assert.equal(child.status,71,child.stderr);
  const journal=path.join(library.root,'.itacan-pending.json');
  const pending=JSON.parse(await fs.readFile(journal,'utf8'));
  assert.ok(pending.transfer);
  assert.equal(JSON.stringify(pending).includes(draft.text),false);
  assert.equal((await device.read(library,alpha)).text,draft.text);
  assert.equal((await device.read(library,fresh)).transfer,pending.transfer);
  const [kept,retired]=stage==='protected' ? [alpha,fresh] : [fresh,alpha];
  for (let i=0;i<2;i++) {
    const {lib,drafts,state}=await reopen();
    assert.equal(state.tasks[0].location,kept);
    assert.equal((await lib.readNote(kept)).text,'A');
    assert.equal((await drafts.get(lib,kept)).text,draft.text);
    assert.equal(await drafts.get(lib,retired),null);
    await assert.rejects(fs.stat(journal),{code:'ENOENT'});
  }
  console.log(JSON.stringify({step:stage,beforeRestart:[alpha,fresh],afterTwoRestarts:kept,text:draft.text,journal:false}));
});

for (const fault of ['unlink','missing','different'])test('draft cleanup preserves evidence on '+fault,async t=>{
  const {library,work,device,reopen}=await setup(t);
  const unlink=fs.unlink, original=device.file(library,alpha), next=device.file(library,fresh);
  const hook=t.mock.method(fs,'unlink',async file=>{
    if (file===original) throw Error('Injected retirement failure');
    return unlink(file);
  });
  await assert.rejects(moveItem(work,alpha,parent,'Fresh.md'));
  hook.mock.restore();
  assert.equal((await device.read(library,fresh)).text,draft.text);
  if (fault==='missing') await unlink(next);
  if (fault==='different') await device.put(library,fresh,{...draft,text:'independent'});
  if (fault==='unlink') {
    const {lib,drafts,state}=await reopen();
    assert.equal(state.tasks[0].location,fresh);
    assert.equal((await drafts.get(lib,fresh)).text,draft.text);
    assert.equal(await drafts.get(lib,alpha),null);
  } else {
    await assert.rejects(reopen(),/draft/i);
    assert.equal((await device.read(library,alpha)).text,draft.text);
    assert.equal((await device.read(library,fresh))?.text,fault==='different'?'independent':undefined);
    assert.ok(await fs.stat(path.join(library.root,'.itacan-pending.json')));
  }
  console.log(JSON.stringify({step:'retirement failure',fault,
    original:(await device.read(library,alpha))?.text??null,fresh:(await device.read(library,fresh))?.text??null}));
});

test('a malformed unrelated draft cannot leak its contents or start a folder move',async t=>{
  const {library,work,device}=await setup(t);
  await library.create(parent,'Notes','folder');
  await fs.writeFile(path.join(device.directory,'1'.repeat(64)+'.json'),'private unrelated marker');
  await assert.rejects(moveItem(work,parent+'/Notes',parent,'Archive'),error=>{
    assert.match(error.message,/draft/i);
    assert.doesNotMatch(error.message,/private|marker/);
    return true;
  });
  await assert.rejects(fs.stat(path.join(library.root,'.itacan-pending.json')),{code:'ENOENT'});
  assert.equal((await work.transaction()).tasks[0].location,alpha);
});
