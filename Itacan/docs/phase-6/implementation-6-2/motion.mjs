import assert from 'node:assert/strict';
import {installProbe} from '../../phase-5/implementation-5-4/probe.mjs';

export async function motionChecks({page,btn,shot,paints,command,settle,results}){
  await page.locator('.project-grid').getByRole('button',{name:'Forest survey',exact:true}).click();
  await page.locator('.workspace').waitFor();
  await btn('Home').click();await btn('Expand Calendar').waitFor();
  await page.evaluate(installProbe);
  const grid=page.locator('.home-panels'),list=grid.locator('.progress-body:not(.panel-motion-copy) .progress-reports');
  const probe=(name,t)=>page.evaluate(([button,time])=>{
    window.phase54.press(button);
    return window.phase54.seek(time);
  },[name,t]);
  const resume=async()=>{await page.evaluate(()=>window.phase54.resume());await settle();};
  const lean=frame=>({active:frame.active,visible:frame.visible,liveSwitchers:frame.liveHeaderCount,
    effects:frame.animations.map(({id,ms,delay,opacity})=>({id,ms,delay,opacity}))});
  const viewport=page.viewportSize();
  const tracks=await grid.evaluate(n=>getComputedStyle(n).gridTemplateRows);
  assert.equal(tracks,'376px 460px');
  const agendaList=grid.locator('.event-agenda-list');
  const compactDefault=await agendaList.evaluate(n=>n.scrollTop);
  const workspaces=grid.locator('.project-card').first();
  const card=await workspaces.elementHandle(),agenda=await grid.locator('.event-agenda-list').elementHandle();
  const continuous=await probe('Expand Calendar',110);
  assert.equal(continuous.unsafe,0);assert.equal(continuous.liveHeaderCount,1);
  assert.ok(continuous.animations.every(a=>a.ms===(a.id==='panel-frame'?220:110)));
  assert.equal(continuous.animations.length,3);
  await shot('calendar-motion-110',grid);await resume();
  const strip=grid.getByRole('navigation',{name:'Expanded panels'});
  const switches=await strip.getByRole('button').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label')));
  assert.deepEqual(switches,['Calendar','Plan','Tasks','Workspaces','Progress']);
  await strip.getByRole('button',{name:'Progress'}).press('Enter');
  assert.equal(await grid.getAttribute('data-expanded-panel'),'Progress');
  assert.equal(await grid.locator('.panel-motion-copy').count(),0);
  const scroll=await list.evaluate(n=>{n.scrollTop=117;return n.scrollTop;});assert.equal(scroll,117);
  const replacing=await probe('Collapse Progress',55);
  assert.equal(replacing.animations.length,5);assert.equal(replacing.unsafe,0);
  const outgoingScroll=await grid.locator('.panel-motion-copy .progress-reports').evaluate(n=>n.scrollTop);
  assert.equal(outgoingScroll,scroll);await shot('progress-motion-055',grid);
  const reversed=await probe('Expand Calendar',70);
  assert.equal(reversed.active,'Calendar');assert.equal(reversed.unsafe,0);
  const repeated=await page.evaluate(()=>{
    const before=document.querySelector('.home-panels').getAnimations({subtree:true}).filter(a=>a.id==='panel-frame')[0];
    window.phase54.press('Calendar');
    return document.querySelector('.home-panels').getAnimations({subtree:true}).includes(before);
  });assert.ok(repeated);
  await page.setViewportSize({width:980,height:850});await settle();
  assert.equal(await grid.getAttribute('data-expanded-panel'),'Calendar');
  assert.ok(await grid.locator('.event-agenda-list').evaluate((n,original)=>n===original,agenda));await agenda.dispose();
  await command('Progress');assert.equal(await list.evaluate(n=>n.scrollTop),scroll);
  await probe('Collapse Progress',70);await page.emulateMedia({reducedMotion:'reduce'});await settle();
  const reduced=await page.evaluate(()=>{window.phase54.press('Expand Progress');return window.phase54.frame();});
  assert.equal(reduced.active,'Progress');assert.equal(reduced.moving,false);
  await command('Tasks');
  const step=grid.locator('.task-row-steps').filter({hasText:'Check the field notes'}).first();
  await step.locator('summary').click();assert.ok(await step.evaluate(n=>n.open));
  await command('Workspaces');
  assert.ok(await workspaces.evaluate((n,original)=>n===original,card));await card.dispose();
  await command('Tasks');assert.ok(await step.evaluate(n=>n.open));
  await btn('Collapse Tasks').press('Escape');await settle();
  assert.ok(await btn('Expand Tasks').evaluate(b=>b===document.activeElement));
  await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize(viewport);await paints();
  await agendaList.evaluate(n=>n.scrollTop=0);await paints();
  await grid.locator('.event-agenda').getByRole('button',{name:'Back to today',exact:true}).waitFor();
  await probe('Expand Calendar',50);
  await btn('Workspace').click();await page.locator('.workspace').waitFor();
  await btn('Home').click();await btn('Expand Calendar').waitFor();
  assert.equal(await grid.getAttribute('data-expanded-panel'),null);
  assert.equal(await grid.locator('.panel-motion-copy,.panel-motion-slot').count(),0);
  await paints();
  assert.ok(Math.abs((await agendaList.evaluate(n=>n.scrollTop))-compactDefault)<=1);
  await probe('Expand Calendar',75);await page.emulateMedia({reducedMotion:'reduce'});await settle();
  assert.equal(await grid.getAttribute('data-expanded-panel'),'Calendar');
  await btn('Collapse Calendar').press('Enter');await settle();
  assert.ok(await btn('Expand Calendar').evaluate(b=>b===document.activeElement));
  await page.emulateMedia({reducedMotion:'no-preference'});
  results.motion={tracks,switches,continuous:lean(continuous),replacing:lean(replacing),interrupted:lean(reversed),
    repeatedKeptEffect:repeated,outgoingScroll,returnedAnnualScroll:scroll,resize:'Calendar',liveReduction:true,
    navigateDuringTravel:true,remountedAtDefault:compactDefault,taskDisclosure:true,sameProjectCard:true,
    focusAfterEscape:'Expand Tasks',calendarFocusAfterReducedCollapse:'Expand Calendar'};
}
