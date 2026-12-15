// Run after node scripts/build.mjs. Pass --evidence to retain CSS-pixel captures.
// The only renderer inputs are the shipped preload, normal controls and clock.
import './hidden-desktop.mjs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {randomUUID as uid} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {localInstants} from '../contracts/plan-time.cjs';
import {oathReview} from '../contracts/oath-scope.cjs';
import {hold} from '../docs/tasks-refinement/t1/before.mjs';

const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-compact-'));
const profile=path.join(tmp,'profile'),dir=path.join(tmp,'Library');
const output=process.argv.includes('--evidence') && path.resolve('docs/compact-plan-implementation/evidence');
const log={checks:[],shots:{},errors:[]};
const zone=Intl.DateTimeFormat().resolvedOptions().timeZone,day='2026-12-15',tomorrow='2026-12-16';
const instant=(time,date=day)=>Date.parse(localInstants(date,time,zone)[0]);
const base=instant('09:00');

function measure(n){
  const q=(s,r=n)=>r.querySelector(s),box=e=>e?.getBoundingClientRect(),origin=box(n);
  const C=e=>getComputedStyle(e),num=x=>+x.toFixed(2);
  const rect=e=>{const b=box(e);return b&&[num(b.left-origin.x),num(b.top-origin.y),num(b.width),num(b.height)]};
  const textBox=e=>{
    if(!e)return;
    const node=document.createTreeWalker(e,NodeFilter.SHOW_TEXT).nextNode();
    if(!node)return;
    const range=document.createRange();range.selectNodeContents(node);
    const b=range.getClientRects()[0];
    if(!b)return;
    return {x:num(b.left-origin.x),y:num(b.top-origin.y),line:num(parseFloat(C(e).lineHeight)),firstCenter:num((b.top+b.bottom)/2-origin.y)};
  };
  const list=q('.plan-compact-list'),area=box(list);
  const rows=[...list.querySelectorAll('.plan-entry')].map(li=>{
    const lead=q('.check-face,.plan-item-identity > :first-child',li);
    const title=q('.task-heading-text button,.plan-item-caption > span',li);
    const meta=q('.task-row-location,.plan-item-caption small',li);
    const b=box(li),t=textBox(title);
    return {label:title?.textContent,row:rect(li),lead:rect(lead),target:rect(q('.check-target input, :scope > button',li)),title:t,meta:textBox(meta),
      delta:t&&lead?num(box(lead).top+box(lead).height/2-origin.y-t.firstCenter):null,visible:b.bottom<=area.bottom+.1&&b.top>=area.top-.1};
  });
  const group=q('.plan-center');
  const center=group && num((box(group.firstElementChild).top+box(group.lastElementChild).bottom-area.top-area.bottom)/2);
  const commands=[...n.querySelectorAll('.panel-header button,.plan-footer button,.plan-center button')].filter(e=>e.getClientRects().length).map(e=>{
    const r=box(e);
    return {name:e.getAttribute('aria-label')||e.textContent,box:rect(e),disabled:e.disabled,hits:[2,r.width/2,r.width-2].map(x=>e.contains(document.elementFromPoint(r.left+x,r.top+r.height/2)))};
  });
  return {state:q('.plan-compact').dataset.state,center,viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,density:document.documentElement.dataset.density,text:document.documentElement.dataset.textSize,
    panel:rect(n),body:rect(list),footer:rect(q('.plan-footer')),frame:rect(q('.plan-card-items')),note:rect(q('.plan-card-note')),scroll:[list.scrollTop,list.clientHeight,list.scrollHeight,list.scrollWidth-list.clientWidth],
    visible:rows.filter(r=>r.visible).length,commands,rows};
}

