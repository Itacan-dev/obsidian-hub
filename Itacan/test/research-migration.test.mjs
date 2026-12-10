import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {openLibrary} from '../main/library.cjs';
import {DeviceDrafts} from '../main/drafts.cjs';
import {identity} from '../main/recovery.cjs';
import {statisticsNotes} from '../main/progress.cjs';
import {oathAllows,historicalOathOwners} from '../contracts/oath-scope.cjs';
import {legacyFixture,reopen,pledge,atResearch,former,research,project,papers,note,now} from './research-fixture.mjs';

async function fixture(t) {
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-research-'));
  t.after(()=>fs.rm(tmp,{recursive:true,force:true}));
  const root=await fs.realpath(tmp);
  return {root,...await legacyFixture(root)};
}
const absent=file=>assert.rejects(fs.lstat(file),{code:'ENOENT'});

test('one Resource move preserves identity, document bytes, authored text and captured evidence',async t=>{
  const {root,library:old,state:before}=await fixture(t);
  const id=await identity(old,former);
  const files=await fs.readdir(path.join(root,papers));
  const contents=await Promise.all(files.map(name=>fs.readFile(path.join(root,papers,name))));
  const guide=await fs.readFile(path.join(root,project,'Guide.md'));
  const {library,work,state}=await reopen(root);
  assert.equal(await identity(library,research),id);
  await absent(path.join(root,former));
  assert.deepEqual((await library.home()).resources.map(r=>r.path),['Resources/Knowledge',research,'Resources/Explorations','Resources/Inspiration']);
  assert.deepEqual(await Promise.all(files.map(name=>fs.readFile(path.join(root,atResearch(papers),name)))),contents);
  assert.deepEqual(await fs.readFile(path.join(root,project,'Guide.md')),guide);
  assert.equal(await library.researchLinkPath(note),atResearch(note));
  assert.equal(await library.researchLinkPath('Resources/Literature review/a.md'),'Resources/Literature review/a.md');
  assert.equal(state.revision,before.revision+1);
  assert.equal(state.researchFolderMigrated,true);
  assert.deepEqual(state.tasks,before.tasks.map(task=>({...task,owner:task.owner===project?project:research,location:atResearch(note)})));
  assert.deepEqual(state.projectCategories,before.projectCategories.map(c=>({...c,folders:[atResearch(papers)]})));
  assert.deepEqual(state.projectCategoriesByPath,before.projectCategoriesByPath);
  assert.deepEqual(state.sharedFolders,{[project]:[atResearch(papers)]});
  assert.equal(state.lastFolder,atResearch(papers));assert.equal(state.lastWorkspace,research);
  assert.deepEqual(state.explorers[research],{...before.explorers[former],folder:atResearch(papers),order:[atResearch(papers)],expanded:[atResearch(papers)]});
  assert.ok(!state.explorers[former] && !state.workspaceLayouts[former]);
  const original=before.lastLayout, file=atResearch(note);
  const expected={...original,workspace:research,folder:atResearch(papers),expanded:[atResearch(papers)],
    explorer:{folder:atResearch(papers),expanded:[atResearch(papers)],order:[atResearch(papers)]},
    panes:[original.panes[0],{...original.panes[1],file,tabs:[file],views:{[file]:{...original.panes[1].views[note],workspace:research}}}]};
  assert.deepEqual(state.lastLayout,expected); assert.deepEqual(state.workspaceLayouts[research],expected);
  assert.deepEqual(state.presets,[{name:'Literature seminar',layout:expected}]);
  assert.equal(state.settings.covers.Morning.path,atResearch(papers)+'/River.jpg');
  assert.deepEqual(state.playlist,before.playlist.map(atResearch));
  assert.deepEqual(state.activity[0],{...before.activity[0],owner:research,path:file,recordedPath:note});
  assert.deepEqual(state.reports,[{...before.reports[0],owner:research},before.reports[1]]);
  for (const [live,prior] of [[state.plan,before.plan],[state.scheduledPlans[0],before.scheduledPlans[0]]]) {
    assert.deepEqual(live,{...prior,revision:prior.revision+1,entries:prior.entries.map(e=>e.kind==='task'?e:
      {...e,ref:atResearch(e.ref),label:e.kind==='workspace'?'Research':e.label})});
  }
  assert.deepEqual(state.history,before.history.map(h=>({...h,entries:h.entries.map(e=>e.kind==='task'?e:{...e,ref:atResearch(e.ref)})})));
  assert.deepEqual(state.oathHistory,[{...before.oathHistory[0],workspaceRoutes:[research]}]);
  assert.deepEqual(historicalOathOwners(state.oathHistory[0]),[research]);
  assert.deepEqual(state.lifecycleReceipts,before.lifecycleReceipts);
  assert.equal(state.quickText,before.quickText);
  const committed=await fs.readFile(work.file);
  for(let n=0;n<2;n++) {
    assert.equal((await reopen(root)).state.revision,state.revision);
    assert.deepEqual(await fs.readFile(work.file),committed);
    await absent(path.join(root,'.itacan-pending.json'));
  }
});

