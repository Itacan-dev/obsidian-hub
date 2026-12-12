import path from 'node:path'
import fs from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const require=createRequire(path.resolve('package.json')), {openLibrary}=require('./main/library.cjs'),{LibraryWork}=require('./main/work.cjs'),{saveDocument}=require('./main/files.cjs'),{oathReview}=require('./contracts/oath-scope.cjs')
const out=path.dirname(fileURLToPath(import.meta.url)), dir=await fs.mkdtemp(path.join(out,'scope-'))
const start=Date.parse('2026-09-07T08:00:00Z'), minute=60000
let now=start
const lib=await openLibrary(dir,true), store=new LibraryWork(lib,false,{now:()=>now}), id=()=>crypto.randomUUID()
const owner=await lib.create('Projects','Laboratory','folder'), another=await lib.create('Projects','Other','folder')
const folder=await lib.create('Resources/Research','Source','folder')
await store.command('workspace','attach',{project:owner,folder})
const notes=[await lib.create(owner,'Alpha','note','A'),await lib.create(another,'Bravo','note','B'),await lib.create(folder,'Shared','note','S')]
const records=await Promise.all(notes.map(note=>lib.readNote(note)))
const plan=(await store.command('plan','start',{newId:id(),operationId:id(),note:'Morning',items:[{kind:'note',ref:notes[0]}]})).plan
const schedule=async (at,name,items=[])=>{
const ts=new Date(at).toISOString(), newId=id()
await store.command('plan','schedule',{operationId:id(),newId,assignedAt:ts,timeZone:'UTC',day:ts.slice(0,10),localTime:ts.slice(11,16),note:name,items})
return newId
}
const first=await schedule(start+minute,'First'),second=await schedule(start+minute*2,'Next',[{kind:'workspace',ref:another}])
const entries=plan.entries.map(e=>e.id)
const {oath}=await store.command('oath','start',{planId:plan.id,expectedRevision:plan.revision,entryIds:entries,review:oathReview(store.latest,plan,entries),minutes:1,nextStart:new Date(start+minute).toISOString(),operationId:id()})
let log=[]
const record=async(tag,allow)=>{
 const outcomes=[]
 for(let i=0;i<notes.length;i++) {
 const path=notes[i],previous=(await lib.readNote(path)).text
 try {records[i].revision=await saveDocument(store,path,tag,records[i].revision);assert.equal(allow[i],true);outcomes.push({path,allowed:true})}
 catch(err){assert.equal(allow[i],false);assert.match(err.message,/Oath/);assert.equal((await lib.readNote(path)).text,previous);outcomes.push({path,allowed:false,reason:err.message})}
 }
 const response={tag,owners:store.latest.oath?.owners??null,fulfilled:!!store.latest.oath?.fulfilledAt,outcomes}
 console.log(JSON.stringify(response));log.push(response)
}
await record('active',[true,false,true])
now=start+minute;await store.transaction()
const choice=(action,planId)=>store.command('oath',action,{id:oath.id,planId,expectedRevision:0,operationId:id()})
await choice('continue',first)
await record('fulfilled_continue',[true,false,true])
now=start+2*minute
await choice('update',second)
await record('fulfilled_update',[false,true,false])
await store.command('oath','end',{id:oath.id,operationId:id()})
await record('after_end',[true,true,true])
await fs.writeFile(path.join(out,'scope.json'),JSON.stringify(log,null,2))
