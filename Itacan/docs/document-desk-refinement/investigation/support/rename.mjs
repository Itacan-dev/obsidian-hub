import path from 'node:path'
import fs from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
const require=createRequire(path.resolve('package.json')), {openLibrary}=require('./main/library.cjs'),{LibraryWork}=require('./main/work.cjs'),{saveDocument,moveItem}=require('./main/files.cjs'),{identity}=require('./main/recovery.cjs')
const out=path.dirname(fileURLToPath(import.meta.url)), rows=[]
for(let n=1;n<=3;n++)for(const [edit,name] of [[false,'Alpha.md'],[true,'Alpha.md'],[true,'Fresh.md']]) {
 const dir=await fs.mkdtemp(path.join(out,'rename-'))
 const lib=await openLibrary(dir,true),store=new LibraryWork(lib)
 const owner=await lib.create('Projects','Laboratory','folder'), note=await lib.create(owner,'Alpha','note','A')
 const moved=owner+'/Renamed.md',target=owner+'/'+name
 const original=await identity(lib,note)
 const row={n,edit,name,original}
 await moveItem(store,note,owner,'Renamed.md',false)
 if(edit){await delay(60);await saveDocument(store,moved,'data after save',(await lib.readNote(moved)).revision)}
 row.beforeReturn=await identity(lib,moved)
 try {await moveItem(store,moved,owner,name,false);row.result='success'} catch(err){row.result=err.message}
 row.afterReturn=await identity(lib,target)
 row.source=await identity(lib,moved)
 row.disk=(await lib.readNote(target)).text
 const journal=await fs.readFile(path.join(dir,'.itacan-pending.json'),'utf8').then(JSON.parse,()=>null)
 row.journal=journal?.identity??null
 row.matchesRequestedWork=journal?journal.after===(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8')):null
 try {await new LibraryWork(await openLibrary(dir)).transaction();row.reopen='success'}catch(err){row.reopen=err.message}
 console.log(JSON.stringify(row));rows.push(row)
}
await fs.writeFile(path.join(out,'rename.json'),JSON.stringify(rows,null,2))
