// From Itacan: npm run build, then node docs/phase-6/implementation-6-3c/review.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {_electron} from 'playwright-core';
import electron from 'electron';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {base,makeLibrary} from './fixture.mjs';
import {dashboardChecks,controlledMotion} from './dashboard.mjs';
import {presentationChecks} from './final-presentation/check.mjs';

const presentation=process.argv.includes('--presentation');
const out=process.env.ITACAN_REVIEW_OUTPUT || (presentation?fileURLToPath(new URL('./final-presentation',import.meta.url)):path.dirname(fileURLToPath(import.meta.url)));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-6-3c-'));
const results={screens:[],themes:{},errors:[]};
let app,page,scheme;
const btn=(name,root=page)=>root.getByRole('button',{name,exact:true});
const dlg=()=>page.locator('dialog[open]').last();
const click=(name,root=dlg())=>btn(name,root).click();
const paints=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const settle=()=>page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-copy,.panel-motion-slot'));
async function command(name){await btn(name).press('Enter');await settle();await paints();}
async function shot(name,scope=page){
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
  await page.mouse.move(1,1);await paints();
  const file=name+'-'+scheme+'.png';await scope.screenshot({path:path.join(out,file),animations:'allow'});results.screens.push(file);
}
async function stop(){
  if(!app)return;
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
  await app.close();app=null;
}
async function run(schemeName){
  scheme=schemeName;
  const theme=scheme==='light'?'Classic Light':'Classic Dark',library=path.join(temp,scheme);
  const disk=async()=>JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));
  const {plan,taskName}=await makeLibrary(library,theme,{presentation});
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1',
    '--user-data-dir='+path.join(temp,scheme+'-profile'),path.resolve('build/app')]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);page.on('pageerror',err=>results.errors.push(err.message));
  await page.context().setOffline(true);await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.setFixedTime(new Date(base));await page.setViewportSize({width:1440,height:1400});
  // Set the clock before the selected library's first read, in this disposable process only.
  await app.evaluate(({dialog},{library,base})=>{
    const RealDate=Date;globalThis.reviewTime=base;
    globalThis.Date=class extends RealDate{
      constructor(...args){super(...(args.length?args:[globalThis.reviewTime]));}
      static now(){return globalThis.reviewTime;}
    };
    dialog.showOpenDialog=async()=>({canceled:false,filePaths:[library]});
  },{library,base});
  await click('Choose a folder',page);await btn('Expand Plan').waitFor();
  const served=await identity(page,app);
  if(results.served)assert.deepEqual(results.served,served.served);else Object.assign(results,served);
  const record=results.themes[scheme]={};
  const ctx={page,btn,command,settle,paints,shot,scheme,record,plan};
  if(presentation){await presentationChecks({...ctx,taskName,disk});await stop();return;}
  await dashboardChecks(ctx);
  if(scheme==='light')await controlledMotion(ctx);
  await page.setViewportSize({width:1190,height:1000});
  await click('Planner',page);
  const planner=page.getByRole('dialog',{name:'Planner',exact:true});
  const active=planner.locator('[data-plan-key="'+plan.id+'"]');
  const schedule=planner.getByRole('button',{name:'Scheduled Plan',exact:true}).first();
  await schedule.press('Enter');assert.equal(await schedule.getAttribute('aria-expanded'),'true');
  // Keep the active and one scheduled card open simultaneously.
  await active.scrollIntoViewIfNeeded();const plannerBody=planner.locator('.planner-body');
  await plannerBody.evaluate(n=>n.scrollTop=n.querySelector('.plan-card:has([aria-expanded=true])').offsetTop-n.offsetTop);
  await shot('planner-details',planner);
  await planner.getByRole('button',{name:'Finished',exact:true}).press('Enter');
  await plannerBody.evaluate(n=>n.scrollTop=0);await shot('planner',planner);
  const note=active.getByRole('textbox',{name:'Plan note'});
  const size=await note.evaluate(n=>({min:getComputedStyle(n).minHeight,resize:getComputedStyle(n).resize}));
  assert.equal(size.min,'78px');assert.equal(size.resize,'vertical');
  const anatomy=await active.evaluate(card=>{
    const box=n=>n.getBoundingClientRect(),at=s=>card.querySelector(s),list=at('.plan-card-items');
    const rail=()=>getComputedStyle(list).borderInlineStartWidth,original=rail();
    card.style.setProperty('--plan-item-rail','5px');const trial=rail();
    card.style.removeProperty('--plan-item-rail');
    return {rail:[original,trial,rail()],titleWeight:getComputedStyle(at('h3')).fontWeight,
      trailingInset:box(at('header')).right-box(at('.plan-card-tools')).right,
      addWidth:box(at('.plan-add')).width,bodyWidth:box(at('.plan-card-body')).width,
      finishWidth:box(at('.plan-finish')).width,rowHeight:box(list.firstElementChild).height,
      removeTarget:box(list.querySelector('.actions .quiet:last-child')).width};
  });
  assert.deepEqual(anatomy.rail,['3px','5px','3px']);
  assert.equal(anatomy.trailingInset,0);assert.equal(anatomy.addWidth,anatomy.bodyWidth);
  assert.ok(anatomy.finishWidth<anatomy.addWidth/2 && anatomy.removeTarget>=24);
  await note.evaluate(n=>n.style.height='120px');
  await active.locator('.plan-card-toggle').press('Enter');await active.locator('.plan-card-toggle').press('Enter');
  assert.equal(await note.evaluate(n=>n.style.height),'120px');await note.evaluate(n=>n.style.height='78px');
  const liveTasks=await disk();
  const names=liveTasks.plan.entries.map(e=>e.label);
  const grip=btn('Reorder '+names[0],active);
  await grip.press('Alt+ArrowDown');
  await page.waitForFunction(({id,name})=>document.querySelector('[data-plan-key="'+id+'"] li:nth-child(2) [data-reorder]')?.getAttribute('aria-label')==='Reorder '+name,{id:plan.id,name:names[0]});
  assert.ok(await grip.evaluate(n=>n===document.activeElement));
  await grip.dragTo(active.locator('li[data-entry]').first(),{targetPosition:{x:12,y:2}});
  await page.waitForFunction(({id,name})=>document.querySelector('[data-plan-key="'+id+'"] li [data-reorder]')?.getAttribute('aria-label')==='Reorder '+name,{id:plan.id,name:names[0]});
  assert.deepEqual((await disk()).plan.entries.map(e=>e.label),names);
  // File crumbs, existing membership, filter and pending selections belong to one picker visit.
  await click('Add to Plan',active);
  const picker=page.getByRole('dialog',{name:'Add to Plan',exact:true});
  assert.equal(await picker.locator('.dialog-identity [data-intent=windowPlanPicker]').count(),1);
  assert.ok(await btn(taskName,picker).isDisabled());
  await btn('Map the reed beds',picker).press('Space');
  await click('Workspaces',picker);await click('Explorations',picker);
  await click('Files',picker);await picker.getByLabel('Workspace',{exact:true}).selectOption('Resources/Research');
  await click('Gauges',picker);await click('Archive',picker);
  await picker.getByRole('navigation',{name:'Folder path'}).getByRole('button',{name:'Gauges'}).press('Enter');
  const trail=picker.getByRole('navigation',{name:'Folder path'});
  assert.equal(await trail.locator('[aria-current]').textContent(),'Gauges');
  assert.equal(await trail.locator('[data-intent=pathSeparator]').count(),1);
  await picker.getByLabel('Filter items').fill('register');await btn('Instrument register.md',picker).press('Space');
  await btn('Add selected (3)',picker).waitFor();
  await picker.getByLabel('Filter items').fill('');await trail.waitFor();
  await picker.locator('summary').press('Enter');await shot('add-to-plan',picker);
  assert.equal(await picker.locator('.plan-review[open] .section-heading').count(),3);
  await click('Add selected (3)',picker);
  await picker.waitFor({state:'detached'});
  assert.ok(await btn('Add to Plan',active).evaluate(n=>n===document.activeElement));
  assert.ok((await disk()).tasks.every(t=>!t.done));
  for(const name of ['Map the reed beds','Explorations','Instrument register.md']){
    const remove=btn('Remove '+name,active);
    await remove.click();await remove.waitFor({state:'detached'});
  }
  assert.deepEqual((await disk()).plan.entries.map(e=>e.label),names);
  await page.setViewportSize({width:700,height:580});await shot('planner-constrained',planner);
  assert.ok(await planner.evaluate(n=>n.scrollWidth===n.clientWidth && n.querySelector('footer').getBoundingClientRect().bottom<=innerHeight));
  await page.setViewportSize({width:1190,height:1000});

  await click('New Plan',planner);
  const proposal=planner.locator('.plan-card:has([data-start-now])');
  await proposal.getByLabel('Plan note',{exact:true}).fill('Evening site visit');
  await proposal.getByLabel('Starting time',{exact:true}).fill('18:00');await click('Schedule',proposal);
  await proposal.waitFor({state:'detached'});
  const appointment=(await disk()).scheduledPlans.find(p=>p.note==='Evening site visit');
  const card=planner.locator('[data-plan-key="'+appointment.id+'"]');
  await card.getByRole('button',{name:/^Change starting time,/}).click();
  await card.getByLabel('Starting time',{exact:true}).fill('18:30');await click('Save starting time',card);
  await btn('Save starting time',card).waitFor({state:'detached'});
  assert.equal(new Date((await disk()).scheduledPlans.find(p=>p.id===appointment.id).assignedAt).getMinutes(),30);
  await click('Cancel scheduled Plan',card);await click('Cancel');assert.ok(await card.isVisible());
  await click('Cancel scheduled Plan',card);await click('Cancel scheduled Plan');await card.waitFor({state:'detached'});
  await planner.press('Escape');
  await click('The Oath',page);
  const make=page.getByRole('dialog',{name:'Make an Oath'});
  for(const id of plan.entries.map(e=>e.id))await make.locator('[data-entry="'+id+'"]').press('Space');
  await click('Custom',make);await make.getByLabel('Custom minutes').fill('1');
  assert.equal(await make.locator('.oath-plan-card :is(input,textarea,[data-reorder])').count(),0);
  await shot('make-oath',make);
  await click('Review your Oath',make);
  const review=page.getByRole('dialog',{name:'Review your Oath'});
  assert.equal(await review.locator('.plan-card-items li').count(),3);
  assert.match(await review.innerText(),/1 minute from/);
  assert.equal(await review.locator('.oath-pledge p').textContent(),'“I solemnly swear that I will do the work, the whole work, and nothing but the work.”');
  await shot('review-oath',review);
  await page.setViewportSize({width:700,height:580});
  await review.locator('.dialog-body').evaluate(n=>n.scrollTop=n.scrollHeight);
  await shot('review-constrained',review);
  await page.setViewportSize({width:1190,height:1000});
  await click('Back',review);await make.waitFor();assert.equal(await make.locator('.plan-pick-row[aria-pressed=true]').count(),3);
  await click('Review your Oath',make);await click('Take the Oath',review);
  await btn('The Oath · 1m').waitFor();
  const bound=page.locator('.plan-compact-card[data-plan-key="'+plan.id+'"]');
  assert.equal(await bound.getByRole('button',{name:/Change starting time|Delete Plan/}).count(),0);
  assert.ok(await btn('Finish plan',page.locator('.plan-panel')).isDisabled());
  await app.evaluate(({app})=>app.quit());
  const early=page.getByRole('dialog',{name:'Break your Oath?'});
  await early.waitFor();assert.deepEqual(await early.locator('footer button').allTextContents(),['Break Oath','Keep Oath']);
  assert.ok(await btn('Keep Oath',early).evaluate(n=>n===document.activeElement && n.classList.contains('primary')));
  await shot('break-oath',early);await click('Keep Oath',early);
  const before=await disk();assert.equal(before.plan.id,plan.id);assert.ok(before.oath);
  await page.clock.setFixedTime(new Date(base+25*60000));
  await app.evaluate(({powerMonitor},at)=>{globalThis.reviewTime=at;powerMonitor.emit('resume');},base+25*60000);
  await btn('The Oath · Fulfilled').waitFor();await btn('Update Plan').waitFor();
  await shot('fulfilled-handoff');
  const after=await disk();assert.equal(after.oath.id,before.oath.id);
  assert.equal(after.oath.fulfilledAt,new Date(base+60000).toISOString());
  await click('Continue current Plan',page);
  await btn('Update Plan').waitFor({state:'hidden'});assert.equal((await disk()).plan.id,plan.id);
  await click('The Oath · Fulfilled',page);await click('End Oath');await click('Done');await btn('The Oath').waitFor();
  await page.clock.setFixedTime(new Date(base+26*60000));
  await app.evaluate(({powerMonitor},at)=>{globalThis.reviewTime=at;powerMonitor.emit('resume');},base+26*60000);
  const predecessor=(await disk()).plan;
  await click('Planner',page);await click('New Plan',planner);
  await proposal.getByLabel('Plan note',{exact:true}).fill('Afternoon observations');
  await click('Start now',proposal);await click('Cancel');assert.equal((await disk()).plan.id,predecessor.id);
  await click('Start now',proposal);await click('Replace active Plan');await proposal.waitFor({state:'detached'});
  const replaced=await disk();
  assert.equal(replaced.plan.note,'Afternoon observations');assert.ok(replaced.history.some(p=>p.id===predecessor.id && p.reason==='Replaced'));
  await planner.press('Escape');
  const homePlan=page.locator('.plan-compact-card[data-plan-key="'+replaced.plan.id+'"]');
  await click('Delete Plan',homePlan);await click('Cancel');
  assert.equal((await disk()).plan.id,replaced.plan.id);
  await click('Delete Plan',homePlan);await click('Delete Plan');
  await homePlan.waitFor({state:'detached'});assert.equal((await disk()).plan,null);
  record.workflows={note:size,noteResizeRetained:true,anatomy,keyboardAndPointerReorder:true,selectionAcrossModes:3,committedCancellation:true,
    reviewedItems:3,minutes:1,earlyFocus:'Keep Oath',fulfilledAt:after.oath.fulfilledAt,observedAt:after.oath.fulfillmentObservedAt,continued:true,
    cancelledAndConfirmedReplacement:true,cancelledAndConfirmedHomeDeletion:true};
  console.log('Verified '+theme+' Home, Plan, Planner, picker, Oath and handoff.');await stop();
}
try{
  await fs.mkdir(out,{recursive:true});
  for(const name of ['light','dark'])await run(name);
  assert.deepEqual(results.errors,[]);
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
}catch(error){
  if(page && !page.isClosed())console.error((await page.locator('dialog[open], #message:not([hidden])').allTextContents()).join(' ').slice(-1500));
  throw error;
}finally{await stop();await fs.rm(temp,{recursive:true,force:true,maxRetries:8,retryDelay:200});}
