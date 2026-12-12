import {selectMode} from './document-ui.mjs';
// From Itacan after npm run build: node test/document-saving.desktop.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../main/library.cjs';

const alpha='Projects/Laboratory/Alpha.md',bravo='Projects/Laboratory/Bravo.md';
const digest=text=>createHash('sha256').update(text).digest('hex');
const modifier=process.platform==='darwin'?'Meta':'Control';
const save=modifier+'+s',undo=modifier+'+z',redo=modifier+'+Shift+z';

// Delay only an IPC reply. The actual operation, including the work queue,
// has already completed. Settings and device draft writes remain operable.
const bootstrap=`
const {app,ipcMain}=require('electron');
app.setAppPath(process.env.TEST_APP);
const register=ipcMain.handle.bind(ipcMain);
const probe=globalThis.probe={writes:[],bases:[],drafts:0};
ipcMain.handle=(channel,run)=>{
  if (!['save-note','put-draft'].includes(channel)) return register(channel,run);
  register(channel,async (...args)=>{
    if(channel==='save-note'){
      probe.writes.push(args[3]);
      probe.bases.push(args[4]);
    }
    const result=await run(...args);
    if (!result.error) {
      if(channel==='put-draft') ++probe.drafts;
      if (channel===probe.arm) {
        probe.arm=null;
        probe.held=channel;
        await new Promise(resolve=>{probe.release=resolve;});
        probe.held=null;
      }
    }
    return result;
  });
};
require(process.env.TEST_APP+'/main/app.cjs');
`;
async function until(check,label) {
  const end=Date.now()+6500;
  while (!await check()) {
    if (Date.now()>end) assert.fail('Timed out waiting for '+label);
    await delay(25);
  }
}

async function fixture(t) {
  const tmp=await mkdtemp(path.join(tmpdir(),'itacan-document-saving-'));
  const library=path.join(tmp,'Library'),entry=path.join(tmp,'launch.cjs');
  const env={...process.env,TEST_APP:path.resolve('build/app')};
  delete env.ELECTRON_RUN_AS_NODE;
  let app,page;
  const errors=[];
  async function interrupt() {
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].destroy());
    await app.close();
    app=null;
  }
  t.after(async()=>{
    try {if(app)await interrupt();}
    finally {await rm(tmp,{recursive:true,force:true,maxRetries:3});}
    assert.deepEqual(errors,[]);
  });
  await mkdir(library);
  const local=await openLibrary(library,true);
  const owner=await local.create('Projects','Laboratory','folder');
  await local.create(owner,'Alpha','note','A');
  await local.create(owner,'Bravo','note','Z');
  await writeFile(entry,bootstrap);
  const button=(name,root=page)=>root.getByRole('button',{name,exact:true});
  const editor=(i=0)=>page.getByRole('textbox',{name:'Markdown source'}).nth(i);
  const disk=(file=alpha)=>readFile(path.join(library,file),'utf8');
  const draft=(file=alpha)=>page.evaluate(async file=>{
    const {library}=await window.itacan.home();
    return window.itacan.getDraft(library.session,file);
  },file);
  const watch=()=>app.evaluate(()=>{const {held,writes,bases,drafts}=globalThis.probe;return {held,writes,bases,drafts};});
  const arm=(channel='save-note')=>app.evaluate((_,value)=>{globalThis.probe.arm=value;},channel);
  const held=(channel='save-note')=>until(async()=>(await watch()).held===channel,'held '+channel);
  const release=()=>app.evaluate(()=>globalThis.probe.release());
  const editors=()=>page.getByRole('textbox',{name:'Markdown source'}).allTextContents();
  async function launch(first) {
    app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+path.join(tmp,'profile'),entry]});
    page=await app.firstWindow();
    page.setDefaultTimeout(6500);
    page.on('pageerror',error=>errors.push(error.message));
    await page.context().setOffline(true);
    if(first) {
      await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
      await button('Choose a folder').click();
      await button('Laboratory').click();
      await page.getByRole('option').filter({has:page.getByText('Alpha.md',{exact:true})}).dblclick();
      await selectMode(page,'Edit');
    } else await button('Last File').click();
    await editor().waitFor();
  }
  await launch(true);
  async function append(text,i=0) {
    await editor(i).press(modifier+'+End');
    await page.keyboard.insertText(text);
  }
  async function mode(...values) {
    await button('Settings').click();
    const dialog=page.getByRole('dialog',{name:'Settings'});
    await button('Editing',dialog).click();
    for(const value of values)await dialog.getByLabel('Saving',{exact:true}).selectOption(value);
    await button('Close dialog',dialog).click();
    await dialog.waitFor({state:'hidden'});
    const work=JSON.parse(await readFile(path.join(library,'itacan-work.json'),'utf8'));
    assert.equal(work.settings.saveMode,values.at(-1));
  }
  async function saved(text,file=alpha) {
    await until(async()=>await disk(file)===text && !await draft(file),'saved '+file+' = '+text);
  }
  async function trace(step) {
    const {held,writes,bases}=await watch(),note=await disk(),copy=await draft();
    const record={step,editors:await editors(),disk:note,draft:copy?.text??null,
      base:copy?.revision.slice(0,12)??null,revision:digest(note).slice(0,12),held:held??null,writes,issuedFrom:bases.map(hash=>hash.slice(0,12)),
      status:await page.locator('.save-status').evaluateAll(nodes=>nodes.map(n=>n.textContent||n.dataset.state))};
    console.log(JSON.stringify(record));
    return record;
  }
  return {page,button,editor,editors,append,disk,draft,mode,saved,arm,held,release,watch,trace,
    async restart(){await interrupt();await launch(false);}};
}

