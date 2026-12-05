import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {createItem,moveItem} from '../main/files.cjs';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'itacan-categories-'));
  t.after(() => fs.rm(root,{recursive:true,force:true}));
  const library = await openLibrary(root,true);
  const store = new LibraryWork(library);
  const command = (action,data) => store.command('category',action,data);
  return {root,library,store,command};
}

test('category defaults copy once and category identity survives edits, Project moves and reassignment', async t => {
  const {library,store,command} = await fixture(t);
  assert.deepEqual((await store.transaction()).projectCategories || [],[]);
  const first = await library.create('Resources/Knowledge','Methods','folder');
  const other = await library.create('Resources/Research','Sources','folder');
  const legacy = await library.create('Projects','Existing','folder');
  await assert.rejects(createItem(store,'Projects','Untyped','folder'),/category/);
  await assert.rejects(command('create-project',{name:'Untyped'}),/category/);
  const {projectCategories:[category]} = await command('save',{name:'Survey',folders:[first]});
  await assert.rejects(command('save',{name:'sURVEY',folders:[]}),/already/);
  await assert.rejects(command('save',{name:'Overlap',folders:[first,first]}),/overlap/);
  await assert.rejects(command('save',{id:'missing',name:'Changed',folders:[]}),/unavailable/);
  let state = await command('create-project',{name:'Canopy',categoryId:category.id});
  const project = 'Projects/Canopy';
  assert.equal(state.projectCategoriesByPath[project],category.id);
  assert.equal(state.projectCategoriesByPath[legacy],undefined);
  assert.deepEqual(state.sharedFolders[project],[first]);
  await assert.rejects(command('create-project',{name:'Canopy',categoryId:category.id}),/already/);
  const renamedDefault = 'Resources/Knowledge/References';
  await moveItem(store,first,'Resources/Knowledge','References',false);
  state = await store.transaction();
  assert.deepEqual(state.projectCategories[0].folders,[renamedDefault]);
  assert.deepEqual(state.sharedFolders[project],[renamedDefault]);
  await command('save',{id:category.id,name:'Fieldwork',folders:[other]});
  await command('create-project',{name:'Future',categoryId:category.id});
  const replacement = (await command('save',{name:'Writing',folders:[]})).projectCategories[1];
  await command('assign',{project,categoryId:replacement.id});
  await command('assign',{project:legacy,categoryId:replacement.id});
  const future = 'Projects/Future';
  for (const status of ['Active','Future','Shelved']) {
    await store.command('workspace','status',{path:future,status});
    await assert.rejects(command('delete',{id:category.id}),/in use/);
  }
  await moveItem(store,project,'Projects','New name',false);
  state = await store.transaction();
  assert.equal(state.projectCategoriesByPath[project],undefined);
  assert.equal(state.projectCategoriesByPath['Projects/New name'],replacement.id);
  assert.deepEqual(state.sharedFolders['Projects/New name'],[renamedDefault]);
  assert.deepEqual(state.sharedFolders[future],[other]);
  await moveItem(store,future,'','',true);
  state = await command('delete',{id:category.id});
  assert.equal(state.projectCategoriesByPath[future],undefined);
  assert.deepEqual(state.projectCategories.map(item=>item.name),['Writing']);
});

test('missing Resource defaults preserve the original association and block incomplete creation',async t=>{
  const {library,root,store,command} = await fixture(t);
  const folder = await library.create('Resources/Research','Clips','folder');
  const {projectCategories:[category]} = await command('save',{name:'Drafts',folders:[folder]});
  await fs.rename(path.join(root,folder),path.join(root,folder+' elsewhere'));
  const raw = await fs.readFile(store.file,'utf8');
  await assert.rejects(command('create-project',{name:'Unavailable',categoryId:category.id}),/unavailable/);
  assert.equal(await fs.readFile(store.file,'utf8'),raw);
  assert.deepEqual((await library.home()).projects,[]);
  await fs.rename(path.join(root,folder+' elsewhere'),path.join(root,folder));
  const state = await command('create-project',{name:'Available',categoryId:category.id});
  assert.deepEqual(state.sharedFolders['Projects/Available'],[folder]);
  const reopened = await new LibraryWork(await openLibrary(root)).transaction();
  assert.deepEqual(reopened.projectCategories,state.projectCategories);
});

