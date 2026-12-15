import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import storage from '../main/library.cjs';
import work from '../main/work.cjs';
import files from '../main/files.cjs';
import {captureResponse} from '../main/capture-attachment.cjs';
import {taskInWorkspace} from '../contracts/workspace.cjs';
import {oathReview} from '../contracts/oath-scope.cjs';
import {panelTaskGroups,taskDates,taskPriorities,taskRoute} from '../renderer/tasks/task-presentation.js';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'itacan-work-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const library = await storage.openLibrary(root, true);
  return { root, library, store: new work.LibraryWork(library) };
}

test('valid older Plans and layouts open, damaged nested records remain byte-for-byte intact', async t => {
  const {store,library} = await fixture(t);
  const entry = {id:'entry',kind:'workspace',ref:'Resources/Research',label:'Research'};
  const plan = {id:'plan',day:new Date().toLocaleDateString('sv-SE'),note:'Morning',entries:[entry]};
  const layout = {active:0,panes:[{file:'',tabs:[],edit:false}]};
  const old = {version:1,tasks:[],inbox:[],lastLayout:layout,plan,history:[{...plan,id:'older',finished:new Date().toISOString()}]};
  const write = state => fs.writeFile(store.file,JSON.stringify(state));
  await write(old);
  assert.deepEqual((await store.transaction()).history,old.history);
  assert.equal(await fs.readFile(store.file,'utf8'),JSON.stringify(old));
  for (const [field,value,expected] of [
    ['lastLayout',{active:0,panes:[{file:'Notes.md',tabs:'Notes.md'}]},/layout/],
    ['workspaceLayouts',{'Projects/Survey':{active:1,panes:layout.panes}},/workspaceLayouts/],
    ['history',[{...old.history[0],entries:[null]}],/history/],
    ['plan',{...plan,note:[]},/Plan/], ['plan',{...plan,day:'2025-02-30'},/Plan/],
    ['oath',{id:'damaged',status:'active',rests:[]},/Oath/],
    ['revision',-1,/revision/], ['revision','9',/revision/], ['revision',2**53,/revision/]
  ]) {
    const damaged = {...old,[field]:value};
    await write(damaged);
    await assert.rejects(new work.LibraryWork(library).transaction(),expected);
    await assert.rejects(store.command('inbox','add',{text:'Later'}),expected);
    assert.equal(await fs.readFile(store.file,'utf8'),JSON.stringify(damaged));
  }
  await write({...old,revision:Number.MAX_SAFE_INTEGER});
  assert.equal((await store.transaction()).revision,Number.MAX_SAFE_INTEGER);
  let called=false;
  await assert.rejects(store.transaction(()=>{called=true;}),/revision exhausted/);
  assert.equal(called,false);
});

test('detached tasks retain their original workspace and document through another move', async t => {
  const {store,library}=await fixture(t);
  const owner=await library.create('Projects','Survey','folder');
  const note=await library.create(owner,'Field notes','note');
  await store.command('task','save',{owner,location:note,title:'Review'});
  const other=await library.create('Resources/Knowledge','Other','note');
  await files.moveItem(store,owner,null,null,true);
  await files.moveItem(store,other,'Resources/Knowledge','Renamed.md');
  const [task]=(await new work.LibraryWork(library).transaction()).tasks;
  assert.equal(task.owner,'');
  assert.equal(task.location,'');
  assert.equal(task.missingOwner,owner);
  assert.equal(task.missingLocation,note);
});

test('a stale task draft cannot overwrite a step change, relink or delete the revised task', async t => {
  const {store}=await fixture(t);
  const owner='Resources/Research';
  const [original]=(await store.command('task','save',{owner,title:'Index measurements',steps:[{text:'Read gauge'}]})).tasks;
  await store.command('task','step',{id:original.id,stepId:original.steps[0].id,done:true});
  const saved=await fs.readFile(store.file,'utf8');
  for(const [operation,data] of [['save',{...original,title:'Old draft'}],['attach',{owner}],['delete',{}]]) {
    await assert.rejects(store.command('task',operation,{...data,id:original.id,expected:original}),/This task changed/);
    assert.equal(await fs.readFile(store.file,'utf8'),saved);
  }
});

