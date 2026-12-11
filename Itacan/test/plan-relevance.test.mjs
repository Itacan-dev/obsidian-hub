import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {openLibrary} from '../main/library.cjs';
import {explorerPlanRelevance} from '../main/plan-relevance.cjs';
import {workspacePlanTiers} from '../contracts/plan-relevance.cjs';

test('active Plan paths follow physical identities, attachment boundaries and unfinished tasks',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-plan-markers-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const library=await openLibrary(root,true);
  const project='Projects/Field',resource='Resources/Research',a=resource+'/Papers',b=resource+'/Old/Papers';
  const file=a+'/Station/Log.md',other=b+'/Station/Log.md',folder=project+'/Fieldwork';
  for(const dir of [a+'/Station',b+'/Station',folder])await fs.mkdir(path.join(root,dir),{recursive:true});
  for(const ref of [file,other])await fs.writeFile(path.join(root,ref),'# Log');
  const state={tasks:[{id:'one',owner:project,location:file},{id:'two',owner:project,location:folder}],
    sharedFolders:{[project]:[a,b]},scheduledPlans:[{entries:[{kind:'note',ref:other}]}],
    history:[{entries:[{kind:'workspace',ref:resource}]}]};
  const map=async owner=>new Map(await explorerPlanRelevance(state,library,owner));
  assert.equal((await map(project)).size,0);
  state.plan={entries:[{kind:'task',ref:'one'},{kind:'task',ref:'two'}]};
  for(const owner of [project,resource]){
    const levels=await map(owner);
    for(const marked of [owner,a,a+'/Station',file])assert.equal(levels.get(marked),'indirect');
    assert.ok(!levels.has(b) && !levels.has(other));
  }
  assert.equal((await map(project)).get(folder),'indirect');
  assert.deepEqual([...workspacePlanTiers(state)],[[project,1]]);
  state.plan.entries.push({kind:'note',ref:file},{kind:'workspace',ref:resource});
  assert.equal((await map(project)).get(file),'direct');
  assert.equal((await map(resource)).get(resource),'direct');
  assert.ok(!(await map(project)).has(resource));
  assert.equal(workspacePlanTiers(state).get(resource),0);
  state.plan.entries[2].missing=true;
  assert.equal((await map(project)).get(file),'indirect');
  state.tasks[0].done=true;
  assert.ok(!(await map(project)).has(a));
  state.tasks[0].done=false;
  state.sharedFolders[project]=[b];
  assert.ok(!(await map(resource)).has(file),'An invalid task attachment cannot keep its old location relevant');
  state.tasks[0].owner=resource;
  assert.ok(!(await map(project)).has(file));assert.equal((await map(resource)).get(file),'indirect');
  await fs.unlink(path.join(root,file));
  assert.ok(!(await map(resource)).has(a),'A disconnected physical target contributes no ancestor dot');
  state.plan.entries=[{kind:'workspace',ref:resource}];
  assert.deepEqual([...await map(resource)],[[resource,'direct']]);
  state.oath={model:'plan-time',status:'active',owners:[project],files:[]};
  assert.equal((await map(resource)).size,0);
});

test('a mounted explorer probes distinct relevant sources once without walking unrelated folders',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-plan-paths-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const library=await openLibrary(root,true),owner='Projects/South',other='Projects/North';
  const file=owner+'/Shelf/Study.md',outside=other+'/Private.md';
  await fs.mkdir(path.join(root,owner,'Shelf'),{recursive:true});await fs.writeFile(path.join(root,file),'# Study');
  const checked=[];
  const scoped={
    resolve(ref){checked.push(ref);return library.resolve(ref);},
    relativePath:resolved=>library.relativePath(resolved)
  };
  const state={tasks:[{id:'one',owner,location:file}],plan:{entries:[
    {kind:'workspace',ref:owner},{kind:'note',ref:file},{kind:'task',ref:'one'},{kind:'note',ref:outside}
  ]}};
  const levels=new Map(await explorerPlanRelevance(state,scoped,owner));
  assert.deepEqual(checked,[owner,file]);assert.equal(levels.get(file),'direct');
  assert.equal(levels.get(owner+'/Shelf'),'indirect');assert.equal(levels.get(owner),'direct');
  assert.ok(!levels.has(other) && !levels.has(outside));
});
