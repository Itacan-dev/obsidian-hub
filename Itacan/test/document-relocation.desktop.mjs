import {selectMode,waitSaved} from './document-ui.mjs';
// Run from Itacan after npm run build. Each scenario has a fresh library and profile.
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {DeviceDrafts} from '../build/app/main/drafts.cjs';

const project='Projects/Laboratory',folder=project+'/Notes',alpha=folder+'/Alpha.md',renamed=folder+'/Renamed.md';
const mod=process.platform==='darwin'?'Meta':'Control';
const hash=data=>createHash('sha256').update(data).digest('hex');
const absent=e=>{if(e.code!=='ENOENT')throw e;return null;};
const log=record=>console.log(JSON.stringify(record));

// Only the pending-write scenarios use this wrapper. The normal transaction
// and replacement finish before the first successful save reply is held.
const holdReply=`
const {app,ipcMain}=require('electron');
app.setAppPath(process.env.RELOCATION_APP);
const register=ipcMain.handle.bind(ipcMain);
const probe=globalThis.probe={events:[],waiting:false};
ipcMain.handle=(channel,run)=>{
  if(!['save-note','move-item'].includes(channel))return register(channel,run);
  register(channel,async (event,session,file,...rest)=>{
    probe.events.push(channel==='save-note'?{channel,file,text:rest[0],revision:rest[1]}:{channel,file,parent:rest[0],name:rest[1]});
    const result=await run(event,session,file,...rest);
    if(channel==='save-note' && !result.error && !probe.release){
      probe.waiting=true;
      await new Promise(resolve=>{probe.release=resolve;});
      probe.waiting=false;
    }
    return result;
  });
};
require(process.env.RELOCATION_APP+'/main/app.cjs');
`;
async function until(check,name){
  const limit=Date.now()+6500;
  while(!await check()){
    if(Date.now()>limit)assert.fail('Timed out waiting for '+name);
    await delay(25);
  }
}