test('reordering duplicate legacy steps and replacing one does not transfer its identity or completed work', async t => {
  const {store}=await fixture(t);
  const state=await store.command('task','save',{owner:'Resources/Research',title:'Repeat transect'});
  const task=state.tasks[0];
  task.steps=[{text:'Mark height',done:true},{text:'Mark height',done:false}];
  await fs.writeFile(store.file,JSON.stringify(state));
  const reordered=(await store.command('task','save',{...task,expected:task,
    steps:[{...task.steps[1],originalIndex:1},{...task.steps[0],originalIndex:0}]})).tasks[0];
  assert.deepEqual(reordered.steps.map(s=>s.done),[false,true]);
  assert.equal(new Set(reordered.steps.map(s=>s.id)).size,2);
  assert.deepEqual((await store.transaction()).activity,state.activity);
  const [keep,remove]=reordered.steps;
  const saved=await store.command('task','save',{...reordered,expected:reordered,steps:[keep,{text:remove.text,done:true}]});
  const replacement=saved.tasks[0].steps[1];
  assert.equal(saved.tasks[0].steps[0].id,keep.id);
  assert.ok(replacement.id && replacement.id!==remove.id && replacement.id!==keep.id);
  assert.deepEqual(saved.activity.filter(e=>e.action==='step').map(e=>[e.stepId,e.step]),[[replacement.id,remove.text]]);
});

test('a captured Project task retains its owner through changes inside its attached Resource', async t => {
  const {store,library}=await fixture(t);
  const owner=await library.create('Projects','Survey','folder');
  const other=await library.create('Projects','Other','folder');
  const resource='Resources/Research';
  const folder=await library.create(resource,'Shared papers','folder');
  const note=await library.create(folder,'Methods','note');
  for (const project of [owner,other]) await store.command('workspace','attach',{project,folder});
  const [capture]=(await store.command('inbox','add',{text:'Check methods'})).inbox;
  let state=await store.command('task','save',{title:capture.text,captureId:capture.id,owner,location:note});
  const [task]=state.tasks;
  assert.equal(state.inbox.length,0);
  assert.ok(taskInWorkspace(state,owner,task));
  assert.equal(taskInWorkspace(state,other,task),false);
  assert.equal(taskInWorkspace(state,resource,task),false);
  let plan=(await store.command('plan','start',{newId:crypto.randomUUID(),items:[{kind:'task',ref:task.id}],
    operationId:crypto.randomUUID()})).plan;
  const take=ids=>store.command('oath','start',{planId:plan.id,expectedRevision:plan.revision,entryIds:ids,review:oathReview(store.latest,plan,ids),
    minutes:25,nextStart:null,operationId:crypto.randomUUID()});
  await assert.rejects(take(['missing-entry']),/Selected items changed/);
  const first=(await take([plan.entries[0].id])).oath;
  const moved=await files.moveItem(store,note,folder,'Methodology.md');
  const renamed=folder+'/Methodology.md';
  assert.equal(moved.state.tasks[0].owner,owner);
  assert.equal(moved.state.tasks[0].location,renamed);
  await assert.rejects(files.moveItem(store,renamed,other,'Revised.md'),/Oath/);
  await store.command('task','complete',{id:task.id,done:true});
  assert.equal((await store.transaction()).oath.id,first.id);
  assert.equal((await store.command('oath','break',{id:first.id,operationId:crypto.randomUUID()})).oathHistory[0].owner,owner);
  const bulk=(await store.command('inbox','add',{text:'Second review'})).inbox;
  state=await store.command('task','captures',{ids:bulk.map(i=>i.id),path:renamed,owner});
  assert.equal(state.tasks[1].owner,owner);
  state=await store.command('task','save',{title:'Resource review',owner:resource,location:renamed});
  const physical=state.tasks[2];
  assert.ok(taskInWorkspace(state,other,physical));
  await store.command('task','complete',{id:task.id,done:false});
  plan=(await store.transaction()).plan;
  plan=(await store.command('plan','add',{kind:'task',ref:physical.id,planId:plan.id,expectedRevision:plan.revision,operationId:crypto.randomUUID()})).plan;
  const second=(await take(plan.entries.map(e=>e.id))).oath;
  await assert.rejects(store.command('workspace','detach',{project:owner,folder}),/Oath/);
  await store.command('task','complete',{id:physical.id,done:true});
  await store.command('oath','break',{id:second.id,operationId:crypto.randomUUID()});
  state=await store.command('workspace','detach',{project:owner,folder});
  assert.equal(state.tasks[0].missingLocation,renamed);
  assert.equal(state.tasks[0].owner,owner);
  assert.equal(state.tasks[2].location,renamed);
  await store.command('workspace','attach',{project:owner,folder});
  await store.command('task','attach',{id:task.id,owner,location:renamed});
  state=(await files.moveItem(store,renamed,other,'Revised.md')).state;
  assert.equal(state.tasks[0].owner,other);
  assert.equal(state.tasks[0].location,other+'/Revised.md');
});

