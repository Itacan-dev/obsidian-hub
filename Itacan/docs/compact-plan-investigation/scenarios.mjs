import {randomUUID as uid} from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {oathReview} from '../../contracts/oath-scope.cjs';

export async function exercise(h){
  const {page,panel,list,btn,dlg,stable,advance,refresh,op,schedule,target,look,appearance,snapshot,pair,check,log,disk,size,tasks,mixed,tomorrow,keys,dir,research,measure}=h;
  const focus=()=>page.evaluate(()=>{
    const e=document.activeElement;
    return [e.tagName,e.dataset.control || '',e.getAttribute('aria-label')||e.innerText?.slice(0,40),e.matches(':focus-visible')];
  });
  const click=async(name,scope=panel)=>{await btn(name,scope).press('Enter');await stable()};
  const escape=async()=>{await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'hidden'});await stable()};
  const inspect=async name=>{
    await dlg().locator('.planner-body').waitFor();
    const data=await dlg().evaluate(d=>{
      const area=d.querySelector('.planner-body').getBoundingClientRect();
      return {day:d.querySelector('input[aria-label="Planner date"]')?.value || d.querySelector('input[type=date]:last-child')?.value,
        cards:[...d.querySelectorAll('article')].map(card=>{
          const b=card.getBoundingClientRect();
          return {heading:card.querySelector('h3')?.textContent,note:card.querySelector('textarea')?.value||card.querySelector('.plan-card-summary')?.textContent,
            expanded:card.querySelector('[aria-expanded]')?.getAttribute('aria-expanded'),inView:b.bottom>area.top && b.top<area.bottom,fullyVisible:b.bottom<=area.bottom+.5 && b.top>=area.top-.5};
        })};
    });
    check(name,{...data,focus:await focus()});
    return data;
  };
  const slot=async()=> (await disk()).plan;
  const start=(note,items)=>op('start',{newId:uid(),note,items});
  const drop=async()=>op('delete',target(await slot()));
  const title='Get ready for the afternoon errands.';
  await pair('open');
  await look(false);await click('Planner');await inspect('current empty Planner');await escape();
  check('current empty return',await focus());
  await look();
  await btn('New plan',panel).focus();
  for(let i=0;i<2;i++){await page.keyboard.press('Tab');check('open tab '+(i+1),await focus())}
  await page.evaluate(()=>{const b=document.activeElement;b.click();b.click();document.querySelector('.plan-panel [aria-label="New plan"]').click()});
  await dlg().getByLabel('Plan note').waitFor();await stable();
  check('repeated creation',{dialogs:await page.locator('dialog[open]').count(),provisional:(await slot())?.provisional,focus:await focus()});
  assert.equal(await page.locator('dialog[open]').count(),1);
  await escape();assert.equal(await slot(),null);check('after untouched Escape',await focus());
  await click('New plan');await dlg().getByLabel('Plan note').waitFor();
  check('empty header plus',{provisional:(await slot()).provisional,focus:await focus()});
  await escape();check('empty header plus return',await focus());assert.equal(await slot(),null);
  await advance('09:02');
  await start(title,mixed);
  await pair('mixed',true);
  await size(1771,1080);await pair('reference');await size();
  await size(1070,810);await appearance('Classic Light','Comfortable','Extra large');await pair('narrow');
  const route=panel.locator('.task-row-location').last();await route.press('Tab');await page.keyboard.press('Shift+Tab');
  await stable();await snapshot('route-focus');
  check('route focus',await route.evaluate(e=>({label:e.getAttribute('aria-description'),focused:document.activeElement===e,title:e.title})));
  await size();await appearance();
  await look(false);
  for(const name of ['Planner','Edit plan',/^Change starting time,/,'Delete Plan','Finish plan']){
    const b=typeof name==='string'?btn(name,panel):panel.getByRole('button',{name});
    await b.press('Enter');await dlg().waitFor();await stable();
    check('current '+name,await focus());
    if(name==='Edit plan')await inspect('pencil destination');
    if(typeof name!=='string')await click('Cancel time change',dlg());
    await escape();check('return '+name,await focus());
  }
  await look();
  await click('Edit plan');await inspect('footer edit');await snapshot('edit-destination',dlg());
  await click('Next day',dlg());await click('Previous day',dlg());await escape();check('return footer edit',await focus());
  const before=await disk();
  await click('New plan');await btn('Schedule',dlg()).waitFor();await inspect('occupied plus');
  await click('Cancel',dlg());await escape();assert.equal((await slot()).id,before.plan.id);
  check('occupied plus revision delta',(await disk()).revision-before.revision);
  const input=panel.locator('.task-row input').first();
  for(const use of [false,true]){
    await look(use);
    const prefix=use?'trial':'current';
    await input.evaluate(n=>window.oldBox=n);
    await input.press('Space');await panel.locator('.task-row.is-completed').waitFor();await stable();
    check(prefix+' task replaced',{connected:await page.evaluate(()=>window.oldBox.isConnected),focus:await focus(),rect:(await panel.evaluate(measure)).rows[0]});
    await snapshot(prefix+'-checked');
    await refresh();assert(await input.isChecked());
    await input.press('Space');await panel.locator('.task-row.is-completed').waitFor({state:'hidden'});await stable();
  }
  await appearance('Classic Light');await pair('light');await drop();
  await advance('09:05');await start('',[...mixed,tasks[2]]);await appearance();await pair('no-note');
  await size(1771,1080);await pair('wide-five');await size();await drop();
  await advance('09:06');await start('',tasks.slice(0,5));await appearance('Classic Light','Compact');await pair('tasks',true);
  await appearance();await pair('comfortable-tasks');await drop();
  await advance('09:08');await start('Take a quiet hour to think about the next chapter.',[]);await pair('note-only');await drop();
  await advance('09:10');await start(('Check each shelf against the drawing and record the measurements before ordering supplies. ').repeat(7).trim(),
    [...mixed,{kind:'workspace',ref:research},...tasks.slice(2)]);
  await size(1070,810);await appearance('Classic Light','Compact','Extra large');await pair('long');
  await list.evaluate(n=>n.scrollTop=n.scrollHeight);await stable();
  await snapshot('long-end');
  const scrolled=await panel.evaluate(measure);assert(scrolled.rows.at(-1).visible);
  await click('Expand Plan');await panel.locator('.plan-columns').waitFor();
  check('expanded',{planner:await btn('Planner',panel).isVisible(),columns:await panel.locator('.plan-column').count(),footer:await panel.locator('.plan-compact').count()});
  await click('Collapse Plan');await list.waitFor();await stable();
  check('collapsed',{scrollBefore:scrolled.scroll,scrollAfter:(await panel.evaluate(measure)).scroll,focus:await focus(),planner:await btn('Planner',panel).isVisible()});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const copies=await panel.evaluate(async p=>{
    p.querySelector('[aria-label="Expand Plan"]').click();
    const clones=[...document.querySelectorAll('.panel-motion-copy')];
    const result={count:clones.length,inert:clones.every(c=>c.inert&&c.getAttribute('aria-hidden')==='true')};
    await new Promise(resolve=>requestAnimationFrame(resolve));
    p.querySelector(':scope > .panel-header:not(.panel-motion-copy) [aria-label="Collapse Plan"]').click();
    return result;
  });
  await stable();
  check('motion reversal',{copies,remaining:await page.locator('.panel-motion-copy').count(),focus:await focus(),scroll:(await panel.evaluate(measure)).scroll,planner:await btn('Planner',panel).isVisible()});
  await page.emulateMedia({reducedMotion:'reduce'});
  await size();await appearance('Classic Dark','Comfortable','Large');await pair('large');
  await appearance();await drop();
  await advance('09:15');await pair('before');
  await schedule('14:30','Collect the map prints');
  await pair('one');
  await click('New plan');await dlg().getByLabel('Plan note').first().waitFor();await stable();
  check('plus with future',{provisional:(await slot()).provisional,scheduled:(await disk()).scheduledPlans.length,focus:await focus()});
  await escape();await btn('See upcoming plans',panel).waitFor();
  await click('See upcoming plans');await inspect('sole upcoming');
  await click('Cancel scheduled Plan',dlg());check('cancel scheduled confirmation',await focus());await click('Cancel scheduled Plan',dlg());
  await dlg().locator('.plan-card').waitFor({state:'hidden'});await escape();
  assert.equal((await disk()).scheduledPlans.length,0);assert(await btn('Create plan',panel).isVisible());await snapshot('cancelled');
  await schedule('11:30','Submit the request',tomorrow);
  await pair('tomorrow');
  const browse=async name=>{
    const d=await disk();
    await btn('Expand Plan',panel).focus();await page.keyboard.press('Tab');
    if((await focus())[2]!=='See upcoming plans')await page.keyboard.press('Tab');
    check(name+' keyboard',await focus());
    await snapshot(name+'-focus');
    await click('See upcoming plans');const result=await inspect(name+' destination');await snapshot(name+'-destination',dlg());
    await escape();const after=await disk();
    check(name+' exit',{focus:await focus(),sameData:JSON.stringify(d)===JSON.stringify(after)});
    assert.deepEqual(d,after);
    return result;
  };
  assert.equal((await browse('tomorrow')).day,tomorrow);
  await schedule('16:00','Return the library books');
  await schedule('14:30','Short visit');
  await browse('short');
  await op('delete',target((await disk()).scheduledPlans[0]));
  await schedule('14:30',title,undefined,mixed);
  await pair('next');await browse('next');
  await click('See upcoming plans');await dlg().locator('.plan-card-toggle').first().press('Enter');
  await inspect('collapsed next');await escape();
  await page.evaluate(()=>document.activeElement.blur());
  await btn('See upcoming plans',panel).hover({position:{x:4,y:18}});
  check('pointer hover',await btn('See upcoming plans',panel).evaluate(n=>({hover:n.matches(':hover'),color:getComputedStyle(n).backgroundColor})));
  await stable();await panel.screenshot({path:path.join(import.meta.dirname,'evidence','next-hover.png'),scale:'css'});
  await page.mouse.move(1,1);
  await btn('See upcoming plans',panel).click({position:{x:3,y:18}});
  await inspect('actual left edge');await escape();
  const footer=btn('See upcoming plans',panel);
  await footer.click({position:{x:(await footer.boundingBox()).width-3,y:18}});
  await inspect('actual right edge');await escape();
  await size(1070,810);await appearance('Classic Light','Compact','Extra large');await pair('next-small');
  await size();await appearance();await look();
  await panel.locator('.plan-footer button').evaluate(n=>window.oldNext=n);
  await op('delete',target((await disk()).scheduledPlans[2]));
  const first=(await disk()).scheduledPlans[0];
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const moved=new Date(first.assignedAt);moved.setMinutes(moved.getMinutes()+10);
  await op('reschedule',{...target(first),day:first.day,timeZone:zone,assignedAt:moved.toISOString(),localTime:'14:40'});
  await page.evaluate(()=>window.oldNext.click());await stable();check('moved target',{message:await list.innerText(),dialogs:await page.locator('dialog[open]').count()});
  await advance('14:40');await btn('Edit plan',panel).waitFor();await pair('active-today');
  const finish=async name=>{
    await click('Finish plan');await click('Finish plan',dlg());await btn('Hide',panel).waitFor({state:'attached'});await stable();
    if(await page.locator('dialog[open]').count()){check(name+' offered',await dlg().locator('h2').innerText());await escape()}
    check(name+' focus',await focus());
    await snapshot(name+'-preview');await click('Hide');check(name+' Hide',await focus());
  };
  await advance('15:00');await finish('first');await pair('between');
  await advance('16:00');await btn('Edit plan',panel).waitFor();await advance('16:10');await finish('last');await pair('after');
  await look(false);await click('Show earlier plans');check('earlier count',await list.locator('details').count());await click('Hide earlier plans');
  await look();await click('Expand Plan');await click('Planner');await inspect('expanded history');await escape();await click('Collapse Plan');
  await schedule('13:00','Check the shelves again',tomorrow);await pair('later-after');
  await op('delete',target((await disk()).scheduledPlans[0]));
  await advance('00:01',tomorrow);await btn('Create plan',panel).waitFor();await pair('midnight');
  await protectedCases(h,focus,click,inspect,escape,start,drop);
}
async function protectedCases(h,focus,click,inspect,escape,start,drop){
  const {page,panel,list,btn,dlg,stable,advance,refresh,op,schedule,target,look,appearance,snapshot,pair,check,log,disk,size,tasks,mixed,tomorrow,keys,dir,research,measure}=h;
  const tick=async time=>{await advance(time,tomorrow);await refresh()};
  const finish=btn('Finish plan',panel);
  await op('schedule',{newId:uid(),day:'2026-12-17',timeZone:'Asia/Tokyo',localTime:'00:30',assignedAt:'2026-12-16T15:30:00.000Z',note:'Tokyo visit'});
  await snapshot('zone');check('local Tokyo start',await list.innerText());await click('See upcoming plans');await inspect('Tokyo destination');await snapshot('zone-destination',dlg());await escape();
  await op('delete',target((await disk()).scheduledPlans[0]));
  await tick('08:00');
  await start('Set up the reading room.',mixed);
  await page.evaluate(async()=>{
    const c=window.lab.ctx,s=await window.itacan.work(c.library.session);
    s.plan.entries[2].missing=true;
    c.install(s);
  });
  await stable();await snapshot('missing');
  const lost=panel.locator('.plan-entry').nth(2);
  check('missing projection',{text:await lost.innerText(),disabled:await lost.locator('button').isDisabled()});
  await refresh();
  await schedule('08:05','Follow-up at the archive',tomorrow,[tasks[1]]);
  await click('Edit plan');await inspect('before handoff');
  await dlg().getByLabel('Plan note').fill('Revised reading room setup');
  await page.waitForFunction(()=>window.lab.ctx.plans.current().note==='Revised reading room setup');
  await tick('08:05');
  await inspect('after handoff');await snapshot('handoff',dlg());
  const switched=await disk();
  assert.equal(switched.plan.note,'Follow-up at the archive');
  assert.equal(switched.history[0].note,'Revised reading room setup');
  await escape();check('handoff return',await focus());
  await schedule('08:10','Sort the folders',tomorrow,[tasks[0]]);
  await panel.locator('.demo-edit').evaluate(n=>window.oldEdit=n);
  await click('Finish plan');
  await tick('08:10');await click('Finish plan',dlg());await stable();
  assert.equal((await disk()).plan.note,'Sort the folders');
  await page.evaluate(()=>window.oldEdit.click());await stable();
  check('stale finish and edit',{successor:(await disk()).plan.note,dialogs:await page.locator('dialog[open]').count(),notice:await page.evaluate(()=>document.querySelector('[role=alert]:not([hidden]),#message:not([hidden])')?.textContent)});
  await drop();await tick('08:15');
  await start('Prepare the first shelf.',mixed);
  await schedule('08:16','Other location',tomorrow,[tasks[1]]);
  const s=await disk(),entryIds=[s.plan.entries[0].id];
  const oath={...target(s.plan),entryIds,minutes:1,review:oathReview(s,s.plan,entryIds),nextStart:s.scheduledPlans[0].assignedAt,operationId:uid()};
  await page.evaluate(data=>window.lab.ctx.oaths.start(data),oath);await stable();
  await pair('protected');assert(await finish.isDisabled());
  const status=async()=>page.evaluate(()=>{
    const c=window.lab.ctx,p=c.plans.current();
    return {access:c.plans.access(p),finish:document.querySelector('.plan-panel .plan-finish').disabled,
      permittedChecks:document.querySelectorAll('.plan-panel .task-row input').length,
      disabledRows:document.querySelectorAll('.plan-panel .plan-entry > button:disabled').length,
      history:c.plans.history().length,upcoming:document.querySelector('.plan-panel .plan-footer')?.innerText.includes('See upcoming')};
  });
  check('partial Oath',await status());
  await click('Edit plan');await inspect('timing only');await snapshot('timing-only',dlg());await escape();
  await tick('08:16');
  await btn('Continue current Plan').waitFor();
  check('Oath at boundary',await status());assert(await finish.isDisabled());
  await click('Continue current Plan',page);await stable();
  const deferred=await disk();assert.equal(deferred.scheduledPlans[0].deferredOathId,deferred.oath.id);
  check('deferred',await status());await snapshot('deferred');
  await page.evaluate(data=>window.lab.ctx.oaths.end(data),{id:deferred.oath.id,operationId:uid()});await stable();
  assert.equal((await disk()).plan.note,'Other location');check('released',await status());
  await tick('08:20');
  const all=await disk(),ids=all.plan.entries.map(e=>e.id);
  await page.evaluate(data=>window.lab.ctx.oaths.start(data),{...target(all.plan),entryIds:ids,minutes:1,review:oathReview(all,all.plan,ids),nextStart:null,operationId:uid()});await stable();
  check('full Oath',await status());await click('Edit plan');await inspect('bound edit');await escape();
  await tick('08:22');
  await page.evaluate(data=>window.lab.ctx.oaths.end(data),{id:(await disk()).oath.id,operationId:uid()});await stable();
  await drop();
  const store=path.join(dir,'itacan-work.json');
  await fs.rename(store,store+'.hold');
  try{
    check('read failure',await page.evaluate(async()=>{
      try{await window.lab.ctx.reloadWork();return 'Unexpected success'}
      catch(e){return {error:e.message,retained:document.querySelector('.plan-compact-list')?.innerText}}
    }));
  }finally{await fs.rename(store+'.hold',store)}
  await refresh();
  for(const [name,shot] of Object.entries(log.shots)){
    if(name.endsWith('-trial')){
      const baseline=log.shots[name.replace('-trial','-current')];
      assert.deepEqual(shot.panel,baseline.panel);
      assert.equal(shot.scroll[3],0,name);
      if(shot.rows.length && !name.startsWith('protected')){
        assert.equal(new Set(shot.rows.flatMap(r=>[r.title?.x,r.meta?.x]).filter(Boolean)).size,1,name+' text alignment');
        assert(shot.rows.every(r=>Math.abs(r.delta)<1.5),name+' first line');
      }
    }
  }
  check('geometry','Matched outer sizes, no horizontal overflow, common text start and <1.5 px ink-center delta for ordinary active samples');
}