async function setup(t,mode='manual',pending=false){
  const tmp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-relocation-'));
  const root=path.join(tmp,'Library'),profile=path.join(tmp,'Profile');
  let app,page;
  const errors=[];
  async function stop(){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].destroy());
    await app.close();app=null;
  }
  t.after(async()=>{
    try {if(app)await stop();}
    finally {await fs.rm(tmp,{recursive:true,force:true,maxRetries:3});}
    assert.deepEqual(errors,[]);
  });
  await fs.mkdir(root);await fs.mkdir(profile);
  const library=await openLibrary(root,true),work=new LibraryWork(library);
  await library.create('Projects','Laboratory','folder');
  await library.create(project,'Notes','folder');
  await library.create(project,'Filed','folder');
  await library.create(folder,'Alpha','note','A');
  await work.command('settings','save',{editorMode:'source',saveMode:mode});
  await work.command('task','save',{owner:project,title:'Check count',location:alpha});
  await work.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),items:[{kind:'note',ref:alpha}],note:'Review'});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
  const build=path.resolve('build/app'),entry=pending?path.join(tmp,'launch.cjs'):build;
  if(pending)await fs.writeFile(entry,holdReply);
  const env={...process.env,RELOCATION_APP:build};delete env.ELECTRON_RUN_AS_NODE;
  const text=file=>fs.readFile(path.join(root,file),'utf8');
  const device=new DeviceDrafts(profile);
  const draft=file=>device.read(library,file);
  const probe=()=>app.evaluate(()=>({events:globalThis.probe.events,waiting:globalThis.probe.waiting}));
  const release=()=>app.evaluate(()=>globalThis.probe.release());
  async function duringMove(){
    await delay(150);
    const held=await probe();
    assert.equal(held.waiting,true);
    assert.deepEqual(held.events.map(e=>e.channel),['save-note']);
    assert.equal(await text(alpha),'AB');
    await release();
  }
  async function fileState(file){
    const stat=await fs.lstat(path.join(root,file),{bigint:true}).catch(absent);
    if(!stat)return null;
    const bytes=await fs.readFile(path.join(root,file));
    return {path:file,identity:[stat.dev,stat.ino,stat.birthtimeNs].join('/'),text:bytes.toString(),revision:hash(bytes)};
  }
  async function record(step,from,to){
    const raw=await text('itacan-work.json'),state=JSON.parse(raw);
    const journal=JSON.parse(await text('.itacan-pending.json').catch(absent));
    const refs={last:state.lastLayout?.panes.map(p=>p.file),workspace:state.workspaceLayouts?.[project]?.panes.map(p=>p.file),
      preset:state.presets[0]?.layout.panes.map(p=>p.file),task:state.tasks[0].location,plan:state.plan.entries[0].ref};
    const result={step,source:await fileState(from),target:await fileState(to),refs,
      journal:journal && {source:journal.source,target:journal.target,identity:journal.identity,workMatches:journal.after===raw}};
    log(result);return result;
  }
  const button=(name,area=page)=>area.getByRole('button',{name,exact:true});
  const click=name=>button(name).click();
  const item=name=>page.getByRole('menuitem',{name,exact:true}).click();
  const row=name=>page.getByRole('option').filter({has:page.getByText(name,{exact:true})});
  const editor=(i=0)=>page.getByRole('textbox',{name:'Markdown source'}).nth(i);
  async function launch(){
    app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,entry]});
    page=await app.firstWindow();page.setDefaultTimeout(7500);
    page.on('pageerror',e=>errors.push(e.message));await page.context().setOffline(true);
    await button('Laboratory').waitFor();
  }
  async function rename(from,to){
    await row(from).click({button:'right'});await item('Rename');
    const name=page.getByRole('textbox',{name:'Item name'});
    await name.fill(to);await name.press('Enter');
    if(pending)await duringMove();
    const issue=page.locator('#message').filter({hasText:/interrupted library operation/});
    await row(to).or(issue).first().waitFor();
    return await issue.isVisible()?issue.innerText():null;
  }
  async function move(label='Alpha.md'){
    await row(label).click({button:'right'});await item('Move');
    const dialog=page.getByRole('dialog',{name:'Move to folder'});
    for(const name of ['Laboratory','Filed','Choose'])await button(name,dialog).click();
    if(pending)await duringMove();
    await row(label).waitFor({state:'detached'});
  }
  async function preset(){
    await click('Presets');await item('Save as new preset');
    const dialog=page.getByRole('dialog',{name:'Save preset'});
    await dialog.getByLabel('Name',{exact:true}).fill('Bench');
    await button('Save',dialog).click();await dialog.waitFor({state:'hidden'});
  }
  async function restart(){await stop();await launch();}
  async function waitDraft(file,text){
    await page.waitForFunction(async ([file,text])=>{
      const {library}=await window.itacan.home();
      const record=await window.itacan.getDraft(library.session,file);
      return text===null ? record===null : record?.text===text;
    },[file,text]);
  }
  async function status(value){
    await page.waitForFunction(value=>{
      const labels=[...document.querySelectorAll('.save-status')];
      return labels.length && labels.every(node=>value==='Saved'?node.dataset.state==='saved'&&!node.textContent:node.textContent===value);
    },value);
  }
  const tabs=()=>page.locator('.document-tab').evaluateAll(tabs=>tabs.map(t=>t.dataset.file));
  const texts=()=>page.getByRole('textbox',{name:'Markdown source'}).allTextContents();
  async function append(i,value){
    await editor(i).press(mod+'+End');
    await page.keyboard.insertText(value);
  }
  await launch();await click('Laboratory');await row('Notes').dblclick();await row('Alpha.md').waitFor();
  return {get page(){return page;},text,draft,record,button,click,item,row,editor,rename,preset,restart,probe,move,status,waitDraft,texts,tabs,append,root};
}

test('return to Alpha after saving Renamed',async t=>{
  const desk=await setup(t);
  const {record,rename,row,editor,click}=desk;
  const original=await record('original',renamed,alpha);
  assert.equal(await rename('Alpha.md','Renamed.md'),null);
  const first=await record('first rename',alpha,renamed);
  assert.equal(first.target.revision,original.target.revision);
  assert.equal(first.source,null);assert.equal(first.journal,null);
  assert.equal(first.refs.task,renamed);assert.equal(first.refs.plan,renamed);
  await row('Renamed.md').dblclick();
  await editor().fill('Count 21 · λ');
  await editor().press(mod+'+s');
  await waitSaved(desk.page);
  await desk.preset();await click('Workspace');
  const saved=await record('edited',alpha,renamed);
  assert.equal(saved.target.revision,hash('Count 21 · λ'));
  checkMove(saved,renamed,1);
  const notice=await rename('Renamed.md','Alpha.md');
  const result=await record('return',renamed,alpha);
  await desk.restart();
  const recovery=await desk.page.getByRole('heading',{name:'Library recovery'}).isVisible();
  const transaction=await desk.page.evaluate(async()=>{
    const api=window.itacan,{library}=await api.home();
    try {await api.work(library.session);return 'available';}catch(error){return error.message;}
  });
  log({step:'restart',notice,recovery,transaction});
  assert.equal(result.target.revision,saved.target.revision);
  checkMove(result,alpha,1);
  assert.equal(notice,null);assert.equal(recovery,false);assert.equal(transaction,'available');
  await click('Last File');assert.equal(await editor().innerText(),saved.target.text);
  assert.deepEqual(await desk.tabs(),[alpha]);
  await click('Home');await click('Presets');await desk.item('Restore Bench');
  assert.equal(await editor().innerText(),saved.target.text);
  assert.deepEqual(await desk.tabs(),[alpha]);
  log({step:'Last File and restored Bench',tabs:await desk.tabs(),editor:await editor().innerText()});
});