test('capture resolution, repeated completion and later task edits preserve finished Plan labels', async t => {
  const { store, library } = await fixture(t);
  const capture = (await store.command('inbox', 'add', { text: 'Survey' })).inbox[0];
  const data = {
    captureId: capture.id, title: capture.text, owner: 'Resources/Research', due: '2026-03-29',
    steps: [{ text: 'Read', done: true }]
  };
  const state = await store.command('task', 'save', data);
  assert.equal(state.inbox.length, 0);
  await assert.rejects(store.command('task', 'save', data), /resolved/);
  const id = state.tasks[0].id;
  const {plan}=await store.command('plan','start',{newId:crypto.randomUUID(),operationId:crypto.randomUUID(),items:[{kind:'task',ref:id}]});
  for (let i = 0; i < 3; i++) await store.command('task', 'toggle', { id });
  const finished = await store.command('plan','finish',{planId:plan.id,expectedRevision:plan.revision,operationId:crypto.randomUUID()});
  assert.deepEqual(finished.tasks,[{...state.tasks[0],done:true}]);
  assert.equal(finished.history[0].entries[0].done, true);
  await store.command('task', 'save', { ...data, captureId: null, id, title: 'Changed' });
  assert.equal((await new work.LibraryWork(library).transaction()).history[0].entries[0].label, 'Survey');
});

test('Start and Due validate independently of discarded input and cannot overwrite a newer draft',async t=>{
  const {store}=await fixture(t);
  const save=data=>store.command('task','save',data);
  const draft={owner:'Resources/Research',title:'Observe',start:'2026-03-03',startTime:'08:15',due:'2026-03-03',dueTime:'16:00'};
  await assert.rejects(save({...draft,due:'2026-03-02'}),/precede/);
  await assert.rejects(save({...draft,dueTime:'08:14'}),/precede/);
  await assert.rejects(save({...draft,due:''}),/needs a date/);
  await assert.rejects(save({...draft,start:''}),/needs a date/);
  const [task]=(await save(draft)).tasks;
  const cleared={...task,expected:task,start:'',startTime:'',due:'',dueTime:''};
  const {tasks}=await save({...cleared,until:'2025-01-02',planned:'2025-01-01',repeat:'weekly',interval:2});
  assert.deepEqual(tasks,[{...task,start:'',startTime:'',due:'',dueTime:''}]);
  await assert.rejects(save(cleared),/task changed/);
});

test('completing and reopening a task affects only its ID, even with stale repeat data and shared step IDs', async t=>{
  const {store,library}=await fixture(t);
  const owner='Resources/Research',file=await library.create(owner,'Observation','note');
  const task={owner,title:'Observe',steps:[{text:'Read',id:'step',done:false}]};
  await store.transaction(state=>{
    state.tasks.push({...task,id:'first',done:true,successor:'next'},
      {...structuredClone(task),id:'next',done:false,repeat:'weekly',interval:2});
  });
  const command=(action,args)=>store.command('task',action,{id:'next',...args});
  await command('attach',{owner,location:file});
  for(const done of [true,false,true,true]){
    await command('step',{stepId:'step',done});
    const {tasks}=await command('complete',{done});
    assert.deepEqual(tasks.map(t=>[t.id,t.done,t.steps[0].done]),[['first',true,false],['next',done,done]]);
    assert.equal(tasks[1].location,file);
  }
  const {activity}=await new work.LibraryWork(library).transaction();
  for(const action of ['task','step']){
    const events=activity.filter(e=>e.action===action && e.taskId==='next');
    assert.deepEqual(events.map(e=>!!e.reopened),[false,true]);
  }
});