test('portable managed artwork survives source deletion and failed metadata saves; shared bytes have one owner',async t=>{
  const {root,store,command} = await fixture(t);
  const img = await fs.readFile(new URL('../assets/project.jpg',import.meta.url));
  const source = path.join(root,'original.jpg');
  await fs.writeFile(source,img);
  const image = {name:'original.jpeg',bytes:await fs.readFile(source)};
  const save = name => command('save',{name,artwork:image,folders:[]});
  const rename = fs.rename;
  const fail = t.mock.method(fs,'rename',async (from,to)=>{
    if (to===store.file) throw Error('Simulated work write failure.');
    return rename(from,to);
  });
  await assert.rejects(save('Art'),/Simulated/);
  assert.deepEqual(await fs.readdir(path.join(root,'Category artwork')),[]);
  fail.mock.restore();
  const {projectCategories:[category]} = await save('Art');
  const {projectCategories:[,other]} = await save('Other');
  assert.equal(other.artwork,category.artwork);
  await fs.unlink(source);
  const reopened = await new LibraryWork(await openLibrary(root)).transaction();
  assert.deepEqual(await fs.readFile(path.join(root,reopened.projectCategories[0].artwork)),img);
  await assert.rejects(command('save',{id:category.id,name:'Art',folders:[],artwork:{name:'bad.png',bytes:img}}),/image/);
  await command('save',{id:category.id,name:'Renamed',folders:[],artwork:null});
  assert.deepEqual(await fs.readFile(path.join(root,category.artwork)),img);
  await command('delete',{id:other.id});
  await assert.rejects(fs.stat(path.join(root,category.artwork)),{code:'ENOENT'});
});

test('failed Project metadata save rolls back the directory and permits a single successful retry',async t=>{
  const {library,store,command} = await fixture(t);
  const {projectCategories:[category]} = await command('save',{name:'Survey',folders:[]});
  const raw = await fs.readFile(store.file,'utf8');
  const rename = fs.rename;
  const fail = t.mock.method(fs,'rename',async (from,to)=>{
    if (to===store.file) throw Error('Simulated work write failure.');
    return rename(from,to);
  });
  await assert.rejects(command('create-project',{name:'Retry',categoryId:category.id}),/Simulated/);
  assert.deepEqual((await library.home()).projects,[]);
  assert.equal(await fs.readFile(store.file,'utf8'),raw);
  fail.mock.restore();
  const requests = await Promise.allSettled([1,2].map(()=>command('create-project',{name:'Retry',categoryId:category.id})));
  assert.equal(requests.filter(request=>request.status==='fulfilled').length,1);
  const state = await store.transaction();
  assert.equal(state.activity.filter(event=>event.action==='project-created').length,1);
  assert.equal(state.projectCategoriesByPath['Projects/Retry'],category.id);
});

async function stopAfterInstallation(t, root, categoryId = '') {
  const writer = spawn(process.execPath,['-e',`
    const fs = require('node:fs/promises');
    const path = require('node:path');
    const {openLibrary} = require('./main/library.cjs');
    const {LibraryWork} = require('./main/work.cjs');
    const [root,categoryId] = process.argv.slice(1);
    const rename = fs.rename;
    fs.rename = async (from,to) => {
      await rename(from,to);
      if (categoryId ? to === path.join(root,'Projects','Recovered') : path.dirname(to) === path.join(root,'Category artwork')) {
        process.send('installed');
        setInterval(()=>{},60000);
        await new Promise(()=>{});
      }
    };
    openLibrary(root).then(async lib=>{
      const store = new LibraryWork(lib);
      if (categoryId) return store.command('category','create-project',{name:'Recovered',categoryId});
      return store.command('category','save',{name:'Recovered art',folders:[],artwork:{name:'image.jpg',bytes:await fs.readFile('assets/project.jpg')}});
    }).catch(error=>{process.send(error.message);process.exitCode=1;});
  `,root,categoryId],{cwd:new URL('../',import.meta.url),stdio:['ignore','ignore','ignore','ipc']});
  const stopped = once(writer,'exit');
  t.after(()=>{if (writer.exitCode===null && writer.signalCode===null) writer.kill();});
  const [signal] = await once(writer,'message',{signal:AbortSignal.timeout(10000)});
  assert.equal(signal,'installed');
  writer.kill();
  await stopped;
}

test('a stopped writer recovers directory identity, membership, attachments and one activity on library reopen',async t=>{
  const {root,library,command} = await fixture(t);
  const shared = await library.create('Resources/Research','Topics','folder');
  const {projectCategories:[category]} = await command('save',{name:'Survey',folders:[shared]});
  await stopAfterInstallation(t,root,category.id);
  const reopened = new LibraryWork(await openLibrary(root));
  const state = await reopened.transaction();
  assert.equal(state.projectCategoriesByPath['Projects/Recovered'],category.id);
  assert.deepEqual(state.sharedFolders['Projects/Recovered'],[shared]);
  assert.deepEqual(await reopened.transaction(),state);
  assert.equal(state.activity.filter(event=>event.action==='project-created').length,1);
  assert.deepEqual((await library.home()).projects.map(item=>item.name),['Recovered']);
});

test('interrupted first category import recovers its catalogue and the exact installed bytes',async t=>{
  const {root} = await fixture(t);
  await stopAfterInstallation(t,root);
  const reopened = new LibraryWork(await openLibrary(root));
  const state = await reopened.transaction();
  assert.equal(state.projectCategories.length,1);
  const [category] = state.projectCategories;
  assert.equal(category.name,'Recovered art');
  assert.deepEqual(await fs.readFile(path.join(root,category.artwork)),
    await fs.readFile(new URL('../assets/project.jpg',import.meta.url)));
  assert.deepEqual(await reopened.transaction(),state);
  await assert.rejects(fs.stat(path.join(root,'.itacan-pending.json')),{code:'ENOENT'});
});
