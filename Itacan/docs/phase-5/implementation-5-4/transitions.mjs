import assert from 'node:assert/strict';
import path from 'node:path';
import {installProbe} from './probe.mjs';

export async function review(page,out,results){
  await page.evaluate(installProbe);
  const btn=name=>page.getByRole('button',{name,exact:true});
  const grid=page.locator('.home .dashboard-panels');
  const projects=grid.locator('.project-grid').filter({visible:true});
  const tasks=grid.locator('.task-list').filter({visible:true});
  const top=()=>page.locator('dialog[open]').last();
  const stable=()=>page.waitForFunction(()=>!document.querySelector('.home .dashboard-panels[data-panel-moving]'));
  const snap=()=>page.evaluate(()=>window.phase54.frame());
  const geometryFailures=[];
  const closeEnough=(a,b,label)=>{
    if(Math.abs(a-b)>=1)geometryFailures.push(label+' '+a+' / '+b);
  };
  const focusIs=n=>n.evaluate(e=>document.activeElement===e);
  async function shot(name,panelsOnly=false){
    await page.mouse.move(0,0);
    await (panelsOnly?grid:page).screenshot({path:path.join(out,name+'.png'),animations:'allow'});
  }
  async function command(name){
    await btn(name).press('Enter');await stable();
  }
  async function mode(value){
    const s=await snap();
    assert.equal(s.active,value);assert.equal(s.moving,false);
    assert.equal(s.copies,0);assert.equal(s.animations.length,0);
    assert.equal(await grid.locator('.panel-motion-slot,[data-continuous-closing],[style*="--motion-frame-width"]').count(),0);
  }
  async function strip(active){
    const buttons=grid.locator('nav[aria-label="Expanded panels"] button').filter({visible:true});
    const names=await buttons.evaluateAll(nodes=>nodes.map(n=>[n.getAttribute('aria-label')||n.textContent,n.getAttribute('aria-current'),n.disabled]));
    assert.deepEqual(names.map(n=>n[0]),['Tasks','Workspaces']);
    assert.deepEqual(names.filter(n=>n[1]==='true').map(n=>n[0]),[active]);
    assert.ok(names.every(n=>!n[2]));
    return (await buttons.first().locator('svg').boundingBox()).x;
  }
  async function time(name,caption){
    const samples=await page.evaluate(n=>window.phase54.measure(n),name);
    assert.equal(samples[0].moving,true,name+' accepted without a frame delay');
    assert.equal(samples.at(-1).moving,false,name+' settled');
    assert.ok(samples.length>=3,name+' intermediate paints');
    const declarations=new Map();
    for(const sample of samples){
      assert.equal(sample.unsafe,0);
      assert.equal(sample.liveHeaderCount,sample.active?1:0,name+' one available switching strip');
      assert.equal(sample.liveCollapseCount,sample.active?1:0,name+' one available collapse action');
      assert.deepEqual(sample.shell,samples[0].shell,name+' stationary dashboard shell');
      assert.deepEqual(sample.view,samples[0].view,name+' stable outer scroll viewport');
      assert.deepEqual(sample.fonts,samples[0].fonts,name+' natural font sizes');
      if(sample.moving)assert.ok(sample.overflow.every(v=>v==='clip'||v==='hidden'),name+' motion frame scrollbar');
      for(const effect of sample.animations){
        declarations.set(effect.id+effect.target,{id:effect.id,target:effect.target,ms:effect.ms,delay:effect.delay,easing:effect.easing});
        if(effect.transform.startsWith('matrix(')){
          const m=effect.transform.slice(7,-1).split(',').map(Number);
          assert.deepEqual(m.slice(0,4),[1,0,0,1],name+' translation preserves text proportions');
        }
      }
    }
    const effects=[...declarations.values()];
    const spatial=effects.find(a=>a.id==='panel-frame');
    assert.equal(spatial.ms,220);assert.equal(spatial.delay,0);
    assert.equal(spatial.easing,'cubic-bezier(0.2, 0.75, 0.25, 1)');
    const fading=effects.filter(a=>a.id!=='panel-frame');
    assert.equal(fading.length,name.includes('Tasks')?4:2,name+' header-only or header/body sequence');
    for(const a of fading){
      assert.equal(a.ms,110);assert.equal(a.easing,'linear');assert.equal(a.delay,a.id==='panel-in'?110:0);
    }
    results.motion[caption]={elapsed:samples.at(-1).elapsed,effects,stableShell:samples[0].shell,outerScroll:samples[0].view,
      fonts:samples[0].fonts,frameOverflow:samples[0].overflow,
      samples:samples.map(s=>({elapsed:s.elapsed,active:s.active,moving:s.moving,copies:s.copies,visible:s.visible,
        effects:s.animations.map(a=>[a.id,a.t,a.opacity,a.transform])}))};
    return samples;
  }
  async function setScroll(loc,prop,requested){
    return loc.evaluate((n,[p,value])=>{n[p]=value;return n[p];},[prop,requested]);
  }
  const pos=(loc,prop)=>loc.evaluate((n,p)=>n[p],prop);
  async function frames(name,label){
    const first=await page.evaluate(n=>{window.phase54.press(n);return window.phase54.seek(55);},name);
    assert.ok(first.moving && first.animations.length);
    await shot(label+'-055',true);
    const second=await page.evaluate(()=>window.phase54.seek(165));
    for(const [sample,outOpacity,inOpacity] of [[first,0.5,0],[second,0,0.5]]){
      for(const effect of sample.animations.filter(a=>a.id!=='panel-frame'))
        assert.ok(Math.abs(effect.opacity-(effect.id==='panel-out'?outOpacity:inOpacity))<0.015,'half-duration fade '+effect.id+' '+effect.opacity);
    }
    await shot(label+'-165',true);
    await page.evaluate(()=>window.phase54.resume());await stable();
    return [first,second].map(s=>({active:s.active,frame:s.panel,clip:s.clip,effects:s.animations}));
  }
  async function reverse(from,to,ms){
    const before=await page.evaluate(([open,t])=>{window.phase54.press(open);return window.phase54.seek(t);},[from,ms]);
    assert.ok(before.animations.length);
    const after=await page.evaluate(n=>{window.phase54.press(n);return window.phase54.seek(0);},to);
    before.visible.forEach((v,i)=>closeEnough(v,after.visible[i],from+' reversal at '+ms+' ms axis '+i));
    if(ms===165){
      await page.evaluate(()=>window.phase54.seek(65));
      await shot('interrupted-reversal',true);
    }
    await page.evaluate(()=>window.phase54.resume());await stable();
    assert.equal((await snap()).copies,0);
    return {requestedAt:ms,before:before.visible,after:after.visible,effects:after.animations};
  }

  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(n=>n.decode().catch(()=>{})));});
  await btn('Canopy survey').click();await page.locator('.workspace .files').waitFor();
  await btn('Home').click();await btn('Expand Tasks').waitFor();
  await page.locator('#view').evaluate(n=>n.scrollTop=0);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await mode(null);
  const shell=await snap();
  await shot('compact-home');
  const card=await projects.locator('.collection-card').first().elementHandle();
  const compactLeft=await setScroll(projects,'scrollLeft',196);
  assert.ok(compactLeft>150);
  await time('Expand Workspaces','workspacesOpen');await mode('Workspaces');
  assert.ok(await card.evaluate(node=>node.isConnected && document.querySelector('.project-grid').contains(node)));
  const anchor=await strip('Workspaces');
  const cardGeometry=await projects.evaluate(n=>{
    const boxes=[...n.querySelectorAll('.collection-card')].map(e=>e.getBoundingClientRect());
    const r=n.getBoundingClientRect();
    return {columns:boxes.filter(b=>Math.abs(b.top-boxes[0].top)<1).length,height:boxes[0].height,
      bodyHeight:r.height,scrollHeight:n.scrollHeight,partial:boxes.some(b=>b.top<r.bottom && b.bottom>r.bottom)};
  });
  assert.equal(cardGeometry.columns,4);assert.ok(cardGeometry.scrollHeight>cardGeometry.bodyHeight);
  const footer=await grid.locator('.resource-grid').boundingBox();
  const expandedScroll=await setScroll(projects,'scrollTop',111);
  assert.ok(expandedScroll>80);assert.deepEqual(await grid.locator('.resource-grid').boundingBox(),footer);
  await shot('expanded-workspaces');
  await time('Collapse Workspaces','workspacesClose');await mode(null);
  assert.ok(await focusIs(btn('Expand Workspaces')));
  closeEnough(await pos(projects,'scrollLeft'),compactLeft,'compact card scroll returns');
  const step=tasks.locator('details.task-row-steps').first();
  await step.locator('summary').press('Enter');
  assert.ok(await step.evaluate(n=>n.open));
  const completedSummary=tasks.locator('summary').filter({hasText:/^Completed \(1\)$/});
  await completedSummary.press('Enter');
  assert.ok(await completedSummary.evaluate(n=>n.parentElement.open));
  const compactTop=await setScroll(tasks,'scrollTop',140);assert.ok(compactTop>100);
  await time('Expand Tasks','tasksOpen');await mode('Tasks');await strip('Tasks');
  const firstSlot=await strip('Tasks');closeEnough(anchor,firstSlot,'fixed switch anchor');
  const activeStrip=grid.locator('nav[aria-label="Expanded panels"]');
  await activeStrip.getByRole('button',{name:'Tasks',exact:true}).focus();await page.keyboard.press('End');
  assert.ok(await focusIs(activeStrip.getByRole('button',{name:'Workspaces',exact:true})));
  await page.keyboard.press('Home');assert.ok(await focusIs(activeStrip.getByRole('button',{name:'Tasks',exact:true})));
  assert.ok(await step.evaluate(n=>n.open));
  assert.ok(await completedSummary.evaluate(n=>n.parentElement.open));
  await setScroll(tasks,'scrollTop',0);
  const taskContent=await tasks.evaluate(n=>{
    const row=n.querySelector('.task-row'),a=row.getBoundingClientRect();
    return {rowWidth:a.width,listClientWidth:n.clientWidth,panelWidth:n.closest('.panel').getBoundingClientRect().width};
  });
  assert.ok(taskContent.rowWidth>taskContent.panelWidth*.9,'full-width expanded task rows');
  await shot('expanded-tasks');
  const expandedTaskScroll=await setScroll(tasks,'scrollTop',193);assert.ok(expandedTaskScroll>150);
  // The actual creation command opens the existing editor and returns to the expanded panel.
  await btn('Add task').press('Enter');await top().waitFor();await page.keyboard.press('Escape');
  await top().waitFor({state:'detached'});await mode('Tasks');
  await command('Workspaces');await mode('Workspaces');
  closeEnough(await pos(projects,'scrollTop'),expandedScroll,'expanded workspaces restoration');
  closeEnough(await strip('Workspaces'),firstSlot,'fixed first slot after direct switch');
  await command('Tasks');await mode('Tasks');
  closeEnough(await pos(tasks,'scrollTop'),expandedTaskScroll,'expanded Tasks restoration');
  assert.ok(await step.evaluate(n=>n.open));
  await time('Collapse Tasks','tasksClose');await mode(null);
  assert.ok(await focusIs(btn('Expand Tasks')));assert.ok(await step.evaluate(n=>n.open));
  closeEnough(await pos(tasks,'scrollTop'),compactTop,'compact task scroll returns');
  results.continuity={cardGeometry,taskContent,compactLeft,expandedScroll,compactTop,expandedTaskScroll,firstSlot,resources:footer,
    sameProjectCard:true,taskStepsRetained:true,completedDisclosureRetained:true};

  results.taskFrames=await frames('Expand Tasks','task-expansion');
  await command('Collapse Tasks');
  await command('Expand Tasks');await page.keyboard.press('Escape');await stable();await mode(null);
  assert.ok(await focusIs(btn('Expand Tasks')));
  results.cardFrames={};
  for(const [request,label] of [['Expand Workspaces','workspaces-expansion'],['Collapse Workspaces','workspaces-collapse']]){
    const states={};
    states.before=await page.evaluate(()=>window.phase54.cards());
    await page.evaluate(n=>window.phase54.press(n),request);
    for(const t of [0,55,165,216]){
      states[t]=await page.evaluate(t=>{window.phase54.seek(t);return window.phase54.cards();},t);
      if(t===55 || t===165)await shot(label+'-'+String(t).padStart(3,'0'),true);
      assert.ok(states[t][0].visible>0,'Project cards visible in '+label+' at '+t);
      assert.equal(states[t][1].visible,4,'Resources visible through '+label+' at '+t);
    }
    await page.evaluate(()=>window.phase54.resume());await stable();
    states.after=await page.evaluate(()=>window.phase54.cards());
    closeEnough(states.before[1].strip[1],states[0][1].strip[1],label+' starting Resource position');
    closeEnough(states.after[1].strip[1],states[216][1].strip[1],label+' final Resource position');
    results.cardFrames[label]=states;
  }
  results.reversals=[];
  for(const ms of [50,165]){
    results.reversals.push(await reverse('Expand Tasks','Collapse Tasks',ms));
    await mode(null);
  }
  await command('Expand Workspaces');
  results.reversals.push(await reverse('Collapse Workspaces','Expand Workspaces',65));
  await mode('Workspaces');
  // A second destination can take ownership before the initial expansion finishes.
  await command('Collapse Workspaces');
  const redirect=await page.evaluate(()=>{
    window.phase54.press('Expand Tasks');const partial=window.phase54.seek(65);
    window.phase54.press('Workspaces');const next=window.phase54.seek(0);window.phase54.resume();
    return {from:partial.visible,to:next.visible,accepted:next.active};
  });
  redirect.from.forEach((v,i)=>closeEnough(v,redirect.to[i],'interrupted direct switch axis '+i));
  assert.equal(redirect.accepted,'Workspaces');await stable();await mode('Workspaces');
  results.redirect=redirect;
  await command('Collapse Workspaces');
  const canceled=await page.evaluate(()=>{
    window.phase54.press('Expand Tasks');window.phase54.seek(78);
    const owned=document.querySelector('.home .dashboard-panels').getAnimations({subtree:true});
    const panel=owned.find(effect=>effect.id==='panel-frame');panel.cancel();
    return {elapsed:78,cancelled:panel.id};
  });
  await stable();await mode('Tasks');await command('Workspaces');results.nativeCancellation=canceled;
  await command('Collapse Workspaces');
  const repeated=await page.evaluate(()=>{
    window.phase54.press('Expand Tasks');
    const active=document.querySelector('.home .dashboard-panels');
    const first=active.getAnimations({subtree:true}).filter(a=>a.id.startsWith('panel-'));
    window.phase54.press('Tasks');
    const second=active.getAnimations({subtree:true}).filter(a=>a.id.startsWith('panel-'));
    return {count:first.length,same:first.length===second.length && first.every(a=>second.includes(a))};
  });
  assert.ok(repeated.count>0 && repeated.same,'repeat during flight preserves the running effects');
  await stable();await mode('Tasks');results.repeated=repeated;
  await command('Collapse Tasks');

  await page.evaluate(()=>{window.phase54.press('Expand Tasks');window.phase54.seek(70);});
  await page.setViewportSize({width:980,height:850});await stable();await mode('Tasks');
  const resized=await snap();assert.ok(resized.panel);
  await shot('resized-tasks');
  await command('Collapse Tasks');
  await page.evaluate(()=>{window.phase54.press('Expand Workspaces');window.phase54.seek(45);});
  await btn('Workspace').press('Enter');await page.locator('.workspace .files').waitFor();
  assert.equal(await page.locator('.panel-motion-copy,[data-panel-moving]').count(),0);
  await btn('Home').press('Enter');await btn('Expand Tasks').waitFor();await mode(null);
  results.interruption={resize:{viewport:[980,850],panel:resized.panel},navigate:'Home → Project → Home, returning to compact'};

  await page.setViewportSize({width:640,height:700});
  await page.evaluate(()=>Object.assign(document.documentElement.dataset,{density:'Compact',textSize:'Extra large'}));
  const view=page.locator('#view');
  await btn('Expand Workspaces').scrollIntoViewIfNeeded();
  const scrolledOrigin=await pos(view,'scrollTop');assert.ok(scrolledOrigin>0);
  await command('Expand Workspaces');await mode('Workspaces');
  const narrowStrip=await grid.locator('nav[aria-label="Expanded panels"]').boundingBox();
  assert.ok(narrowStrip.y>=0 && narrowStrip.y+narrowStrip.height<=700,'expanded narrow strip reachable');
  await shot('narrow-workspaces');
  await btn('Tasks').press('Enter');await stable();await mode('Tasks');await command('Collapse Tasks');
  assert.ok(await focusIs(btn('Expand Tasks')));
  const restoredTrigger=await btn('Expand Tasks').boundingBox();
  assert.ok(restoredTrigger.y>=0 && restoredTrigger.y+restoredTrigger.height<=700,'restored narrow trigger reachable');
  results.interruption.narrow={viewport:[640,700],density:'Compact',textSize:'Extra large',scrolledOrigin,narrowStrip,restoredTrigger,restoredScroll:await pos(view,'scrollTop')};
  await page.evaluate(()=>Object.assign(document.documentElement.dataset,{density:'Comfortable',textSize:'Standard'}));
  await page.setViewportSize({width:1440,height:1400});
  await page.evaluate(()=>{window.phase54.press('Expand Tasks');window.phase54.seek(60);});
  await page.emulateMedia({reducedMotion:'reduce'});await stable();await mode('Tasks');
  const os=await page.evaluate(()=>{window.phase54.press('Collapse Tasks');return window.phase54.frame();});
  assert.equal(os.moving,false);assert.equal(os.active,null);assert.equal(os.animations.length,0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{window.phase54.press('Expand Workspaces');window.phase54.seek(154);document.documentElement.dataset.motion='Reduced';});
  await stable();await mode('Workspaces');
  const explicit=await page.evaluate(()=>{window.phase54.press('Tasks');return window.phase54.frame();});
  assert.equal(explicit.moving,false);assert.equal(explicit.active,'Tasks');assert.equal(explicit.animations.length,0);
  await command('Collapse Tasks');
  await page.evaluate(()=>document.documentElement.dataset.motion='System');
  const trial=await page.evaluate(()=>{
    const host=document.querySelector('.home .dashboard-panels');
    host.style.setProperty('--panel-motion-ms','300');window.phase54.press('Expand Tasks');
    const result=window.phase54.frame().animations.map(({id,ms,delay})=>({id,ms,delay}));
    host.style.removeProperty('--panel-motion-ms');return result;
  });
  assert.ok(trial.some(a=>a.id==='panel-frame'&&a.ms===300));
  assert.ok(trial.some(a=>a.id==='panel-in'&&a.ms===150&&a.delay===150));await stable();await command('Collapse Tasks');
  results.reversibleTiming=trial;
  await page.getByRole('button',{name:/^Future \(0\)/}).click();
  await command('Expand Workspaces');
  await grid.getByText('No future projects.').waitFor();await btn('Hide Resources').press('Enter');
  await command('Collapse Workspaces');
  await btn('Show Resources').waitFor();assert.equal(await grid.locator('.resource-grid:visible').count(),0);
  results.reduced={os:'Changed live at 60 ms, next collapse immediate',stored:'Changed live at 154 ms, direct switch immediate',
    effectsAfterReturn:(await snap()).animations.length,sparse:'Empty Future with collapsed Resources survived return'};
  await page.locator('#view').evaluate(n=>n.scrollTop=0);
  assert.deepEqual((await snap()).shell,shell.shell,'original shell at the restored viewport');
  assert.deepEqual(geometryFailures,[]);
}