test('only Start and Due affect task dates, sorting and the next refresh outside commitments',()=>{
  const now=new Date('2026-12-10T10:00:00');
  const old={until:'2026-12-09',planned:'2026-12-10',plannedTime:'10:15',repeat:'daily'};
  const tasks=[{id:'plain'},{id:'must',importance:'Must do',until:'2026-12-10',untilTime:'10:05'},
    {id:'late',due:'2026-12-09'},{id:'future',start:'2026-12-10',startTime:'12:00'},
    {id:'complete',done:true},{id:'selected'},{id:'bound'}].map(t=>({...old,...t}));
  const ctx={tasks:{list:()=>tasks},workspaces:{status:()=>'Active'},
    plans:{current:()=>({entries:[{kind:'task',ref:'selected'}]})},oaths:{current:()=>({status:'fulfilled',taskIds:['bound']})}};
  const {groups,nextChange}=panelTaskGroups(ctx,null,'No grouping',null,now,taskPriorities(ctx));
  assert.deepEqual(groups.map(g=>[g.key,...g.tasks.map(t=>t.id)]),[
    ['In Plan','selected'],['Oath','bound'],['Open','late','must','plain'],['Future','future'],['Completed','complete']]);
  assert.equal(nextChange,+new Date('2026-12-10T12:00:00'));
  assert.deepEqual(taskDates(tasks[0],now),{dateLines:[],full:'',overdue:false});
  assert.equal(taskDates(tasks[2],now).full,'Due (overdue) 2026-12-09');
});

test('grouped task labels retain physical origins, missing sources and exact due boundaries',()=>{
  const owner='Projects/Survey',location='Resources/Research/Papers/Data.md';
  const task={owner,location,start:'2026-12-09',due:'2026-12-10',dueTime:'10:15'};
  const full='Survey / Research / Papers / Data.md';
  assert.deepEqual(taskRoute(task,owner),{segments:['Research','Papers','Data.md'],full});
  assert.deepEqual(taskRoute({owner},owner),{segments:[],full:'Survey'});
  assert.deepEqual(taskRoute({owner,missingLocation:location},owner),{
    segments:['Location unavailable'],full:'Location unavailable · '+full});
  const now=new Date('2026-12-10T10:15:00');
  const normal=taskDates(task,now),grouped=taskDates(task,now,{groupedDue:true});
  assert.deepEqual(normal.dateLines,['Due Today, 10:15']);
  assert.deepEqual(grouped,{...normal,dateLines:['10 Dec, 10:15']});
  assert.equal(grouped.full,'Start 2026-12-09 · Due 2026-12-10 10:15');
  const ctx={tasks:{list:()=>[task]},workspaces:{status:()=>'Active'}};
  const groups=at=>panelTaskGroups(ctx,null,'Due date',null,at,{plan:new Map(),selected:new Set()});
  const {nextChange,groups:today}=groups(now);
  assert.equal(nextChange,+now+1);
  assert.equal(today[0].key,'Due date/Today');
  assert.equal(groups(new Date(nextChange)).groups[0].key,'Due date/Overdue');
  assert.deepEqual(taskDates(task,new Date(nextChange),{groupedDue:true}),{
    dateLines:grouped.dateLines,overdue:true,full:'Start 2026-12-09 · Due (overdue) 2026-12-10 10:15'});
});

test('folder moves repair nested task, Plan and named layout references', async t => {
  const { library, store } = await fixture(t);
  const owner = 'Resources/Research';
  const folder = await library.create(owner, 'Papers', 'folder');
  const file = await library.create(folder, 'Methods', 'note');
  await store.command('task', 'save', { title: 'Review', owner, location: file });
  await store.command('plan','start',{newId:crypto.randomUUID(),operationId:crypto.randomUUID(),items:[{kind:'note',ref:file}]});
  const layout = { active: 0, panes: [{ file, tabs: [file], edit: true }] };
  await store.command('layout', 'preset', { name: 'Review desk', layout });
  await store.command('layout', 'remember', { layout });
  await library.create('Resources/Knowledge', 'Taken', 'folder');
  await assert.rejects(files.moveItem(store, folder, 'Resources/Knowledge', 'Taken'), /already/);
  const { state } = await files.moveItem(store, folder, 'Resources/Knowledge', 'Methods');
  const target = 'Resources/Knowledge/Methods/Methods.md';
  assert.equal(state.tasks[0].owner, 'Resources/Knowledge');
  assert.equal(state.tasks[0].location, target);
  assert.equal(state.presets[0].layout.panes[0].file, target);
  assert.equal(state.plan.entries[0].ref, target);
  const removed = await files.moveItem(store, target, null, null, true);
  assert.ok(removed.state.plan.entries[0].missing);
  assert.deepEqual(removed.state.lastLayout.panes[0].tabs, []);
  assert.equal(removed.state.tasks[0].location, '');
});

