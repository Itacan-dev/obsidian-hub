// From Itacan. Reuse the repository build recipe and offline driver with a fresh output directory.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {rail} from '../../tasks-refinement/t1/before.mjs';

const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-routes-'));
const build=path.join(tmp,'build'),out=import.meta.dirname;
const load=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const url=s=>JSON.stringify(pathToFileURL(path.resolve(s)).href);
const hash=async p=>createHash('sha256').update(await fs.readFile(p)).digest('hex');
try {
  const recipe=await fs.readFile('scripts/build.mjs','utf8');
  assert.ok(recipe.includes("const out = 'build/app';"));
  await load(recipe.replace("const out = 'build/app';","const out = "+JSON.stringify(build)+";")
    .replace("'esbuild'",JSON.stringify(import.meta.resolve('esbuild')))
    .replace("'../renderer/ui/icon-names.mjs'",url('renderer/ui/icon-names.mjs')));
  const driver=await fs.readFile('docs/phase-7/implementation-7-5/refinement/desktop.mjs','utf8');
  assert.ok(driver.includes("path.resolve('build/app')"));
  const {desktop}=await load(driver.replace("path.resolve('build/app')",JSON.stringify(build))
    .replace("'electron'",JSON.stringify(import.meta.resolve('electron')))
    .replace("'playwright-core'",JSON.stringify(import.meta.resolve('playwright-core')))
    .replace("'../fixture.mjs'",url('docs/phase-7/implementation-7-5/fixture.mjs')));
  for(const theme of ['Light','Dark']){
    const dir=path.join(tmp,'Library-'+theme),tasks=await fixture(dir,'Classic '+theme);
    const run=await desktop(tmp,dir,'profile-'+theme);
    try {await record(run,theme.toLowerCase(),tasks);} finally {await run.stop();}
  }
} catch(e) {console.error(String(e).slice(0,1200),e.stack?.split('\n').filter(l=>l.length<420).slice(-6));process.exitCode=1;}
finally {
  if(path.dirname(tmp)===await fs.realpath(os.tmpdir()) && path.basename(tmp).startsWith('itacan-routes-'))
    await fs.rm(tmp,{recursive:true,force:true,maxRetries:3});
}

