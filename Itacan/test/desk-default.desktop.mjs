// Run after the production build. Use --before only on the approved DD-4 build.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import electron from 'electron';
import {chromium,_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';

const before=process.argv.includes('--before');
const output=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
if(output)await fs.mkdir(output,{recursive:true});
const hash=data=>createHash('sha256').update(data).digest('hex');
const appHash=hash(await fs.readFile('build/app/public/app.js')),cssHash=hash(await fs.readFile('build/app/public/app.css'));
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-mode-'));
const project='Projects/Field journal',file=project+'/Survey.md',second=project+'/Follow-up.md';
const text='# River survey\n\nCompare **July** and *August* at the eastern station.\n\n- [x] Read the gauge\n- [ ] Check the marker\n\nThe current model is $q = av$.\n\n| Month | Level |\n| --- | ---: |\n| July | 2.4 |\n| August | 2.7 |\n';
const modes={live:'Live Preview',source:'Edit',read:'Read'};
const shots=[],observations=[],errors=[],external=[];
let app,page,host,browser,profile,root,id;
const button=name=>page.getByRole('button',{name,exact:true});
const loc=s=>page.locator(s);
const full=f=>path.join(root,f);
const state=async()=>JSON.parse(await fs.readFile(full('itacan-work.json'),'utf8'));
const saved=async()=> (await state()).settings?.editorMode??null;
async function ready(){
  await page.waitForFunction(()=>!document.querySelector('#application').inert);
  await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
}
async function shot(name,title){
  if(!output)return;
  await ready();
  const bytes=await page.screenshot();
  shots.push({name:name+'.png',title,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),sha256:hash(bytes)});
  await fs.writeFile(path.join(output,name+'.png'),bytes);
}
async function launch(ordinary=false){
  if(ordinary){
    const cmd='call "Open Itacan.cmd" "--user-data-dir='+profile+'" --enable-automation --remote-debugging-address=127.0.0.1 --remote-debugging-port=0';
    assert.equal(spawnSync('cmd.exe',['/d','/c',cmd],{windowsHide:true,windowsVerbatimArguments:true,stdio:'ignore',timeout:15000}).status,0);
    for(let i=0;i<120&&!browser;i++){
      try{
        const port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];
        browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
      }catch{await delay(150);}
    }
    assert.ok(browser);host=await browser.newBrowserCDPSession();
    const {arguments:args}=await host.send('Browser.getBrowserCommandLine');
    assert.ok(args.includes('--itacan-dev') && args.includes('--user-data-dir='+profile));
    const context=browser.contexts()[0];page=context.pages()[0]||await context.waitForEvent('page');
  }else{
    const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
    app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
    page=await app.firstWindow();
  }
  page.setDefaultTimeout(6200);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.context().setOffline(true);
  await button('Field journal').waitFor();
  await page.setViewportSize({width:1360,height:910});await ready();
}
async function close(){
  if(browser){
    if(host&&browser.isConnected()){
      const closing=host.send('Browser.close').catch(()=>{});
      const skip=button('Close without reporting');
      await skip.waitFor({timeout:3500}).catch(()=>{});
      if(!page.isClosed()&&await skip.isVisible())await skip.evaluate(b=>requestAnimationFrame(()=>b.click()));
      await Promise.race([closing,delay(2500)]);
    }
    await browser.close();browser=host=null;
    await delay(500);
  }
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));
    await app.close();app=null;
  }
}
async function check(mode,stage,name=file){
  await loc('.tabs [data-path="'+name+'"]').waitFor();await ready();
  await loc({live:'.source.is-live:visible .cm-content',source:'.source:not(.is-live):visible .cm-content',read:'.prose:visible'}[mode]).waitFor();
  if(name===file&&mode==='live')await loc('.live-table table').waitFor();
  if(stage==='new'&&(id==='fresh'||(!before&&['read','source'].includes(id))))await shot(id,'New view · '+modes[mode]+' · '+id);
  await loc('.document-menu').click();
  const checked=await loc('[role=menuitemradio][aria-checked=true]').allTextContents();
  assert.deepEqual(checked,[modes[mode]]);
  if(id==='fresh'&&stage==='new')await shot('checked','Initial document menu · '+modes[mode]);
  await page.keyboard.press('Escape');
  await page.waitForFunction(async ([file,mode])=>{
    const a=window.itacan,lib=(await a.home()).library,p=(await a.work(lib.session)).lastLayout?.panes[0];
    return p?.file===file&&p.edit===mode;
  },[name,mode==='live'?'live':mode==='source']);
  const p=(await state()).lastLayout.panes[0];
  observations.push({id,stage,checked:checked[0],file:name,recorded:p.edit,persisted:await saved()});
}
async function settings(mode){
  await button('Settings').click();
  const dialog=page.getByRole('dialog',{name:'Settings'});
  await dialog.getByRole('button',{name:'Editing',exact:true}).click();
  const field=dialog.getByLabel('Default document mode',{exact:true});
  assert.equal(await field.inputValue(),mode);
  const options=await field.locator('option').evaluateAll(nodes=>nodes.map(x=>[x.value,x.textContent]));
  assert.deepEqual(options.map(x=>x[0]),Object.keys(modes));
  if(!before)assert.deepEqual(Object.fromEntries(options),modes);
  if(id==='fresh')await shot('settings','Editing preference · '+modes[mode]);
  observations.push({id,stage:'settings',selected:mode,options});
  await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();await ready();
}
async function run(kind){
  id=kind;root=path.join(temp,id,'Library');profile=path.join(temp,id,'Profile');
  await fs.mkdir(root,{recursive:true});await fs.mkdir(profile);
  const lib=await openLibrary(root,true),work=new LibraryWork(lib);
  await fs.mkdir(full(project),{recursive:true});
  await fs.writeFile(full(file),text);await fs.writeFile(full(second),'# Next visit\n\nInspect the gauge.\n');
  if(id!=='fresh')await work.command('settings','save',id==='missing'?{readingWidth:'Wide'}:{editorMode:id});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
  const value=id in modes?id:null,mode=value??(before?'read':'live');
  const seed=await state().catch(e=>{if(id==='fresh'&&e.code==='ENOENT')return null;throw e;});
  const initial=seed?.settings?.editorMode??null;assert.equal(initial,value);
  if(id==='missing')assert.equal((await state()).settings.readingWidth,'Wide');
  observations.push({id,stage:'seed',initial,hasRecord:!!seed,hasSettings:!!seed?.settings,device:['directory'],launcher:id==='fresh'});
  await launch(id==='fresh');
  await button('Field journal').click();
  const row=page.getByRole('option').filter({has:page.getByText('Survey.md',{exact:true})});
  await row.dblclick();await check(mode,'new');await settings(mode);
  let expected=text;
  if(id==='fresh'&&!before){
    const editor=loc('.cm-content');
    await editor.press('Control+End');await page.keyboard.press('Enter');await page.keyboard.insertText('Water was clear.');
    expected+='\nWater was clear.';
    for(let i=0;i<80&&await fs.readFile(full(file),'utf8')!==expected;i++)await delay(60);
    assert.deepEqual(await fs.readFile(full(file)),Buffer.from(expected));
    observations.push({id,stage:'Automatic',original:hash(text),bytes:hash(expected)});
    await page.keyboard.press('Control+w');await loc('.desk').waitFor({state:'detached'});
    await button('Field journal').click();await row.dblclick();await check(mode,'after close');
  }
  assert.equal(await saved(),value);
  await close();await launch();
  await button('Last File').click();await check(mode,'restart');
  await loc('.tree-entry[data-path="'+second+'"]').click();await check(mode,'new after restart',second);
  assert.deepEqual(await fs.readFile(full(file)),Buffer.from(expected));
  assert.equal(await saved(),value);await close();
  console.log('PASS',id,mode);
}
try{
  for(const kind of ['fresh','missing','read','live','source'])await run(kind);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  assert.equal(hash(await fs.readFile('build/app/public/app.js')),appHash);
  if(output)await fs.writeFile(path.join(output,'results.json'),JSON.stringify({before,appHash,cssHash,shots,observations,errors,external},null,2));
}catch(error){
  if(page&&!page.isClosed()&&output)await shot('error','Failure').catch(()=>{});
  console.log(id,observations.at(-1),errors);throw error;
}finally{
  await close();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
