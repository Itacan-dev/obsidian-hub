// From Itacan, build first. --before is reserved for the approved Phase 5.2 assets.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import electron from 'electron';
import {_electron} from 'playwright-core';
import storage from '../../../main/library.cjs';
import work from '../../../main/work.cjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';

const out=path.dirname(fileURLToPath(import.meta.url));
const before=process.argv.includes('--before');
const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-window-'));
const dir=path.join(tmp,'Field station');
let app;
try{
  await fs.mkdir(dir);
  const lib=await storage.openLibrary(dir,true),store=new work.LibraryWork(lib);
  const owner=await lib.create('Projects','Canopy survey','folder');
  const folder=await lib.create(owner,'Measurements','folder');
  await lib.create(folder,'Field notes','note','# Field notes');
  const observations=['Compare the north transect','Check the light meter','Annotate canopy photographs','Review ground cover'];
  for(let i=1;i<=32;i++) await store.command('inbox','add',{text:observations[(i-1)%observations.length]+' · '+String(i).padStart(2,'0')});
  await store.command('inbox','add',{text:'Field notes\nCompare paired readings from the woodland transects.'});
  await store.command('task','save',{owner,title:'Compare field observations'});
  await store.command('settings','save',{theme:'Classic Light'});
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1',
    '--user-data-dir='+path.join(tmp,'profile'),path.resolve('build/app')]});
  const page=await app.firstWindow();page.setDefaultTimeout(7500);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date('2026-12-05T10:00:00+01:00'));
  await app.evaluate(({dialog},p)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[p]});},dir);
  const btn=(name,host=page)=>host.getByRole('button',{name,exact:true});
  const top=()=>page.locator('dialog[open]').last();
  async function settle(){
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  }
  async function open(name){await btn(name).click();await top().waitFor();await settle();}
  async function close(){
    const count=await page.locator('dialog[open]').count();
    await page.keyboard.press('Escape');
    await page.waitForFunction(n=>document.querySelectorAll('dialog[open]').length===n-1,count);await settle();
  }
  const snap=()=>top().evaluate(readWindow);
  await btn('Choose a folder').click();await btn('New project').waitFor();
  const {electron:version,zoom,served}=await identity(page,app);
  if(before){
    const approved=JSON.parse(await fs.readFile(path.join(out,'../implementation-5-2/results.json'),'utf8'));
    assert.deepEqual(served,approved.served);
  }
  const results={electron:version,zoom,served,windows:{}};
  if(!before){
    // Measure the actual Windows frame before Playwright starts emulating renderer viewports.
    const native=await app.evaluate(async({BrowserWindow})=>{
      const win=BrowserWindow.getAllWindows()[0],original=win.getNormalBounds(),maximized=win.isMaximized(),minimum=win.getMinimumSize();
      if(maximized)await new Promise(done=>{win.once('unmaximize',done);win.unmaximize();});
      win.setSize(...minimum);
      return {original,maximized,minimum,outer:win.getSize(),viewport:win.getContentSize()};
    });
    assert.deepEqual(native.outer,native.minimum);
    await page.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h,native.viewport);
    await page.evaluate(()=>Object.assign(document.documentElement.dataset,{density:'Compact',textSize:'Extra large'}));
    await open('Inbox');await btn('Field notes',top()).click();await page.mouse.move(0,0);await settle();
    const inbox=await snap();
    assert.ok(inbox.body[3]>0 && inbox.header[1]>=0 && inbox.footer[1]+inbox.footer[3]<=native.viewport[1]);
    const png=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'));
    await fs.writeFile(path.join(out,'inbox-windows-minimum.png'),Buffer.from(png,'base64'));
    const filing=btn('Create note…',top());await filing.focus();
    const detailScroll=await filing.evaluate(n=>{
      const pane=n.closest('.inbox-detail'),b=n.getBoundingClientRect(),p=pane.getBoundingClientRect();
      return {offset:pane.scrollTop,visible:b.top>=p.top-1 && b.bottom<=p.bottom+1};
    });
    assert.ok(detailScroll.visible && detailScroll.offset>0);
    assert.deepEqual((await snap()).footer,inbox.footer);
    await filing.press('Enter');await page.getByRole('dialog',{name:'Create note',exact:true}).waitFor();await close();
    assert.ok(await filing.evaluate(n=>document.activeElement===n));
    results.nativeMinimum={outer:native.outer,viewport:native.viewport,inbox:inbox.frame,body:inbox.body,footer:inbox.footer,detailScroll};
    await close();
    await app.evaluate(({BrowserWindow},{original,maximized})=>{
      const win=BrowserWindow.getAllWindows()[0];win.setBounds(original);if(maximized)win.maximize();
    },native);
  }
  for(const [w,h,textSize,density] of [[1440,1000,'Standard','Comfortable'],[600,520,'Extra large','Compact']]){
    await page.setViewportSize({width:w,height:h});
    await page.evaluate(([t,d])=>Object.assign(document.documentElement.dataset,{textSize:t,density:d}),[textSize,density]);
    for(const name of ['New project','Inbox','Statistics','Quick Add','Settings']){
      await open(name);
      if(name==='Statistics') await top().getByRole('heading',{name:'Notes',exact:true}).waitFor();
      results.windows[w+'-'+name]=await snap();
      if(name==='Inbox'){
        await btn('Field notes',top()).click();
        await btn('Create note…',top()).click();
        await page.getByRole('dialog',{name:'Create note',exact:true}).waitFor();await settle();
        results.windows[w+'-picker']=await snap();await close();
        results.windows[w+'-picker'].returnFocus=await page.evaluate(()=>document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.slice(0,40));
      }
      await close();
    }
  }
  if(!before){
    const {checks}=await import('./checks.mjs');
    await checks({app,page,btn,top,open,close,snap,settle,results,out,dir});
  }
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,before?'before.json':'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log(before?'Recorded Phase 5.2 native window geometry.':'Passed Phase 5.3 working-window checks.');
}finally{
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await app.close().catch(()=>{});
  }
  await fs.rm(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}