async function record({app,page,button,errors},theme,tasks){
  const res={theme,electron:await app.evaluate(()=>process.versions.electron),viewport:[1440,940],tasks:tasks.map(({id,...t})=>t),shots:{}};
  for(const file of ['app.js','app.css'])res[file]=await hash(path.join(build,'public',file));
  await page.setViewportSize({width:1440,height:940});
  await page.emulateMedia({reducedMotion:'reduce'});
  const stable=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  };
  const panel=page.locator('.work-panel:visible:has(> .task-list)').first();
  const list=panel.locator('.task-list'),body=panel.locator('.task-collection');
  const row=i=>panel.locator('.task-row[data-id="'+tasks[i].id+'"]');
  const loc=i=>row(i).locator('.task-row-location');
  const top=async()=>{await page.mouse.move(1,1);await list.evaluate(n=>{getSelection().removeAllRanges();document.activeElement.blur();n.scrollTop=0;});await stable();};
  const inspect=()=>list.evaluate((n,ids)=>{
    const box=n.getBoundingClientRect();
    const rect=node=>{const b=node.getBoundingClientRect();return [b.x-box.x,b.y-box.y,b.width,b.height].map(v=>+v.toFixed(2));};
    return {presentation:n.firstChild.dataset.presentation,width:n.clientWidth,height:n.clientHeight,scrollTop:n.scrollTop,scrollHeight:n.scrollHeight,
      rows:[...n.querySelectorAll('.task-row')].map(r=>{
        const route=r.querySelector('.task-row-location'),group=r.closest('[data-task-group]');
        return {task:ids.indexOf(r.dataset.id),group:group.dataset.taskGroup,open:group.open??true,box:rect(r),location:route&&rect(route),
          label:route&&[...route.querySelectorAll('.task-route-part')].map(p=>p.textContent).join(' › '),
          full:route?.getAttribute('aria-description')||r.querySelector('.task-heading-text button').getAttribute('aria-description'),
          clipped:route&&[...route.querySelectorAll('.task-route-part')].some(p=>p.scrollWidth>p.clientWidth+1)};
      })};
  },tasks.map(t=>t.id));
  const shot=async(name,scope=panel)=>{
    await scope.scrollIntoViewIfNeeded();await stable();
    const file=theme+'-'+name+'.png';
    await scope.screenshot({path:path.join(out,file),scale:'css',animations:'disabled'});
    res.shots[name]={file,sha256:await hash(path.join(out,file)),...await inspect()};
    console.log(theme,name);
  };
  // Hand-specified label trials only. Retain the application's own route spans, chevrons and controls.
  const pair=async(name,labels,scope=panel,preview=false)=>{
    await top();await shot(name,scope);
    await panel.evaluate((n,{ids,labels})=>{
      const sample=n.querySelector('.task-route-prefix .icon');
      const span=(c,s)=>{const a=document.createElement('span');a.className=c;if(s)a.textContent=s;return a;};
      window.undoStudy=[];
      for(const [i,parts] of Object.entries(labels)){
        const control=n.querySelector('[data-id="'+ids[i]+'"] .task-row-location');
        const original=[...control.childNodes];window.undoStudy.push(()=>control.replaceChildren(...original));
        const prefix=span('task-route-prefix');
        for(const s of parts.slice(0,-1))prefix.append(span('task-route-part',s),sample.cloneNode(true));
        control.replaceChildren(...(parts.length>1?[prefix]:[]),span('task-route-part',parts.at(-1)));
      }
    },{ids:tasks.map(t=>t.id),labels});
    await shot(name+'-trial',scope);
    if(name==='desk-narrow'){
      const style=await page.addStyleTag({content:
        '.task-list .task-row-location:has(.task-route-prefix){display:flex;flex-wrap:wrap;row-gap:0;padding-block:2px}' +
        '.task-list .task-row-location .task-route-part{white-space:normal;overflow-wrap:anywhere;overflow:visible}' +
        '.task-list .task-route-prefix{max-width:100%;overflow:visible}'});
      await shot('desk-wrap-trial',scope);await style.evaluate(n=>n.remove());
    }
    if(preview){
      await loc(0).hover();await stable();
      const before=await inspect();
      const style=await page.addStyleTag({content:
        '.task-list .task-row-location:focus-visible::after{display:none}' +
        '.task-list .task-row-location:focus-visible > .task-route-prefix{display:flex}' +
        '.task-list .task-row-location:focus-visible > .task-route-part{display:block}'});
      await loc(0).evaluate(n=>{
        const title=n.title;n.removeAttribute('title');window.undoStudy.push(()=>n.title=title);
        const p=document.createElement('div');p.className='task-description-preview';p.popover='manual';
        p.setAttribute('aria-hidden','true');p.textContent='East › … › Drawings › Structure';
        n.after(p);p.showPopover();const b=n.getBoundingClientRect();
        p.style.left=b.right+8+'px';p.style.top=(b.top+b.bottom-p.offsetHeight)/2+'px';window.undoStudy.push(()=>p.remove());
      });
      await shot('preview-trial',scope);
      const after=await inspect();
      assert.deepEqual(after,before);res.previewGeometryUnchanged=true;
      await page.mouse.move(1,1);
      await row(0).locator('.task-description-toggle').press('Tab');await stable();
      assert.ok(await loc(0).evaluate(n=>n.matches(':focus-visible')));
      await shot('keyboard-trial',scope);
      assert.deepEqual(await inspect(),before);res.keyboardGeometryUnchanged=true;
      await style.evaluate(n=>n.remove());
    }
    await page.evaluate(()=>{window.undoStudy.forEach(f=>f());delete window.undoStudy;});await top();
  };
  const local={0:['East','…','Structure'],1:['Canopy.md'],2:['Canopy.md'],3:['West','…','Structure'],
    4:['Forest survey','…','Methods.md'],6:['Log.md'],8:['Research','…','Methods.md']};
  const home={...local,5:['Logistics']};
  await row(0).waitFor();await page.evaluate(()=>document.activeElement.blur());
  await pair('home',home,panel,true);
  await button('Expand Tasks').press('Enter');await stable();
  await pair('home-wide',home,body);
  await panel.locator('[data-task-group="Future"] > summary').press('Enter');await stable();
  await pair('future',{...home,6:['North','Log.md'],9:['South','Log.md']},body);
  await panel.locator('[data-task-group="Future"] > summary').press('Enter');
  await panel.locator('[data-task-group="Completed"] > summary').press('Enter');await stable();
  await pair('completed',{...home,1:['Forest survey','…','Canopy.md'],2:['Forest survey','…','Canopy.md'],10:['River transects','…','Canopy.md']},body);
  await panel.locator('[data-task-group="Completed"] > summary').press('Enter');
  const change=async homeTaskGrouping=>{
    await page.evaluate(async homeTaskGrouping=>window.itacan.settings((await window.itacan.home()).library.session,'save',{homeTaskGrouping}),homeTaskGrouping);
    const changed=page.evaluate(()=>new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true})));
    await app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));await changed;await stable();
  };
  await change('Workspace');
  await panel.locator('[data-task-group^="Workspace/"]').first().waitFor();
  await pair('grouped',{...home,4:['Methods.md'],8:['Methods.md']},body);
  await change('No grouping');
  await button('Collapse Tasks').press('Enter');await stable();
  await loc(0).press('Enter');await row(0).waitFor();await stable();
  await pair('workspace',local);
  await button('Expand Tasks').press('Enter');await stable();await pair('workspace-wide',local,body);
  await button('Collapse Tasks').press('Enter');await stable();
  await loc(1).press('Enter');await page.locator('.desk').waitFor();await row(0).waitFor();
  await rail({page,stable},300);
  await pair('desk',local);
  await button('Expand Tasks vertically').press('Enter');await stable();await pair('desk-tall',local);
  await rail({page,stable},170);await pair('desk-narrow',local);
  await row(0).locator('.task-description-toggle').press('Tab');await stable();
  assert.ok(await loc(0).evaluate(n=>n.matches(':focus-visible')));
  await shot('desk-focus');
  const session=await page.context().newCDPSession(page);
  const ax=await session.send('Accessibility.getFullAXTree');
  res.focusAX=ax.nodes.filter(n=>n.properties?.some(p=>p.name==='focused'&&p.value.value)).map(n=>({role:n.role?.value,name:n.name?.value,description:n.description?.value}));
  await session.detach();
  await button('Home').click();await row(0).waitFor();
  await page.locator('button[data-path="Resources/Research"]').first().click();
  await page.locator('[data-folder="Resources/Research"]').first().waitFor();
  await row(8).waitFor();await stable();
  assert.equal(await panel.locator('.task-row').count(),1);
  await pair('resource',{8:['Methods.md']});
  await button('Expand Tasks').press('Enter');await stable();
  await pair('resource-wide',{8:['Methods.md']},body);
  await button('Collapse Tasks').press('Enter');await stable();
  // Verify a multi-record rename and a Project detach with the actual UI after removing all trials.
  await button('Home').click();await row(0).waitFor();
  const state=async i=>page.evaluate(async id=>{
    const work=await window.itacan.work((await window.itacan.home()).library.session);
    const {owner,location,missingLocation}=work.tasks.find(t=>t.id===id);
    const n=document.querySelector('.task-list [data-id="'+id+'"]');
    return {owner,location,missingLocation,display:n.querySelector('.task-row-location')?.title,relink:[...n.querySelectorAll('button')].some(b=>b.textContent==='Relink')};
  },tasks[i].id);
  const menu=name=>page.getByRole('menuitem',{name,exact:true});
  await loc(0).press('Enter');
  await page.locator('[data-folder="Projects/Forest survey/Fieldwork"]').first().click();
  const file=name=>page.getByRole('option').filter({has:page.getByText(name,{exact:true})});
  await file('Canopy.md').click({button:'right'});await menu('Rename').click();
  const field=page.getByRole('textbox',{name:'Item name'});await field.fill('Needles.md');await field.press('Enter');
  await file('Needles.md').waitFor();await stable();
  res.rename={mounted:[await state(1),await state(2)]};
  await button('Home').click();await row(0).waitFor();res.rename.afterHome=[await state(1),await state(2)];
  await page.locator('button[data-path="Projects/Forest survey"]').first().click({button:'right'});
  const updated=page.evaluate(()=>new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true})));
  await menu('Detach Resources/Research/Papers').click();await updated;await stable();
  res.detach={mounted:[await state(4),await state(8)]};
  await loc(0).press('Enter');await page.locator('[data-folder="Projects/Forest survey"]').first().waitFor();
  await button('Home').click();await row(0).waitFor();res.detach.afterHome=[await state(4),await state(8)];
  res.errors=errors;assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,theme+'.json'),JSON.stringify(res,null,2)+'\n');
}