// Each run exercises the exact same keystrokes up to its interruption point.
for (const stage of ['settle','before reply','after reply']) {
  test('late undo — '+stage,{timeout:35000},async t=>{
    const desk=await fixture(t);
    const {editor,disk,draft,trace,watch}=desk;
    if(stage==='settle')await trace('initial');
    await desk.arm();
    await desk.append('B');
    await desk.held();
    assert.equal(await disk(),'AB');
    assert.deepEqual((await watch()).bases,[digest('A')]);
    if(stage==='settle')await trace('replaced');
    const before=(await watch()).drafts;
    await editor().press(undo);
    await until(async()=>(await watch()).drafts>before,'undo draft operation');
    const pending=await trace('undo — '+stage);
    assert.deepEqual(pending.editors,['A']);
    if(stage!=='before reply') {
      await desk.release();
      await until(async()=>(await draft())?.revision===digest('AB'),'rebased draft');
      await trace('acknowledged — '+stage);
    }
    if(stage==='settle') {
      await delay(1500);
      const final=await trace('after debounce');
      assert.equal(final.disk,'A');
      assert.deepEqual(final.writes,['AB','A']);
      assert.deepEqual((await watch()).bases,[digest('A'),digest('AB')]);
      assert.equal(final.draft,null);
      assert.deepEqual(final.status,['saved']);
    } else {
      await desk.restart();
      const reopened=await trace('restart — '+stage);
      assert.equal(reopened.disk,'AB');
      assert.deepEqual(reopened.editors,['A']);
      assert.equal(reopened.draft,'A');
      assert.match(reopened.status[0],stage==='before reply'?/conflict/i:/Recovered draft/);
      await desk.mode('manual');
      await desk.mode('auto');
      await delay(1350);
      const protectedDraft=await trace('preference change — '+stage);
      assert.deepEqual(protectedDraft.writes,[]);
      assert.equal(protectedDraft.draft,'A');
      assert.equal(protectedDraft.disk,'AB');
      if(stage==='after reply') {
        await editor().press(save);
        await desk.saved('A');
      }
    }
    if(stage!=='after reply')assert.equal(pending.draft,'A');
  });
}

