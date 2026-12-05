import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import libraryModule from '../main/library.cjs';
import workModule from '../main/work.cjs';
import files from '../main/files.cjs';
import preferences from '../contracts/preferences.cjs';
import preview from '../main/file-preview.cjs';
import oathScope from '../contracts/oath-scope.cjs';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'itacan-preferences-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const library = await libraryModule.openLibrary(root,true);
  return {root,library,work:new workModule.LibraryWork(library)};
}

test('Research uses its real directory on new, legacy and dual-folder libraries',async t=>{
  const {library,root} = await fixture(t);
  const first=await library.home();
  assert.deepEqual(first.resources.map(r=>r.name),['Knowledge','Research','Explorations','Inspiration']);
  assert.equal(first.resources[1].path,'Resources/Research');
  await library.create('Resources/Research','Source','note','existing library content');
  await fs.rename(path.join(root,'Resources/Research'),path.join(root,'Resources/Literature'));
  const reopened = await libraryModule.openLibrary(root);
  const home = await reopened.home();
  assert.equal(home.resources[1].name,'Research');
  assert.equal(home.resources[1].path,'Resources/Literature');
  assert.deepEqual(home.extraResources,[]);
  const project=await reopened.create('Projects','Fieldwork','folder');
  const folder=await reopened.create(home.resources[1].path,'Papers','folder');
  const note=await reopened.create(folder,'Reading','note','Attached reading');
  const work=new workModule.LibraryWork(reopened);
  await work.command('workspace','attach',{project,folder});
  await work.command('task','save',{owner:project,location:note,title:'Read the original'});
  const previous=await work.command('plan','start',{newId:crypto.randomUUID(),operationId:crypto.randomUUID(),items:[{kind:'note',ref:note}]});
  await fs.mkdir(path.join(root,'Resources/Research'));
  await reopened.create('Resources/Research','Source','note','independent second folder');
  const both = await reopened.home();
  assert.equal(both.resources[1].path,'Resources/Literature');
  assert.deepEqual(both.extraResources.map(r=>r.path),['Resources/Research']);
  assert.equal((await reopened.readNote(both.resources[1].path+'/Source.md')).text,'existing library content');
  assert.equal((await reopened.readNote(both.extraResources[0].path+'/Source.md')).text,'independent second folder');
  const restored=await new workModule.LibraryWork(await libraryModule.openLibrary(root)).transaction();
  assert.deepEqual(restored.sharedFolders,previous.sharedFolders);
  assert.equal(restored.tasks[0].location,note);
  assert.equal(restored.plan.entries[0].ref,note);
});

test('attachment survives managed move, detaching preserves files, Settings reject conflicting bindings',async t=>{
  const {library,work,root}=await fixture(t);
  const project=await library.create('Projects','Project','folder');
  const folder=await library.create('Resources/Research','Papers','folder');
  const sub=await library.create(folder,'Methods','folder');
  const note=await library.create(folder,'Observations','note','shared bytes');
  const cover=folder+'/Field.jpg';
  await fs.writeFile(path.join(root,cover),'image fixture');
  await work.command('settings','save',{covers:{Morning:{art:'horizon',path:cover,position:50}}});
  await work.command('workspace','attach',{project,folder});
  await assert.rejects(work.command('workspace','attach',{project,folder:sub}),/overlaps/);
  await files.moveItem(work,folder,'Resources/Research','Articles',false);
  const renamed='Resources/Research/Articles';
  assert.deepEqual((await work.transaction()).sharedFolders[project],[renamed]);
  await work.command('settings','save',{theme:'Classic Dark',shortcuts:{quickAdd:'Mod+Alt+I'}});
  await assert.rejects(work.command('settings','save',{theme:'Classic Light',shortcuts:{quickAdd:'Mod+S'}}),/already assigned/);
  await work.command('workspace','detach',{project,folder:renamed});
  const fresh = new workModule.LibraryWork(await libraryModule.openLibrary(root));
  const state=await fresh.transaction();
  assert.equal(state.settings.covers.Morning.path,renamed+'/Field.jpg');
  assert.equal(state.settings.theme,'Classic Dark');
  assert.equal(state.settings.shortcuts.quickAdd,'Mod+Alt+I');
  assert.deepEqual(state.sharedFolders[project],[]);
  assert.equal((await fresh.library.readNote(note.replace(folder,renamed))).text,'shared bytes');
});