test('dual physical directories retain two identities, independent records and same-name files',async t=>{
  const {root,library,work}=await fixture(t);
  await fs.mkdir(path.join(root,research));
  await library.create(research,'Papers','folder');
  await library.create(atResearch(papers),'Sampling protocol.md','note','Second physical document');
  await work.command('task','save',{owner:research,location:atResearch(note),title:'Read the second source'});
  const original=await fs.readFile(work.file);
  const ids=await Promise.all([former,research].map(p=>identity(library,p)));
  const {library:opened,state}=await reopen(root);
  const home=await opened.home();
  assert.deepEqual(home.resources.find(e=>e.name==='Research').path,research);
  assert.deepEqual(home.extraResources.map(e=>[e.name,e.path]),[['Literature',former]]);
  assert.match(home.resourceNotice,/separate folders/);
  assert.equal(await opened.researchLinkPath(note),note);
  assert.deepEqual(await Promise.all([former,research].map(p=>identity(opened,p))),ids);
  assert.notEqual(ids[0],ids[1]);
  assert.equal((await opened.readNote(atResearch(note))).text,'Second physical document');
  assert.match((await opened.readNote(note)).text,/three stations/);
  const notes=await statisticsNotes(opened);
  assert.deepEqual(notes.filter(n=>n.path.endsWith('/Sampling protocol.md')).map(n=>n.owner).sort(),[former,research]);
  assert.equal(state.tasks.find(t=>t.title==='Read the second source').owner,research);
  assert.equal(state.tasks.find(t=>t.title==='Compare field observations').owner,former);
  assert.deepEqual(state,JSON.parse(original));
  assert.deepEqual(await fs.readFile(work.file),original);
  await absent(path.join(root,'.itacan-pending.json'));
});

test('a Plan boundary elapsed before reopening captures its original route and activates the scheduled identity',async t=>{
  const {root,state:before}=await fixture(t);
  const {state}=await reopen(root,undefined,Date.parse('2026-12-06T11:01:00Z'));
  const archived=state.history.find(p=>p.id===before.plan.id);
  const workspace=archived.entries.find(e=>e.kind==='workspace');
  assert.equal(workspace.route,former);
  assert.equal(workspace.label,'Literature');
  assert.equal(workspace.ref,research);
  assert.equal(state.plan.id,before.scheduledPlans[0].id);
  assert.equal(state.plan.assignedAt,before.scheduledPlans[0].assignedAt);
  assert.equal(state.plan.entries.find(e=>e.kind==='workspace').label,'Research');
});