test('split editors share pending explicit saves, undo, redo and later edits',async t=>{
  const desk=await fixture(t);
  const {page,editor,editors,append,trace}=desk;
  await desk.mode('manual');
  await page.locator('.tabs [aria-pressed=true]').click({button:'right'});
  await page.getByRole('menuitem',{name:'Split right',exact:true}).click();
  await editor(1).waitFor();
  await desk.arm();
  await append('B');
  await editor().press(save);
  await desk.held();
  await editor(1).press(undo);
  assert.deepEqual(await editors(),['A','A']);
  await editor().press(redo);
  assert.deepEqual(await editors(),['AB','AB']);
  await append('C',1);
  await append('D');
  await append('é',1);
  await editor().press(save);
  await editor(1).press(save);
  await until(async()=>(await desk.draft())?.text==='ABCDé','latest split draft');
  const pending=await trace('shared edits and repeated save');
  assert.deepEqual(pending.writes,['AB']);
  assert.deepEqual(pending.editors,['ABCDé','ABCDé']);
  await desk.release();
  await desk.saved('ABCDé');
  const final=await trace('serialized result');
  assert.deepEqual(final.writes,['AB','ABCDé']);
  assert.deepEqual(final.editors,pending.editors);
});

test('manual cancels the debounce before issue and keeps explicit save',async t=>{
  const desk=await fixture(t);
  await desk.append('B');
  await desk.mode('manual');
  assert.deepEqual((await desk.watch()).writes,[],'fixture must change mode before the first write');
  await delay(1350);
  const manual=await desk.trace('manual before debounce');
  assert.equal(manual.disk,'A');
  assert.equal(manual.draft,'AB');
  await desk.editor().press(save);
  await desk.saved('AB');
});

test('manual lets an issued automatic write finish but blocks its overdue successor',async t=>{
  const desk=await fixture(t);
  await desk.arm();
  await desk.append('B');
  await desk.held();
  await desk.append('C');
  await delay(1350); // Cross the next debounce while AB still has no reply.
  await desk.mode('manual');
  await desk.release();
  await delay(1350);
  const result=await desk.trace('automatic to manual during write');
  assert.deepEqual(result.writes,['AB']);
  assert.equal(result.disk,'AB');
  assert.equal(result.draft,'ABC');
  assert.equal((await desk.draft()).revision,digest('AB'));
  await desk.editor().press(save);
  await desk.saved('ABC');
});

test('automatic reconciles newer work after an issued manual save',async t=>{
  const desk=await fixture(t);
  await desk.mode('manual');
  await desk.arm();
  await desk.append('B');
  await desk.editor().press(save);
  await desk.held();
  await desk.append('C');
  await desk.mode('auto','manual','auto');
  await desk.release();
  await delay(1500);
  const result=await desk.trace('manual to automatic during write');
  assert.deepEqual(result.writes,['AB','ABC']);
  assert.equal(result.disk,'ABC');
  assert.equal(result.draft,null);
});

test('rapid changes while a backup reply is outstanding reconcile both dirty files',async t=>{
  const desk=await fixture(t);
  const {page,editor,mode,append,draft,disk,watch}=desk;
  await mode('manual');
  await desk.arm('put-draft');
  await append('B');
  await desk.held('put-draft');
  await append('C');
  await page.locator('.file-tree').getByRole('button',{name:'Bravo.md',exact:true}).click({button:'right'});
  for(const name of ['Open in…','New tab'])await page.getByRole('menuitem',{name,exact:true}).click();
  await page.getByRole('heading',{name:'Bravo',exact:true}).waitFor();
  await selectMode(desk.page,'Edit');
  await editor().waitFor();
  await append('Y');
  await mode('auto','manual','auto','manual');
  await desk.release();
  await delay(1350);
  assert.deepEqual((await watch()).writes,[]);
  assert.equal((await draft()).text,'ABC');
  assert.equal((await draft(bravo)).text,'ZY');
  await mode('auto');
  await delay(1500);
  const result={step:'background and current after rapid changes',disk:[await disk(),await disk(bravo)],
    writes:(await watch()).writes.sort(),drafts:[await draft(),await draft(bravo)].map(d=>d?.text??null)};
  console.log(JSON.stringify(result));
  assert.deepEqual(result.disk,['ABC','ZY']);
  assert.deepEqual(result.writes,result.disk);
  assert.deepEqual(result.drafts,[null,null]);
});