test('expanded Files preview preference defaults on and travels with only the selected library',async t=>{
  const {root,work}=await fixture(t);
  const defaultPreview=state=>state.settings?.filesPreviewOpen ?? preferences.defaults.filesPreviewOpen;
  assert.equal(defaultPreview(await work.transaction()),true);
  await work.command('settings','save',{filesPreviewOpen:false});
  await work.command('settings','save',{theme:'Classic Dark'});
  const next=new workModule.LibraryWork(await libraryModule.openLibrary(root));
  assert.equal(defaultPreview(await next.transaction()),false);
  await assert.rejects(next.command('settings','save',{filesPreviewOpen:'false'}),/Invalid Files preview/);
  assert.equal(defaultPreview(await next.transaction()),false);
  const separate=await fixture(t);
  assert.equal(defaultPreview(await separate.work.transaction()),true);
});

test('Files preview bounds disk reads and distinguishes inert UTF-8, images and unavailable files',async t=>{
  const {root,library}=await fixture(t);
  const folder='Resources/Knowledge';
  const put=(name,data)=>fs.writeFile(path.join(root,folder,name),data);
  const read=name=>preview.readFilePreview(library,folder+'/'+name,()=>true);
  const text='# Reading\n![[other]] <button>source</button>';
  await put('Reading.Md','\ufeff'+text);
  assert.deepEqual(await read('Reading.Md'),{status:'text',text});
  await put('Reading.txt',Buffer.from([0xff,0xff]));
  assert.deepEqual(await read('Reading.txt'),{status:'unreadable'});
  assert.deepEqual(await read('Missing.md'),{status:'missing'});
  await put('Paper.pdf','%PDF');
  assert.deepEqual(await read('Paper.pdf'),{status:'unsupported'});
  const image=Uint8Array.of(66,77,0,1);
  await put('Image.bmp',image);
  assert.deepEqual(await read('Image.bmp'),{status:'image',type:'image/bmp',bytes:image});
  await put('Bound.txt',Buffer.alloc(512*1024,65));
  assert.equal((await read('Bound.txt')).text.length,512*1024);
  await fs.appendFile(path.join(root,folder,'Bound.txt'),'x');
  assert.deepEqual(await read('Bound.txt'),{status:'oversized'});
  await put('Large.png','');
  await fs.truncate(path.join(root,folder,'Large.png'),24*1024*1024+1);
  assert.deepEqual(await read('Large.png'),{status:'oversized'});
});

test('Files preview checks attached path eligibility and drops bytes after a scope change',async t=>{
  const {library}=await fixture(t);
  const project=await library.create('Projects','Fieldwork','folder');
  const attached=await library.create('Resources/Knowledge','Samples','folder');
  const note=await library.create(attached,'Observation','note','permitted text');
  const other=await library.create('Resources/Knowledge','Other','note','different scope');
  const state={oath:{status:'active',model:'plan-time',owners:[project],files:[],fulfilledAt:new Date().toISOString()},sharedFolders:{[project]:[attached]}};
  const read=file=>preview.readFilePreview(library,file,()=>oathScope.oathAllows(state,file));
  assert.deepEqual(await read(other),{status:'restricted'});
  assert.deepEqual(await read(note),{status:'text',text:'permitted text'});
  const resolve=library.resolve.bind(library);
  t.mock.method(library,'resolve',async (...args)=>{
    const file=await resolve(...args);
    state.sharedFolders[project]=[];
    return file;
  });
  assert.deepEqual(await read(note),{status:'restricted'});
});

