import assert from 'node:assert/strict';
import {installProbe} from '../../phase-5/implementation-5-4/probe.mjs';
import {populatedCalendar} from '../implementation-6-2/calendar.mjs';

function dashboardDimensions(){
  const q=s=>document.querySelector(s),box=n=>n.getBoundingClientRect(),round=n=>Math.round(n*100)/100;
  const grid=q('.dashboard-panels'),plan=q('.plan-compact-list'),heat=q('.heat-day');
  const project=q('.project-grid .card-face'),art=project.querySelector('img');
  const resources=[...q('.resource-grid').querySelectorAll('.card-face')].map(face=>{
    const r=box(face),i=box(face.querySelector('img'));
    return {image:[round(i.width),round(i.height)],insets:[i.left-r.left,i.top-r.top,r.bottom-i.bottom].map(round)};
  });
  return {viewport:[innerWidth,innerHeight],tracks:getComputedStyle(grid).gridTemplateRows,
    panelHeights:[...grid.children].map(c=>round(box(c).height)),planBody:[plan.clientHeight,plan.scrollHeight],
    projectCard:[project.clientWidth,round(box(project).height)],projectCoverage:round(100*box(art).width/project.clientWidth),
    resources,calendarBody:q('.calendar-agenda').clientHeight,heatSquare:round(box(heat).width),heatCells:q('.progress-plot').querySelectorAll('.heat-day').length,
    heatFits:box(q('.progress-summary')).bottom<=box(q('.progress-panel')).bottom,
    shellWidths:[q('#view').clientWidth,q('#view').scrollWidth]};
}
const stripOrder=(grid)=>grid.locator('.panel-switcher:not([aria-hidden]) button').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label')));
export async function dashboardChecks({page,btn,command,settle,paints,shot,scheme,record,plan}){
  const grid=page.locator('.home-panels'),panel=grid.locator('.plan-panel'),columns=panel.locator('.plan-columns');
  const view=page.locator('#view');
  const ordinary=await page.evaluate(dashboardDimensions);
  assert.equal(ordinary.tracks,'376px 460px');
  assert.equal(ordinary.heatCells,30);assert.ok(ordinary.heatFits);
  assert.ok(Math.abs(ordinary.projectCoverage-56)<1);
  assert.ok(ordinary.resources.every(r=>r.image[0]===r.image[1] && r.image[0]===ordinary.resources[0].image[0] && Math.max(...r.insets)-Math.min(...r.insets)<.12));
  await view.evaluate(n=>n.scrollTop=0);await shot('home');
  await page.setViewportSize({width:1280,height:850});await paints();
  const laptop=await page.evaluate(dashboardDimensions);
  assert.equal(laptop.tracks,ordinary.tracks);assert.equal(laptop.calendarBody,ordinary.calendarBody);
  assert.ok(laptop.heatFits && laptop.shellWidths[0]===laptop.shellWidths[1]);
  await shot('home-laptop');
  await page.setViewportSize({width:1440,height:1400});await paints();
  const steps=panel.locator('.task-row-steps');assert.equal(await steps.count(),0);
  await command('Expand Plan');
  assert.deepEqual(await stripOrder(grid),['Plan','Tasks','Workspaces','Progress']);
  await steps.locator('summary').click();await command('Tasks');await command('Plan');
  assert.ok(await steps.evaluate(n=>n.open));await steps.locator('summary').click();
  const mid=columns.locator('.plan-column-list').nth(1);
  const firstActive=await mid.locator('[data-plan-key="'+plan.id+'"]').boundingBox();
  assert.ok(firstActive.y+firstActive.height>(await mid.boundingBox()).y);
  await mid.evaluate(n=>n.scrollTop=0);await shot('expanded-plan',grid);
  async function columnGeometry(){
    return columns.evaluate(n=>({widths:[...n.children].map(c=>c.getBoundingClientRect().width),
      tops:[...n.children].map(c=>c.offsetTop),gap:parseFloat(getComputedStyle(n).columnGap),
      listExtents:[...n.querySelectorAll('[data-panel-scroll]')].map(s=>[s.clientHeight,s.scrollHeight])}));
  }
  const geometry=await columnGeometry(),[left,middle,right]=geometry.widths;
  assert.ok(Math.abs(left-right)<1 && Math.abs(middle/left-2.3)<.03);
  assert.ok(await mid.getByRole('heading',{name:'Active Plan',exact:true}).isVisible());
  assert.ok(await mid.getByRole('heading',{name:'Scheduled Plan',exact:true}).count()>0);
  const historic=mid.locator('.plan-card').filter({hasText:'Review the field kit'});
  assert.match(await historic.innerText(),/Activated .*Ended /);
  assert.equal(await historic.getByRole('checkbox').count(),0);
  assert.equal(await historic.getByRole('button',{name:/Delete Plan|Change starting time/}).count(),0);
  const activeCard=mid.locator('[data-plan-key="'+plan.id+'"]');
  const time=activeCard.getByRole('button',{name:/^Change starting time,/});
  await time.press('Enter');
  const editTime=page.getByRole('dialog',{name:'Planner',exact:true});
  assert.ok(await editTime.getByLabel('Starting time',{exact:true}).evaluate(n=>n===document.activeElement));
  await editTime.getByRole('button',{name:'Cancel time change'}).click();await editTime.press('Escape');
  assert.ok(await time.evaluate(n=>n===document.activeElement));
  await columns.evaluate(n=>n.style.setProperty('--plan-center-share','1.65fr'));
  const trial=await columnGeometry();assert.ok(trial.widths[1]<middle && trial.widths[0]>left);
  await columns.evaluate(n=>n.style.removeProperty('--plan-center-share'));
  assert.deepEqual((await columnGeometry()).widths,geometry.widths);
  const earlier=columns.getByRole('region',{name:'Earlier Plans',exact:true});
  // Exercise all three scroll positions with today's shorter browsing entries.
  await columns.evaluate(n=>n.style.maxHeight='410px');
  const sidePositions=await columns.locator('[data-panel-scroll]').evaluateAll(ns=>ns.map((n,i)=>n.scrollTop=(i+1)*28).map((_,i)=>ns[i].scrollTop));
  assert.ok(sidePositions.every(position=>position>0));
  await mid.evaluate(n=>n.scrollTop=0);
  assert.deepEqual(await columns.locator('[data-panel-scroll]').evaluateAll(ns=>ns.map(n=>n.scrollTop)),[sidePositions[0],0,sidePositions[2]]);
  await mid.evaluate((n,position)=>n.scrollTop=position,sidePositions[1]);
  await command('Tasks');await command('Plan');
  assert.deepEqual(await columns.locator('[data-panel-scroll]').evaluateAll(ns=>ns.map(n=>n.scrollTop)),sidePositions);
  await earlier.getByRole('button',{name:'First frost survey',exact:true}).press('Enter');
  await columns.evaluate(n=>n.style.removeProperty('max-height'));
  await mid.getByText('First frost survey',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.activeElement===document.querySelector('.plan-column:nth-child(2) h3')));
  await columnDateCreation();
  await command('Collapse Plan');
  assert.ok(await btn('Expand Plan').evaluate(n=>n===document.activeElement));

  async function columnDateCreation(){
    await panel.getByRole('button',{name:'Planner',exact:true}).click();
    const dlg=page.getByRole('dialog',{name:'Planner',exact:true});
    assert.equal(await dlg.getByLabel('Planner date').inputValue(),'2026-11-25');
    await dlg.press('Escape');
    await panel.getByRole('button',{name:'New plan',exact:true}).click();
    assert.equal(await dlg.getByLabel('Planner date').inputValue(),'2026-12-05');
    await dlg.getByRole('button',{name:'Cancel',exact:true}).click();await dlg.press('Escape');
  }
  await page.setViewportSize({width:700,height:650});await paints();
  const constrained=await page.evaluate(dashboardDimensions);
  assert.deepEqual(constrained.shellWidths[0],constrained.shellWidths[1]);
  assert.ok(constrained.heatFits);
  await command('Expand Plan');
  // Use the real, saved enlarged text setting to exercise the intrinsic narrow fallback.
  await btn('Settings').click();
  const settings=page.getByRole('dialog',{name:'Settings'});
  await settings.getByLabel('Text size',{exact:true}).selectOption('Large');
  await settings.getByLabel('Density',{exact:true}).selectOption('Compact');
  await settings.getByRole('button',{name:'Save settings'}).click();await paints();
  const narrow=await columnGeometry();
  assert.ok(narrow.tops[1]<narrow.tops[0] && narrow.tops[0]===narrow.tops[2]);
  assert.ok(Math.abs(narrow.widths[0]-narrow.widths[2])<1);
  assert.equal(await columns.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
  assert.ok(await mid.locator('[data-plan-key="'+plan.id+'"]').count());
  await view.evaluate(n=>{const panel=n.querySelector('.plan-panel');n.scrollTop+=panel.getBoundingClientRect().top-n.getBoundingClientRect().top-50;});
  await shot('expanded-constrained');
  await page.setViewportSize({width:700,height:1060});await paints();await shot('expanded-narrow-columns',grid);
  await command('Collapse Plan');
  await page.setViewportSize({width:1440,height:1400});
  await btn('Settings').click();await settings.getByLabel('Text size',{exact:true}).selectOption('Standard');
  await settings.getByLabel('Density',{exact:true}).selectOption('Comfortable');
  await settings.getByRole('button',{name:'Save settings'}).click();await paints();
  record.dashboard={ordinary,laptop,constrained,columns:geometry,trial:trial.widths,narrow,sidePositions};
  if(scheme==='dark')return;

  const tracks=()=>page.locator('.dashboard-panels').evaluate(n=>getComputedStyle(n).gridTemplateRows);
  for(const [type,selector] of [['Project','.project-grid'],['Resource','.resource-grid']]){
    await page.locator(selector+' .collection-card').first().click();await page.locator('.workspace-work').waitFor();
    record.dashboard[type]=await tracks();assert.equal(await tracks(),ordinary.tracks);
    await btn('Home').click();
  }
  await panel.getByRole('button',{name:'Field notes.md',exact:true}).click();await page.locator('.desk').waitFor();
  const desk=page.locator('.desk-grid'),dims=()=>desk.evaluate(n=>[n.clientWidth,n.clientHeight,getComputedStyle(n).gridTemplateColumns]);
  const deskBefore=await dims();await page.evaluate(()=>document.documentElement.style.setProperty('--project-card-growth','12px'));
  assert.deepEqual(await dims(),deskBefore);
  await btn('Home').click();record.dashboard.growthTrial=await tracks();assert.equal(record.dashboard.growthTrial,'400px 484px');
  await view.evaluate(n=>n.scrollTop=0);await shot('height-trial');
  record.dashboard.workspaceTrial={};
  for(const [type,selector] of [['Project','.project-grid'],['Resource','.resource-grid']]){
    await page.locator(selector+' .collection-card').first().click();await page.locator('.workspace-work').waitFor();
    record.dashboard.workspaceTrial[type]=await tracks();assert.equal(await tracks(),record.dashboard.growthTrial);
    await btn('Home').click();
  }
  await page.evaluate(()=>document.documentElement.style.removeProperty('--project-card-growth'));
  assert.equal(await tracks(),ordinary.tracks);record.dashboard.desk=deskBefore;
}

