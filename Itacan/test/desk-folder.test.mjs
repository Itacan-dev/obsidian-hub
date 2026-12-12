import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {createItem,importFiles,moveItem} from '../main/files.cjs';

const project='Projects/Survey',resource='Resources/Research';
const files=[{name:'Field.txt',bytes:Buffer.from('Measurement')}];
async function setup(t){
  const root=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-desk-folder-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true,maxRetries:3}));
  const library=await openLibrary(root,true),work=new LibraryWork(library);
  await library.create('Projects','Survey','folder');
  const folder=await library.create(resource,'Attached','folder');
  const file=await library.create(folder,'First','note','Morning');
  await work.command('workspace','attach',{project,folder});
  const read=p=>fs.readFile(path.join(root,p),'utf8');
  const missing=p=>assert.rejects(read(p),{code:'ENOENT'});
  return {root,work,library,folder,file,read,missing};
}

for (const workspace of [project,resource]) test('Files root rules and independent internal move in '+workspace,async t=>{
  const {work,library,read,missing}=await setup(t);
  const context={workspace,authorize(){}};
  const here=await library.create(workspace,'Existing','note','A');
  const child=await createItem(work,workspace,'Notes','folder',undefined,undefined,{...context,file:here});
  await assert.rejects(createItem(work,workspace,'Blocked','note',undefined,undefined,context),/inside/);
  await assert.rejects(importFiles(work,workspace,files,context),/inside/);
  await missing(workspace+'/Blocked.md');await missing(workspace+'/Field.txt');
  const created=await createItem(work,child,'Allowed','note',undefined,undefined,context);
  await importFiles(work,child,files,context);
  assert.equal(await read(child+'/Field.txt'),'Measurement');
  await moveItem(work,created,workspace,'Transferred.md');
  assert.equal(await read(workspace+'/Transferred.md'),'');
  await missing('.itacan-pending.json');
  assert.equal(await read(here),'A');
});

test('queued Files create and import cannot follow a detached Project doorway',async t=>{
  const {work,folder,file,missing}=await setup(t);
  const context={workspace:project,file,authorize(){}};
  const detach=work.command('workspace','detach',{project,folder});
  const create=createItem(work,folder,'Pending','note',undefined,undefined,context);
  const drop=importFiles(work,folder,files,context);
  await Promise.all([detach,assert.rejects(create,/no longer available/),assert.rejects(drop,/no longer available/)]);
  await missing(folder+'/Pending.md');await missing(folder+'/Field.txt');
});

test('Files refuses a missing document, mismatched parent and missing logical owner',async t=>{
  const {work,folder,file,root,missing}=await setup(t);
  const context={workspace:project,file,authorize(){}};
  await assert.rejects(createItem(work,project,'Mismatch','folder',undefined,undefined,context),/active document/);
  await fs.rename(path.join(root,file),path.join(root,folder,'Moved.md'));
  await assert.rejects(createItem(work,folder,'New','note',undefined,undefined,context),{code:'ENOENT'});
  await fs.rename(path.join(root,project),path.join(root,'Projects','Other'));
  await assert.rejects(importFiles(work,folder,files,context),{code:'ENOENT'});
  await missing(folder+'/New.md');await missing(folder+'/Field.txt');
});

test('session check precedes creation and each copy, rolling back earlier copies on refusal',async t=>{
  const {work,folder,file,missing}=await setup(t);
  let current=false;
  const context={workspace:project,file,authorize(){
    if(!current) throw Error('Library changed.');
    current=false;
  }};
  await assert.rejects(createItem(work,folder,'Late','note',undefined,undefined,context),/changed/);
  current=true;
  await assert.rejects(importFiles(work,folder,[...files,...files],context),/changed/);
  await missing(folder+'/Late.md');await missing(folder+'/Field.txt');
});
