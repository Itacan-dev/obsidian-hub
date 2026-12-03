// Run from the standalone directory. See README for the argument order.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {mkdir, mkdtemp, readFile, rm, writeFile, appendFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {_electron} from 'playwright-core';

const require = createRequire(import.meta.url);
const [rootArg, scenario, label, id, outputArg] = process.argv.slice(2);
const root = path.resolve(rootArg), output = path.resolve(outputArg);
await mkdir(output,{recursive:true});
const env = {...process.env};
delete env.ELECTRON_RUN_AS_NODE;
const scratch = await mkdtemp(path.join(tmpdir(),'itacan-4c-trial-'));
const library = path.join(scratch,'Library'), profile = path.join(scratch,'Profile');
const record = {label,scenario,id,start:new Date().toISOString(),errors:[]};
let app, page, companion, companionDone, companionLog='';
const button = name => page.getByRole('button',{name,exact:true});
const item = name => page.getByRole('menuitem',{name,exact:true});
const dialog = () => page.getByRole('dialog').last();
const cards = () => page.locator('.project-grid .collection-card').evaluateAll(nodes=>nodes.map(el=>el.dataset.path));
async function disk(){
  const state=JSON.parse(await readFile(path.join(library,'itacan-work.json'),'utf8'));
  return {revision:state.revision,order:state.projectOrder?.Active,presets:state.presets?.map(({name,layout})=>({name,files:layout.panes.map(p=>p.file)}))};
}
async function nameDialog(name, action){
  await dialog().getByLabel('Name',{exact:true}).fill(name);
  await dialog().getByRole('button',{name:action,exact:true}).click();
}
async function launch(){
  app=await _electron.launch({executablePath:require('electron'),env,args:['--user-data-dir='+profile,path.join(root,'build/app')]});
  page=await app.firstWindow(); page.setDefaultTimeout(8000);
  page.on('pageerror',e=>record.errors.push(e.message));
  await page.context().setOffline(true);
}
async function close(){
  if(!app)return;
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
  await app.close(); app=null;
}
async function observe(){
  await page.evaluate(()=>{
    const log=window.trialEvents=[];
    const desc=n=>n instanceof Element ? [n.tagName,n.className?.baseVal??n.className,n.closest('[data-path]')?.dataset.path,n.closest('button')?.innerText].filter(Boolean).join(' ').slice(0,120) : null;
    const rect=n=>n?.getBoundingClientRect().toJSON();
    for(const type of ['dragstart','dragover','drop','dragend','pointerdown','contextmenu','click','toggle','close','focus','blur']){
      addEventListener(type,e=>{
        if(log.length>300)return;
        log.push({t:Date.now(),type,target:desc(e.target),x:e.clientX,y:e.clientY,focused:document.hasFocus(),
          hit:desc(e.clientX!=null&&document.elementFromPoint(e.clientX,e.clientY)),targetBox:rect(e.target.closest?.('.collection-card')),
          dragMark:document.querySelector('[data-insert]')?.dataset.insert,
          scroll:[document.querySelector('#view')?.scrollTop,document.querySelector('.project-grid')?.scrollLeft],
          menu:document.querySelector('.action-menu:popover-open')?.innerText});
      },{capture:true,passive:true});
    }
  });
}
async function snapshot(){
  return page.evaluate(()=>{
    const rect=n=>n?.getBoundingClientRect().toJSON();
    return {t:Date.now(),focused:document.hasFocus(),visibility:document.visibilityState,active:document.activeElement?.outerHTML.slice(0,180),
      viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:document.querySelector('#view')?.scrollTop,
      menu:[...document.querySelectorAll('.action-menu:popover-open')].map(n=>({text:n.innerText,box:rect(n)})),
      cards:[...document.querySelectorAll('.project-grid .collection-card')].map(n=>({path:n.dataset.path,box:rect(n)})),
      messages:document.querySelector('#message')?.innerText,dialog:document.querySelector('dialog[open] h2')?.innerText};
  });
}
async function createProject(name){
  await button('New project').click(); await nameDialog(name,'Create'); await button(name).waitFor();
}
async function reopenDisk(){
  await close(); await launch();
}
async function traceMain(){
  // Wrap only the trial-owned class in the Electron main process. Record real completion.
  await app.evaluate(({app},mode)=>{
    const req=process.getBuiltinModule('node:module').createRequire(app.getAppPath()+'/package.json');
    const proto=req('./main/work.cjs').LibraryWork.prototype, original=proto.command;
    globalThis.trialCommands=[];
    proto.command=async function(group,action,data){
      const entry={group,action,start:Date.now()};
      globalThis.trialCommands.push(entry);
      if(mode==='gated-preset' && group==='layout' && action==='preset')
        await new Promise(resolve=>{globalThis.releaseTrialSave=resolve;});
      try {const result=await original.call(this,group,action,data);entry.revision=result.revision;return result;}
      finally {entry.end=Date.now();}
    };
  },scenario);
}
async function recoverMenu(){
  await page.keyboard.press('Escape');
  await button('Presets').click();
  record.reopenedMenu=await snapshot();
  await item('Field desk').click({button:'right'});
  await item('Rename').click(); await nameDialog('Review desk','Rename');
}
async function verifyPreset(){
  await button('Home').click(); await button('Presets').click();
  await item('Review desk').click();
  await page.getByRole('heading',{name:'Observation',exact:true}).waitFor();
  record.restored=await page.locator('.document-tab').allTextContents();
  record.disk=await disk();
  assert.deepEqual(record.disk.presets.map(p=>p.name),['Review desk']);
  await reopenDisk(); await button('Presets').click();
  await item('Review desk').click(); await page.getByRole('heading',{name:'Observation',exact:true}).waitFor();
}
try{
  await mkdir(library);
  if(scenario==='companion'){
    companion=spawn(process.execPath,['test/commitments.desktop.mjs'],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
    companion.stdout.on('data',d=>companionLog+=d);companion.stderr.on('data',d=>companionLog+=d);
    record.companionStart=Date.now();
    companionDone=new Promise(resolve=>companion.on('close',code=>{record.companionEnd=Date.now();resolve(code);}));
  }
  await launch();
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await button('Choose a folder').click();
  await createProject('Experiment');
  if(scenario.startsWith('short-')){
    await app.evaluate(({BrowserWindow})=>{
      const win=BrowserWindow.getAllWindows()[0];win.unmaximize();win.setContentSize(1024,768);
    });
    await page.waitForFunction(()=>innerWidth===1024 && innerHeight===768);
  }
  record.display=await app.evaluate(({BrowserWindow,screen})=>{
    const w=BrowserWindow.getAllWindows()[0];
    return {bounds:w.getContentBounds(),maximized:w.isMaximized(),display:screen.getDisplayMatching(w.getBounds()).scaleFactor,
      zoom:w.webContents.getZoomFactor(),versions:{electron:process.versions.electron,chrome:process.versions.chrome}};
  });
  const instrumented=['trace-card','trace-preset','gated-preset','quick-preset','companion','paired-card','short-card','short-preset'].includes(scenario);
  if(scenario.startsWith('short-'))assert.deepEqual([record.display.bounds.width,record.display.bounds.height],[1024,768]);
  if(scenario.includes('preset')){
    await writeFile(path.join(library,'Projects/Experiment/Observation.md'),'Field observation.\n');
    await button('Experiment').click();
    await page.getByRole('option').filter({has:page.getByText('Observation.md',{exact:true})}).dblclick();
    await page.getByRole('heading',{name:'Observation',exact:true}).waitFor();
    if(instrumented){await observe();await traceMain();}
    await button('Presets').click(); await item('Save as new preset').click();
    if(['quick-preset','fast-preset'].includes(scenario)){
      await dialog().getByLabel('Name',{exact:true}).fill('Field desk');
      const positions=[];
      for(const control of [dialog().getByRole('button',{name:'Save',exact:true}),button('Presets')]){
        const box=await control.boundingBox();
        positions.push({x:Math.floor(box.x+box.width/2),y:Math.floor(box.y+box.height/2)});
      }
      await app.evaluate(({BrowserWindow},points)=>{
        const web=BrowserWindow.getAllWindows()[0].webContents;
        for(const point of points){
          web.sendInputEvent({type:'mouseMove',...point});
          for(const type of ['mouseDown','mouseUp'])web.sendInputEvent({type,button:'left',clickCount:1,...point});
        }
      },positions);
    }else{
      await nameDialog('Field desk','Save');await button('Presets').click();
    }
    if(scenario==='gated-preset'){
      record.whilePending=await snapshot();
      await app.evaluate(()=>globalThis.releaseTrialSave());
    }
    record.step='field-right-click';record.targetStart=Date.now();
    await item('Field desk').click({button:'right'});
    record.step='rename';await item('Rename').click();await nameDialog('Review desk','Rename');
    record.target='pass';
    if(instrumented){record.events=await page.evaluate(()=>window.trialEvents);record.commands=await app.evaluate(()=>globalThis.trialCommands);}
    record.step='verify restore and reopen';await verifyPreset();
  }else{
    await createProject('Interaction lab');
    record.before=await snapshot();
    assert.deepEqual(record.before.cards.map(c=>c.path),['Projects/Experiment','Projects/Interaction lab']);
    if(instrumented){await observe();await traceMain();}
    record.step='drag';record.targetStart=Date.now();
    await button('Interaction lab').dragTo(button('Experiment'),{targetPosition:{x:3,y:24}});
    record.step='first card';
    await page.waitForFunction(()=>document.querySelector('.project-grid .collection-card')?.dataset.path==='Projects/Interaction lab');
    record.target='pass';record.after=await snapshot();
    if(instrumented){record.events=await page.evaluate(()=>window.trialEvents);record.commands=await app.evaluate(()=>globalThis.trialCommands);}
    record.step='verify persistence';record.disk=await disk();
    assert.deepEqual(record.disk.order,['Projects/Interaction lab','Projects/Experiment']);
    await reopenDisk();await button('Interaction lab').waitFor();
    assert.deepEqual(await cards(),record.disk.order);
  }
  record.outcome='pass';
}catch(e){
  record.outcome='fail';record.error=e.message.slice(0,1300);
  if(record.targetStart && !record.target)record.target='fail';
  if(page && !page.isClosed()){
    record.onFailure=await snapshot().catch(()=>null);
    record.diskOnFailure=await disk().catch(()=>null);
    record.events=await page.evaluate(()=>window.trialEvents).catch(()=>null);
    record.commands=await app.evaluate(()=>globalThis.trialCommands).catch(()=>null);
    const file=label+'-'+scenario+'-'+id+'.png';
    await page.screenshot({path:path.join(output,file)}).then(()=>record.screenshot=file).catch(()=>{});
    if(record.step==='field-right-click'){
      try{await recoverMenu();await verifyPreset();record.recovery='renamed, restored and reopened';}
      catch(problem){record.recovery=problem.message;}
    }
    if(record.step==='first card'){
      try{
        const target=button('Experiment'), size=await target.boundingBox();
        await button('Interaction lab').dragTo(target,{targetPosition:{x:Math.floor(size.width/4),y:Math.floor(size.height/2)}});
        await page.waitForFunction(()=>document.querySelector('.project-grid .collection-card')?.dataset.path==='Projects/Interaction lab');
        record.recovery={gesture:'left quarter, vertical midpoint',order:await cards(),disk:await disk()};
      }catch(problem){record.recovery=problem.message;}
    }
  }
}finally{
  await close();
  if(companionDone){record.companionExit=await companionDone;record.companionLog=companionLog.slice(-600);}
  record.end=new Date().toISOString();
  await appendFile(path.join(output,'trials.jsonl'),JSON.stringify(record)+'\n');
  await rm(scratch,{recursive:true,force:true});
  console.log(label,scenario,id,record.outcome,record.step,record.error?.split('\n')[0]||'');
}
