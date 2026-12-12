// From Itacan. These are real moves and writes. No filesystem calls are replaced.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {moveItem,saveDocument} from '../main/files.cjs';
import {identity,digest} from '../main/recovery.cjs';

const rows=[];
async function attempt(operation) {
  try { await operation(); return 'ok'; }
  catch(error) { return error.message; }
}
async function trial(n,edit,name,wait=0) {
  const root=await mkdtemp(path.join(tmpdir(),'itacan-rename-trial-'));
  try {
    const lib=await openLibrary(root,true), store=new LibraryWork(lib);
    const owner=await lib.create('Projects','Laboratory','folder');
    const original=await lib.create(owner,'Alpha','note','A');
    const source=owner+'/Renamed.md', target=owner+'/'+name;
    await store.command('task','save',{title:'Compare',owner,location:original});
    async function record(file) {
      const {revision,text}=await lib.readNote(file);
      assert.equal(revision,digest(text));
      return {id:await identity(lib,file),text,revision};
    }
    const start=await record(original);
    await moveItem(store,original,owner,'Renamed.md',false);
    const first=await record(source);
    assert.equal(first.revision,start.revision);
    assert.equal((await store.transaction()).tasks[0].location,source);
    if(edit) {
      await delay(60);
      await saveDocument(store,source,'data after save',first.revision);
    }
    const before=await record(source);
    if(wait) await delay(wait);
    const result=await attempt(()=>moveItem(store,source,owner,name,false));
    const after=await record(target);
    const sourceAfter=await identity(lib,source);
    const journal=await readFile(path.join(root,'.itacan-pending.json'),'utf8').then(JSON.parse,error=>{
      if(error.code==='ENOENT') return null;
      throw error;
    });
    const raw=await readFile(store.file,'utf8'), state=JSON.parse(raw);
    assert.equal(after.text,edit?'data after save':'A');
    assert.equal(after.revision,before.revision);
    assert.equal(sourceAfter,null);
    assert.equal(state.tasks[0].location,target);
    const transaction=await attempt(()=>store.transaction());
    const reopen=await attempt(async()=>{
      const next=new LibraryWork(await openLibrary(root));
      assert.equal((await next.transaction()).tasks[0].location,target);
      await next.command('task','save',{title:'Reopened',owner,location:target});
    });
    const row={n,edit,wait,original,source,target,start,first,before,after,sourceAfter,
      task:state.tasks[0].location,workRevision:state.revision,journal:journal && {
        source:journal.source,target:journal.target,identity:journal.identity,workMatches:journal.after===raw
      },result,transaction,reopen};
    rows.push(row);
    console.log(JSON.stringify({n,edit,name,wait,id:before.id,moved:after.id,result,reopen}));
  } finally {
    await rm(root,{recursive:true,force:true,maxRetries:3});
  }
}
for(let n=1;n<=3;n++) {
  await trial(n,false,'Alpha.md');
  await trial(n,true,'Alpha.md');
  await trial(n,true,'Fresh.md');
}
await trial(4,true,'Alpha.md',1500);
if(process.argv.includes('--long')) await trial(5,true,'Alpha.md',18000);
const output=process.argv.find(arg=>arg.endsWith('.json'));
if(output)await writeFile(output,JSON.stringify(rows,null,2)+'\n',{flag:'wx'});
for(const row of rows) {
  assert.equal(row.result,'ok',row.target+' after '+row.wait+' ms, saved='+row.edit);
  assert.equal(row.journal,null);
  assert.equal(row.transaction,'ok');
  assert.equal(row.reopen,'ok');
}
