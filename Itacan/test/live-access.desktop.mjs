// From Itacan after build. A temporary Electron entry holds genuine replies after
// authorization. The fixture selects disposable Library folders and intercepts
// shell.openExternal before loading the app. No external URL leaves the process.
// Historical flags replay the relevant failures on their respective builds:
// --before (DD-3), --cached-before (0dbd49e4), --literal-before (544faf15).
import { _electron } from 'playwright-core';
import electron from 'electron';
import {mkdtemp,copyFile,writeFile,readFile,mkdir,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {oathReview} from '../build/app/contracts/oath-scope.cjs';
import {selectMode} from './document-ui.mjs';

const literalBefore=process.argv.includes('--literal-before');
const cachedBefore=process.argv.includes('--cached-before');
const before=process.argv.includes('--before');
const output=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await mkdtemp(path.join(await realpath(tmpdir()),'itacan-links-'));
const project='Projects/Review',resource='Resources/Research',folder=resource+'/Field material';
const note=project+'/Index.md',open=project+'/Observations.md',target=project+'/Station (2).md';
const attached=folder+'/Field notes.md',other=folder+'/Field index.md',album=project+'/Album.md';
const asset='examples/Field Library/Projects/Forest survey/canopy.jpg';
const root=path.join(temp,'Library'),next=path.join(temp,'Replacement');
const reference=project+'/Reference.md';
const referenceText=['---','intro: [Key](Observations.md)','---','','> [!NOTE]','> [Raw text](Observations.md)','','[Station][ref]','','[ref]: Observations.md "Titled station"','','| Site | Count |','| --- | --- |','| [Table target](Observations.md) | 3 |','','<https://example.invalid/ordinary>','',
  '| Channel | Status |','| --- | --- |','| [Mail](mailto:survey@example.invalid) | Closed |','',
  '[![Linked canopy](<frames/Tree canopy.jpg>)](Observations.md)'].join('\n');
const web='https://example.invalid/field?water=2&soil=3';
const index=[
  '# Field notebook','','[**Existing** view](Observations.md)',
  '[Escaped \\[station\\]](Station%20\\(2\\).md)',
  '[Section](Observations.md#measurements)','[Local section](#log)',
  '[Through Project](<../../Resources/Research/Field material/Field notes.md>)',
  '[Missing](Absent.md)','[Web]('+web+')','',
  '[[No resolver]]   [unfinished](open',...Array(35).fill('Field observations.\n'),'## Log','Entry at the estuary.'
].join('\n');
const albumText=['# Album','','![Canopy](<frames/Tree canopy.jpg>)',
    '![PNG](frames/drop.png) ![GIF](frames/wave.gif)','',
    '![Missing](frames/absent.jpg)  ![Broken](frames/bad.png)',
    '![Remote](https://example.invalid/ref.png)  ![[transclusion]]'].join('\n');
const delayed=['typing','reference','tab','mode','pane','library'];
const delayedFile=name=>project+'/Load '+name+'.md';
const delayedText=name=>'Field photograph\n\n![Delayed](frames/'+name+'.jpg)\n\n[Field data](Observations.md)';
const errors=[],trace=[],external=[],shell=[],responses=[];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const log=(event,data={})=>{trace.push({event,...data});console.log(event);};
let app,page,session;
const loc=s=>page.locator(s);
const editor=()=>loc('.source.is-live:visible .cm-content');
const link=label=>editor().locator('.live-link').filter({hasText:label}).first();
const click=(text,area=page)=>area.getByRole('button',{name:text,exact:true}).click();
const menu=text=>page.getByRole('menuitem',{name:text,exact:true}).click();
const face=file=>loc('.tabs [data-path="'+file+'"]');
const call=(name,...args)=>page.evaluate(([method,...args])=>window.itacan[method](...args),[name,...args]);
const follow=label=>link(label).click({modifiers:['Control']});
const layout=(file,tabs=[file],owner=project,edit='live')=>({
  workspace:owner,folder:owner,active:0,expanded:owner===project?[folder]:[],
  panes:[{file,tabs,edit,views:Object.fromEntries(tabs.map(f=>[f,{workspace:owner,editing:f===file?edit:true}]))}]
});
async function seed(dir,scope){
  await mkdir(dir);
  const lib=await openLibrary(dir,true),work=new LibraryWork(lib);
  const full=file=>path.join(dir,file);
  await mkdir(full(project+'/frames'),{recursive:true});await mkdir(full(folder),{recursive:true});
  await work.command('settings','save',{saveMode:'manual',editorMode:'read'});
  await work.command('workspace','attach',{project,folder});
  await writeFile(full(attached),'# Field notes\n\n[Field index](<Field index.md>)');
  await writeFile(full(other),'# Field index\n\nLocal research.');
  const remember=value=>work.command('layout','remember',{layout:value});
  const preset=(name,value)=>work.command('layout','preset',{name,layout:value});
  if(scope){
    const base=scope==='attached'?'':'../../Resources/Research/Field%20material/';
    const file=scope==='attached'?attached:note;
    const body=['# Study','','[Oath web]('+web+')','[Resource index]('+base+'Field%20index.md)','',
      '![Held]('+base+'held.jpg)','','![Loaded]('+base+'loaded.jpg)'].join('\n');
    await writeFile(full(file),body);
    for(const type of ['loaded','held'])await copyFile(asset,full(folder+'/'+type+'.jpg'));
    await work.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),
      items:[{kind:'workspace',ref:project}],note:'Review field material'});
    await remember({...layout(file),expanded:[]});
    const plan=work.latest.plan,entryIds=plan.entries.map(e=>e.id);
    await work.command('oath','start',{planId:plan.id,expectedRevision:plan.revision,entryIds,
      review:oathReview(work.latest,plan,entryIds),minutes:5,operationId:randomUUID(),nextStart:null});
    return;
  }
  await writeFile(full(note),index);
  await writeFile(full(open),['# Observations',...Array(32).fill('Field notes\n'),'## Measurements','Readings'].join('\n'));
  await writeFile(full(target),'# Second station');
  await copyFile(asset,full(project+'/frames/Tree canopy.jpg'));
  const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  await writeFile(full(project+'/frames/drop.png'),Buffer.from(png,'base64'));
  await writeFile(full(project+'/frames/wave.gif'),Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==','base64'));
  await writeFile(full(project+'/frames/bad.png'),'Invalid image bytes');
  await writeFile(full(album),albumText);
  await remember(layout(note,[note,open]));
  await preset('Index',layout(note,[note,open]));
  await preset('Resource',layout(attached,[attached],resource));
  await preset('Album',layout(album));
  if(!before){
    await writeFile(full(reference),referenceText);
    await preset('References',layout(reference,[reference,open]));
  }
  for(const name of delayed){
    const file=delayedFile(name);
    await copyFile(asset,full(project+'/frames/'+name+'.jpg'));
    await writeFile(full(file),delayedText(name));
    const view=layout(file,[file,open]);
    if(name==='pane')view.panes=[layout(file).panes[0],layout(open,[open],project,false).panes[0]];
    await preset('Delay '+name,view);
  }
}
async function launch(dir,tag){
  const profile=path.join(temp,tag),entry=path.join(temp,'gate.cjs');
  await mkdir(profile);await writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}));
  const env={...process.env,LIVE_APP:path.resolve('build/app')};delete env.ELECTRON_RUN_AS_NODE;
  await writeFile(entry,`const {app,protocol,ipcMain,shell}=require('electron');
app.setAppPath(process.env.LIVE_APP);
const probe=globalThis.probe={shell:[],responses:[],links:[]};
const intercept=async url=>{probe.shell.push(url)};
shell.openExternal=intercept;
if(shell.openExternal!==intercept)throw Error('External call interception unavailable');
const handle=protocol.handle.bind(protocol);
protocol.handle=(scheme,run)=>handle(scheme,async request=>{
  const response=await run(request),url=new URL(request.url);
  if(url.hostname==='image'){
    const file=decodeURIComponent(url.pathname.slice(1));
    probe.responses.push({file,status:response.status});
    if(probe.image===file){
      delete probe.image;
      await new Promise(resolve=>probe.releaseImage=resolve);
    }
  }
  return response;
});
const ipc=ipcMain.handle.bind(ipcMain);
ipcMain.handle=(channel,run)=>channel!=='document-link'?ipc(channel,run):ipc(channel,async(...args)=>{
  const reply=await run(...args);
  probe.links.push({file:args[2],rejected:!!reply.error});
  if(probe.holdLink&&!reply.error){
    delete probe.holdLink;
    await new Promise(resolve=>probe.releaseLink=resolve);
  }
  return reply;
});
require(process.env.LIVE_APP+'/main/app.cjs');`);
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,entry]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.context().setOffline(true);await page.setViewportSize({width:1360,height:960});
  await page.getByRole('button',{name:'Expand Plan',exact:true}).waitFor();
  session=(await call('home')).library.session;
}
async function stop(){
  const persisted=await app.evaluate(()=>({responses:probe.responses,shell:probe.shell,links:probe.links}));
  shell.push(...persisted.shell);responses.push(...persisted.responses);
  log('Protocol and IPC paths',{links:persisted.links,responses:persisted.responses.length});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));
  await app.close();app=null;
}
const idle=async()=>{
  await page.waitForFunction(()=>!document.querySelector('#application').inert);
  await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
};
async function selected(file,mode='live',owner=project){
  await face(file).and(loc('[aria-pressed=true]')).waitFor();
  const host=loc('.selected-pane');
  await host.locator(mode==='live'?'.source.is-live:visible':mode?'.source:not(.is-live):visible':'.prose:visible').waitFor();
  await idle();
  const {lastLayout:l}=await call('work',session),p=l.panes[l.active];
  assert.deepEqual([p.file,p.edit,p.views[file].workspace],[file,mode,owner]);
}
async function restore(name){
  const desk=await loc('.desk').elementHandle();
  await click('Presets');await menu('Restore '+name);
  await page.waitForFunction(old=>!old.isConnected,desk);
  await desk.dispose();await idle();
}
async function arm(image,holdLink=false){
  await app.evaluate((_,args)=>Object.assign(probe,args)&&true,{image,holdLink});
}
async function held(key='releaseImage'){
  const end=Date.now()+6500;
  while(!await app.evaluate((_,key)=>!!probe[key],key)){
    if(Date.now()>end)assert.fail('Reply was not held '+key);
    await idle();
  }
}
async function release(key='releaseImage'){
  await app.evaluate((_,key)=>{probe[key]();delete probe[key];},key);
  await idle();
}
async function notice(){
  const n=loc('#message');await n.waitFor();
  const value=await n.innerText();await n.click();return value;
}
async function draft(file,text){
  await page.waitForFunction(async ([session,file,text])=>((await window.itacan.getDraft(session,file))?.text??null)===text,[session,file,text]);
}
async function baseline(){
  await click('Last File');await selected(note);
  const links=await editor().locator('.live-link').allTextContents();
  assert.ok(links.includes('No resolver')&&links.includes('unfinished'));
  await follow('Existing');await idle();await selected(note);
  assert.deepEqual(await app.evaluate(()=>probe.links),[]);
  assert.equal(await readFile(path.join(root,note),'utf8'),index);
  log('Modified click did not follow and unsupported labels had link styling',{links,file:note,source:hash(index)});
  await restore('Album');await selected(album);
  const broken=[];
  for(const name of ['Missing','Broken']){
    const img=photo(name);await img.waitFor({state:'attached'});
    const result=await img.evaluate(async n=>{
      await n.decode().catch(()=>{});
      return {alt:n.alt,naturalWidth:n.naturalWidth};
    });
    assert.equal(result.naturalWidth,0);
    broken.push(result);
  }
  assert.equal(await readFile(path.join(root,album),'utf8'),albumText);
  log('Unreadable image widgets replaced the corresponding source',{broken,source:hash(albumText)});
}
async function references(){
  for(const [text,down,right] of [['intro: [Key]',1,10],['> [Raw text]',5,5]]){
    await restore('References');await selected(reference);
    const count=await app.evaluate(()=>probe.links.length);
    await editor().press('Control+Home');
    for(let i=0;i<down;i++)await page.keyboard.press('ArrowDown');
    for(let i=0;i<right;i++)await page.keyboard.press('ArrowRight');
    const line=await page.evaluate(()=>window.getSelection().anchorNode.parentElement.closest('.cm-line').textContent);
    assert.ok(line.startsWith(text),line);
    await page.keyboard.press('Control+Enter');await idle();
    const attempts=(await app.evaluate(()=>probe.links)).slice(count);
    if(literalBefore){
      await selected(open,true);
      assert.equal(attempts.at(-1)?.file,open);
    }else{
      await selected(reference);
      assert.deepEqual(attempts,[]);
      if(await face(reference).getAttribute('data-state')==='pending'){
        await editor().press('Control+z');await draft(reference,null);
      }
    }
    log('Ctrl+Enter on literal source',{line,attempts});
  }
  if(literalBefore)return;
  await restore('References');await selected(reference);
  await follow('Station');await selected(open,true);
  await face(reference).click();await selected(reference);
  await editor().locator('.live-table [data-href]').click({modifiers:['Control']});await selected(open,true);
  await face(reference).click();await selected(reference);
  const unsupported='| [Mail](mailto:survey@example.invalid) | Closed |';
  assert.ok((await editor().textContent()).includes(unsupported));
  assert.equal(await editor().locator('[data-href^="mailto:"]').count(),0);
  const picture=await load('Linked canopy');
  assert.equal(picture.src,'/'+project+'/frames/Tree canopy.jpg');
  if(output)await page.screenshot({path:path.join(output,'reference.png')});
  await photo('Linked canopy').click({modifiers:['Control']});await selected(open,true);
  log('Modified click followed a linked local JPEG, unsupported table remained literal',{picture,unsupported,target:open});
  assert.equal(await readFile(path.join(root,reference),'utf8'),referenceText);
  await draft(reference,null);
  log('Modified click followed title-bearing reference and rendered table links',{target:open,source:hash(referenceText)});
}
async function links(){
  await click('Last File');await selected(note);
  const title=await link('Existing').getAttribute('title');
  assert.match(title,/Ctrl/i);
  await follow('Existing');await selected(open,true);
  await face(note).click();await selected(note);
  log('Modified click on formatted label preserved the existing Edit target',{title,source:hash(index)});
  await link('Section').click();await idle();
  assert.ok((await editor().textContent()).includes('[Section](Observations.md#measurements)'));
  await selected(note);await page.keyboard.press('Control+Enter');await selected(open,false);
  const near=async id=>loc('#heading-'+id).evaluate(n=>{
    const clip=n.closest('.prose').getBoundingClientRect(),box=n.getBoundingClientRect();
    return box.top>=clip.top-1&&box.bottom<=clip.bottom+1;
  });
  assert.ok(await near('measurements'));
  await face(note).click();await selected(note);
  await editor().press('Control+Home');
  await follow('Local section');await selected(note,false);
  assert.ok(await near('log'));
  log('Plain click exposed source, Ctrl+Enter followed cross-note heading, same-note fragment visible in Read');
  await restore('Index');await selected(note);
  await follow('Escaped');await selected(target,false);
  log('Escaped brackets, parentheses and encoded space opened a new Read target',{target});
  await restore('Index');await selected(note);
  await follow('Missing');const missing=await notice();assert.ok(missing);
  await selected(note);
  assert.equal(await link('No resolver').count()+await link('unfinished').count(),0);
  assert.deepEqual(await app.evaluate(()=>probe.shell),[]);
  await follow('Web');await idle();
  assert.deepEqual(await app.evaluate(()=>probe.shell),[web]);
  log('Missing link kept current view, unsupported syntax stayed literal, web invocation intercepted at shell',
    {missing:missing.replaceAll(root,'<library>'),web});
  await arm(null,true);await follow('Existing');await held('releaseLink');
  await face(open).click();await selected(open,true);
  await face(note).click();await selected(note);
  await release('releaseLink');await selected(note);
  log('Link reply after originating view was replaced and reopened did not change selection');
  await editor().press('Control+Home');await editor().press('End');await page.keyboard.insertText(' updated');
  const changed=index.replace('notebook','notebook updated');
  await draft(note,changed);
  await follow('Through Project');
  await click('Cancel',page.getByRole('dialog',{name:'Save your changes?'}));
  await selected(note);await draft(note,changed);
  assert.equal(await readFile(path.join(root,note),'utf8'),index);
  await editor().press('Control+z');await draft(note,null);
  await follow('Through Project');await selected(attached,false);
  assert.equal(await loc('.rail-heading h1').innerText(),'Review');
  log('Cancelled dirty replacement kept protected draft, undo restored bytes, attached destination retained Project doorway',{attached,workspace:project});
  await restore('Resource');await selected(attached,'live',resource);
  await follow('Field index');await selected(other,false,resource);
  log('Same attachment under the ordinary Resource used the Resource doorway',{other,workspace:resource});
}
const photo=alt=>loc('.is-live:visible img.live-image[alt="'+alt+'"]');
async function load(alt){
  const n=photo(alt);
  await n.waitFor();await n.evaluate(img=>img.decode());await idle();
  return n.evaluate(img=>{const box=img.getBoundingClientRect(),pane=img.closest('.pane').getBoundingClientRect();
    return {alt:img.alt,src:decodeURIComponent(new URL(img.src).pathname),intrinsic:[img.naturalWidth,img.naturalHeight],
      rendered:[box.width,box.height],fits:box.left>=pane.left-1&&box.right<=pane.right+1};});
}
async function albumView(){
  await restore('Album');await selected(album);
  const pictures=[];
  for(const name of ['Canopy','PNG','GIF'])pictures.push(await load(name));
  assert.equal(pictures[0].src,'/'+project+'/frames/Tree canopy.jpg');
  await page.waitForFunction(()=>['![Missing](frames/absent.jpg)','![Broken](frames/bad.png)','![Remote](https://example.invalid/ref.png)','![[transclusion]]']
    .every(value=>document.querySelector('.cm-content').textContent.includes(value)));
  assert.equal(await loc('.cm-content img.live-image').count(),3);
  await page.setViewportSize({width:700,height:540});await idle();
  const narrow=await load('Canopy');
  assert.ok(narrow.rendered[0]<=pictures[0].rendered[0]);
  for(const p of [...pictures,narrow]){
    assert.ok(p.fits);
    const [w,h]=p.rendered,[iw,ih]=p.intrinsic;
    assert.ok(w>0&&h>0&&Math.abs(w/h-iw/ih)<.02);
  }
  await page.setViewportSize({width:1360,height:960});
  assert.equal(await readFile(path.join(root,album),'utf8'),albumText);
  await draft(album,null);
  log('Local JPEG, PNG and GIF. Invalid bytes, missing, remote and unsupported embeds retained source',{pictures,narrow,source:hash(albumText)});
}
async function delayedImages(){
  for(const name of delayed){
    const file=delayedFile(name),asset=project+'/frames/'+name+'.jpg';
    await arm(asset);
    await restore('Delay '+name);await selected(file);
    await held();
    const response=await app.evaluate((_,asset)=>probe.responses.find(s=>s.file===asset),asset);
    assert.equal(response.status,200);
    if(name==='typing'||name==='reference'){
      const body=delayedText(name);
      const dirty=name==='typing'?body.replace('photograph','photograph updated'):body.replace('reference.jpg','drop.png');
      if(name==='typing'){
        await editor().press('Control+Home');await editor().press('End');await page.keyboard.insertText(' updated');
      }else{
        await editor().press('Control+a');await page.keyboard.insertText(dirty);
        await editor().press('Control+Home');
        assert.equal((await load('Delayed')).src,'/'+project+'/frames/drop.png');
      }
      await draft(file,dirty);await release();
      const p=await load('Delayed');
      assert.equal(p.src,'/'+(name==='typing'?asset:project+'/frames/drop.png'));
      assert.equal(await readFile(path.join(root,file),'utf8'),body);
      await editor().press('Control+z');await draft(file,null);
      log('Delayed image after '+name+' edit',{response,visible:p.src,restored:hash(body)});
    }else if(name==='tab'){
      await face(open).click();await selected(open,true);await release();
      assert.equal(await loc('.cm-content img').count(),0);
      await face(file).click();await selected(file);
      assert.equal((await load('Delayed')).src,'/'+asset);
      log('Delayed image arrived while another tab was active, then loaded on return',{response});
    }else if(name==='mode'){
      await selectMode(page,'Edit');await release();await selected(file,true);
      assert.equal(await loc('.cm-content img').count(),0);
      await selectMode(page,'Live Preview');assert.equal((await load('Delayed')).src,'/'+asset);
      log('Delayed widget removed during Edit, reloaded in Live Preview',{response});
    }else if(name==='pane'){
      await face(file).click({button:'right'});await menu('Close pane');
      await face(file).waitFor({state:'detached'});await release();
      assert.equal(await loc('.pane').count(),1);
      assert.equal(await loc('.document-pane img').count(),0);
      await selected(open,false);log('Delayed image after pane closure',{response});
    }else{
      const previous=session;
      await app.evaluate(({dialog},selected)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[selected]});},next);
      await click('Settings');const dialog=loc('dialog[open]');
      await click('Files & Data',dialog);await click('Switch library',dialog);
      await page.getByRole('button',{name:'Expand Plan',exact:true}).waitFor();await idle();
      session=(await call('home')).library.session;
      assert.notEqual(session,previous);
      await release();assert.equal(await loc('.desk,.cm-content,.live-image').count(),0);
      await assert.rejects(call('documentLink',previous,note));
      log('Delayed image invalidated by fresh Library session',{response});
    }
  }
}
async function detach(scope){
  const file=scope==='attached'?attached:note;
  await arm(folder+'/held.jpg',true);
  await click('Last File');await selected(file);await held();
  const loaded=await load('Loaded');
  // The hidden Read article can retain a cached image while Live Preview is active.
  if(scope==='cached'){
    await selectMode(page,'Read');await idle();
    await loc('.prose img[alt="Loaded"]').evaluate(img=>img.decode());
    await selectMode(page,'Live Preview');await idle();
  }
  if(!before){
    await follow('Oath web');assert.match(await notice(),/Oath/i);
    await follow('Resource index');await held('releaseLink');
  }
  await call('workspace',session,'detach',{project,folder});
  await page.evaluate(()=>{window.updated=new Promise(resolve=>document.addEventListener('itacan-work-updated',()=>resolve(true),{once:true}));});
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows()[0].webContents.send('work-changed',id),session);
  await page.evaluate(()=>window.updated);await idle();
  if(!before)await release('releaseLink');
  await release();
  await assert.rejects(call('documentLink',session,other),/Oath/i);
  const retry=await page.evaluate(([id,file])=>new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>resolve('loaded');img.onerror=()=>resolve('denied');
    const url=new URL('itacan://image/'+file);
    url.searchParams.set('library',id);url.searchParams.set('retry','1');
    img.src=url.href;
  }),[session,folder+'/held.jpg']);
  assert.equal(retry,'denied');
  const status=await app.evaluate((_,asset)=>probe.responses.filter(r=>r.file===asset).at(-1)?.status,folder+'/held.jpg');
  assert.equal(status,403);
  if(scope==='attached'){
    await loc('.desk').waitFor({state:'detached'});
    assert.equal(await loc('.document-pane,.live-image').count(),0);
  }else{
    await selected(note);
    if(before){
      const late=await load('Held');
      assert.equal(late.src,'/'+folder+'/held.jpg');
      assert.equal(await loc('.cm-content .live-image').count(),2);
    }else{
      assert.equal(await loc('.cm-content .live-image').count(),0);
      assert.ok((await editor().textContent()).includes('Field%20material/held.jpg'));
    }
    if(scope==='cached'){
      await selectMode(page,'Read');await idle();
      const revoked=await loc('.prose img').evaluateAll(async nodes=>{
        await Promise.all(nodes.map(img=>img.decode().catch(()=>{})));
        return nodes.filter(img=>img.isConnected&&img.naturalWidth).map(img=>({alt:img.alt,width:img.clientWidth}));
      });
      if(output)await page.screenshot({path:path.join(output,'cached-read.png')});
      log('Live → Read → Live before revocation, then Read after detachment',{revoked});
      if(cachedBefore)assert.equal(revoked.length,2);
      else assert.deepEqual(revoked,[]);
    }else if(output)await page.screenshot({path:path.join(output,'after-detachment.png')});
  }
  log('Oath detachment while an authorized image response was held',
    {scope,file,heldLink:!before,prior:loaded.src,visibleImages:await loc('.cm-content .live-image').count(),status});
}
try{
  if(output)await mkdir(output,{recursive:true});
  if(literalBefore){
    await seed(root);await launch(root,'first');await click('Last File');await selected(note);await references();await stop();
  }else if(!cachedBefore){
    await seed(root);await seed(next,'project');
    await launch(root,'first');
    if(before)await baseline();
    else{await links();await albumView();await references();}
    await delayedImages();await detach('project');await stop();
    const last=path.join(temp,'Attached');
    await seed(last,'attached');await launch(last,'second');await detach('attached');await stop();
  }
  if(!before&&!literalBefore){
    const cached=path.join(temp,'Cached');
    await seed(cached,'project');await launch(cached,'third');await detach('cached');await stop();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(shell,before||cachedBefore||literalBefore?[]:[web]);
  const appHash=hash(await readFile('build/app/public/app.js')),cssHash=hash(await readFile('build/app/public/app.css'));
  if(output)await writeFile(path.join(output,'results.json'),JSON.stringify({before,cachedBefore,literalBefore,appHash,cssHash,trace,errors,external,shell,responses},null,2)+'\n');
  console.log('PASS',trace.length,'observations',appHash);
}catch(error){
  if(page&&!page.isClosed()){
    if(output)await page.screenshot({path:path.join(output,'error.png')}).catch(()=>{});
    console.log(errors,await loc('#message').textContent().catch(()=>''),await app.evaluate(()=>[probe.responses.slice(-5),probe.links.slice(-3)]));
  }
  throw error;
}finally{
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await app.close().catch(()=>{});
  }
  await rm(temp,{recursive:true,force:true,maxRetries:4});
}