test('filing collisions retain Inbox originals, successful filing persists', async t => {
  const { library, store, root } = await fixture(t);
  const owner = 'Resources/Research';
  const note = await library.create(owner, 'Reading', 'note', 'first');
  const { revision } = await library.readNote(note);
  const capture = (await store.command('inbox', 'add', { text: 'second' })).inbox[0];
  await assert.rejects(files.fileText(store, { id: capture.id, folder: owner, name: 'Reading' }), /already/);
  await assert.rejects(files.fileText(store, { id: capture.id, path: note, draft: 'first', revision: 'stale' }), /changed/);
  assert.equal((await store.transaction()).inbox.length, 1);
  await files.fileText(store, { id: capture.id, path: note, draft: 'draft', revision });
  assert.equal((await library.readNote(note)).text, 'draft\n\nsecond');
  const source = path.join(root, 'Sample.pdf');
  await fs.writeFile(source, 'bytes');
  const item = (await files.captureFiles(store, [source])).inbox[0];
  const dest = path.join(root, owner, 'Sample.pdf');
  await fs.writeFile(dest, 'existing');
  await assert.rejects(files.resolveAttachment(store, item.id, owner), { code: 'EEXIST' });
  assert.equal((await store.transaction()).inbox[0].id, item.id);
  assert.equal(await fs.readFile(dest, 'utf8'), 'existing');
  await files.resolveAttachment(store, item.id, 'Resources/Knowledge');
  assert.deepEqual((await store.transaction()).inbox, []);
  assert.equal(await fs.readFile(path.join(root, 'Resources/Knowledge/Sample.pdf'), 'utf8'), 'bytes');
  assert.equal(await fs.readFile(source, 'utf8'), 'bytes');
});

test('stored capture reads respect the text preview boundary and discard bytes after a session or scope change',async t=>{
  const {library,store}=await fixture(t);
  const state=await files.captureFiles(store,[
    {name:'Reading.md',bytes:Buffer.from('# Reading')},
    {name:'Large.txt',bytes:Buffer.alloc(512*1024+1)}
  ]);
  let current=store;
  function read(name,method='GET'){
    const item=state.inbox.find(i=>i.name===name);
    const url=new URL('itacan://app/capture/inbox/'+item.id+'?library='+library.session);
    return captureResponse({method},url,library,()=>current,"default-src 'none'");
  }
  assert.equal(await (await read('Reading.md')).text(),'# Reading');
  const pending=read('Reading.md');
  current=null;
  const revoked=await pending;
  assert.equal(revoked.status,403);
  assert.equal((await revoked.arrayBuffer()).byteLength,0);
  current=store;
  const metadata=await read('Large.txt','HEAD');
  assert.equal(metadata.headers.get('X-Itacan-Preview'),'oversized');
  assert.equal(metadata.headers.get('Content-Length'),String(512*1024+1));
  assert.equal((await read('Large.txt')).status,413);
});

test('a failed first write removes only the partially created note', async t => {
  const { library } = await fixture(t);
  const open = fs.open.bind(fs);
  t.mock.method(fs, 'open', async (...args) => {
    const handle = await open(...args);
    if (args[0].endsWith('Partial.md')) {
      const write = handle.writeFile.bind(handle);
      handle.writeFile = async () => { await write('partial'); throw Error('Write interrupted'); };
    }
    return handle;
  });
  await assert.rejects(library.create('Resources/Research', 'Partial', 'note', 'draft'), /interrupted/);
  assert.deepEqual(await library.entries('Resources/Research'), []);
});


