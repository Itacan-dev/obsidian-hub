// Run from Itacan after npm run build. All writes stay in the temporary library.
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,realpath,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {LibraryWork} from '../main/work.cjs';
import {openLibrary} from '../main/library.cjs';

const base=await mkdtemp(path.join(await realpath(tmpdir()),'itacan-workspaces-'));
const library=path.join(base,'library'),profile=path.join(base,'profile');
const env={...process.env};
delete env.ELECTRON_RUN_AS_NODE;
const revision=async()=>JSON.parse(await readFile(path.join(library,'itacan-work.json'))).revision;
let app;
try {
  await mkdir(profile);
  await mkdir(library);
  const store=new LibraryWork(await openLibrary(library,true));
  await store.command('task','save',{owner:'Resources/Knowledge',title:'Fixture'});
  for(let i=0;i<24;i++)await mkdir(path.join(library,'Projects','Station '+i));
  await writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:library}));
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
  const page=await app.firstWindow(), errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(6000);
  const panel=page.locator('.home-section.panel:not(.panel-motion-slot)'),grid=panel.locator('.project-grid');
  await grid.locator('button').first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.setViewportSize({width:1440,height:960});
  await page.emulateMedia({reducedMotion:'reduce'});
  const settled=async()=>{
    await page.locator('.dashboard-panels[data-panel-moving]').waitFor({state:'detached'});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  };
  const size=()=>grid.evaluate(g=>{
    const box=g.firstElementChild.getBoundingClientRect();
    return [box.width,box.height,g.parentElement.scrollHeight-g.parentElement.clientHeight];
  });
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  await settled();
  const compact=await size(), [width,height,outer]=compact;
  assert.equal(outer,0);
  const heights=()=>panel.evaluate(el=>{
    const rect=node=>node.getBoundingClientRect().height;
    return [rect(el.parentElement.firstElementChild),rect(el),rect(el.querySelector('.project-card')),
      rect(el.querySelector('.resource-card')),rect(el.parentElement)];
  });
  const [upper,lower,project,resource,total]=await heights();
  const adjust=async(name,value)=>{
    await page.evaluate(([name,value])=>{
      const style=document.documentElement.style;
      if(value==null)style.removeProperty(name);
      else style.setProperty(name,value+'px');
    },[name,value]);
    await settled();
  };
  await adjust('--dashboard-upper-row',upper+12);
  assert.deepEqual(await heights(),[upper+12,lower,project,resource,total+12]);
  await adjust('--dashboard-upper-row',null);
  await adjust('--dashboard-lower-row',lower+12);
  assert.deepEqual(await heights(),[upper,lower+12,project+6,resource+6,total+12]);
  await adjust('--dashboard-lower-row',null);
  assert.equal(height,project);
  await click('Hide Resources');
  assert.deepEqual(await size(),compact);
  await click('Show Resources');
  await click('Expand Workspaces');
  await settled();
  assert.deepEqual(await size(),compact);
  assert.equal(await panel.evaluate(el=>el.getBoundingClientRect().height),total);
  assert.ok(Math.abs(await grid.evaluate(g=>{
    g.scrollTop=g.scrollHeight;
    return g.nextElementSibling.getBoundingClientRect().top-g.lastElementChild.getBoundingClientRect().bottom;
  })-8)<1);
  await click('Collapse Workspaces');
  await settled();
  // Width comes from the virtual compact panel, even across the 1000 px
  // dashboard breakpoint. At 1068 the thin gutter can share the trailing inset.
  await page.setViewportSize({width:1068,height:960});
  await settled();
  const narrow=await size();
  await click('Expand Workspaces');
  await settled();
  assert.deepEqual(await size(),narrow);
  const columns=await grid.evaluate(g=>getComputedStyle(g).gridTemplateColumns.split(' ').length);
  assert.equal(columns,3);
  await click('Collapse Workspaces');
  await settled();
  await page.setViewportSize({width:1440,height:960});
  await settled();
  const choices=panel.locator('.secondary-choices button');
  const widths=await choices.evaluateAll(list=>list.map(b=>b.getBoundingClientRect().width));
  assert.equal(widths.length,3);
  assert.ok(Math.max(...widths)-Math.min(...widths)<.1);
  await choices.nth(1).press('Space');
  await grid.locator('.empty').waitFor();
  assert.equal(await grid.evaluate(g=>g.matches('[data-more-left],[data-more-right]')),false);
  await choices.first().press('Enter');
  assert.deepEqual(await size(),compact);
  await panel.scrollIntoViewIfNeeded();
  // Allow the newly mounted cards' initial ResizeObserver delivery before pointer-down.
  await settled();
  const order=()=>grid.evaluate(g=>Array.from(g.children,e=>e.dataset.path));
  const startOrder=await order(),startRevision=await revision();
  const point=await grid.boundingBox();
  const x=point.x+width/2,y=point.y+height/2;
  const mouse=page.mouse,keys=page.keyboard;
  const offset=()=>grid.evaluate(g=>g.scrollLeft);
  await mouse.move(x,y);
  await mouse.down();
  await keys.down('Alt');
  await mouse.move(x-90,y,{steps:5});
  await mouse.up();
  await keys.up('Alt');
  assert.equal(await offset(),90);
  assert.deepEqual(await order(),startOrder);
  assert.equal(await revision(),startRevision);
  await grid.evaluate(g=>g.scrollLeft=0);
  await keys.down('Alt');
  await mouse.move(x,y);
  await mouse.down();
  await keys.up('Alt');
  await mouse.move(x+width+15,y,{steps:6});
  await page.locator('.project-drag-proxy').waitFor();
  await keys.press('Escape');
  await mouse.up();
  assert.deepEqual(await order(),startOrder);
  assert.equal(await revision(),startRevision);
  await keys.down('Alt');
  await mouse.move(x,y);
  await mouse.down();
  await keys.up('Alt');
  await mouse.move(x+width+15,y,{steps:6});
  await mouse.up();
  await page.waitForFunction(()=>!document.querySelector('.project-drag-proxy'));
  assert.equal((await order())[1],startOrder[0]);
  for(let i=0;i<60 && await revision()===startRevision;i++)await page.waitForTimeout(50);
  assert.equal(await revision(),startRevision+1);
  // Provide a known 20 px of residual capacity in the actual panel and ample
  // capacity on the dashboard. Dispatch one cancelable wheel event through the real owners.
  const split=await grid.evaluate(g=>{
    const panel=g.parentElement,view=document.querySelector('#view');
    const notice=document.createElement('p');
    notice.style.height='100px';
    panel.append(notice);
    view.scrollTop=0;
    panel.scrollTop=panel.scrollHeight-panel.clientHeight-20;
    g.scrollLeft=g.scrollWidth-g.clientWidth-30;
    const pos=()=>[g.scrollLeft,panel.scrollTop,view.scrollTop];
    const start=pos();
    const event=new WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true});
    g.dispatchEvent(event);
    const delta=pos().map((v,i)=>v-start[i]);
    notice.remove();
    return delta;
  });
  assert.deepEqual(split,[30,20,70]);
  assert.deepEqual(errors,[]);
  console.log({upper,lower,project,resource,total,compact,narrow,columns,split,revisionDelta:(await revision())-startRevision});
} finally {
  if(app){
    await app.evaluate(({app})=>app.exit(0)).catch(()=>{});
    await app.close().catch(()=>{});
  }
  await rm(base,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
