import {selectMode,waitSaved} from './document-ui.mjs';
// Standalone DD-0A. Use the compiled app and a separate temporary profile per scenario.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp, mkdir, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {oathReview} from '../contracts/oath-scope.cjs';
import {DeviceDrafts} from '../main/drafts.cjs';

const start=Date.parse('2026-09-07T08:00:00Z'), at=minutes=>start+minutes*60000;
const before=process.argv.includes('--before');
const trace=[];
const record=(event,data={})=>{trace.push({event,...data});console.log(event,JSON.stringify(data));};
const build=path.resolve('build/app');
const alpha='Projects/Laboratory/Alpha.md', bravo='Projects/Laboratory/Bravo.md', outside='Projects/Other/Outside.md';
const shared='Resources/Research/Source/Shared.md', anchor='Projects/Laboratory/Anchor.md';
const fresh='Projects/Laboratory/Fresh.md';
const id=()=>crypto.randomUUID();

// Hold an IPC reply AFTER the work transaction, allowing a real scope transition to complete.
// The draft read gate instead pauses inside the authorization boundary.
const entry=`const {app,ipcMain}=require('electron');
const RealDate=Date, fixture=globalThis.fixture={now:Number(process.env.REVIEW_TIME),requests:[],close:[]};
globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[fixture.now]));}
  static now(){return fixture.now;}
};
app.setAppPath(process.env.REVIEW_APP);
const drafts=require(process.env.REVIEW_APP+'/main/drafts.cjs').DeviceDrafts.prototype;
const put=drafts.put, get=drafts.get;
const fs=require('node:fs/promises'), rename=fs.rename;
fs.rename=async function(source,target){
  if (target===fixture.failedKey) {
    fixture.rejected=true;
    throw Error('Injected destination draft failure');
  }
  return rename(source,target);
};
drafts.put=async function(lib,file,value,...rest){
  if(file===fixture.queue){
    fixture.queue=null;
    this.enqueue(()=>fixture.accessGate.promise);
    fixture.queued=true;
    const verify=lib.verifyNote;
    lib.verifyNote=async function(...args){
      lib.verifyNote=verify;
      const result=await verify.apply(lib,args);
      fixture.verified=result.matches;
      await fixture.accessGate.promise;
      return result;
    };
  }
  if(fixture.fail && value && file===fixture.fail){
    fixture.rejected=true;
    throw Error('Injected recovery draft failure');
  }
  return put.call(this,lib,file,value,...rest);
};
drafts.get=async function(...args){
  const result=await get.apply(this,args);
  if(fixture.read && fixture.read===args[1]){
    fixture.read=null;fixture.readHeld=true;await fixture.readGate.promise;
  }
  return result;
};
const register=ipcMain.handle.bind(ipcMain);
ipcMain.handle=(channel,handler)=>register(channel,async(event,...args)=>{
  if(channel==='save-note')fixture.requests.push([args[1],args[2]]);
  if(channel==='close-answer')fixture.close.push(args[0]);
  const reply=await handler(event,...args);
  if(channel==='save-note' && fixture.hold && !reply.error){
    fixture.hold=false;fixture.written=true;await fixture.gate.promise;
  }
  return reply;
});
require(process.env.REVIEW_APP+'/main/app.cjs');`;