test('a plan open at midnight can save its notes before the next day opens', async t => {
  const {library} = await fixture(t);
  let now=+new Date(2000,0,1,23,59);
  const store=new work.LibraryWork(library,undefined,{now:()=>now});
  const {plan} = await store.command('plan','start',{newId:crypto.randomUUID(),operationId:crypto.randomUUID()});
  now=+new Date(2000,0,2,0,0);
  const target={planId:plan.id,expectedRevision:plan.revision};
  await store.command('plan','note',{...target,operationId:crypto.randomUUID(),note:'Late observation'});
  const reopened = await store.transaction();
  assert.equal(reopened.plan, null);
  assert.equal(reopened.history[0].note, 'Late observation');
  assert.equal(reopened.history[0].day, '2000-01-01');
  assert.equal(reopened.history[0].finished,new Date(2000,0,2).toISOString());
  await assert.rejects(store.command('plan','note',{...target,operationId:crypto.randomUUID(),note:'stale'}), /ended/);
});

test('daily ratings, reflections and report evidence survive later task and file changes', async t => {
  const { store, library } = await fixture(t);
  const owner='Resources/Research', day=new Date().toLocaleDateString('sv-SE');
  const file=await files.createItem(store,owner,'Evidence','note','First');
  let {revision}=await library.readNote(file);
  revision=await files.saveDocument(store,file,'Second',revision);
  await files.saveDocument(store,file,'Third',revision);
  let state=await store.command('task','save',{owner,title:'Record finding',due:day,done:true,steps:[{text:'Observe',done:true}]});
  const task=state.tasks[0];
  assert.equal(state.activity.filter(e=>e.action==='edited').length,1);
  assert.equal(state.activity.find(e=>e.action==='task').taskId,task.id);
  assert.equal(state.activity.find(e=>e.action==='step').stepId,task.steps[0].id);
  const entry={owner,score:0,summary:'',expected:null};
  const save=rows=>store.command('progress','save',{day,entries:rows});
  state=await save([entry]);
  const first=state.reports[0];
  assert.equal(first.score,0);
  assert.ok(first.evidence.some(e=>e.action==='step'));
  await assert.rejects(save([{...entry,score:4}]), /changed/);
  await assert.rejects(save([{...entry,expected:first.updated},entry]), /Duplicate/);
  await store.command('task','toggle',{id:task.id});
  await store.command('task','step',{id:task.id,index:0,done:false});
  state=await store.command('task','toggle',{id:task.id});
  assert.deepEqual(state.activity.filter(e=>e.action==='task').map(e=>!!e.reopened),[false,true]);
  assert.deepEqual(state.activity.filter(e=>e.action==='step').map(e=>!!e.reopened),[true]);
  const moved=await files.moveItem(store,file,'Resources/Knowledge','Method.md');
  const edit=moved.state.activity.find(e=>e.action==='edited');
  assert.equal(edit.owner,owner);
  assert.equal(edit.path,'Resources/Knowledge/Method.md');
  assert.equal(edit.title,'Evidence.md');
  assert.deepEqual(moved.state.reports[0].evidence,first.evidence);
  state=await save([{...entry,expected:first.updated,score:null,summary:'A reflection without a rating'}]);
  assert.equal(state.reports[0].score,null);
  assert.equal(state.reports[0].summary,'A reflection without a rating');
  await save([{...entry,expected:state.reports[0].updated,score:null}]);
  assert.equal((await new work.LibraryWork(library).transaction()).reports.length,0);
  await assert.rejects(store.command('progress','save',{day:'2001-02-29',entries:[entry]}), /earlier date/);
});