let app,page;
try {
  if(output)await fs.mkdir(output,{recursive:true});
  for(const p of [profile,dir])await fs.mkdir(p);
  const lib=await openLibrary(dir,true),store=new LibraryWork(lib,undefined,{now:()=>base});
  const project=await lib.create('Projects','Household','folder');
  const flat=await lib.create(project,'Flat','folder');
  const repairs=await lib.create(flat,'Repairs','note','Shelf measurements.');
  const keys=await lib.create(flat,'Key labels','note','Front door and storage.');
  const errands=await lib.create(project,'Errands','note','Library and shop.');
  const research='Resources/Research';
  const archive=await lib.create(research,'City archive','folder');
  const slip=await lib.create(archive,'Request slip B17','note','Maps.');
  const tasks=[];
  for(const [title,location,owner=project] of [['Measure the loose shelf',repairs],['Book the map table',slip,research],['Return the library books',errands],['Collect the spare keys',keys],['Confirm the delivery window',errands],['Write down the length of the longest shelf and compare it with the wall measurements before ordering brackets',repairs],['Sort the receipts',errands],['Return the borrowed level',repairs],['Check the archive opening hours',slip,research],['Photograph the corner bracket',repairs],['Request the floor plan',slip,research],['Pick up the parcel',errands]]){
    const s=await store.command('task','save',{title,owner,location,...(!tasks.length?{importance:'Must do',description:'Use the metal tape',steps:[{text:'Check width'}]}:{})});
    tasks.push({kind:'task',ref:s.tasks.find(t=>t.title===title).id});
  }
  const mixed=[tasks[0],{kind:'workspace',ref:project},{kind:'note',ref:keys},tasks[1]];
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}));

  const entry=path.join(tmp,'clock.cjs');
  await fs.writeFile(entry,[
    "const {app}=require('electron');app.setAppPath(process.env.ITACAN_REVIEW_APP);",
    "const RealDate=Date;globalThis.reviewTime="+base+";globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]))}static now(){return globalThis.reviewTime}};",
    "require(process.env.ITACAN_REVIEW_APP+'/main/app.cjs');"].join('\n'));
  const env={...process.env,ITACAN_REVIEW_APP:path.resolve('build/app')};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,
    args:['--lang=en-GB','--force-device-scale-factor=1','--user-data-dir='+profile,entry]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',e=>log.errors.push(e.message));
  await page.context().setOffline(true);await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.setFixedTime(new Date(base));
  const size=async(width=1440,height=980)=>page.setViewportSize({width,height});
  await size();
  const panel=page.locator('.plan-panel:not(.panel-motion-slot)'),list=panel.locator('.plan-compact-list');
  const btn=(name,root=panel)=>root.getByRole('button',{name,exact:true});
  const dlg=()=>page.locator('dialog[open]').last();
  const dialogs=()=>page.locator('dialog[open]').count();
  const focus=()=>page.evaluate(()=>{
    const e=document.activeElement;
    return e.getAttribute('aria-label') || e.dataset.control || (e===document.body?'BODY':e.textContent);
  });
  const click=async(name,scope=panel)=>{await btn(name,scope).press('Enter');await stable();};
  const escape=async()=>{await page.keyboard.press('Escape');await dlg().waitFor({state:'hidden'});await stable();};
  const until=async predicate=>{
    for(let i=0;i<100;i++){if(await predicate())return;await page.waitForTimeout(50);}
    assert.fail('Timed out waiting for '+predicate);
  };
  await panel.waitFor();
  const file=path.join(dir,'itacan-work.json');
  const disk=async()=>JSON.parse(await fs.readFile(file,'utf8'));
  const slot=async()=>(await disk()).plan;
  const stable=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  };
  const session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  const bridge=(group,action,data)=>page.evaluate(([session,group,action,data])=>window.itacan[group](session,action,data),[session,group,action,data]);
  const wake=async at=>{
    await page.evaluate(()=>{window.updated=false;document.addEventListener('itacan-work-updated',()=>{window.updated=true;},{once:true})});
    await app.evaluate(({powerMonitor},t)=>{if(t)globalThis.reviewTime=t;powerMonitor.emit('resume');},at);
    await page.waitForFunction(()=>window.updated);await stable();
  };
  const advance=async(time,date=day)=>{
    const at=instant(time,date);
    await page.clock.setFixedTime(new Date(at));await wake(at);
  };
  const write=async(action,data,group='plan')=>bridge(group,action,{operationId:uid(),...data});
  const op=async(...args)=>{await write(...args);await wake();};
  const assignment=(time,date=day)=>({localTime:time,assignedAt:new Date(instant(time,date)).toISOString(),timeZone:zone,day:date});
  const schedule=(time,note,date=day,items=[])=>op('schedule',{newId:uid(),...assignment(time,date),note,items});
  const target=p=>({planId:p.id,expectedRevision:p.revision});
  const start=(note,items)=>op('start',{newId:uid(),note,items});
  const drop=async()=>op('delete',target(await slot()));
  const appearance=async(theme='Classic Dark',density='Comfortable',textSize='Standard')=>{
    await bridge('settings','save',{theme,density,textSize});await wake();
  };
  const snapshot=async(name,scope=panel)=>{
    await page.mouse.move(1,1);await stable();
    if(output){
      const settings={path:path.join(output,name+'.png'),scale:'css',animations:'disabled'};
      if(scope===page)await page.screenshot(settings);else await scope.screenshot(settings);
    }
    if(scope!==panel)return;
    const result=log.shots[name]=await panel.evaluate(measure);
    assert.equal(result.scroll[3],0,name+' horizontal overflow');
    if(result.state==='active'){
      const starts=result.rows.flatMap(row=>[row.title?.x,row.meta?.x]).filter(Boolean);
      assert(new Set(starts).size<=1,name+' text alignment');
      assert(result.rows.every(row=>Math.abs(row.delta)<=1.1),name+' first-line alignment');
      const [a,b]=result.commands.slice(-2).map(c=>c.box);
      assert.equal(a[2],b[2]);assert(Math.abs(b[0]-a[0]-a[2]-8)<.02);
    }
    return result;
  };
  const pass=name=>{log.checks.push(name);console.log('PASS',name);};
  const expectState=async kind=>{await panel.locator('.plan-compact[data-state='+kind+']').waitFor();await stable();};
  const edit='Edit plan',finish='Finish plan',browse='See upcoming plans',invite='Create plan',plus='New plan';
  const inspect=async (p,expectedDay=p.day)=>{
    const planner=dlg().locator('.planner-body');
    await planner.waitFor();
    assert.equal(await dlg().getByLabel('Planner date').inputValue(),expectedDay);
    const selected=planner.locator('[data-plan-key="'+p.id+'"]');
    assert.equal(await selected.locator('.plan-card-toggle').getAttribute('aria-expanded'),'true');
    assert.equal(await selected.locator('[data-control=start-input]').count(),0);
    assert.equal(await selected.getByLabel('Plan note').inputValue(),p.note);
    assert(await selected.locator('.plan-stamp').isVisible());
    assert.equal(await focus(),'disclosure');
  };
  const idle=async(name,kind)=>{
    await expectState(kind);
    const m=await snapshot(name),empty=kind==='open';
    assert.deepEqual(m.commands.map(c=>c.name),[plus,'Expand Plan',...(empty?[invite]:[])]);
    assert.deepEqual(m.footer.slice(-2),[0,0]);
    assert.equal(await panel.locator('.plan-footer button,.plan-history').count(),0);
    assert.equal(await list.locator('svg').count(),empty?1:0);
    assert.equal((await list.innerText()).replace(/\s+/g,' '),empty?'What will you work on today? Create plan':'Nothing else scheduled today');
    assert(Math.abs(m.center)<=1);
    return m;
  };
  log.environment={node:process.version,zone,...await app.evaluate(({BrowserWindow})=>({electron:process.versions.electron,visible:BrowserWindow.getAllWindows()[0].isVisible()})),
    ...await page.evaluate(()=>({language:navigator.language,devicePixelRatio,zoneRenderer:Intl.DateTimeFormat().resolvedOptions().timeZone}))};
  assert.equal(log.environment.visible,false);
  await appearance();
  const empty=await idle('open','open');
  await btn(plus).focus();
  for(const name of ['Expand Plan',invite]){await page.keyboard.press('Tab');assert.equal(await focus(),name);}
  const initial=await disk();
  await page.evaluate(()=>{const b=document.activeElement;b.click();b.click();document.querySelector('.plan-panel [aria-label="New plan"]').click()});
  await dlg().getByLabel('Plan note').waitFor();await stable();
  assert.equal(await dialogs(),1);assert((await slot()).provisional);
  assert.equal((await disk()).revision,initial.revision+1);
  assert.equal(await panel.locator('.plan-compact button').count(),0);
  await escape();assert.equal(await slot(),null);assert.equal(await focus(),invite);
  await click(plus);await dlg().getByLabel('Plan note').waitFor();await escape();
  assert.equal(await slot(),null);assert.equal(await focus(),plus);
  pass('Header, tab order, duplicate creation, provisional suppression, untouched abandonment and live return');

  const title='Get ready for the afternoon errands.';
  await advance('09:02');await start(title,mixed);
  const geometry=async(name,count,width=446)=>{
    const m=await snapshot(name);
    assert.equal(m.visible,count,name);
    assert(Math.abs(m.panel[2]-width)<2);
    if(width===446)assert(Math.abs(m.panel[3]-376)<2);
    for(const row of m.rows){
      assert.equal(row.title.x,60);assert.equal(row.meta.x,60);assert(Math.abs(row.delta)<=1.1);
    }
    assert.equal(await list.evaluate(n=>getComputedStyle(n).scrollbarGutter),'auto');
    assert.equal(await list.locator('.plan-card-items').evaluate(n=>getComputedStyle(n).borderRadius),'6px');
    assert.equal(m.rows[0].target[2],24);assert.equal(m.rows[0].lead[2],16);
    for(const node of await list.locator('.task-heading-text button,.task-row-location').all())assert((await node.boundingBox()).height>=24);
    assert.deepEqual(m.commands.map(c=>c.name),[plus,'Expand Plan',edit,finish]);
    return m;
  };
  await page.evaluate(()=>document.activeElement.blur());
  await geometry('mixed',4);await snapshot('home',page);
  assert.equal(await panel.locator('.plan-card-heading,.plan-stamp,.task-row-steps,.task-description-toggle,.plan-item-identity img').count(),0);
  assert.deepEqual(await list.locator('.plan-entry').evaluateAll(rows=>rows.map(r=>r.dataset.entry)),(await slot()).entries.map(e=>e.id));
  assert.deepEqual(await list.locator('.plan-item-identity > svg').evaluateAll(all=>all.map(e=>e.getBoundingClientRect().width)),[18,18]);
  assert.equal(await btn('Key labels.md').getAttribute('aria-description'),keys);
  await size(1440,1460);await snapshot('home-full',page);
  await size(1771,1080);await geometry('wide',4,556);
  await size(1070,810);await appearance('Classic Light','Comfortable','Extra large');await snapshot('narrow');
  const route=panel.locator('.task-row-location').last();
  await route.press('Tab');await page.keyboard.press('Shift+Tab');await stable();
  assert(await route.evaluate(n=>n===document.activeElement && !!n.getAttribute('aria-description')));
  await snapshot('route-focus');
  await size();await appearance();await list.evaluate(n=>n.scrollTop=0);
  pass('Measured mixed rows, source descriptions, optional heading removal, narrow and wide geometry');
  const before=await disk();
  const hover=await btn(edit).evaluate(n=>getComputedStyle(n).backgroundColor);
  await btn(edit).hover();await stable();
  assert.notEqual(await btn(edit).evaluate(n=>getComputedStyle(n).backgroundColor),hover);
  await page.mouse.move(1,1);
  await click(edit);await inspect(before.plan);await snapshot('edit',dlg());
  await click('Next day',dlg());await click('Previous day',dlg());await escape();assert.equal(await focus(),edit);
  await click(plus);await btn('Schedule',dlg()).waitFor();await click('Cancel',dlg());await escape();
  assert.deepEqual(await disk(),before);
  await click(finish);assert.equal(await focus(),'Cancel');await escape();assert.equal(await focus(),finish);
  pass('Selected Edit, date navigation, occupied draft and Finish cancellation with stable data');

  const input=list.locator('.task-row input').first();
  const holdTask=()=>hold({run:{app},page,stable});
  await input.evaluate(n=>window.oldBox=n);
  const release=await holdTask();
  await input.press('Space');await list.locator('.task-row[aria-busy=true]').waitFor();
  assert(await input.isChecked());
  await input.press('Space');await release(false);
  await list.locator('.task-row.is-completed').waitFor();
  assert(await input.evaluate(n=>n===document.activeElement && !window.oldBox.isConnected));
  await geometry('checked',4);
  await wake();assert(await input.isChecked());assert(await input.evaluate(n=>n===document.activeElement));
  await input.press('Space');await list.locator('.task-row.is-completed').waitFor({state:'hidden'});
  await stable();assert(await input.evaluate(n=>n===document.activeElement && !n.checked));
  const reject=await holdTask();await input.press('Space');await reject(true);
  await until(async()=>!await input.isChecked());assert(await input.evaluate(n=>n===document.activeElement));
  await page.locator('#message').click();await wake();assert(!await input.isChecked());
  pass('Shared keyboard completion, guarded in-flight repeat, replacement, reload, reopen and rejected write');
  await page.evaluate(()=>document.activeElement.blur());
  await appearance('Classic Light');await snapshot('light');
  await click('Expand Plan');await panel.locator('.plan-columns').waitFor();
  assert.equal(await panel.locator('.plan-column').count(),3);
  assert(await btn('Planner').isVisible());assert(await btn('Delete Plan').isVisible());
  assert(await panel.locator('.plan-stamp').isVisible());
  assert.equal(await panel.locator('.plan-card-items').evaluate(n=>getComputedStyle(n).borderInlineStartWidth),'3px');
  await snapshot('expanded',panel.locator('.plan-columns'));await click('Collapse Plan');
  await drop();await advance('09:05');await start('',[...mixed,tasks[2]]);await appearance();
  await page.evaluate(()=>document.activeElement.blur());await geometry('no-note',5);
  assert(!await list.locator('.plan-card-note').count());
  await size(1771,1080);await geometry('wide-five',5,556);await size();await drop();
  await advance('09:06');await start('',tasks.slice(0,5));await appearance('Classic Light','Compact');
  await snapshot('tasks');await drop();
  await advance('09:08');await start('Take a quiet hour to think about the next chapter.',[]);
  await snapshot('note-only');assert(!await list.locator('ol').count());
  await op('note',{...target(await slot()),note:''});
  assert.equal(await list.innerText(),'');assert(await btn(edit).isEnabled() && await btn(finish).isEnabled());
  await op('note',{...target(await slot()),note:'An extended note about the reading room. '.repeat(45)});
  await list.press('End');await page.waitForFunction(()=>document.querySelector('.plan-compact-list').scrollTop>0);
  assert.equal(await list.evaluate(n=>getComputedStyle(n).scrollbarGutter),'stable both-edges');
  await op('note',{...target(await slot()),note:'Short again.'});
  assert.equal(await list.evaluate(n=>getComputedStyle(n).scrollbarGutter),'auto');
  await drop();
  pass('Expanded management and rail, five rows without note, tasks, note-only scrolling and empty active actions');

  await advance('09:10');await start(('Check each shelf against the drawing and record the measurements before ordering supplies. ').repeat(7).trim(),
    [...mixed,{kind:'workspace',ref:research},...tasks.slice(2)]);
  await size(1070,810);await appearance('Classic Light','Compact','Extra large');await snapshot('long');
  await list.evaluate(n=>n.scrollTop=n.scrollHeight);
  const last=await snapshot('long-end');
  assert(last.rows.at(-1).visible);assert.deepEqual(last.footer,log.shots.long.footer);
  for(let i=0;i<2;i++){
    await click('Expand Plan');await wake();assert(await btn('Planner').isVisible());
    await click('Tasks',panel);await click('Plan',page);await click('Collapse Plan');
    assert.equal(await focus(),'Expand Plan');assert(!await btn('Planner').isVisible());
    assert.equal(await list.evaluate(n=>n.scrollTop),last.scroll[0]);
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  log.reversal=await panel.evaluate(async p=>{
    p.querySelector('[aria-label="Expand Plan"]').click();
    const clones=[...document.querySelectorAll('.panel-motion-copy')];
    const result={count:clones.length,inert:clones.every(c=>c.inert&&c.getAttribute('aria-hidden')==='true')};
    await new Promise(resolve=>requestAnimationFrame(resolve));
    p.querySelector(':scope > .panel-header:not(.panel-motion-copy) [aria-label="Collapse Plan"]').click();
    return result;
  });
  await stable();
  assert(log.reversal.count && log.reversal.inert);
  assert.equal(await panel.locator('.panel-header').count(),1);
  assert.equal(await page.locator('.panel-motion-copy').count(),0);
  assert.equal(await list.evaluate(n=>n.scrollTop),last.scroll[0]);
  await page.emulateMedia({reducedMotion:'reduce'});await size();
  await appearance('Classic Dark','Comfortable','Large');await list.evaluate(n=>n.scrollTop=0);await snapshot('large');
  await click('Expand Plan');await drop();await click('Collapse Plan');
  await appearance();assert.equal(await list.evaluate(n=>n.scrollTop),0);
  pass('Last row, stationary footer, reduced switches, interruption, inert copies, single header and scroll reset');
  await advance('09:15');
  await write('schedule',{newId:uid(),...assignment('14:30'),note:'Collect the map prints'});
  await click(invite);await expectState('upcoming');assert.equal(await dialogs(),0);
  assert.equal(await focus(),plus);assert.equal(await slot(),null);
  const upcoming=async time=>{
    await expectState('upcoming');
    const stamp=await page.evaluate(at=>new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit'}).format(at),instant(time));
    assert.equal(await list.innerText(),'Next plan at '+stamp);
  };
  await upcoming('14:30');
  await click(plus);await dlg().getByLabel('Plan note').first().waitFor();
  assert((await slot()).provisional);assert.equal((await disk()).scheduledPlans.length,1);
  await escape();await click(browse);await inspect((await disk()).scheduledPlans[0]);
  await click('Cancel scheduled Plan',dlg());await click('Cancel scheduled Plan',dlg());
  await dlg().locator('.plan-card').waitFor({state:'hidden'});await escape();
  assert.equal((await disk()).scheduledPlans.length,0);await expectState('open');assert.equal(await focus(),plus);
  await schedule('11:30','Submit the request',tomorrow);
  const future=await idle('open-tomorrow','open');
  assert.deepEqual(future.body,empty.body);assert.deepEqual(future.commands,empty.commands);
  await op('delete',target((await disk()).scheduledPlans[0]));
  pass('Stale invitation, sole schedule, provisional plus, cancellation, unchanged open day with tomorrow booked');

  await schedule('16:00','Return the library books',day,[tasks[2]]);
  await schedule('14:30',title,day,mixed);
  await upcoming('14:30');await page.evaluate(()=>document.activeElement.blur());
  const m=await snapshot('next'),first=(await disk()).scheduledPlans[0];
  assert(Math.abs(m.center)<=1);
  assert.equal(m.commands.at(-1).box[2],m.body[2]);
  assert(m.commands.at(-1).hits.every(Boolean));
  await btn('Expand Plan').focus();await page.keyboard.press('Tab');assert.equal(await focus(),browse);
  const booked=await disk();
  for(const x of [3,m.body[2]/2,m.body[2]-3]){
    await btn(browse).click({position:{x,y:14}});
    await inspect(first);await escape();
    assert.equal(await focus(),browse);assert.deepEqual(await disk(),booked);
  }
  await btn(browse).evaluate(n=>window.oldNext=n);
  await write('reschedule',{...target(first),...assignment('14:40')});
  await click(browse);await upcoming('14:40');
  await page.evaluate(()=>window.oldNext.click());await stable();assert.equal(await dialogs(),0);
  assert.equal(await focus(),plus);
  await write('delete',target((await disk()).scheduledPlans[0]));
  await click(browse);await upcoming('16:00');assert.equal(await dialogs(),0);
  await schedule('14:30',title,day,mixed);
  await advance('13:50');await advance('12:00');await upcoming('14:30');
  pass('Earliest local start, full-width edge and center clicks, unchanged browse data, same-ID move, cancellation and reverse clock');

  const finishPlan=async name=>{
    const prior=await disk();
    await click(finish);assert.equal(await focus(),'Cancel');await click(finish,dlg());
    await btn('Hide').waitFor({state:'attached'});await stable();
    assert.equal(await dlg().locator('h2').innerText(),'Progress Report');
    await escape();await expectState('preview');
    const saved=await disk(),record=saved.history[0];
    assert.equal(saved.finishedPreview,prior.plan.id);
    assert.equal(record.reason,'Finished');assert.equal(record.note,prior.plan.note);
    assert.deepEqual(saved.tasks,prior.tasks);
    assert.equal(await list.locator('article').getAttribute('data-plan-key'),record.occurrenceId);
    assert.equal(await list.locator('input').count(),0);
    assert.equal(await list.locator('.plan-card-items').evaluate(n=>getComputedStyle(n).borderInlineStartWidth),'3px');
    if(name==='first')await snapshot('preview');
    await click('Hide');assert.equal(await focus(),plus);
    assert.equal((await disk()).finishedPreview,null);
  };
  await advance('14:30');await expectState('active');assert.equal((await slot()).note,title);
  assert.equal(await btn(browse).count(),0);
  await advance('15:00');await finishPlan('first');await upcoming('16:00');await snapshot('between');
  await advance('16:00');await expectState('active');await advance('16:10');await finishPlan('last');
  const past=await idle('after','past');
  await click('Expand Plan');
  for(const record of (await disk()).history){
    const card=panel.locator('article[data-plan-key="'+record.occurrenceId+'"]');
    assert(await card.isVisible());assert.equal(await card.locator('.plan-card-note').innerText(),record.note);
  }
  await click('Planner');assert.equal(await dlg().locator('article').count(),2);await escape();await click('Collapse Plan');
  assert.equal((await disk()).finishedPreview,null);
  await schedule('13:00','Check the shelves again',tomorrow);
  const after=await idle('after-tomorrow','past');assert.deepEqual(past.body,after.body);
  await btn('Expand Plan').focus();await page.keyboard.press('Tab');
  assert(!await panel.evaluate(n=>n.contains(document.activeElement)));
  await advance('00:01',tomorrow);await expectState('upcoming');
  assert.match(await list.innerText(),/13:00/);await snapshot('rollover');
  await op('delete',target((await disk()).scheduledPlans[0]));await expectState('open');
  pass('Activation, both reports, read-only preview, Hide, between Plans, exact history, earlier-only with and without tomorrow, rollover');
  const tick=time=>advance(time,tomorrow);
  await op('schedule',{newId:uid(),day:'2026-12-17',timeZone:'Asia/Tokyo',localTime:'00:30',assignedAt:'2026-12-16T15:30:00.000Z',note:'Tokyo visit'});
  const tokyo=(await disk()).scheduledPlans[0];
  const localMessage=await list.innerText();
  if(zone==='Europe/Stockholm')assert.match(localMessage,/16:30 .+/);
  await snapshot('zone');await click(browse);await inspect(tokyo);await snapshot('zone-destination',dlg());await escape();
  const cdp=await page.context().newCDPSession(page);
  const device=async timezoneId=>{
    await cdp.send('Emulation.setTimezoneOverride',{timezoneId});
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  };
  // Stockholm's 16:00 interval started at midnight on the 16th in Tokyo.
  await device('Asia/Tokyo');await expectState('past');
  await device('');await expectState('upcoming');assert.equal(await list.innerText(),localMessage);
  await cdp.detach();await op('delete',target(tokyo));
  pass('Recorded Tokyo day, localized zone cue and live device zone change in both directions');

  await tick('08:00');
  await start('Set up the reading room.',mixed);
  await schedule('08:05','Follow-up at the archive',tomorrow,[tasks[1]]);
  await click(edit);await inspect(await slot());
  const releaseNote=await holdTask();
  await dlg().getByLabel('Plan note').fill('Revised reading room setup');
  await until(()=>app.evaluate(()=>!!globalThis.release));
  const deadline=instant('08:05',tomorrow);
  await page.clock.setFixedTime(new Date(deadline));
  await app.evaluate(({powerMonitor},value)=>{
    globalThis.reviewTime=value;powerMonitor.emit('resume');powerMonitor.emit('resume');
  },deadline);
  await releaseNote(false);
  await list.getByText('Follow-up at the archive').waitFor();await stable();
  const switched=await disk();
  assert.equal(switched.plan.note,'Follow-up at the archive');
  assert.equal(switched.history[0].note,'Revised reading room setup');
  log.plannerHandoffFocus=await focus();await snapshot('handoff',dlg());
  await escape();assert.equal(await focus(),plus);
  await schedule('08:10','Sort the folders',tomorrow,[tasks[0]]);
  await btn(edit).evaluate(n=>window.oldEdit=n);
  await click(finish);await tick('08:10');await click(finish,dlg());await stable();
  await page.evaluate(()=>window.oldEdit.click());await stable();
  assert.equal((await slot()).note,'Sort the folders');assert.equal(await dialogs(),0);
  assert.equal(await focus(),plus);
  await write('note',{...target(await slot()),note:'Updated folders'});
  await click(edit);assert.equal(await dialogs(),0);assert.equal((await slot()).note,'Updated folders');
  pass('Held note across concurrent resume reads, protected successor, stale Edit and held Finish');
  await schedule('08:12','Deliver the prints',tomorrow,[tasks[2]]);
  await click(edit);await click('Add to Plan',dlg());
  await btn('Book the map table',dlg()).click();await tick('08:12');
  await click('Add selected (1)',dlg());
  await dlg().locator('.form-error').filter({hasText:/Plan/}).waitFor();assert.equal(await dialogs(),2);
  assert.deepEqual((await slot()).entries.map(e=>e.ref),[tasks[2].ref]);
  await page.keyboard.press('Escape');await dlg().locator('.planner-body').waitFor();await escape();
  assert.equal(await focus(),plus);await drop();
  pass('Nested picker rejected the expired target, retained successor items and returned to the header');

  await tick('08:15');await start('Prepare the first shelf.',mixed);
  await schedule('08:16','Other location',tomorrow,[tasks[1]]);
  const bind=async()=>{
    const s=await disk(),entryIds=[s.plan.entries[0].id];
    await op('start',{...target(s.plan),entryIds,minutes:1,review:oathReview(s,s.plan,entryIds),
      nextStart:s.scheduledPlans[0]?.assignedAt || null},'oath');
  };
  const end=async()=>op('end',{id:(await disk()).oath.id},'oath');
  await bind();
  assert.equal((await page.evaluate(s=>window.itacan.work(s),session)).history.length,0);
  assert(await btn(edit).isDisabled() && await btn(finish).isDisabled());
  assert.equal(await list.locator('.task-row input').count(),1);
  assert.equal(await list.locator('.plan-entry > button:disabled').count(),1);
  await snapshot('protected');
  await tick('08:16');await btn('Continue current Plan',page).waitFor();
  assert(await btn(finish).isDisabled());await click('Continue current Plan',page);
  const deferred=await disk();assert.equal(deferred.scheduledPlans[0].deferredOathId,deferred.oath.id);
  assert(await btn(finish).isDisabled());await end();
  assert.equal((await slot()).note,'Other location');assert(await btn(finish).isEnabled());
  await tick('08:20');await bind();
  assert(await btn(edit).isEnabled() && await btn(finish).isDisabled());
  await click(edit);await inspect(await slot());await escape();await tick('08:22');
  assert(await btn(finish).isDisabled());await end();await drop();
  pass('Restricted history, partial scope, timing-only and full access, fulfilled Continue, deferred start and release');

  await fs.rename(file,file+'.hold');
  try{
    await app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));
    await expectState('unavailable');
    assert.equal(await list.innerText(),'Plan unavailable');
    assert(await btn(plus).isDisabled());assert.equal(await panel.locator('.plan-compact button').count(),0);
    await snapshot('unavailable');
  }finally{await fs.rename(file+'.hold',file);}
  await wake();await expectState('past');assert(await btn(plus).isEnabled());
  if(await page.locator('#message').isVisible())await page.locator('#message').click();
  pass('Failed work read withdraws the schedule and disables creation until a successful read');
  await tick('09:00');await start('Relocate the keys.',mixed);
  await click(edit);await dlg().getByLabel('Plan note').fill('Revised location');
  await until(async()=>(await slot()).note==='Revised location');
  await escape();assert.equal(await focus(),edit);
  await panel.evaluate(n=>{
    n.querySelector('[data-action=edit]').click();
    n.querySelector('.plan-item-identity [class="plan-item-caption"]').closest('button').click();
  });
  await panel.waitFor({state:'detached'});assert.equal(await dialogs(),0);
  await btn('Home',page).click();await expectState('active');
  pass('Return after note save and navigation during asynchronous Edit validation');
  await click('Key labels.md');await page.locator('.desk').waitFor();
  assert.equal(await panel.count(),0);await btn('Home',page).click();await expectState('active');
  await click('Household');await panel.waitFor({state:'detached'});
  await btn('Home',page).click();await expectState('active');
  // Keep the OS Recycle Bin untouched. The managed move stays inside the temporary library.
  await app.evaluate(({shell})=>{shell.trashItem=async()=>{};});
  await page.evaluate(([s,ref])=>window.itacan.moveItem(s,ref,null,null,true),[session,keys]);
  await wake();assert(await btn('Key labels.md').isDisabled());
  assert.match(await list.innerText(),/Source unavailable/);
  await snapshot('missing');await click(edit);
  assert(await btn('Relink',dlg()).isVisible());
  const reports=(await disk()).reports;
  await click('Delete Plan',dlg());await click('Delete Plan',dlg());
  await until(async()=>!await slot());await escape();assert.equal(await focus(),plus);
  assert.deepEqual((await disk()).reports,reports);assert.equal(await dialogs(),0);
  pass('Real file and workspace navigation, missing source and Relink, confirmed deletion without a report');

  await schedule('10:00','First missed start',tomorrow);
  await schedule('11:00','Late wake',tomorrow);
  await tick('12:00');
  const late=await disk();
  assert.equal(late.history[0].reason,'Never activated');
  assert.equal(late.plan.note,'Late wake');assert.equal(Date.parse(late.plan.started),instant('12:00',tomorrow));
  await write('reschedule',{...target(late.plan),...assignment('13:00',tomorrow)});
  await click(edit);assert.equal(await dialogs(),0);await expectState('upcoming');
  const moved=await disk();assert.equal(moved.history[0].reason,'Rescheduled');
  assert.equal(moved.history[0].id,moved.scheduledPlans[0].id);
  await op('delete',target(moved.scheduledPlans[0]));await expectState('past');
  await schedule('16:00','Tomorrow after a late wake',tomorrow);
  await advance('00:10','2026-12-17');await expectState('active');
  assert.equal((await slot()).activeDay,'2026-12-17');
  await click(finish);await click(finish,dlg());
  await expectState('past');if(await dialogs())await escape();
  assert.equal((await disk()).finishedPreview,null);
  pass('Skipped intervals, same-ID active reschedule, later cancellation and actual start after midnight wake');

  const third='2026-12-17';
  await advance('09:00',third);await start('First snapshot',[]);
  await op('finish',target(await slot()));await expectState('preview');
  const oldPreview=await list.locator('article').getAttribute('data-plan-key');
  await advance('09:01',third);
  await write('start',{newId:uid(),note:'Second snapshot'});
  await write('finish',target(await slot()));await click('Hide');
  await expectState('preview');assert.notEqual(await list.locator('article').getAttribute('data-plan-key'),oldPreview);
  assert.match(await list.innerText(),/Second snapshot/);assert.equal(await focus(),plus);
  await schedule('10:00','Begins over preview',third);await expectState('preview');
  await advance('10:00',third);await expectState('active');assert.equal((await disk()).finishedPreview,null);
  await op('finish',target(await slot()));await expectState('preview');
  await advance('00:01','2026-12-18');await expectState('open');
  assert.equal((await disk()).finishedPreview,null);
  pass('Stale Hide leaves the exact new preview intact, activation and expiry clear the pointer');
  assert.deepEqual(log.errors,[]);
  log.passed=true;
  console.log('Passed',log.checks.length,'compact Plan groups');
}catch(error){
  console.error(error);
  if(page)console.error(await page.evaluate(()=>[document.querySelector('.plan-panel')?.innerText,document.querySelector('dialog[open]')?.innerText,document.getElementById('message')?.innerText]).catch(()=>null));
  process.exitCode=1;
}finally{
  if(output)await fs.writeFile(path.join(output,'measurements.json'),JSON.stringify(log,null,2)+'\n');
  if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});
  if(path.dirname(tmp)===await fs.realpath(os.tmpdir()) && path.basename(tmp).startsWith('itacan-compact-'))
    await fs.rm(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
