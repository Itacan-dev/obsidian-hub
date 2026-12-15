import {selectMode} from './document-ui.mjs';
// Run from Itacan after npm run build. --before records the approved DD-1 comparison.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {samplePdf} from './sample-pdf.mjs';

const before=process.argv.includes('--before');
const output=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-control-'));
const root=path.join(temp,'Library'),profile=path.join(temp,'Profile');
const project='Projects/Forest survey',resource='Resources/Research',folder=resource+'/Papers';
const name='Study 10 Overwintered Norway spruce canopy layer and survey along transect east, north and west';
const file=project+'/'+name+'.md',companion=project+'/Companion.md',attached=folder+'/Field methods.md';
const pdf=project+'/Sampling.pdf',image=project+'/canopy.jpg';
const shots=[],observations=[],errors=[],external=[];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
let app,page,session;
const loc=s=>page.locator(s);
const button=(name,area=page)=>area.getByRole('button',{name,exact:true});
const click=(name,area)=>button(name,area).click();
const menu=name=>page.getByRole('menuitem',{name,exact:true});
const editor=()=>page.getByRole('textbox',{name:'Markdown source'});
const status=value=>page.waitForFunction(value=>[...document.querySelectorAll('.save-status')].some(n=>value==='Saved'?n.dataset.state==='saved'&&!n.textContent:n.textContent===value),value);
async function ready() {
  await page.waitForFunction(()=>!document.querySelector('#application').inert);
  await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
}
async function size(width,height) {
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  await ready();
}
async function seed(){
  await fs.mkdir(root);await fs.mkdir(profile);
  const lib=await openLibrary(root,true),work=new LibraryWork(lib);
  await lib.create('Projects','Forest survey','folder');
  await lib.create(project,name,'note','# Survey\n\n'+name+'.md\n');
  await lib.create(project,'Companion','note','Second tab');
  await lib.create(resource,'Papers','folder');
  await lib.create(folder,'Field methods','note','# Sampling\n\nField methods and observations.');
  await fs.copyFile('examples/Field Library/Projects/Forest survey/canopy.jpg',path.join(root,image));
  await fs.writeFile(path.join(root,pdf),samplePdf());
  await work.command('settings','save',{theme:'Classic Light',saveMode:'manual',editorMode:'read'});
  await work.command('workspace','attach',{project,folder});
  function layout(files,owner=project,split){
    return {workspace:owner,folder:owner,expanded:[],active:0,railWidth:split?287:undefined,split,
      panes:files.map((file,i)=>({id:'pane'+i,tabs:[file],file,edit:false,views:{[file]:{workspace:owner}}}))};
  }
  await work.command('layout','remember',{layout:layout([file])});
  const sides={axis:'row',share:.5,first:'pane0',second:'pane1'};
  const stack={axis:'column',share:.5,first:'pane1',second:'pane2'};
  for(const [name,value] of [
    ['Companion',layout([companion])],['Resource',layout([attached],resource)],['Attached',layout([attached])],
    ['Vertical',layout([file,companion],project,{...sides,axis:'column'})],
    ['Horizontal',layout([file,attached],project,sides)],
    ['Mixed',layout([pdf,image,file],project,{...sides,share:.54,second:stack})],
    ['Media',layout([companion,pdf,image],project,{...sides,share:.54,second:stack})]
  ])await work.command('layout','preset',{name,layout:value});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
}
async function launch(){
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.context().setOffline(true);await button('Expand Plan').waitFor();
  session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
}
async function restore(name){
  const old=await page.evaluateHandle(()=>document.querySelector('.desk'));
  try{
    await click('Presets');await menu('Restore '+name).click();
    await page.waitForFunction(prior=>!prior?.isConnected,old);
    await loc('.document-tools').first().waitFor();await ready();
  }finally{await old.dispose();}
}
async function preferences(theme,textSize,density){
  await page.evaluate(async({session,settings})=>{
    await window.itacan.settings(session,'save',settings);
    window.ddChanged=new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true}));
  },{session,settings:{theme,textSize,density}});
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows()[0].webContents.send('work-changed',id),session);
  await page.evaluate(()=>window.ddChanged);await ready();
  assert.equal(await loc('html').getAttribute('data-theme'),theme);
}
async function capture(key,title){
  if(!output)return;
  await page.mouse.move(2,2);
  const bytes=await page.screenshot({type:'png'});
  const name=key+'.png';
  await fs.writeFile(path.join(output,name),bytes);
  shots.push({name,title,sha256:hash(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
}
async function measure(event,expectedCount=1){
  await ready();
  const view=await page.evaluate(()=>{
    const rect=n=>{
      const r=n.getBoundingClientRect();
      return [r.left,r.top,r.width,r.height].map(v=>Math.round(v*100)/100);
    };
    const panes=[...document.querySelectorAll('.document-pane')].map(p=>{
      const tools=p.querySelector('.document-tools'),title=tools.querySelector('.note-name');
      const body=p.querySelector(':scope > :not(.document-tools):not([hidden])');
      const leaf=title.querySelector('.note-leaf'),prefix=title.querySelector('.note-path');
      const controls=[...tools.querySelectorAll('.button:not([hidden]),input,.save-status:not([hidden]),.muted')].map(n=>({
        text:n.getAttribute('aria-label')||n.textContent,box:rect(n),hiddenX:n.scrollWidth-n.clientWidth
      }));
      return {pane:rect(p),tools:rect(tools),body:rect(body),title:rect(title),titleText:title.title,
        path:prefix&&rect(prefix),leaf:leaf&&rect(leaf),
        overflowX:[p,tools].map(n=>n.scrollWidth-n.clientWidth),toolbarScroll:tools.scrollHeight-tools.clientHeight,controls};
    });
    const data=document.documentElement.dataset;
    return {viewport:[innerWidth,innerHeight],theme:data.theme,text:data.textSize,density:data.density,
      rail:rect(document.querySelector('.desk-rail')),panes};
  });
  observations.push({event,...view});
  assert.equal(view.panes.length,expectedCount);
  if(!before)for(const p of view.panes){
    const right=r=>r[0]+r[2],bottom=r=>r[1]+r[3];
    assert.deepEqual(p.overflowX,[0,0],event+' '+JSON.stringify(p));
    assert.ok(p.body[3]>=Math.min(72,(p.pane[3]-2)/2)-.1 && right(p.body)<=right(p.pane)+.1 && right(p.tools)<=right(p.pane)+.1,event);
    assert.ok(bottom(p.tools)<=p.body[1]+.1,event);
    for(const [i,c] of p.controls.entries()){
      assert.ok(c.box[0]>=p.pane[0] && right(c.box)<=right(p.pane) && c.hiddenX<=1,event+' '+JSON.stringify(c));
      for(const b of p.controls.slice(i+1)){
        assert.ok(right(c.box)<=b.box[0]+.1||right(b.box)<=c.box[0]+.1||
          bottom(c.box)<=b.box[1]+.1||bottom(b.box)<=c.box[1]+.1,event+' overlapping controls');
      }
    }
  }
  return view;
}
async function dirty(text){
  await editor().press('Control+End');await page.keyboard.insertText(text);await status('Unsaved changes');
}
async function longCase(){
  await size(1060,742);await click('Last File');await loc('.document-tools').waitFor();
  const ordinary=await measure('long');await capture('long','Long physical path · Read');
  if(before)assert.ok(ordinary.panes[0].overflowX[0]>100);
  if(!before){
    const p=ordinary.panes[0];
    assert.ok(p.leaf[2]>=p.title[2]-1&&p.path[2]===0);
    assert.equal(p.titleText,file.slice(0,-3).split('/').join(' / '));
  }
  const choose=name=>before?click(name):selectMode(page,name);
  await choose('Live Preview');await dirty('Draft');await measure('dirtyLive');
  await page.keyboard.press('Control+s');await status('Saved');
  await choose('Read');
  if(before)await button('Read').press('Shift+Tab');
  const more=loc('.document-tools .document-menu');
  if(await more.count()) {
    await more.focus();
    await more.press('Shift+Tab');
  }
  await measure('pathFocus');await capture('path','Keyboard disclosure · full path');
  assert.ok(await loc('.note-name').evaluate(n=>n.matches(':focus-visible')&&n.textContent===n.title&&n.clientWidth>=n.scrollWidth));
  await (before?button('Read'):more).focus();
  await size(850,620);await choose('Edit');await dirty('Draft');
  const narrow=await measure('dirtyEdit');await capture('dirty','Unsaved long note · Edit');
  if(before){
    assert.ok(narrow.panes[0].overflowX[0]>100);await page.keyboard.press('Control+s');
  }else await click('Save');
  await status('Saved');await choose('Read');await size(664,415);
  await measure('minimumLong');await restore('Companion');await measure('short');
}
async function mixed(){
  await size(1320,768);await restore('Mixed');
  await loc('.pdf-text-layer').getByText('Sampling methods').waitFor();
  await page.waitForFunction(()=>document.querySelector('.media-image')?.naturalWidth>0);
  await measure('mixed',3);await capture('mixed','PDF, image and long note · nested split');
  await size(664,415);await measure('mixedMinimum',3);
  await capture('narrow','Three panes at 664 × 415 · 287 px rail');
  await preferences('Classic Dark','Extra large','Compact');
  await measure('mixedExtraLarge',3);await capture('large','Extra large · Compact · short nested panes');
}
async function verifyTabSequence(tools){
  const targets=tools.locator('button:enabled:not([hidden]),input:enabled');
  await tools.locator('h1').focus();
  const results=[];
  for(const item of await targets.all()){
    await page.keyboard.press('Tab');await ready();
    const seen=await item.evaluate(n=>{
      const r=n.getBoundingClientRect(),bar=n.closest('header').getBoundingClientRect();
      const hits=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return {control:n.getAttribute('aria-label')||n.textContent,focus:n===document.activeElement&&n.matches(':focus-visible'),
        visible:r.top>=bar.top-1&&r.bottom<=bar.bottom+1&&r.left>=bar.left-1&&r.right<=bar.right+1&&n.contains(hits),
        scroll:n.closest('header').scrollTop,box:[r.x,r.y,r.width,r.height]};
    });
    assert.ok(seen.focus && seen.visible,JSON.stringify(seen));
    results.push(seen);
  }
  observations.push({event:'Keyboard traversal',results});
}
async function denyNextSave(){
  // Inject one rejection ahead of the actual write in this disposable process.
  await app.evaluate(({app},file)=>{
    const require=process.getBuiltinModule('node:module').createRequire(app.getAppPath()+'/package.json');
    const store=require('./main/work.cjs').LibraryWork.prototype;
    const transaction=store.transaction;
    store.transaction=function(...args){
      store.transaction=transaction;
      const save=this.library.saveNote;
      this.library.saveNote=async function(path,...rest){
        if(path!==file)return save.call(this,path,...rest);
        this.saveNote=save;
        throw Error('Controlled refusal before note replacement');
      };
      return transaction.apply(this,args);
    };
  },file);
}
async function corrected(){
  const tools=loc('.document-tools'),markdown=tools.last();
  const pdfBar=tools.first(),imgBar=tools.nth(1);
  await verifyTabSequence(pdfBar);await verifyTabSequence(imgBar);
  await click('Next page',pdfBar);await loc('canvas[aria-label="PDF page 2"]').waitFor();
  await click('Previous page',pdfBar);await loc('canvas[aria-label="PDF page 1"]').waitFor();
  const field=pdfBar.locator('input');
  await field.fill('2');await field.press('Enter');await loc('canvas[aria-label="PDF page 2"]').waitFor();
  assert.equal(await pdfBar.locator('.muted').textContent(),'/ 2');
  for(const bar of [pdfBar,imgBar]){
    await click('Zoom in',bar);await button('125% · Fit',bar).waitFor();
    await click('Zoom out',bar);await button('100% · Fit',bar).waitFor();
    await click('100% · Fit',bar);await button('Fit',bar).waitFor();
  }
  await verifyTabSequence(markdown);
  await selectMode(page,'Edit',loc('.pane').last());await dirty(' Test');
  await denyNextSave();await click('Save',markdown);await status('Save failed');
  await loc('#message').click();await verifyTabSequence(markdown);
  await measure('controlledSaveFailure',3);
  assert.equal(await loc('.document-tab [data-state=error]').count(),1);
  assert.match(await loc('.document-tab [data-state=error]').getAttribute('title'),/Save failed/);
  await capture('failure','Rejected save · keyboard focus on retry in a narrow pane');
  await page.keyboard.press('Enter');await status('Saved');
  const target=path.join(root,file);
  assert.ok((await fs.readFile(target,'utf8')).endsWith(' Test'));
  await dirty(' Local draft');await fs.writeFile(target,'External content');
  await click('Save',markdown);await status('Disk conflict');await loc('#message').click();
  await verifyTabSequence(markdown);await measure('conflict',3);
  await click('Save a copy',markdown);await page.getByRole('dialog',{name:'Save a copy'}).waitFor();await page.keyboard.press('Escape');
  await click('Reload from disk',markdown);await page.getByRole('dialog',{name:'Reload from disk?'}).waitFor();
  await click('Reload',page.getByRole('dialog'));await status('Saved');await loc('.cm-line').filter({hasText:'External content'}).waitFor();
  await restore('Media');
  await loc('.pdf-text-layer').getByText('Sampling methods').waitFor();
  await page.waitForFunction(()=>document.querySelector('.media-image')?.naturalWidth>0);
  const shortPdf=tools.nth(1);
  await click('Next page',shortPdf);await loc('canvas[aria-label="PDF page 2"]').waitFor();
  for(let i=0;i<3;i++)await click('Zoom in',shortPdf);
  await button('195% · Fit',shortPdf).waitFor();
  await verifyTabSequence(shortPdf);
  assert.ok(await shortPdf.evaluate(n=>n.scrollTop>0&&n.scrollTop+n.clientHeight>=n.scrollHeight-10));
  await measure('shortPDF',3);await capture('media','Nested 170 px PDF · last zoom control in keyboard focus');
  await click('195% · Fit',shortPdf);await button('Fit',shortPdf).waitFor();
  await click('Previous page',shortPdf);await loc('canvas[aria-label="PDF page 1"]').waitFor();
  await size(900,620);
  await restore('Resource');await loc('.rail-heading h1').filter({hasText:'Research'}).waitFor();await measure('resource');
  await restore('Attached');await loc('.rail-heading h1').filter({hasText:'Forest survey'}).waitFor();
  await measure('attached');await capture('attached','Resource note through the Forest survey Project');
  await restore('Horizontal');await measure('horizontal',2);
  await click('Hide workspace rail');await measure('horizontalHidden',2);
  await click('Show workspace rail');
  const divider=loc('.desk-grid > .divider');await divider.press('ArrowLeft');await measure('horizontalHalf',2);
  await divider.press('End');await measure('horizontalFull',2);
  for(const theme of ['Classic Light','Classic Dark'])for(const text of ['Standard','Large','Extra large'])
    for(const density of ['Comfortable','Compact']){
      await preferences(theme,text,density);
      const view=await measure('horizontalMatrix',2);
      assert.equal(view.text,text);assert.equal(view.density,density);
    }
  await restore('Vertical');await size(664,415);await measure('vertical',2);
}
try{
  if(output)await fs.mkdir(output,{recursive:true});
  await seed();await launch();await longCase();await mixed();
  if(!before)await corrected();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const asset=async file=>hash(await fs.readFile('build/app/public/'+file));
  const results={appHash:await asset('app.js'),cssHash:await asset('app.css'),before,shots,observations,errors,external};
  if(output)await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log('PASS',observations.length,'observations,',shots.length,'captures',results.cssHash);
}catch(error){
  if(page&&!page.isClosed()){
    if(output)await page.screenshot({path:path.join(output,'error.png')}).catch(()=>{});
    console.log((await loc('body').innerText()).slice(0,600),errors);
  }
  throw error;
}finally{
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.destroy());await app.close();
  }
  await fs.rm(temp,{recursive:true,force:true,maxRetries:4});
}