test('an outstanding and a fulfilled-but-continuing Oath keep their exact access until exit and reopen',async t=>{
  const {root,work}=await fixture(t);
  const {oath}=await pledge(work);
  for (const time of [now,now+300000]) {
    const {state,library,work:current}=await reopen(root,undefined,time);
    assert.deepEqual(state.oath.pledgedEntries,oath.pledgedEntries);
    assert.deepEqual(state.oath.focusEntries,oath.focusEntries);
    assert.match((await library.home()).resourceNotice,/outstanding Oath/);
    assert.equal(oathAllows(state,note),true); assert.equal(oathAllows(state,atResearch(note)),false);
    assert.equal(oathAllows(state,project),false);
    await absent(path.join(root,research));
    await assert.rejects(current.command('plan','finish',{operationId:randomUUID(),planId:state.plan.id,expectedRevision:state.plan.revision}),/Oath/);
    if (time>now) await current.command('oath','end',{operationId:randomUUID(),id:oath.id});
  }
  const {state}=await reopen(root,undefined,now+300000);
  assert.deepEqual(historicalOathOwners(state.oathHistory[0]),[research]);
  assert.deepEqual(state.oathHistory[0].pledgedEntries,oath.pledgedEntries);
  assert.equal(state.oathHistory[0].status,'fulfilled');
});

test('recovery drafts defer the rename and another device recovers its draft at the migrated document',async t=>{
  const {root,library}=await fixture(t);
  const profile=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-research-drafts-'));
  t.after(()=>fs.rm(profile,{recursive:true,force:true}));
  const local=new DeviceDrafts(profile), other=new DeviceDrafts(path.join(profile,'other'));
  const draft={text:'Uncommitted bibliography',revision:(await library.readNote(note)).revision};
  await local.put(library,note,draft); await other.put(library,note,draft);
  const pending=await reopen(root,local);
  assert.match((await pending.library.home()).resourceNotice,/recovery drafts/);
  assert.equal((await local.get(pending.library,note)).text,draft.text);
  await absent(path.join(root,research));
  await local.put(library,note,null);
  const {library:migrated}=await reopen(root,local);
  const file=atResearch(note);
  await other.put(migrated,file,{...draft,text:'Independent destination draft'});
  await assert.rejects(other.get(migrated,file),/different recovery drafts/);
  assert.equal((await other.read(migrated,note)).text,draft.text);
  assert.equal((await other.read(migrated,file)).text,'Independent destination draft');
  await other.put(migrated,file,null);
  const recovered=await other.get(migrated,file);
  assert.deepEqual(recovered,{...draft,path:file,root:migrated.root});
  assert.equal(await other.get(migrated,note),null);
  assert.deepEqual(await other.get(migrated,file),recovered);
  await fs.mkdir(path.join(root,former));
  assert.equal(await migrated.researchLinkPath(note),note);
  await other.put(migrated,note,{...draft,text:'Different folder'});
  assert.deepEqual(await other.get(migrated,file),recovered);
});

test('a saved destination layout defers the rename without coalescing either workspace',async t=>{
  const {root,work}=await fixture(t);
  await work.transaction(s=>{s.workspaceLayouts[research]={active:0,panes:[{tabs:[atResearch(note)],file:atResearch(note)}]};});
  const original=await fs.readFile(work.file);
  const {library}=await reopen(root);
  assert.match((await library.home()).resourceNotice,/Saved records already refer/);
  assert.deepEqual(await fs.readFile(work.file),original);
  await absent(path.join(root,research));
});

test('a marker-only legacy library can migrate its files with no pre-existing work record',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-marker-only-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const library=await openLibrary(root,true);
  await fs.rename(path.join(root,research),path.join(root,former));
  await library.create(former,'Literature review','note','User bibliography');
  await absent(path.join(root,'itacan-work.json'));
  const first=await reopen(root);
  assert.equal(first.state.revision,1);
  assert.equal((await first.library.readNote(research+'/Literature review.md')).text,'User bibliography');
  assert.equal((await reopen(root)).state.revision,1);
});

