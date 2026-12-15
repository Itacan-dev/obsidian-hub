// DD-0B. Run against build/app. The disposable launcher fixes only the clock.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,mkdtemp,readFile,realpath,rename,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import electron from 'electron';
import {_electron} from 'playwright-core';

const build=path.resolve('build/app'),requireBuild=createRequire(path.join(build,'package.json'));
const {openLibrary}=requireBuild('./main/library.cjs');
const {LibraryWork,rewriteRefs}=requireBuild('./main/work.cjs');
const {prepareMove}=requireBuild('./main/recovery.cjs');
const {oathReview}=requireBuild('./contracts/oath-scope.cjs');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const start=Date.parse('2026-09-07T08:00:00Z'),at=minutes=>start+minutes*60000;
const temp=await realpath(tmpdir()),dir=await mkdtemp(path.join(temp,'itacan-move-scope-'));
const profile=path.join(dir,'profile'),root=path.join(dir,'Library'),second=path.join(dir,'Second');
const journal='.itacan-pending.json',workFile='itacan-work.json';
const read=file=>readFile(path.join(root,file),'utf8'),state=async()=>JSON.parse(await read(workFile));
const missing=file=>assert.rejects(read(file),{code:'ENOENT'});
const errors=[],trace=[];
let app;

async function receipt(name) {
  const hashes={};
  for (const file of ['public/app.js','main/app.cjs','main/files.cjs','main/recovery.cjs','main/work.cjs'])
    hashes[file]=digest(await readFile(path.join(build,file)));
  const output='docs/document-desk-refinement/dd-0b/scope';
  await mkdir(output,{recursive:true});
  await writeFile(path.join(output,name+'.json'),JSON.stringify({hashes,trace},null,2)+'\n');
}