const filed=project+'/Filed/Alpha.md';
function checkMove(record,target,panes){
  assert.equal(record.source,null);
  assert.equal(record.journal,null);
  const files=Array(panes).fill(target);
  assert.deepEqual(record.refs,{last:files,workspace:files,preset:files,task:target,plan:target});
}

test('clean note moves between folders and Last File reopens it',async t=>{
  const desk=await setup(t);
  await desk.row('Alpha.md').dblclick();await desk.editor().waitFor();await desk.preset();
  await desk.click('Workspace');await desk.move();
  const moved=await desk.record('clean move',alpha,filed);
  checkMove(moved,filed,1);
  assert.equal(moved.target.revision,hash('A'));
  assert.equal(await desk.draft(alpha),null);
  assert.equal(await desk.draft(filed),null);
  await desk.restart();await desk.click('Last File');await desk.status('Saved');
  assert.equal(await desk.editor().innerText(),'A');
  assert.deepEqual(await desk.tabs(),[filed]);
  await desk.page.locator('.document-menu').click();
  await desk.page.getByRole('menuitem',{name:'Reveal in Workspace',exact:true}).click();
  const selected=desk.page.locator('.file-row[aria-selected=true]');
  await selected.waitFor();
  assert.equal(await selected.getAttribute('data-path'),filed);
  log({step:'Reveal after managed move',path:filed});
});

test('moving a folder with an open document preserves the Manual draft and undo',async t=>{
  const desk=await setup(t);
  const target=project+'/Filed/Notes/Alpha.md';
  await desk.row('Alpha.md').dblclick();await desk.editor().waitFor();await desk.preset();
  await desk.append(0,'B');await desk.click('Workspace');
  await desk.button('Laboratory',desk.page.locator('.file-tree')).click();
  await desk.move('Notes');
  const moved=await desk.record('dirty folder move',alpha,target);
  checkMove(moved,target,1);
  assert.equal(moved.target.revision,hash('A'));
  assert.equal(await desk.draft(alpha),null);
  const current=await desk.draft(target);
  assert.equal(current.text,'AB');assert.equal(current.revision,hash('A'));
  await desk.click('Last File');
  assert.equal(await desk.editor().innerText(),'AB');
  assert.deepEqual(await desk.tabs(),[target]);
  await desk.editor().press(mod+'+z');await desk.status('Saved');
  await desk.waitDraft(target,null);
  assert.equal(await desk.editor().innerText(),'A');
  await desk.restart();await desk.click('Last File');await desk.status('Saved');
  assert.equal(await desk.draft(target),null);
  assert.equal(await desk.editor().innerText(),'A');
  log({step:'clean undo after folder move',relocatedDraft:current.text,revision:current.revision,
    tabs:await desk.tabs(),editor:await desk.editor().innerText(),finalDraft:await desk.draft(target)});
});