export async function controlledMotion({page,btn,command,settle,shot,record}) {
  await page.addInitScript(snapshot=>{window.itacanCalendar={snapshot:()=>snapshot,subscribe:()=>()=>{}};},populatedCalendar());
  await page.reload();await btn('Expand Calendar').waitFor();
  await page.evaluate(installProbe);
  const grid=page.locator('.home-panels');
  const seek=(label,t)=>page.evaluate(([label,t])=>{if(label)window.phase54.press(label);return window.phase54.seek(t);},[label,t]);
  const play=async()=>{await page.evaluate(()=>window.phase54.resume());await settle();};
  const lean=f=>({active:f.active,visible:f.visible,liveStrip:f.liveHeaderCount,effects:f.animations.map(({id,ms,delay,opacity,transform})=>({id,ms,delay,opacity,transform}))});
  const race=await page.evaluate(()=>window.phase54.measure('Expand Plan'));
  assert.ok(race[0].moving && !race.at(-1).moving);
  const five=await stripOrder(grid);assert.deepEqual(five,['Calendar','Plan','Tasks','Workspaces','Progress']);
  await command('Calendar');await command('Tasks');await command('Workspaces');await command('Progress');await command('Plan');
  assert.equal(await grid.locator('.panel-motion-copy').count(),0);
  await command('Collapse Plan');
  const frames=[];
  for(const t of [0,55,110,165,219]){
    const sample=await seek(t===0?'Expand Plan':null,t);
    assert.equal(sample.unsafe,0);assert.equal(sample.liveHeaderCount,1);
    assert.equal(sample.animations.length,5);
    assert.ok(sample.animations.every(a=>a.ms===(a.id==='panel-frame'?220:110) && a.delay===(a.id==='panel-in'?110:0)));
    const fraction=Math.min(1,t/110);
    const out=sample.animations.find(a=>a.id==='panel-out'),incoming=sample.animations.find(a=>a.id==='panel-in');
    assert.ok(Math.abs(out.opacity-(1-fraction))<.02 && Math.abs(incoming.opacity-Math.max(0,(t-110)/110))<.02);
    const matrix=sample.animations.find(a=>a.id==='panel-frame').transform;
    assert.ok(/^matrix\(1, 0, 0, 1,/.test(matrix));
    if([55,165].includes(t))await shot('plan-motion-'+t,grid);
    frames.push(lean(sample));
  }
  await play();
  const scroller=grid.locator('.plan-column-list').first();
  const offset=await scroller.evaluate(n=>{n.scrollTop=90;return n.scrollTop;});
  const close=await seek('Collapse Plan',65);
  assert.equal(await grid.locator('.panel-motion-copy .plan-column-list').first().evaluate(n=>n.scrollTop),offset);
  const reversal=await seek('Expand Plan',30);assert.equal(reversal.unsafe,0);
  await shot('plan-reversal',grid);
  const repeated=await page.evaluate(()=>{
    const frame=document.querySelector('.home-panels').getAnimations({subtree:true}).find(a=>a.id==='panel-frame');
    window.phase54.press('Plan');return document.querySelector('.home-panels').getAnimations({subtree:true}).includes(frame);
  });assert.ok(repeated);
  await page.setViewportSize({width:980,height:850});await settle();
  assert.equal(await grid.getAttribute('data-expanded-panel'),'Plan');
  await seek('Collapse Plan',75);await page.emulateMedia({reducedMotion:'reduce'});await settle();
  await btn('Expand Plan').press('Enter');assert.equal(await grid.locator('.panel-motion-copy').count(),0);
  await btn('Collapse Plan').press('Escape');assert.ok(await btn('Expand Plan').evaluate(n=>n===document.activeElement));
  await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:1440,height:1400});
  await seek('Expand Plan',65);await btn('Workspace').click();await page.locator('.workspace-work').waitFor();await btn('Home').click();
  await btn('Expand Plan').waitFor();assert.equal(await grid.locator('.panel-motion-copy').count(),0);
  record.motion={five,naturalMs:race.at(-1).elapsed,naturalSamples:race.length,frames,close:lean(close),reversal:lean(reversal),
    sameRequest:repeated,retainedOutgoingScroll:offset,resizeSettled:true,liveReduction:true,navigationCleanup:true};
}