try {
  await Promise.all([profile,root,second].map(name=>mkdir(name)));
  const lib=await openLibrary(root,true),store=new LibraryWork(lib,false,{now:()=>start});
  const project=await lib.create('Projects','Laboratory','folder');
  const other=await lib.create('Projects','Successor','folder');
  const folder=await lib.create('Resources/Research','Plots','folder');
  const archive=await lib.create(folder,'Archive','folder');
  const source=await lib.create(folder,'Survey','note','\ufeffSample\r\none');
  const changed=folder+'/Counts.md',final=archive+'/Survey.md',saved='\ufeffSample\r\ntwo';
  const outside=await lib.create(other,'Outside','note','Next');
  const sibling=await lib.create('Resources/Research','Unattached','note','Separate');
  const switched=await openLibrary(second,true);
  await switched.create('Projects','Successor','folder');
  await switched.create(other,'Next','note','Second library');
  await store.command('workspace','attach',{project,folder});
  const {tasks:[task]}=await store.command('task','save',{owner:project,title:'Assess plots',location:source});
  const {plan}=await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),items:[{kind:'task',ref:task.id}]});
  for (const minute of [1,2]) {
    const stamp=new Date(at(minute)).toISOString();
    await store.command('plan','schedule',{operationId:randomUUID(),newId:randomUUID(),assignedAt:stamp,timeZone:'UTC',
      day:stamp.slice(0,10),localTime:stamp.slice(11,16),items:[{kind:'workspace',ref:other}]});
  }
  const entryIds=plan.entries.map(e=>e.id);
  await store.command('oath','start',{planId:plan.id,expectedRevision:plan.revision,entryIds,
    review:oathReview(store.latest,plan,entryIds),minutes:1,operationId:randomUUID(),nextStart:store.latest.scheduledPlans[0].assignedAt});

  await writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
  const entry=path.join(dir,'entry.cjs');
  await writeFile(entry,`const {app}=require('electron'),RealDate=Date;
globalThis.reviewTime=Number(process.env.REVIEW_TIME);
globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[reviewTime]));}
  static now(){return reviewTime;}
};
app.setAppPath(process.env.REVIEW_APP);
require(process.env.REVIEW_APP+'/main/app.cjs');`);
  const env={...process.env,REVIEW_TIME:String(start),REVIEW_APP:build};
  delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,entry]});
  const page=await app.firstWindow();
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date(start));
  const button=(name,area=page)=>area.getByRole('button',{name,exact:true});
  const click=name=>button(name).click(),action=name=>button(name,page.locator('dialog[open]').last()).click();
  const row=name=>page.getByRole('option').filter({has:page.getByText(name,{exact:true})});
  const settle=()=>page.waitForFunction(()=>!document.querySelector('#application').inert && !document.querySelector('dialog[open]'));
  await button('Expand Plan').waitFor();
  const session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  const call=(method,...args)=>page.evaluate(([method,...args])=>window.itacan[method](...args),[method,session,...args]);
  const move=(from,to)=>call('moveItem',from,path.posix.dirname(to),path.posix.basename(to),false);
  async function waitForWork(test) {
    for(let i=0;i<80;i++) {
      if(test(await call('work'))) return;
      await delay(50);
    }
    assert.fail('Expected Plan transition was not observed');
  }
  async function advance(minutes){
    await page.clock.setFixedTime(new Date(at(minutes)));
    await app.evaluate(({powerMonitor},now)=>{globalThis.reviewTime=now;powerMonitor.emit('resume');},at(minutes));
    await button('The Oath · Fulfilled').waitFor();
  }
  async function check(event,location,bytes,owners) {
    const work=await state(),current=work.tasks.find(item=>item.id===task.id);
    assert.deepEqual(work.oath?.owners??[],owners);
    assert.deepEqual(work.sharedFolders[project],[folder]);
    assert.equal(current.owner,project);assert.equal(current.location,location);
    assert.equal(await read(location),bytes);await missing(journal);
    trace.push({event,owners,taskOwner:current.owner,location,sha256:digest(bytes),revision:work.revision,journal:null});
  }
  async function denied(event,from,to) {
    const before=await read(from);
    await assert.rejects(move(from,to),/Oath/i);
    assert.equal(await read(from),before);await missing(to);await missing(journal);
    trace.push({event,from,to,denied:true,journal:null});
  }
  await denied('active source',outside,project+'/Incoming.md');
  await denied('active destination',source,other+'/Incoming.md');
  await denied('active unattached sibling',sibling,folder+'/Incoming.md');
  await page.locator('.collection-card[data-path="Projects/Laboratory"]').click();
  await click('Plots · Research');
  await row('Survey.md').click({button:'right'});
  await page.getByRole('menuitem',{name:'Rename',exact:true}).click();
  const name=page.getByRole('textbox',{name:'Item name'});
  await name.fill('Counts');await name.press('Enter');
  await row('Counts.md').waitFor();await settle();
  await check('active rename from Project doorway',changed,'\ufeffSample\r\none',[project]);
  await missing(source);
  const before=await call('readNote',changed);
  const result=await call('saveNote',changed,'Sample\ntwo',before.revision);
  if(process.argv.includes('--before'))assert.equal(result,digest(saved));
  else assert.deepEqual(result,{revision:digest(saved),activityWarning:false});
  await click('Home');await settle();
  await advance(1);await click('Continue current Plan');
  await waitForWork(work=>work.scheduledPlans[0]?.deferredOathId);
  await denied('fulfilled destination',changed,other+'/Incoming.md');
  try {await move(changed,source);}
  catch(error) {
    // Capture only the verified pre-fix failure. Never treat it as a pass.
    if(process.argv.includes('--before') && /interrupted library operation/.test(error.message)) {
      const pending=JSON.parse(await read(journal)),work=await state();
      const currentTask=work.tasks.find(item=>item.id===task.id);
      await missing(changed);assert.equal(await read(source),saved);
      assert.equal(await read(workFile),pending.after);
      assert.equal(currentTask.owner,project);assert.equal(currentTask.location,source);
      assert.deepEqual(work.oath.owners,[project]);assert.ok(work.oath.fulfilledAt);
      trace.push({event:'fulfilled rename back after replacement',error:error.message.split('\n')[0],
        owners:work.oath.owners,taskOwner:currentTask.owner,location:currentTask.location,
        sha256:digest(saved),revision:work.revision,sourceAbsent:true,
        record:{source:pending.source,target:pending.target,afterMatchesWork:true}});
      await receipt('before');
    }
    throw error;
  }
  await check('fulfilled rename back after replacement',source,saved,[project]);await missing(changed);
  assert.ok((await state()).oath.fulfilledAt);

  // Simulate interruption after preparation, then a different file appearing
  // at the target. An already-open session retains its last known Oath.
  const raw=await read(workFile),next=JSON.parse(raw);
  rewriteRefs(next,source,final);next.revision++;
  await prepareMove(lib,raw,next,source,final);
  const pending=await read(journal);
  await writeFile(path.join(root,final),saved,{flag:'wx'});
  await assert.rejects(call('work'),/interrupted library operation/i);
  await assert.rejects(move(source,folder+'/Fresh.md'),/interrupted library operation/i);
  await assert.rejects(call('readNote',outside),/Oath/i);
  await assert.rejects(call('getDraft',outside),/Oath/i);
  assert.equal(await read(source),saved);assert.equal(await read(final),saved);
  assert.equal(await read(workFile),raw);assert.equal(await read(journal),pending);
  await missing(folder+'/Fresh.md');
  trace.push({event:'contradictory target while fulfilled',bothFilesPreserved:true,metadataUnchanged:true,
    pendingPreserved:true,moveDenied:true,unrelatedReadDenied:true,unrelatedDraftDenied:true});
  await rename(path.join(root,final),path.join(dir,'separate.md'));
  assert.deepEqual((await call('work')).oath.owners,[project]);
  assert.equal(await readFile(path.join(dir,'separate.md'),'utf8'),saved);
  await check('unchanged source recovered after fixture removes collision',source,saved,[project]);

  await advance(2);await click('Update Plan');
  await waitForWork(work=>work.oath?.owners.includes(other));
  await denied('handoff excludes previous attachment',source,other+'/Incoming.md');
  await denied('handoff excludes previous destination',outside,folder+'/Incoming.md');
  await assert.rejects(call('readNote',source),/Oath/i);
  const successor=other+'/Next.md';
  await move(outside,successor);
  await missing(outside);assert.equal(await read(successor),'Next');
  await check('successor authorized',source,saved,[other]);
  await click('The Oath · Fulfilled');await action('End Oath');await action('Done');await settle();
  await waitForWork(work=>!work.oath);
  await move(source,final);await missing(source);
  await check('explicit release and move within attachment',final,saved,[]);
  await app.evaluate(({dialog},selected)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[selected]});},second);
  await click('Settings');await action('Files & Data');await action('Switch library');
  await settle();
  assert.notEqual((await page.evaluate(()=>window.itacan.home())).library.session,session);
  await assert.rejects(move(successor,other+'/Stale.md'),/library changed/i);
  assert.equal(await read(successor),'Next');await missing(other+'/Stale.md');await missing(journal);
  assert.equal((await switched.readNote(successor)).text,'Second library');
  for(const file of [journal,other+'/Stale.md'])await assert.rejects(readFile(path.join(second,file)),{code:'ENOENT'});
  trace.push({event:'old session after switch',moveDenied:true,bothLibrariesUnchanged:true,journal:null});
  assert.deepEqual(errors,[]);
  if(process.argv.includes('--evidence'))await receipt('results');
  console.log('Passed',trace.length,'compiled move and Oath checkpoints.');
} finally {
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await app.close().catch(()=>{});
  }
  if(path.dirname(dir)===temp && path.basename(dir).startsWith('itacan-move-scope-'))
    await rm(dir,{recursive:true,force:true,maxRetries:3});
}