for(const mode of ['manual','auto'])test(mode+' pending save and newer edits across relocation',async t=>{
  const desk=await setup(t,mode,true);
  const {page,editor,click,item,draft,texts,append,probe}=desk;
  const manual=mode==='manual',target=manual?renamed:filed;
  await desk.row('Alpha.md').dblclick();await editor().waitFor();
  await page.locator('.tabs [aria-pressed=true]').click({button:'right'});
  await item('Split right');await editor(1).waitFor();
  await selectMode(page,'Live Preview',page.locator('.pane').nth(1));
  await desk.preset();
  await append(0,'B');
  if(manual)await editor().press(mod+'+s');
  await until(async()=>(await probe()).waiting,'real save reply held');
  if(manual)await delay(600); // Separate CodeMirror history groups.
  await append(1,'C');
  assert.deepEqual(await texts(),['ABC','ABC']);
  await click('Workspace');
  if(manual)assert.equal(await desk.rename('Alpha.md','Renamed.md'),null);
  else await desk.move();
  const relocated=await desk.record(mode+' relocation',alpha,target);
  checkMove(relocated,target,2);
  assert.equal(relocated.target.text,'AB');
  const current=await draft(target);
  assert.equal(await draft(alpha),null);
  assert.equal(current.text,'ABC');
  assert.equal(current.revision,hash('AB'));
  assert.equal(current.intendedRevision,hash('ABC'));
  const state=JSON.parse(await desk.text('itacan-work.json'));
  for(const layout of [state.lastLayout,state.workspaceLayouts[project],state.presets[0].layout]){
    assert.deepEqual(layout.panes.map(p=>p.tabs),[[target],[target]]);
    assert.deepEqual(layout.panes.map(p=>Object.keys(p.views)),[[target],[target]]);
    assert.deepEqual(layout.panes.map(p=>p.views[target].editing),[true,'live']);
    assert.deepEqual(layout.panes.map(p=>p.views[target].workspace),[project,project]);
  }
  await click('Last File');await editor(1).waitFor();
  assert.deepEqual(await desk.tabs(),[target,target]);
  assert.deepEqual(await texts(),['ABC','ABC']);
  if(manual){
    await delay(1300);
    assert.equal(await desk.text(target),'AB');
    await editor(0).press(mod+'+z');
    assert.deepEqual(await texts(),['AB','AB']);
    await editor(1).press(process.platform==='darwin'?'Meta+Shift+Z':'Control+y');
    assert.deepEqual(await texts(),['ABC','ABC']);
    await editor(1).press(mod+'+s');
  }
  await desk.status('Saved');await desk.waitDraft(target,null);
  const {events}=await probe();
  assert.deepEqual(events.map(e=>e.channel),['save-note','move-item','save-note']);
  assert.deepEqual(events.filter(e=>e.channel==='save-note').map(e=>[e.file,e.text,e.revision]),
    [[alpha,'AB',hash('A')],[target,'ABC',hash('AB')]]);
  assert.equal(await draft(target),null);
  assert.equal(await desk.text(target),'ABC');
  assert.equal(await desk.text(alpha).catch(absent),null);
  await click('Home');await click('Presets');await item('Restore Bench');await editor(1).waitFor();
  assert.deepEqual(await desk.tabs(),[target,target]);
  assert.deepEqual(await texts(),['ABC','ABC']);
  const modes=await page.locator('.source:visible').evaluateAll(nodes=>nodes.map(n=>n.matches('.is-live')?'Live Preview':'Edit'));
  assert.deepEqual(modes,['Edit','Live Preview']);
  log({step:mode+' reconciled',events,relocatedDraft:current.text,revision:current.revision,
    modes,tabs:await desk.tabs(),editors:await texts(),disk:await desk.text(target),finalDraft:await draft(target),sharedUndoRedo:manual});
});

test('recovered draft follows a move and a conflict survives a fresh rename',async t=>{
  const desk=await setup(t);
  const {editor,draft,row,click,status}=desk;
  await row('Alpha.md').dblclick();await desk.preset();
  await editor().fill('local draft');
  await desk.waitDraft(alpha,'local draft');
  await desk.restart();await click('Last File');await status('Recovered draft');
  await click('Workspace');await desk.move();
  checkMove(await desk.record('recovered move',alpha,filed),filed,1);
  assert.equal(await draft(alpha),null);
  assert.equal((await draft(filed)).text,'local draft');
  assert.equal((await draft(filed)).revision,hash('A'));
  await click('Last File');await status('Recovered draft');
  await fs.writeFile(path.join(desk.root,filed),'outside');
  await editor().press(mod+'+s');await status('Disk conflict');
  await click('Workspace');
  await desk.page.locator('.file-tree').getByRole('button',{name:'Filed',exact:true}).click();
  assert.equal(await desk.rename('Alpha.md','Reviewed.md'),null);
  const target=project+'/Filed/Reviewed.md';
  checkMove(await desk.record('conflicted rename',filed,target),target,1);
  assert.equal(await draft(filed),null);
  assert.equal((await draft(target)).text,'local draft');
  assert.equal(await desk.text(target),'outside');
  await desk.restart();await click('Last File');await status('Disk conflict');
  assert.equal(await editor().innerText(),'local draft');
  await click('Reload from disk');await desk.button('Reload',desk.page.getByRole('dialog')).click();
  await status('Saved');await desk.waitDraft(target,null);
  assert.equal(await editor().innerText(),'outside');
  assert.equal(await draft(target),null);
  log({step:'restart and confirmed reload',target,priorStatus:'Disk conflict',preservedDraft:'local draft',
    disk:await desk.text(target),editor:await editor().innerText(),draft:await draft(target)});
});