async function until(check,label){
  for(let i=0;i<160;i++){if(await check())return;await delay(50);}
  throw Error('Timed out waiting for '+label);
}
async function exercise(scenario){
  const tmp=await mkdtemp(path.join(await realpath(tmpdir()),'itacan-auth-'));
  const library=path.join(tmp,'Library'),profile=path.join(tmp,'profile'),second=path.join(tmp,'Second');
  let app,page;
  const errors=[];
  try{
    await Promise.all([mkdir(library),mkdir(profile),mkdir(second)]);
    const lib=await openLibrary(library,true),store=new LibraryWork(lib,false,{now:()=>start});
    const lab=await lib.create('Projects','Laboratory','folder'),other=await lib.create('Projects','Other','folder');
    const folder=await lib.create('Resources/Research','Source','folder');
    await store.command('workspace','attach',{project:lab,folder});
    for(const [name,text] of [['Alpha','A'],['Bravo','B'],['Anchor','Plan item']])await lib.create(lab,name,'note',text);
    await lib.create(other,'Outside','note','O');
    await lib.create(folder,'Shared','note','S');
    await store.command('settings','save',{editorMode:'source',saveMode:scenario==='handoff'?'auto':'manual'});
    if(scenario!=='guards'){
      const {plan}=await store.command('plan','start',{newId:id(),operationId:id(),note:'Morning',items:[{kind:'note',ref:anchor}]});
      if(scenario==='handoff')for(const minute of [1,2]){
        const stamp=new Date(at(minute)).toISOString();
        await store.command('plan','schedule',{operationId:id(),newId:id(),assignedAt:stamp,timeZone:'UTC',
          day:stamp.slice(0,10),localTime:stamp.slice(11,16),note:'Next '+minute,items:[{kind:'workspace',ref:other}]});
      }
      const entryIds=plan.entries.map(e=>e.id);
      await store.command('oath','start',{planId:plan.id,expectedRevision:plan.revision,entryIds,
        review:oathReview(store.latest,plan,entryIds),minutes:1,operationId:id(),nextStart:store.latest.scheduledPlans[0]?.assignedAt??null});
    }
    await writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:library}));
    await writeFile(path.join(tmp,'entry.cjs'),entry);
    const env={...process.env,REVIEW_TIME:String(start),REVIEW_APP:build};
    delete env.ELECTRON_RUN_AS_NODE;
    app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,path.join(tmp,'entry.cjs')]});
    page=await app.firstWindow();page.setDefaultTimeout(7500);
    page.on('pageerror',error=>errors.push(error.message));
    await page.context().setOffline(true);
    await page.clock.setFixedTime(new Date(start));
    const btn=(name,root=page)=>root.getByRole('button',{name,exact:true});
    const click=name=>btn(name).click(),dialog=()=>page.locator('dialog[open]').last();
    const action=name=>btn(name,dialog()).click();
    const item=name=>page.getByRole('menuitem',{name,exact:true}).click();
    const row=name=>page.getByRole('option').filter({has:page.getByText(name,{exact:true})});
    const rail=name=>btn(name,page.locator('.file-tree'));
    const source=()=>page.getByRole('textbox',{name:'Markdown source'});
    const settle=()=>page.waitForFunction(()=>!document.querySelector('#application').inert);
    const note=file=>readFile(path.join(library,file),'utf8');
    const disk=async()=>JSON.parse(await note('itacan-work.json'));
    const drafts=new DeviceDrafts(profile);
    const draft=async file=>(await drafts.read(lib,file))?.text??null;
    // Do not repeatedly open a Windows file during its replacement. Check
    // renderer completion first, then inspect the real file and draft.
    async function saved(text) {
      await waitSaved(page);
      assert.equal(await note(alpha),text);
      await backed(alpha,null);
    }
    const backed=(file,text)=>until(async()=>await draft(file)===text,'device draft '+file+' = '+text);
    const value=key=>app.evaluate((_,key)=>globalThis.fixture[key],key);
    const hold=()=>app.evaluate(()=>{const f=globalThis.fixture;f.hold=true;f.written=false;f.gate=Promise.withResolvers();});
    const release=()=>app.evaluate(()=>globalThis.fixture.gate.resolve());
    const requestClose=()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());
    async function advance(minutes){
      await page.clock.setFixedTime(new Date(at(minutes)));
      await app.evaluate(({powerMonitor},now)=>{globalThis.fixture.now=now;powerMonitor.emit('resume');},at(minutes));
      await btn('The Oath · Fulfilled').waitFor();
    }
    async function endOath(){
      await click('The Oath · Fulfilled');await action('End Oath');await action('Done');
      await until(async()=>!(await disk()).oath,'release');
    }
    async function open(){
      await page.locator('.collection-card[data-path="Projects/Laboratory"]').click();
      await row('Alpha.md').dblclick();await source().waitFor();await settle();
    }
    await btn('Expand Plan').waitFor();
    const session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
    async function hidden(){
      await page.locator('.desk').waitFor({state:'detached'});
      await btn('Expand Plan').waitFor();
      assert.equal(await source().count(),0);
      assert.doesNotMatch(await page.locator('body').innerText(),/Alpha\.md|private draft/i);
    }
    async function denied(tag,file,expected){
      const blocked=await page.evaluate(async({session,file,revision})=>{
        const api=window.itacan,results={};
        for(const [key,call] of Object.entries({
          read:()=>api.readNote(session,file),save:()=>api.saveNote(session,file,'forbidden',revision),
          ...(api.verifyNote ? {verify:()=>api.verifyNote(session,file,'A',{newline:'\n',bom:false})} : {}),
          get:()=>api.getDraft(session,file),put:()=>api.putDraft(session,file,{text:'forbidden',revision}),
          clear:()=>api.putDraft(session,file,null)
        })){
          try{await call();results[key]='ALLOWED';}catch(error){results[key]=error.message;}
        }
        return results;
      },{session,file,revision:(await lib.readNote(file)).revision});
      for(const reason of Object.values(blocked))assert.match(reason,expected);
      record(tag,{file,blocked});
    }
    await open();
    if(scenario==='guards'){
      async function guard(file,choice='Cancel'){
        const prompt=page.getByRole('dialog',{name:'Save your changes?'});
        await prompt.waitFor();assert.equal(await prompt.locator('.dialog-description').textContent(),file);
        await btn(choice,prompt).click();await prompt.waitFor({state:'detached'});
      }
      async function cancel(tag){
        await guard(alpha);await settle();
        assert.equal(await source().innerText(),'dirty Alpha');
        assert.equal(await note(alpha),'A');assert.equal(await draft(alpha),'dirty Alpha');
        record(tag,{choice:'Cancel',disk:'A',editor:'dirty Alpha',recovery:'dirty Alpha'});
      }
      const restore=async()=>{await click('Presets');await item('Restore Single');};
      await click('Presets');await item('Save as new preset');
      await dialog().getByLabel('Name',{exact:true}).fill('Single');await action('Save');await dialog().waitFor({state:'hidden'});
      await source().fill('dirty Alpha');await backed(alpha,'dirty Alpha');
      await rail('Bravo.md').click();await cancel('replace');
      await page.keyboard.press('Control+w');await cancel('final tab');
      await page.locator('.tabs [data-path]').click({button:'right'});await item('Close pane');await cancel('pane');
      await click('Home');await click('Last File');await source().waitFor();await settle();
      assert.equal(await source().innerText(),'dirty Alpha');
      await click('Workspace');await click('Last File');await source().waitFor();await settle();
      assert.equal(await source().innerText(),'dirty Alpha');
      await rail('Bravo.md').click({button:'right'});await item('Open in…');await item('New tab');
      await btn('Close Bravo.md').waitFor();await settle();
      await source().fill('dirty Bravo');await backed(bravo,'dirty Bravo');
      await restore();await guard(bravo);await settle();assert.equal(await source().innerText(),'dirty Bravo');
      await restore();await guard(bravo,'Discard');await btn('Close Bravo.md').waitFor({state:'detached'});
      await source().waitFor();await settle();assert.equal(await source().innerText(),'dirty Alpha');
      await backed(bravo,null);assert.equal(await note(bravo),'B');
      record('Home and Workspace Last File, then Preset',{retained:await draft(alpha),excluded:'Cancel, then Discard',bravo:await note(bravo)});
      await click('Workspace');
      await row('Alpha.md').click({button:'right'});await item('Delete');await action('Cancel');
      const collision=await page.evaluate(async({session,alpha,lab})=>{
        try{await window.itacan.moveItem(session,alpha,lab,'Bravo.md',false);}
        catch(error){return error.message;}
      },{session,alpha,lab});
      assert.match(collision,/already/);assert.equal(await note(alpha),'A');assert.equal(await note(bravo),'B');
      await row('Alpha.md').click({button:'right'});await item('Rename');
      const name=page.getByRole('textbox',{name:'Item name'});
      await name.fill('Fresh');await name.press('Enter');await row('Fresh.md').waitFor();
      await backed(fresh,'dirty Alpha');await backed(alpha,null);
      assert.equal(await note(fresh),'A');await assert.rejects(note(alpha),{code:'ENOENT'});
      await click('Last File');await source().waitFor();await settle();assert.equal(await source().innerText(),'dirty Alpha');
      record('managed fresh rename',{collision,deleted:false,disk:await note(fresh),recovery:await draft(fresh),oldDraft:await draft(alpha)});

      await hold();await page.keyboard.press('Control+s');await until(()=>value('written'),'held save');
      await source().fill('latest Alpha');await backed(fresh,'latest Alpha');
      await requestClose();
      await page.waitForFunction(()=>document.querySelector('#application').inert);
      assert.equal(await note(fresh),'dirty Alpha');assert.equal((await value('close')).length,0);
      await release();await guard(fresh);await settle();await until(async()=>(await value('close')).at(-1)===false,'quit veto');
      assert.equal(await source().innerText(),'latest Alpha');await backed(fresh,'latest Alpha');
      record('ordinary close while reply pending',{choice:'Cancel',disk:await note(fresh),recovery:await draft(fresh)});
      const otherLib=await openLibrary(second,true);
      await otherLib.create('Projects','Laboratory','folder');await otherLib.create(lab,'Fresh','note','different library');
      await app.evaluate(({dialog},second)=>{
        globalThis.fixture.picks=0;
        dialog.showOpenDialog=async()=>{globalThis.fixture.picks++;return {canceled:false,filePaths:[second]};};
      },second);
      await click('Settings');await action('Files & Data');await action('Switch library');await guard(fresh);
      assert.equal(await value('picks'),0);assert.equal(await draft(fresh),'latest Alpha');
      // Start a real read before the switch. Hold only its result inside the production handler.
      await app.evaluate((_,file)=>{globalThis.fixture.read=file;globalThis.fixture.readGate=Promise.withResolvers();},fresh);
      await page.evaluate(({session,fresh})=>{
        window.heldRead=window.itacan.getDraft(session,fresh).then(()=>false,error=>error.message);
      },{session,fresh});
      await until(()=>value('readHeld'),'draft read');
      await action('Switch library');await guard(fresh,'Save');await until(async()=>await value('picks')===1,'picker');
      await page.waitForFunction(async old=>(await window.itacan.home()).library.session!==old,session);
      await app.evaluate(()=>globalThis.fixture.readGate.resolve());
      const delayed=await page.evaluate(()=>window.heldRead);
      record('draft read held across session change',{refused:!!delayed});
      assert.match(delayed,/library changed/i);
      assert.equal(await note(fresh),'latest Alpha');await backed(fresh,null);
      await denied('stale session',fresh,/library changed/i);
      assert.equal((await otherLib.readNote(fresh)).text,'different library');
      assert.equal(await note(fresh),'latest Alpha');assert.equal(await draft(fresh),null);
      record('switch after Cancel then Save',{first:await note(fresh),second:(await otherLib.readNote(fresh)).text,delayed});
      await settle();await page.locator('.collection-card[data-path="Projects/Laboratory"]').click();
      await row('Fresh.md').dblclick();await selectMode(page,'Edit');await source().fill('saved at quit');
      await until(async()=>(await drafts.read(otherLib,fresh))?.text==='saved at quit','second library draft');
      const child=app.process(),exit=once(child,'exit');
      await requestClose();await guard(fresh,'Save');
      const skip=btn('Close without reporting',dialog());
      await Promise.race([exit,skip.waitFor().then(()=>skip.click()).catch(()=>{})]);
      await until(()=>child.exitCode!==null,'application exit');
      assert.equal(child.exitCode,0);app=null;
      assert.equal((await otherLib.readNote(fresh)).text,'saved at quit');
      assert.equal(await drafts.read(otherLib,fresh),null);
      record('normal exit',{exitCode:0,disk:'saved at quit',draft:null});
    }else if(scenario==='handoff'){
      await denied('active',outside,/Oath/i);
      await source().fill('active edit');await page.keyboard.press('Control+s');
      await saved('active edit');
      await page.evaluate(async({session,shared})=>{
        const api=window.itacan,source=await api.readNote(session,shared);
        await api.saveNote(session,shared,'permitted attachment',source.revision);
      },{session,shared});
      assert.equal(await note(shared),'permitted attachment');
      await advance(1);await click('Continue current Plan');
      await until(async()=>!!(await disk()).scheduledPlans[0]?.deferredOathId,'continued Oath');
      assert.deepEqual((await disk()).oath.owners,[lab]);
      await denied('fulfilled and continuing',outside,/Oath/i);
      await advance(2);await btn('Update Plan').waitFor();
      await hold();await source().fill('committed before handoff');
      await until(()=>value('written'),'automatic write before handoff');
      assert.equal(await note(alpha),'committed before handoff');
      await source().fill('private draft after handoff');await backed(alpha,'private draft after handoff');
      record('held automatic reply',{disk:await note(alpha),draft:await draft(alpha)});
      await click('Update Plan');
      await until(async()=>(await disk()).oath.owners.includes(other),'authorized handoff');
      await hidden();
      await release();
      await delay(1300); // Cross the real inactivity interval while the new scope applies.
      assert.equal(await note(alpha),'committed before handoff');
      assert.equal(await draft(alpha),'private draft after handoff');
      const attempts=(await value('requests')).filter(([file])=>file===alpha);
      record('restricted after held reply',{attempts,owners:(await disk()).oath.owners,editorMounted:false});
      assert.deepEqual(attempts.map(([,text])=>text),['active edit','committed before handoff']);
      await denied('handoff excludes previous Project',alpha,/Oath/i);
      await denied('handoff excludes attached Resource',shared,/Oath/i);
      assert.equal(await note(shared),'permitted attachment');
      assert.equal(await draft(alpha),'private draft after handoff');
      await page.evaluate(async({session,outside})=>{
        const api=window.itacan,record=await api.readNote(session,outside);
        await api.saveNote(session,outside,'successor edit',record.revision);
      },{session,outside});
      assert.equal(await note(outside),'successor edit');
      await hidden();await endOath();
      await open();assert.equal(await source().innerText(),'private draft after handoff');
      await saved('private draft after handoff');
      record('explicit release',{disk:await note(alpha),draft:await draft(alpha),successor:await note(outside)});
    }else if(scenario==='transfer'){
      await advance(1);
      await source().fill('private draft on transfer');
      await backed(alpha,'private draft on transfer');
      await click('Workspace');
      // DD-0B protects the destination before renaming. Fail the actual
      // replacement at that device key, then prove the prior route is usable.
      await app.evaluate((_,key)=>{globalThis.fixture.failedKey=key;},drafts.file(lib,fresh));
      const renameNote=async()=>{
        await row('Alpha.md').click({button:'right'});await item('Rename');
        const name=page.getByRole('textbox',{name:'Item name'});
        await name.fill('Fresh');await name.press('Enter');
        return name;
      };
      const name=await renameNote();
      await until(()=>value('rejected'),'controlled transfer failure');
      await page.locator('#message').filter({hasText:'recovery draft could not be transferred'}).waitFor();
      assert.equal(await draft(fresh),null);
      assert.equal(await draft(alpha),'private draft on transfer');
      assert.equal(await note(alpha),'A');
      await assert.rejects(note(fresh),{code:'ENOENT'});
      await name.press('Escape');
      await click('Last File');await source().waitFor();await settle();
      assert.equal(await source().innerText(),'private draft on transfer');
      // Keep the original close-veto check with a genuinely unprotected newer edit.
      await app.evaluate((_,file)=>{Object.assign(globalThis.fixture,{fail:file,rejected:false,failedKey:null});},alpha);
      await source().fill('private draft after refusal');
      await until(()=>value('rejected'),'failed subsequent edit backup');
      await rename(path.join(library,anchor),path.join(library,lab,'Unavailable.md'));
      await advance(1.5);
      await until(async()=>(await disk()).oath.owners.length===0,'missing pledged item');
      await hidden();
      await requestClose();
      await until(async()=>(await value('close')).at(-1)===false,'restricted transfer close veto');
      record('failed recovery transfer',{oldDraft:await draft(alpha),freshDraft:await draft(fresh),disk:await note(alpha),quitVeto:true});
      await app.evaluate(()=>{globalThis.fixture.fail=null;});
      await endOath();await backed(alpha,'private draft after refusal');
      await open();assert.equal(await source().innerText(),'private draft after refusal');
      await click('Workspace');await renameNote();await row('Fresh.md').waitFor();
      await backed(fresh,'private draft after refusal');await backed(alpha,null);
      assert.equal(await note(fresh),'A');
      record('restored transfer protection',{freshDraft:await draft(fresh),oldDraft:await draft(alpha)});
    }else{
      await advance(1);
      await app.evaluate((_,file)=>{globalThis.fixture.fail=file;},alpha);
      await source().fill('private draft without backup');
      await until(()=>value('rejected'),'controlled draft failure');
      assert.equal(await draft(alpha),null);
      assert.equal(await note(alpha),'A');
      if (!before) {
        // Both requests start while authorized. Pause the draft queue and hold the
        // matching verification result inside the main-process boundary.
        await app.evaluate((_,file)=>{
          globalThis.fixture.queue=file;
          globalThis.fixture.accessGate=Promise.withResolvers();
        },bravo);
        await page.evaluate(({session,bravo,revision})=>{
          window.queuedDraft=window.itacan.putDraft(session,bravo,{text:'queued',revision}).then(()=>false,error=>error.message);
        },{session,bravo,revision:(await lib.readNote(bravo)).revision});
        await until(()=>value('queued'),'queued draft');
        await page.evaluate(({session,bravo})=>{
          window.verification=window.itacan.verifyNote(session,bravo,'B',{newline:'\n',bom:false}).then(()=>false,error=>error.message);
        },{session,bravo});
        await until(()=>value('verified'),'held verification');
      }
      const prompt=page.getByRole('dialog',{name:'Save your changes?'});
      if (!before) {
        await page.keyboard.press('Control+w');
        await prompt.waitFor();
        assert.equal(await prompt.locator('.dialog-description').textContent(),alpha);
      }
      // The pledged sibling disappears. The editor file still exists. Scope loss is involuntary.
      await rename(path.join(library,anchor),path.join(library,lab,'Unavailable.md'));
      await advance(1.5);
      await until(async()=>(await disk()).oath.owners.length===0,'missing pledged item');
      if (!before) {
        await prompt.waitFor({state:'detached'});
        record('scope contraction withdrew close prompt',{visible:false});
      }
      await hidden();
      if (!before) {
        await app.evaluate(()=>globalThis.fixture.accessGate.resolve());
        const [queued,verification]=await page.evaluate(()=>Promise.all([window.queuedDraft,window.verification]));
        assert.match(queued,/Oath/i);assert.match(verification,/Oath/i);
        assert.equal(await draft(bravo),null);
        record('scope changed during verification and queued write',{queued,verification,bravoDraft:await draft(bravo)});
      }
      await denied('involuntary contraction',alpha,/Oath/i);
      const child=app.process();
      await requestClose();
      await until(async()=>child.exitCode!==null || (await value('close').catch(()=>[])).at(-1)===false,'restricted close decision');
      record('restricted close after backup failure',{exitCode:child.exitCode,disk:await note(alpha),draft:await draft(alpha)});
      assert.equal(child.exitCode,null);
      const message=await page.locator('#message').innerText();
      assert.match(message,/recovery draft/i);assert.doesNotMatch(message,/Alpha|Laboratory|private draft/);
      await hidden();
      record('backup failure and involuntary restriction',{disk:await note(alpha),draft:await draft(alpha),message,quitVeto:true});
      await app.evaluate(()=>{globalThis.fixture.fail=null;});
      await endOath();await backed(alpha,'private draft without backup');
      await open();assert.equal(await source().innerText(),'private draft without backup');
      assert.equal(await note(alpha),'A');
      await page.keyboard.press('Control+s');
      await saved('private draft without backup');
      record('access and draft protection restored',{disk:await note(alpha),draft:await draft(alpha)});
    }
    assert.deepEqual(errors,[]);
  }catch(error){
    if(page&&!page.isClosed())console.error((await page.locator('body').innerText()).slice(-800));
    throw error;
  }finally{
    if(app){
      await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
      await app.close().catch(()=>{});
    }
    await rm(tmp,{recursive:true,force:true,maxRetries:3});
  }
}

const identities={};
for(const file of ['public/app.js','main/app.cjs','main/drafts.cjs','main/files.cjs','main/library.cjs'])
  identities[file]=createHash('sha256').update(await readFile(path.join(build,file))).digest('hex');
const failures=[];
for(const name of before?['guards','handoff','backup']:['guards','handoff','backup','transfer']){
  try{await exercise(name);}
  catch(error){failures.push(error);record('failed',{scenario:name,reason:error.name});}
}
if(process.argv.includes('--evidence')||process.argv.includes('--before')){
  const output='docs/document-desk-refinement/dd-0b/drafts';
  await mkdir(output,{recursive:true});
  await writeFile(path.join(output,before?'baseline-replay.json':'authorization.json'),JSON.stringify({identities,trace},null,2)+'\n',{flag:before?'wx':'w'});
}
if(failures.length)throw new AggregateError(failures,'Document authorization');