test('a version one scheduled Oath retains its owner and the exact pre-upgrade evidence survives migration',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-research-v1-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  await openLibrary(root,true);
  await fs.rename(path.join(root,research),path.join(root,former));
  const marker=JSON.stringify({format:'itacan-library',version:1});
  const oath={id:'legacy-oath',owner:former,day:'2026-12-07',startsAt:'2026-12-07T10:00:00Z',timeZone:'UTC',
    status:'scheduled',condition:'manual',rests:[],selected:[],taskIds:[]};
  const raw=JSON.stringify({version:1,tasks:[],inbox:[],history:[],presets:[],plan:null,oath});
  await fs.writeFile(path.join(root,'itacan-library.json'),marker);
  await fs.writeFile(path.join(root,'itacan-work.json'),raw);
  const first=await reopen(root);
  assert.deepEqual(first.state.oath,oath);
  assert.equal(await fs.readFile(first.work.file,'utf8'),raw);
  await absent(path.join(root,research));
  await first.work.command('oath','cancel',{id:oath.id});
  const {state}=await reopen(root);
  assert.equal(state.oathHistory[0].owner,research);
  assert.equal(state.oathHistory[0].originalOwner,former);
  assert.equal(state.oathHistory[0].status,'cancelled');
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(root,'.itacan-recovery','before-format-2.json'),'utf8')),{marker,work:raw});
});

test('a refused folder rename leaves original records and files available for a clean retry',async t=>{
  const {root,work}=await fixture(t);
  const original=await fs.readFile(work.file);
  const rename=fs.rename;
  const fault=t.mock.method(fs,'rename',async(a,b)=>{
    if(b===path.join(root,research)) throw Error('Fixture rename refused');
    return rename(a,b);
  });
  await assert.rejects(reopen(root),/rename refused/);
  assert.deepEqual(await fs.readFile(work.file),original);
  assert.ok((await fs.lstat(path.join(root,former))).isDirectory());
  fault.mock.restore();
  const retried=await reopen(root);
  assert.equal(retried.state.revision,JSON.parse(original).revision+1);
  await absent(path.join(root,'.itacan-pending.json'));
});

test('a process terminated after the physical rename rolls forward exactly once and preserves divergent metadata',async t=>{
  const {root,work}=await fixture(t);
  const raw=await fs.readFile(work.file,'utf8');
  const child=spawnSync(process.execPath,['-e',`
    const fs=require('node:fs/promises'),p=require('node:path');
    const {openLibrary}=require('./main/library.cjs'),{LibraryWork}=require('./main/work.cjs');
    const root=process.argv[1],rename=fs.rename;
    fs.rename=async(a,b)=>{await rename(a,b);if(b===p.join(root,'Resources','Research'))process.exit(41);};
    openLibrary(root).then(lib=>new LibraryWork(lib,false,{now:()=>Number(process.argv[2])}).transaction()).catch(e=>{console.error(e);process.exitCode=1;});
  `,root,String(now)],{cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:15000});
  assert.equal(child.status,41,child.stderr || String(child.error));
  const journal=path.join(root,'.itacan-pending.json');
  const prepared=await fs.readFile(journal,'utf8');
  assert.equal(await fs.readFile(work.file,'utf8'),raw);
  await absent(path.join(root,former));
  // An external writer recreates the old folder. Recovery must keep both objects and stop.
  await fs.mkdir(path.join(root,former));
  await assert.rejects(reopen(root),/needs review/);
  const overview=await (await openLibrary(root)).home();
  assert.equal(overview.extraResources[0].path,former);
  assert.ok(overview.resources.some(r=>r.path===research));
  assert.equal(await fs.readFile(journal,'utf8'),prepared);
  await fs.rmdir(path.join(root,former)); // Undo only the fixture's external addition.
  const displaced=path.join(root,'displaced-by-fixture');
  await fs.rename(path.join(root,research),displaced);
  await assert.rejects(reopen(root),/needs review/);
  await absent(path.join(root,research));
  assert.equal(await fs.readFile(journal,'utf8'),prepared);
  await fs.rename(displaced,path.join(root,research));
  const divergent=raw+'\n';
  await fs.writeFile(work.file,divergent);
  await assert.rejects(reopen(root),/needs review/);
  assert.equal(await fs.readFile(work.file,'utf8'),divergent);
  assert.equal(await fs.readFile(journal,'utf8'),prepared);
  await fs.writeFile(work.file,raw);
  assert.deepEqual((await reopen(root)).state,JSON.parse(JSON.parse(prepared).after));
  await absent(journal);
  const committed=await fs.readFile(work.file);
  await reopen(root);
  assert.deepEqual(await fs.readFile(work.file),committed);
});