test('a late clear reply cannot retire the next manual edit',async t=>{
  const desk=await fixture(t);
  await desk.mode('manual');
  await desk.append('B');
  await until(async()=>(await desk.draft())?.text==='AB','first manual draft');
  await desk.arm('put-draft');
  await desk.editor().press(save);
  await desk.held('put-draft');
  assert.equal(await desk.disk(),'AB');
  assert.equal(await desk.draft(),null);
  await desk.append('C');
  await desk.mode('auto','manual');
  await desk.release();
  await delay(1350);
  const result=await desk.trace('after late clear');
  assert.equal(result.disk,'AB');
  assert.equal(result.draft,'ABC');
  assert.equal((await desk.draft()).revision,digest('AB'));
  await desk.restart();
  assert.deepEqual(await desk.editors(),['ABC']);
  await desk.editor().press(save);
  await desk.saved('ABC');
});

test('Read and Live Preview retain edits across an explicit save in automatic mode',async t=>{
  const desk=await fixture(t);
  await desk.arm();
  await desk.append('B');
  await desk.editor().press(save);
  await desk.held();
  await selectMode(desk.page,'Live Preview');
  await desk.append('C');
  await selectMode(desk.page,'Read');
  await desk.page.locator('.prose').getByText('ABC',{exact:true}).waitFor();
  await until(async()=>(await desk.draft())?.text==='ABC','draft while reading');
  await desk.page.keyboard.press(save);
  const pending=await desk.trace('read while pending');
  assert.equal(pending.disk,'AB');
  assert.deepEqual(pending.writes,['AB']);
  await desk.release();
  await desk.saved('ABC');
  await selectMode(desk.page,'Edit');
  const final=await desk.trace('back to edit');
  assert.deepEqual(final.writes,['AB','ABC']);
  assert.deepEqual(final.editors,['ABC']);
});

test('closing a clean undo drains the previous draft before reopening',async t=>{
  const desk=await fixture(t);
  const {page,button,editor,append,trace}=desk;
  await desk.mode('manual');
  await desk.arm('put-draft');
  await append('B');
  await desk.held('put-draft');
  await editor().press(undo);
  await trace('clean undo with AB reply held');
  await button('Close Alpha.md').click();
  // If close waits for its own queue, release it before the UI can reopen.
  // The earlier renderer removed the tab immediately and accepted a new edit.
  const dismissed=await button('Close Alpha.md').waitFor({state:'detached',timeout:600}).then(()=>true,()=>false);
  if(!dismissed){
    await desk.release();
    await button('Close Alpha.md').waitFor({state:'detached'});
  }
  await button('Laboratory').waitFor();
  await button('Laboratory').click();
  await page.getByRole('option').filter({has:page.getByText('Alpha.md',{exact:true})}).dblclick();
  await selectMode(page,'Edit');
  await editor().waitFor();
  const reopened=await trace('reopened after clean undo');
  await editor().fill('ABC');
  await until(async()=>(await desk.draft())?.text==='ABC','replacement recovery draft');
  await trace('new draft before old reply check');
  if(dismissed)await desk.release();
  await delay(250);
  const final=await trace('new draft after old reply');
  assert.deepEqual(reopened.editors,['A']);
  assert.equal(final.draft,'ABC');
});
