// From Itacan after node scripts/build.mjs. Optional evidence directory, then theme.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {fixture} from '../docs/task-association-routes/evidence/fixture.mjs';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';
import {rail,hold} from '../docs/tasks-refinement/t1/before.mjs';
import {oathReview} from '../contracts/oath-scope.cjs';

const [out,only]=process.argv.slice(2);
if(out)await fs.mkdir(out,{recursive:true});
const hash=async f=>createHash('sha256').update(await fs.readFile(f)).digest('hex');
for(const theme of only?[only]:['light','dark']){
  const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-routes-ui-'));
  let run;
  try{
    const dir=path.join(temp,'Library');
    const tasks=await fixture(dir,theme==='light'?'Classic Light':'Classic Dark');
    run=await desktop(temp,dir);
    await exercise(run,tasks,theme);
  }finally{
    await run?.stop();
    await fs.rm(temp,{recursive:true,force:true,maxRetries:5});
  }
}

async function exercise({page,app,action,button,dialog,errors},tasks,theme){
  const res={electron:await app.evaluate(()=>process.versions.electron),theme,checks:[],captures:{},rails:[]};
  for(const name of ['app.js','app.css','index.html'])res[name]=await hash('build/app/public/'+name);
  const pass=s=>{res.checks.push(s);console.log('PASS',theme,s)};
  await page.setViewportSize({width:1440,height:940});
  await page.emulateMedia({reducedMotion:'reduce'});
  const stable=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  };
  const panel=page.locator('.work-panel:visible:has(> .task-list)').first();
  const list=panel.locator('.task-list'),body=panel.locator('.task-collection');
  const row=i=>panel.locator('.task-row[data-id="'+tasks[i].id+'"]');
  const loc=i=>row(i).locator('.task-row-location'),info=i=>row(i).locator('.task-description-toggle');
  const summary=key=>panel.locator('[data-task-group="'+key+'"] > summary');
  const keyOf=i=>row(i).evaluate(n=>n.closest('[data-task-group]').dataset.taskGroup);
  const parts=i=>loc(i).locator('.task-route-part').allTextContents();
  const tip=page.locator('.task-location-preview:popover-open');
  const away=()=>page.mouse.move(1,1);
  const top=async()=>{await away();await list.evaluate(n=>{getSelection().removeAllRanges();document.activeElement.blur();n.scrollTop=0;});await stable();};
  const shot=async(name,scope=panel)=>{
    if(!out)return;
    const file=theme+'-'+name+'.png',dest=path.join(out,file);
    await scope.screenshot({path:dest,scale:'css',animations:'disabled'});
    res.captures[name]={file,sha256:await hash(dest)};
  };
  const change=async(group,op,args)=>{
    await page.evaluate(async({group,op,args})=>window.itacan[group]((await window.itacan.home()).library.session,op,args),{group,op,args});
    const updated=page.evaluate(()=>new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true})));
    await app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));await updated;await stable();
  };
  const settings=data=>change('settings','save',data);
  const expand=async open=>{await button((open?'Expand':'Collapse')+' Tasks').press('Enter');await stable();await top()};
  const geometry=()=>list.evaluate(n=>[n.scrollTop,...[...n.querySelectorAll('.task-row,.task-row-location')].map(e=>{
    const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height];
  })]);
  const focused=el=>el.evaluate(n=>document.activeElement===n);
  const toggle=async key=>{await summary(key).press('Enter');await stable();};
  const home=async()=>{await button('Home').click();await page.locator('.project-grid').waitFor();await row(0).waitFor();await top()};
  const state=()=>page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));
  const menu=name=>page.getByRole('menuitem',{name,exact:true});
  await row(0).waitFor();await panel.scrollIntoViewIfNeeded();await top();
  const original=(await state()).tasks;
  assert.deepEqual(await parts(0),['East','…','Structure']);
  assert.deepEqual(await parts(3),['West','…','Structure']);
  for(const i of [1,2])assert.deepEqual(await parts(i),['Canopy.md']);
  assert.deepEqual(await parts(4),['Forest survey','…','Methods.md']);
  assert.deepEqual(await parts(8),['Research','…','Methods.md']);
  assert.ok((await row(8).boundingBox()).y>(await list.boundingBox()).y+(await list.boundingBox()).height);
  assert.equal(await panel.locator('.task-inspect').count(),0);
  assert.equal(await loc(0).getAttribute('title'),null);
  const full=await loc(0).getAttribute('aria-description');
  assert.equal(full,'Project Forest survey / East / Plans / Drawings / Structure');
  await shot('home');pass('Home primary, repeated task, offscreen physical peer, no desktop extra button');
  const before=await geometry();
  const timing=type=>loc(0).evaluateHandle((n,type)=>{
    const timer={};
    n.addEventListener(type,()=>timer.start=performance.now(),{once:true});
    document.addEventListener('beforetoggle',function mark(event){
      if(event.newState!=='open' || !event.target.matches('.task-location-preview'))return;
      timer.elapsed=performance.now()-timer.start;
      document.removeEventListener('beforetoggle',mark,true);
    },true);
    return timer;
  },type);
  const elapsed=timer=>timer.evaluate(t=>Math.round(t.elapsed));
  const mouse=await timing('pointerover');await loc(0).hover();await page.waitForTimeout(100);
  assert.equal(await tip.count(),0);await tip.waitFor();res.pointerMs=await elapsed(mouse);
  assert.ok(res.pointerMs>=340);
  assert.equal(await tip.textContent(),'Forest survey › East › … › Structure');
  assert.deepEqual(await geometry(),before);await shot('preview');
  await tip.hover();await page.waitForTimeout(190);assert.ok(await tip.isVisible());
  await page.keyboard.press('Escape');await tip.waitFor({state:'hidden'});
  await away();const keyboard=await timing('focusin');
  await info(0).press('Tab');await tip.waitFor();res.keyboardMs=await elapsed(keyboard);
  assert.ok(await focused(loc(0)));assert.equal(await tip.textContent(),'Forest survey › East › … › Structure');
  assert.deepEqual(await geometry(),before);await shot('keyboard');
  const cdp=await page.context().newCDPSession(page);
  const ax=await cdp.send('Accessibility.getFullAXTree');
  const target=ax.nodes.find(n=>n.role.value==='button' && n.properties?.some(p=>p.name==='focused' && p.value.value));
  res.ax={name:target.name.value,description:target.description.value};
  assert.equal(res.ax.description,full);
  await page.keyboard.press('Escape');assert.equal(await tip.count(),0);
  await loc(0).press('Shift+F10');await menu('Show full location').press('Enter');
  const detail=dialog().locator('.task-full-location');
  assert.equal(await detail.innerText(),full);
  assert.equal(await detail.evaluate(n=>getComputedStyle(n).userSelect),'text');
  await shot('detail',dialog());await page.keyboard.press('Escape');await stable();assert.ok(await focused(loc(0)));
  await top();await loc(0).hover();await tip.waitFor();
  await list.evaluate(n=>n.scrollTop=25);await tip.waitFor({state:'hidden'});
  await top();await loc(5).scrollIntoViewIfNeeded();await stable();
  await loc(5).hover();await tip.waitFor();await away();await tip.waitFor({state:'hidden'});
  await top();await loc(0).hover();await away();await page.waitForTimeout(430);assert.equal(await tip.count(),0);
  pass('Mouse dwell and crossing, keyboard, Escape, cancellation, scroll, AX full description, dialog and focus return');
  await expand(true);await shot('home-wide',body);
  await info(0).press('Tab');await tip.waitFor();await page.keyboard.press('Escape');
  assert.ok(await button('Collapse Tasks').isVisible());
  const retained=await row(1).elementHandle(),control=await loc(1).elementHandle();
  await toggle('Future');assert.deepEqual(await parts(6),['North','Log.md']);assert.deepEqual(await parts(9),['South','Log.md']);
  assert.ok(await focused(summary('Future')));await top();await shot('future',body);
  await info(0).click();
  await toggle('Future');assert.deepEqual(await parts(6),['Log.md']);
  await toggle('Completed');
  for(const i of [1,2])assert.deepEqual(await parts(i),['Forest survey','…','Canopy.md']);
  assert.deepEqual(await parts(10),['River transects','…','Canopy.md']);
  assert.ok(await control.evaluate(n=>n.isConnected));assert.ok(await retained.evaluate(n=>n.isConnected));
  assert.equal(await info(0).getAttribute('aria-expanded'),'true');await info(0).click();await top();await shot('completed',body);
  await toggle('Completed');assert.deepEqual(await parts(1),['Canopy.md']);
  assert.deepEqual((await state()).tasks,original);
  pass('Open and close both disclosures, retain affected nodes, description, summary focus, no writes');
  await settings({homeTaskGrouping:'Workspace'});await top();
  assert.deepEqual(await parts(4),['Methods.md']);assert.deepEqual(await parts(8),['Methods.md']);
  assert.equal(await loc(7).count(),0);
  assert.equal(await row(7).locator('.task-heading-text button').getAttribute('aria-description'),'Project Forest survey');
  await shot('grouped',body);
  await settings({homeTaskGrouping:'Due date'});
  assert.deepEqual(await parts(4),['Forest survey','…','Methods.md']);
  await settings({homeTaskGrouping:'No grouping'});
  const check=i=>row(i).locator('input[type=checkbox]').first();
  await check(3).press('Space');
  await row(3).locator('[aria-label^="Reopen"]').waitFor({state:'attached'});await stable();
  assert.deepEqual(await parts(0),['Structure']);assert.ok(await focused(summary('Completed')));
  await toggle('Completed');assert.deepEqual(await parts(0),['East','…','Structure']);
  await check(3).press('Space');await row(3).locator('[aria-label^="Complete"]').waitFor({state:'attached'});
  await toggle('Completed');await expand(false);await list.evaluate(n=>n.scrollTop=80);
  const offset=await list.evaluate(n=>n.scrollTop);await expand(true);await button('Collapse Tasks').press('Enter');await stable();
  assert.equal(await list.evaluate(n=>n.scrollTop),offset);
  pass('Workspace and Due grouping, roots, completion, reopening and compact scroll restoration');
  await top();await loc(0).press('Enter');
  await page.locator('[data-folder="Projects/Forest survey"]').first().waitFor();await top();
  assert.deepEqual(await parts(4),['Forest survey','…','Methods.md']);
  assert.deepEqual(await parts(8),['Research','…','Methods.md']);
  await shot('workspace');
  await info(0).press('Tab');await tip.waitFor();
  assert.equal(await tip.textContent(),'East › … › Drawings › Structure');
  await shot('workspace-preview');await page.keyboard.press('Escape');
  await expand(true);await shot('workspace-wide',body);await expand(false);
  await loc(1).press('Enter');await page.locator('.desk').waitFor();
  await rail({page,stable},300);await top();await shot('desk');
  await button('Expand Tasks vertically').press('Enter');await top();await shot('desk-tall');
  assert.equal(await body.getAttribute('data-presentation'),'compact');
  for(const textSize of ['Standard','Large','Extra large'])for(const density of ['Comfortable','Compact']){
    await settings({textSize,density});
    for(const width of [300,170]){
      await rail({page,stable},width);await top();
      assert.deepEqual(await parts(0),['East','…','Structure']);
      const layout=await list.evaluate(n=>{
        const parts=[...n.querySelectorAll('.task-panel-route,.task-route-unit,.task-route-part')].filter(e=>e.getClientRects().length);
        return {listWidth:n.clientWidth,scroll:n.scrollHeight,overflow:n.scrollWidth-n.clientWidth,
          clipped:parts.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.innerText,e.clientWidth,e.scrollWidth])};
      });
      res.rails.push({textSize,density,width,...layout});
      assert.equal(layout.overflow,0);assert.deepEqual(layout.clipped,[]);
      if(density==='Comfortable' && width===170){
        await shot(textSize==='Standard'?'desk-narrow':'desk-'+textSize.replace(' ','-'));
        const rest=await geometry();await info(0).press('Tab');await tip.waitFor();
        assert.deepEqual(await geometry(),rest);
        if(textSize==='Standard')await shot('desk-focus',page.locator('.desk'));
        await page.keyboard.press('Escape');
      }
    }
  }
  await settings({textSize:'Standard',density:'Comfortable'});
  await page.emulateMedia({forcedColors:'active'});await info(0).press('Tab');await tip.waitFor();
  assert.ok(await focused(loc(0)));await page.keyboard.press('Escape');await page.emulateMedia({forcedColors:'none'});
  await row(8).evaluate(n=>n.scrollIntoView({block:'start'}));await stable();
  const first=await list.evaluateHandle(list=>{
    const top=list.getBoundingClientRect().top;
    return [...list.querySelectorAll('.task-row')].find(row=>row.getBoundingClientRect().bottom>top);
  });
  const topOf=()=>first.evaluate(n=>n.getBoundingClientRect().top);
  const y=await topOf();
  await summary('Future').evaluate(n=>n.click());await stable();
  res.anchorDelta=(await topOf())-y;
  assert.ok(Math.abs(res.anchorDelta)<=1);
  await summary('Future').evaluate(n=>n.click());await stable();
  await top();
  const zoom=factor=>app.evaluate(({BrowserWindow},f)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(f),factor);
  await zoom(1.25);await stable();await info(0).press('Tab');await tip.waitFor();
  assert.ok(await tip.evaluate(n=>{
    const b=n.getBoundingClientRect();
    return b.left>=0 && b.top>=0 && b.bottom<=innerHeight+1 && b.right<=innerWidth+1;
  }));
  await page.keyboard.press('Escape');await zoom(1);await stable();
  pass('Project and Desk, both arrangements, 12 rail fits, keyboard geometry and forced colours');
  await home();await page.locator('button[data-path="Resources/Research"]').first().click();
  await page.locator('[data-folder="Resources/Research"]').first().waitFor();await top();
  assert.equal(await panel.locator('.task-row').count(),1);assert.deepEqual(await parts(8),['Methods.md']);
  await shot('resource');await expand(true);await shot('resource-wide',body);await expand(false);
  await home();
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const touch=row(0).locator('.task-inspect');await touch.waitFor();
  const box=await touch.boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+5,y:box.y+6}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(await detail.innerText(),full);await action('Close dialog').click();
  await shot('touch');await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await touch.waitFor({state:'detached'});
  pass('Resource compact and expanded, touch emulation inspects without navigating');
  const current=(await state()).tasks.find(t=>t.id===tasks[1].id);
  await change('task','save',{...current,expected:current,description:'Check the north side.',steps:[{text:'Check the north meter'}]});
  const steps=row(1).locator('.task-row-steps'),step=steps.locator('input');
  await info(1).click();await steps.locator('summary').click();
  const held=await loc(1).elementHandle(),boxHandle=await step.elementHandle();
  const release=await hold({run:{app},page,stable});
  await step.press('Space');assert.ok(await step.isChecked());
  await summary('Completed').evaluate(n=>n.click());await stable();
  assert.deepEqual(await parts(1),['Forest survey','…','Canopy.md']);
  assert.ok(await focused(step));assert.equal(await row(1).getAttribute('aria-busy'),'true');
  await release(true);
  assert.ok(await held.evaluate(n=>n.isConnected));assert.ok(await boxHandle.evaluate(n=>n.isConnected));
  assert.ok(await focused(step));assert.ok(!await step.isChecked());
  assert.equal(await info(1).getAttribute('aria-expanded'),'true');assert.ok(await steps.evaluate(n=>n.open));
  assert.deepEqual(await parts(1),['Forest survey','…','Canopy.md']);
  await page.locator('#message').click();await toggle('Completed');
  pass('A pending step survives a competitor entering, rejection restores the same focused control');
  await change('plan','start',{newId:randomUUID(),operationId:randomUUID(),items:[{kind:'task',ref:tasks[0].id}]});
  const plan=page.locator('.plan-panel .task-row-location').first();await plan.waitFor();
  assert.ok(await plan.getAttribute('title'));assert.equal(await keyOf(0),'Open');
  assert.equal(await row(0).locator('.task-relevance').count(),0);
  await loc(0).press('Enter');await panel.locator('[data-task-group="In Plan"]').waitFor();
  assert.equal(await keyOf(0),'In Plan');await home();
  await toggle('Completed');assert.deepEqual(await parts(1),['Forest survey','…','Canopy.md']);
  if(theme==='light'){
    await button('The Oath').click();
    await dialog().getByRole('button',{name:/Check the east footing/}).click();
    await action('Review your Oath').click();await action('Take the Oath').click();
  }else{
    await loc(5).press('Shift+F10');await menu('Show full location').press('Enter');
    assert.match(await detail.innerText(),/River transects/);
    const work=await state(),p=work.plan,ids=[p.entries[0].id];
    await change('oath','start',{planId:p.id,expectedRevision:p.revision,entryIds:ids,
      review:oathReview(work,p,ids),minutes:25,nextStart:null,operationId:randomUUID()});
    await detail.waitFor({state:'detached'});
    pass('Permission change withdraws a now-forbidden detail on resume');
  }
  await page.getByRole('button',{name:/^The Oath · \d+m$/}).waitFor();await stable();
  assert.equal(await row(10).count(),0);assert.equal(await row(5).count(),0);
  assert.deepEqual(await parts(1),['Canopy.md']);
  assert.deepEqual(await parts(8),['Research','…','Methods.md']);
  assert.equal(await keyOf(0),'Oath');
  pass('Independent executing Plan, Home exception, workspace In Plan and active Oath exclusion');
  await cdp.detach();assert.deepEqual(errors,[]);
  if(out)await fs.writeFile(path.join(out,theme+'.json'),JSON.stringify(res,null,2)+'\n');
}