test('portable dashboard choices and Project visits follow managed renames and deletion independently of Custom order',async t=>{
  const {root,library,work}=await fixture(t);
  const first=await library.create('Projects','First','folder'),second=await library.create('Projects','Second','folder');
  const resource='Resources/Research';
  await work.command('workspace','project-order',{path:first,status:'Active',order:[second,first]});
  await work.command('workspace','project-order',{path:first,status:'Shelved',order:['Projects/Archive']});
  const chosen={projectSort:'Recently accessed',homeTaskGrouping:'Workspace',workspaceTaskGrouping:'Due date'};
  await work.command('settings','save',chosen);
  const visit=(path,dashboard=true)=>work.command('workspace','visit',{path,workspace:path,dashboard});
  await visit(second,false); // Opening a document desk can update the last workspace.
  assert.equal((await work.transaction()).recentProjects,undefined);
  await visit(first); await visit(second); await visit(resource);
  await visit(first);
  assert.deepEqual((await work.transaction()).recentProjects,[first,second]);
  const before=await work.transaction();
  await visit(first);
  assert.equal((await work.transaction()).revision,before.revision);
  await assert.rejects(visit('Projects/Missing'),/ENOENT|not find/i);
  assert.deepEqual((await work.transaction()).recentProjects,[first,second]);
  await work.command('settings','save',{projectSort:'Category'});
  const reopened=new workModule.LibraryWork(await libraryModule.openLibrary(root));
  const saved=await reopened.transaction();
  assert.equal(saved.settings.projectSort,'Category');
  assert.equal(saved.settings.homeTaskGrouping,'Workspace');
  assert.equal(saved.settings.workspaceTaskGrouping,'Due date');
  assert.deepEqual(saved.recentProjects,[first,second]);
  assert.deepEqual(saved.projectOrder,{Active:[second,first],Shelved:['Projects/Archive']});
  const renamed=await library.create('Projects','Renamed','folder');
  await reopened.command('workspace','visit',{path:renamed,dashboard:true});
  await fs.rmdir(path.join(root,renamed)); // stale destination visit after removal outside Itacan
  await files.moveItem(reopened,first,'Projects','Renamed',false);
  assert.deepEqual((await reopened.transaction()).recentProjects,[renamed,second]);
  await files.moveItem(reopened,second,'Projects','Second',true);
  const after=await reopened.transaction();
  assert.deepEqual(after.recentProjects,[renamed]);
  assert.deepEqual(after.projectOrder,{Active:[renamed],Shelved:['Projects/Archive']});
  await assert.rejects(reopened.command('settings','save',{workspaceTaskGrouping:'Workspace'}),/Unsupported preference/);
  const other=await fixture(t);
  const initial=await other.work.transaction();
  const defaults={...preferences.defaults,...initial.settings};
  assert.deepEqual([defaults.projectSort,defaults.homeTaskGrouping,defaults.workspaceTaskGrouping],['Custom','No grouping','No grouping']);
  assert.deepEqual(initial.recentProjects ?? [],[]);
});

test('a failed dashboard preference or Project visit write preserves previous library bytes and can be retried',async t=>{
  const {work,library}=await fixture(t);
  const project=await library.create('Projects','Legacy project','folder');
  await work.command('settings','save',{homeTaskGrouping:'No grouping'});
  const original=await fs.readFile(work.file,'utf8');
  const rename=fs.rename;
  const failure=t.mock.method(fs,'rename',async(from,to)=>{
    if (to===work.file) throw Error('Fixture write failure');
    return rename(from,to);
  });
  await assert.rejects(work.command('settings','save',{projectSort:'Recently accessed',homeTaskGrouping:'Due date'}),/Fixture write failure/);
  await assert.rejects(work.command('workspace','visit',{path:project,workspace:project,dashboard:true}),/Fixture write failure/);
  assert.equal(await fs.readFile(work.file,'utf8'),original);
  failure.mock.restore();
  await work.command('workspace','visit',{path:project,workspace:project,dashboard:true});
  const saved=await work.command('settings','save',{projectSort:'Recently accessed',homeTaskGrouping:'Due date'});
  assert.deepEqual(saved.recentProjects,[project]);
  assert.equal(saved.settings.homeTaskGrouping,'Due date');
});

test('existing appearance migrates once in the library transaction and retains every saved accent',async t=>{
  const {root,library} = await fixture(t);
  const file = path.join(root,'itacan-work.json');
  for (const [old,osDark,expected] of [['light',true,'Classic Light'],['dark',false,'Classic Dark'],
    ['system',true,'Classic Dark'],['system',false,'Classic Light'],[undefined,true,'Classic Dark']]) {
    for (const accent of [undefined,'Forest','Plum','Blue','Amber']) {
      const settings = {theme:old,accent,density:'Compact',motion:'Reduced',readingWidth:'Wide',textSize:'Large'};
      await fs.writeFile(file,JSON.stringify({version:1,tasks:[],inbox:[],settings}));
      let reads=0;
      const work = new workModule.LibraryWork(library,()=>{reads++;return osDark;});
      const first = await work.transaction();
      assert.deepEqual(first.settings,{...settings,theme:expected,accent:accent??'Theme default'});
      assert.equal(reads,(!old || old==='system') ? 1 : 0);
      const serialized = await fs.readFile(file,'utf8');
      assert.deepEqual(JSON.parse(serialized).settings,first.settings);
      const reopened = new workModule.LibraryWork(library,()=>{throw Error('Unexpected OS lookup on reopen');});
      await reopened.transaction();
      assert.equal(await fs.readFile(file,'utf8'),serialized);
    }
  }
});