test('manual reports require a valid live workspace and civil day, never supplied evidence',async t=>{
  const {store,library}=await fixture(t);
  const owner='Resources/Research',day='0001-01-01';
  const entry={owner,expected:null,score:null,summary:'Recalled fieldwork',evidence:[{action:'edited'}]};
  const save=(date,...entries)=>store.command('progress','save',{day:date,entries});
  for(const date of ['0000-01-01','1900-02-29','2026-13-01','9999-12-31'])await assert.rejects(save(date,entry),/earlier date/);
  for(const path of ['Resources/research','Resources/Missing','Resources/Research/Subfolder','Other/Fake']){
    await assert.rejects(save(day,{...entry,owner:path}));
  }
  await assert.rejects(save(day,entry,entry),/Duplicate/);
  const past=await save(day,entry);
  assert.equal(past.reports[0].score,null);
  assert.deepEqual(past.reports[0].evidence,[]);
  await assert.rejects(save(day,entry),/changed/);
  const zero={...entry,summary:'',score:0};
  await save('1896-02-29',zero);
  await save(new Date().toLocaleDateString('sv-SE'),zero);
  const reopened=await new work.LibraryWork(library).transaction();
  assert.deepEqual(reopened.reports.map(r=>r.score),[null,0,0]);
  assert.ok(reopened.reports.every(r=>!r.evidence.length));
  assert.equal(reopened.activity?.length || 0,0);
});

test('previous days can be reported independently and a failed multi-workspace save is atomic', async t => {
  const {store}=await fixture(t);
  const entry={owner:'Resources/Research',score:2,summary:'Field observations',expected:null};
  const save=entries=>store.command('progress','save',{day:'2020-02-29',entries});
  const event={day:'2020-02-29',at:'2020-02-29T11:30:00Z',owner:entry.owner,action:'edited',path:entry.owner+'/Field notes.md',title:'Field notes.md'};
  await store.transaction(state=>{state.activity=[event];});
  await assert.rejects(save([entry,{...entry,owner:'Resources/Missing'}]));
  assert.equal((await store.transaction()).reports,undefined);
  const first=(await save([entry])).reports[0];
  const revised=(await save([{...entry,expected:first.updated,summary:'Reviewed observations'}])).reports[0];
  assert.equal(revised.created,first.created);
  assert.equal(revised.day,'2020-02-29');
  assert.deepEqual(revised.evidence,first.evidence);
  assert.equal(revised.evidence[0].title,event.title);
});

test('historical edits retain captured evidence across reopening, reassignment, a managed move and missing legacy snapshots', async t=>{
  t.mock.timers.enable({apis:['Date'],now:+new Date('2026-03-07T10:00:00')});
  const {store}=await fixture(t),owner='Resources/Research',other='Resources/Knowledge',day='2026-03-07';
  const file=await files.createItem(store,owner,'Winter reading','note','The original observations.');
  const task=(await store.command('task','save',{owner,title:'Review winter readings',done:true})).tasks[0];
  const save=(owner,expected,score,summary)=>store.command('progress','save',{day,entries:[{owner,expected,score,summary}]});
  const original=(await save(owner,null,2,'First pass')).reports[0];
  await store.transaction(state=>{
    state.reports.push({owner:other,day,score:null,summary:'Legacy reflection',updated:original.updated});
  });
  t.mock.timers.tick(86400000);
  await store.command('task','complete',{id:task.id,done:false});
  await store.command('task','attach',{id:task.id,owner:other,location:''});
  await files.moveItem(store,file,other,'Spring reading.md');
  const changed=(await save(owner,original.updated,0,'Review of the original day')).reports[0];
  assert.deepEqual(changed.evidence,original.evidence);
  assert.ok(changed.evidence.some(e=>e.taskId===task.id && e.title===task.title));
  assert.ok(changed.evidence.some(e=>e.path===file));
  const legacy=(await save(other,original.updated,null,'Corrected reflection')).reports.find(r=>r.owner===other);
  assert.equal(Object.hasOwn(legacy,'evidence'),false);
});

test('dropped files preserve colliding originals and roll back an incomplete import', async t=>{
  const {root,store}=await fixture(t);
  const parent='Resources/Research', folder=path.join(root,parent);
  const copy={name:'Observation.md',bytes:Buffer.from('external')};
  await fs.writeFile(path.join(folder,copy.name),'original');
  const state=await files.importFiles(store,parent,[copy]);
  assert.equal(await fs.readFile(path.join(folder,'Observation (2).md'),'utf8'),'external');
  assert.equal(await fs.readFile(path.join(folder,copy.name),'utf8'),'original');
  assert.equal(state.activity[0].path,parent+'/Observation (2).md');
  await assert.rejects(files.importFiles(store,parent,[copy,folder]));
  await assert.rejects(fs.access(path.join(folder,'Observation (3).md')));
});