function readWindow(d){
  const box=n=>{if(!n || !n.getClientRects().length)return null;const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100);};
  const f=d.querySelector('form'),header=f.querySelector(':scope > header'),body=f.querySelector(':scope > .dialog-body');
  const footer=f.querySelector(':scope > footer'),rule=f.querySelector(':scope > .dialog-header-rule');
  const first=footer?.querySelector('button:not([hidden])');
  const frame=box(d),h=box(header),b=box(body),foot=box(footer),line=box(rule),err=box(f.querySelector(':scope > .form-error'));
  return {frame,header:h,body:b,footer:foot,footerPresent:!!footer,alert:err,contentWidth:box(f)[2],
    rule:line,headerAbove:line?line[1]-h[1]-h[3]:null,headerBelow:line&&b?b[1]-line[1]-line[3]:null,
    footerStroke:foot?parseFloat(getComputedStyle(footer).borderTopWidth):null,
    footerAbove:foot?foot[1]-(err||b||h)[1]-(err||b||h)[3]:null,footerBelow:foot?box(first)[1]-foot[1]-parseFloat(getComputedStyle(footer).borderTopWidth):null,
    bodyBorder:body?getComputedStyle(body).borderTopWidth:null,
    radius:getComputedStyle(d).borderRadius,close:box(header.querySelector('button[aria-label="Close dialog"]')),
    icon:header.querySelector('svg:not(.icon-button svg)')?.dataset.intent || null,
    footerWidths:foot?[...footer.children].filter(n=>n.getClientRects().length).map(n=>box(n)[2]):[],
    focus:document.activeElement.getAttribute('aria-label')||document.activeElement.textContent.slice(0,45)};
}
