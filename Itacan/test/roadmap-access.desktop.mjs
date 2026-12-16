// Run from Itacan after npm run build. A temporary bootstrap keeps the real
// window hidden and controls only main's clock. All operations use preload IPC.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {oathReview} from '../build/app/contracts/oath-scope.cjs';
import {projectHistory} from '../build/app/contracts/project-history.cjs';

const temp=await mkdtemp(path.join(tmpdir(),'itacan-roadmap-access-'));
const profile=path.join(temp,'profile'),dir=path.join(temp,'library'),entry=path.join(temp,'entry.cjs');
const build=path.resolve('build/app');
const start=Number(new Date(2026,11,16,10));
let desktop;
try{
  await mkdir(profile);await mkdir(dir);
  const library=await openLibrary(dir,true);
  const owner=await library.create('Projects','Quay','folder');
  const other=await library.create('Projects','River','folder');
  const folder=await library.create(owner,'Notes','folder');
  const db=new LibraryWork(library,false,{now:()=>start});
  const task=(await db.command('task','save',{owner,title:'Quay inspection'})).tasks[0];
  const hidden=(await db.command('task','save',{owner,title:'Restricted task'})).tasks[1];
  await db.command('roadmap','save',{kind:'phase',owner,title:'Fieldwork',start:'2026-12-01',taskIds:[hidden.id]});
  await db.command('task','attach',{id:hidden.id,owner:other});
  const marker={id:'private-marker-id',kind:'milestone',title:'Private milestone text',start:'2037-01-03'};
  await db.command('roadmap','change',{owner:other,changes:[{before:null,after:marker}]});
  const {plan:p}=await db.command('plan','start',{operationId:randomUUID(),newId:'mixed-old-plan-id',note:'Restricted shared text',
    items:[{kind:'task',ref:task.id},{kind:'workspace',ref:other}]});
  await db.command('plan','finish',{operationId:randomUUID(),planId:p.id,expectedRevision:p.revision});
  await db.transaction(state=>{
    state.history.push({id:'older-occurrence',reason:'Finished',day:'2025-01-03',
      finished:'2025-01-03T11:00:00Z',note:'Earlier Plan without a local finish date',
      entries:[{id:'workspace-entry',kind:'workspace',ref:owner,route:owner,label:'Quay'}]});
  });
  await writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}));
  await writeFile(entry,`const {app}=require('electron');
app.on('browser-window-created',(_,win)=>{
  win.webContents.setBackgroundThrottling(false);
  win.show=win.focus=win.maximize=win.setFullScreen=()=>{};
  win.setFocusable(false);
});
app.setAppPath(process.env.ROADMAP_BUILD);
globalThis.testClock=Number(process.env.ROADMAP_START);
const RealDate=Date;globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[globalThis.testClock]));}
  static now(){return globalThis.testClock;}
};
require(process.env.ROADMAP_BUILD+'/main/app.cjs');`);
  const env={...process.env,ROADMAP_BUILD:build,ROADMAP_START:String(start+1000)};
  delete env.ELECTRON_RUN_AS_NODE;
  desktop=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,'--lang=en-US',entry]});
  const page=await desktop.firstWindow(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  await page.context().setOffline(true);
  await page.setViewportSize({width:1320,height:1460});
  await page.clock.setFixedTime(new Date(start+1000));
  const btn=name=>page.getByRole('button',{name,exact:true});
  await btn('Quay').click();
  const panel=page.locator('section.roadmap-panel:not(.panel-motion-slot)');
  await panel.waitFor();
  const session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  const ipc=(method,...args)=>page.evaluate(({method,args,session})=>window.itacan[method](session,...args),{method,args,session});
  const change=(owner,before,after)=>ipc('roadmap','change',{owner,changes:[{before,after}]});
  const read=()=>ipc('work');
  const wake=async instant=>{
    await page.evaluate(()=>{
      window.receivedSnapshot=false;
      document.addEventListener('itacan-work-updated',()=>{window.receivedSnapshot=true;},{once:true});
    });
    await desktop.evaluate(({powerMonitor},value)=>{globalThis.testClock=value;powerMonitor.emit('resume');},instant);
    await page.waitForFunction(()=>window.receivedSnapshot);
  };
  const initial=await read();
  assert.equal(initial.roadmaps[other][0].title,marker.title);
  assert.equal(projectHistory(initial,owner).dated.length,1);
  assert.equal(projectHistory(initial,owner).undated.length,1);
  assert.equal(initial.roadmaps[owner][0].taskIds,undefined);
  const updated={...marker,title:'Moved marker'};
  await change(other,marker,updated);
  await change(other,updated,marker);
  await panel.getByRole('button',{name:'All history',exact:true}).click();
  const occurrence=page.locator('.rm-day-group .rm-history-row[data-kind="plan"]');
  const unknown=panel.locator('.rm-unknown');
  assert.equal(await unknown.evaluate(node=>node.open),false);
  await unknown.locator('summary').click();
  await unknown.getByText('Earlier Plan without a local finish date').waitFor();
  if(process.argv.includes('--evidence')){
    // Windows needs a composited surface for the PNG. Keep the fixture
    // transparent, nonfocusable and off the taskbar, then hide it again.
    await desktop.evaluate(({BrowserWindow})=>{
      const win=BrowserWindow.getAllWindows()[0];
      win.setOpacity(0);win.setSkipTaskbar(true);win.showInactive();
    });
    await page.mouse.move(1,1);
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving]'));
    await mkdir('docs/roadmap/evidence',{recursive:true});
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:'docs/roadmap/evidence/unknown.png',clip:await panel.boundingBox(),scale:'css'});
    await desktop.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].hide());
  }
  await unknown.locator('summary').click();
  await occurrence.click();
  const detail=page.locator('dialog[open]').last();
  await detail.getByText('Quay inspection',{exact:true}).waitFor();
  assert.doesNotMatch(await detail.innerText(),/River|Restricted/);
  const {plan}=await ipc('plan','start',{newId:'now',operationId:randomUUID(),items:[{kind:'workspace',ref:owner}]});
  const entryIds=plan.entries.map(e=>e.id);
  const take=await ipc('oath','start',{planId:plan.id,expectedRevision:plan.revision,operationId:randomUUID(),
    minutes:1,entryIds,nextStart:null,review:oathReview(initial,plan,entryIds)});
  const forbidden=[marker.id,marker.start,marker.title,hidden.id,hidden.title,p.id,p.note,initial.history[0].occurrenceId,
    initial.history[1].id,initial.history[1].note];
  function restricted(response){
    assert.deepEqual(Object.keys(response.roadmaps),[owner]);
    assert.deepEqual(response.history,[]);
    const json=JSON.stringify(response);
    for(const text of forbidden)assert.ok(!json.includes(text),'Unexpected restricted value '+text);
    assert.deepEqual(projectHistory(response,other).dated,[]);
    assert.deepEqual(projectHistory(response,owner).dated,[]);
  }
  restricted(take);
  await wake(start+2000);
  await page.locator('dialog[open]').waitFor({state:'detached'});
  assert.equal(await occurrence.count(),0);
  assert.equal(await unknown.count(),0);
  assert.doesNotMatch(await panel.innerHTML(),/Restricted|Private milestone|mixed-old-plan-id|Quay inspection/);
  restricted(await read());
  await assert.rejects(change(other,marker,null),/scope/);
  await assert.rejects(change(other,null,{...marker,id:'another'}),/scope/);
  const original=take.roadmaps[owner][0];
  const first={...original,title:'First edit'},second={...original,title:'Independent edit'};
  await assert.rejects(ipc('roadmap','change',{owner,expectedOath:null,changes:[{before:original,after:first}]}),/Oath changed/);
  restricted(await change(owner,original,first));
  restricted(await change(owner,first,second));
  await assert.rejects(change(owner,first,original),/changed/);
  restricted(await change(owner,second,first));
  restricted((await ipc('fileText',{folder,name:'Recorded',text:'Proof'})).state);
  await wake(start+62000);
  const fulfilled=await read();
  assert.ok(fulfilled.oath.fulfilledAt);
  restricted(fulfilled);
  await assert.rejects(change(other,marker,null),/scope/);
  const released=await ipc('oath','end',{id:take.oath.id,operationId:randomUUID()});
  assert.equal(released.history[0].id,p.id);
  assert.equal(released.roadmaps[other][0].id,marker.id);
  await assert.rejects(ipc('roadmap','change',{owner,expectedOath:take.oath.id,changes:[{before:first,after:original}]}),/Oath changed/);
  await change(other,marker,updated);
  await change(other,updated,marker);
  await wake(start+63000);
  const all=panel.getByRole('button',{name:'All history',exact:true});
  await all.click();
  await occurrence.waitFor();
  await unknown.waitFor();
  const disk=JSON.parse(await readFile(db.file,'utf8'));
  assert.equal(disk.roadmaps[owner][0].title,first.title);
  assert.deepEqual(disk.roadmaps[owner][0].taskIds,[hidden.id]);
  assert.equal(await desktop.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isVisible()),false);
  assert.deepEqual(errors,[]);
  console.log('Passed hidden Electron Roadmap access: mixed Plan subset, scope contraction and dialog dismissal, read/write/file results, stale inverse, active fulfillment, release and retained links.');
}finally{
  if(desktop) {
    await desktop.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await desktop.close().catch(()=>{});
  }
  await rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:200});
}
