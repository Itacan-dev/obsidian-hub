// After npm run build, run node test/progress.desktop.mjs [--evidence].
import './hidden-desktop.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {oathReview} from '../contracts/oath-scope.cjs';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';
import {makeReports,project,research,knowledge,today,now,historical,backfill,archiveDay} from '../docs/phase-7/implementation-7-5/fixture.mjs';

const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-progress-'));
const dir=path.join(tmp,'Field library'),file=path.join(dir,'itacan-work.json');
const out=process.argv.includes('--evidence') && path.resolve('docs/monthly-progress/grouped');
const disk=async()=>JSON.parse(await fs.readFile(file,'utf8'));
const entry=(owner,score,summary='')=>({owner,score,summary,expected:null});

function measure(panel){
  const q=s=>panel.querySelector(s),box=n=>n.getBoundingClientRect(),size=n=>[box(n).width,box(n).height];
  const body=q('.progress-body'),summary=q('.progress-summary'),grid=q('.heat-days'),head=q('.heat-weekdays');
  const cells=[...grid.querySelectorAll('button')],first=cells[0],last=cells.at(-1),side=size(first);
  const x=n=>box(n).left+box(n).width/2,y=n=>box(n).top+box(n).height/2;
  const labels=[...head.children],slots=grid.children;
  return {panel:size(panel),body:size(body),grid:size(grid),side,rows:new Set(cells.map(y)).size,slots:slots.length,
    first:first.dataset.day,last:last.dataset.day,count:cells.length,summary:summary.textContent,
    margins:[box(grid).left-box(panel).left,box(panel).right-box(grid).right],
    space:[box(head).top-box(body).top,box(body).bottom-box(summary).bottom],
    offset:[x(grid)-x(body),(box(head).top+box(summary).bottom)/2-y(body)],
    summaryOffset:x(summary)-x(grid),summaryHeight:box(summary).height,
    gaps:[box(slots[1]).left-box(slots[0]).right,box(slots[7]).top-box(slots[0]).bottom],
    columns:labels.map(n=>x(n)-box(panel).left),radius:getComputedStyle(first).borderRadius,
    heading:box(head).height,clearance:box(grid).top-box(head).bottom,
    summaryGap:box(summary).top-box(grid).bottom,
    aligned:labels.length===7 && cells.every(c=>{
      const column=(new Date(c.dataset.day+'T00:00:00Z').getUTCDay()+6)%7;
      return Math.abs(x(c)-x(labels[column]))<0.05;
    }),
    squares:cells.every(c=>size(c).every(v=>v===side[0])),
    fits:[body,head,grid,summary,panel].every(n=>n.scrollWidth<=n.clientWidth+1 && n.scrollHeight<=n.clientHeight+1),
    inert:[...grid.children].filter(c=>!c.dataset.day).every(c=>c.matches('span[aria-hidden=true]') && c.tabIndex<0 && !c.childNodes.length),
    today:getComputedStyle(q('.heat-day[aria-current]')).boxShadow,
    future:q('.heat-day:disabled') && getComputedStyle(q('.heat-day:disabled')).backgroundColor};
}
function check(m,gap=4,weekday=8,clearance=12) {
  assert.ok(m.aligned && m.squares && m.fits && m.inert && m.offset.every(d=>Math.abs(d)<0.1),JSON.stringify(m));
  assert.ok(Math.abs(m.summaryOffset)<0.05 && Math.min(...m.space)>=-0.05,JSON.stringify(m));
  assert.deepEqual(m.gaps,[gap,gap]);
  assert.equal(m.clearance,weekday);
  assert.equal(m.summaryGap,clearance);
  assert.equal(m.slots,m.rows*7);
  const height=m.body[1]-m.heading-weekday-m.summaryHeight-clearance;
  const expected=Math.min(68,(m.body[0]-6*gap)/7,(height-5*gap)/6);
  assert.ok(Math.abs(m.side[0]-expected)<0.05,JSON.stringify(m));
}
let ui;
try {
  if(out)await fs.mkdir(out,{recursive:true});
  const fixture=await makeReports(dir);
  ui=await desktop(tmp,dir);
  const {app,page,button,action,dialog}=ui;
  const panel=page.locator('.progress-panel:not(.panel-motion-slot)'),roadmap=page.locator('.workspace .roadmap-panel');
  const grid=panel.locator('.heat-days').or(roadmap.locator('.rm-history .heat-days'));
  const cell=day=>grid.locator('[data-day="'+day+'"]');
  const session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  const command=(group,action,data)=>page.evaluate(([session,group,action,data])=>window.itacan[group](session,action,data),[session,group,action,data]);
  const settle=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  };
  const wake=async(time)=>{
    if(time)await page.clock.setFixedTime(new Date(time));
    await page.evaluate(()=>{window.updated=false;document.addEventListener('itacan-work-updated',()=>{window.updated=true;},{once:true});});
    await app.evaluate(({powerMonitor},value)=>{if(value)globalThis.reviewTime=value;powerMonitor.emit('resume');},time);
    await page.waitForFunction(()=>window.updated);await settle();
  };
  const advance=async day=>{
    await wake(+new Date(day+'T11:00:00'));
    assert.equal(await grid.locator('[aria-current=date]').getAttribute('data-day'),day);
  };
  const appearance=async(theme,textSize,density='Comfortable')=>{
    await command('settings','save',{theme,textSize,density});await wake();
  };
  const shot=async(name,area=panel)=>{
    if(!out)return;
    await area.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
    await page.mouse.move(1,1);await settle();
    await area.screenshot({path:path.join(out,name+'.png'),scale:'css'});
  };
  const size=async(width=1440,height=1000)=>{await page.setViewportSize({width,height});await settle();};
  const geometry=()=>panel.evaluate(measure);
  const focus=async day=>assert.ok(await cell(day).evaluate(n=>n===document.activeElement),day+' focus');
  const toggle=async expanded=>{
    await button((expanded?'Expand':'Collapse')+' Progress',panel).press('Enter');await settle();
    assert.equal(await panel.locator('.heatmap').getAttribute('data-period'),expanded?'annual':'monthly');
  };
  const close=async(name='Cancel')=>{
    await action(name).click();await page.locator('dialog[open]').waitFor({state:'hidden'});
  };
  const owners=()=>dialog().locator('.report-card').evaluateAll(nodes=>nodes.map(n=>n.dataset.owner));
  const select=()=>dialog().getByLabel('Workspace',{exact:true});
  const note=owner=>dialog().getByLabel('Reflection for '+owner);
  const date=day=>dialog().locator('time[datetime="'+day+'"]').waitFor();
  const reports=async day=>(await disk()).reports.filter(r=>r.day===day);
  const open=async day=>{await cell(day).press('Enter');await date(day);};
  const save=()=>close('Save progress');
  const plus=()=>button('Create progress report',panel).click();
  async function projectReports(){
    await roadmap.waitFor();
    assert.equal(await panel.count(),0);
    await button('Expand Roadmap',roadmap).press('Enter');await settle();
    await button('All history',roadmap).press('Enter');
    await button('Reports',roadmap).press('Enter');await settle();
    assert.equal(await roadmap.locator('.heatmap').getAttribute('data-period'),'monthly');
  }
  const info={months:[],sizes:[]};
  await size();await panel.waitFor();await page.emulateMedia({reducedMotion:'reduce'});
  const baseline=await geometry();
  check(baseline);
  assert.deepEqual(await panel.locator('.heat-weekdays span').allTextContents(),['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);
  assert.equal(baseline.summary,(await disk()).reports.length+' reports in December');
  console.log('Initial compact panel',baseline);


  async function reportingChecks(){
    const manual='2026-12-03',initial=await disk();
    const card=owner=>dialog().locator('.report-card[data-owner="'+owner+'"]');
    const rate=(owner,value)=>button(String(value),card(owner)).click();
    const view=async day=>{await open(day);await action('Edit progress').waitFor();};
    const todayCell=cell(today);
    assert.ok(await cell('2026-12-11').isDisabled());
    assert.match(await cell('2026-12-11').getAttribute('title'),/Future date/);
    await todayCell.press('ArrowRight');await focus(today);
    await page.keyboard.press('ArrowUp');await focus(manual);
    await page.keyboard.press('ArrowLeft');await focus('2026-12-02');
    await page.keyboard.press('ArrowRight');await focus(manual);
    await page.keyboard.press('ArrowDown');await focus(today);
    assert.equal(await grid.locator('[tabindex="0"]').count(),1);
    await open(today);assert.deepEqual(new Set(await owners()),new Set([research,project]));
    assert.equal(await select().count(),0);
    await close();await focus(today);
    await view(historical);
    assert.equal(await cell(historical).getAttribute('data-level'),'0');
    assert.deepEqual(new Set(await owners()),new Set([project,research,knowledge]));
    await action('Edit progress').click();
    assert.deepEqual(new Set(await owners()),new Set([project,research,knowledge]));await close();
    await view(archiveDay);
    assert.equal(await dialog().getByText(/Archived workspace/).count(),1);
    await close('Close');
    await cell(manual).hover();
    assert.equal(await cell(manual).evaluate(n=>getComputedStyle(n).cursor),'pointer');
    assert.match(await cell(manual).getAttribute('aria-label'),/Create progress report/);
    await cell(manual).click();await date(manual);
    assert.ok(await action('Save progress').isDisabled());
    assert.deepEqual(await owners(),[]);await shot('workspace',dialog());
    await select().selectOption(project);await note(project).fill('Unsaved draft');
    await select().selectOption(research);await action('Cancel').click();
    assert.equal(await note(project).inputValue(),'Unsaved draft');
    await select().selectOption(research);await action('Discard edits').click();
    await note(research).waitFor();assert.deepEqual(await owners(),[research]);
    await close();await focus(manual);assert.deepEqual((await disk()).reports,initial.reports);
    await open(manual);await select().selectOption(project);
    await note(project).fill('Compared the river levels in my field notebook.');
    await rate(project,2);await card(project).locator('.report-evidence summary').click();
    assert.equal(await dialog().locator('.report-event').count(),0);
    await shot('manual-report',dialog());
    const held=path.join(dir,'unavailable.json');
    await fs.rename(file,held);
    try {
      await action('Save progress').click();
      await dialog().locator('.form-error:not(:empty)').waitFor();
      assert.equal(await note(project).inputValue(),'Compared the river levels in my field notebook.');
    } finally {await fs.rename(held,file);}
    await save();await focus(manual);
    const [saved]=await reports(manual);
    assert.equal(saved.score,2);assert.deepEqual(saved.evidence,[]);
    assert.deepEqual((await disk()).activity,initial.activity);
    assert.equal((await geometry()).summary,initial.reports.length+1+' reports in December');
    assert.deepEqual((await geometry()).side,baseline.side);
    await view(manual);await action('Edit progress').click();
    await rate(project,2);await note(project).fill('Reflection only');await save();
    assert.equal(await cell(manual).getAttribute('data-level'),'0');
    await view(manual);await dialog().getByText('Reflection only').waitFor();await close('Close');
    await plus();await action('Choose report date').click();
    await dialog().getByLabel('Report date',{exact:true}).fill(manual);await action('Use date').click();
    await date(manual);assert.equal(await select().inputValue(),project);
    assert.equal(await note(project).inputValue(),'Reflection only');
    await select().selectOption(research);assert.deepEqual(await owners(),[research]);
    await close();assert.equal((await reports(manual)).length,1);
    await open(backfill);assert.deepEqual(await owners(),[research]);assert.equal(await select().count(),0);
    await rate(research,0);await save();await view(backfill);await close('Close');
    assert.ok((await reports(backfill))[0].evidence.some(e=>e.taskId===fixture.backTask));
    console.log('Monthly keyboard, existing records, manual selection, cancellation and factual evidence passed');

    await plus();await action('Choose report date').click();
    const input=dialog().getByLabel('Report date',{exact:true});
    await input.fill('2026-12-11');await action('Use date').click();
    assert.ok(await input.evaluate(n=>n.validity.rangeOverflow));
    const earlier='0896-02-29';
    await input.fill(earlier);await action('Use date').click();await date(earlier);
    await select().selectOption(research);await note(research).fill('Early record');await save();
    assert.deepEqual((await reports(earlier))[0].evidence,[]);
    await assert.rejects(command('progress','save',{day:'2026-12-11',entries:[entry(project,2)]}),/earlier date/);
    await toggle(true);
    assert.equal(await grid.locator('button').count(),365);
    assert.ok(await cell('2026-12-11').isDisabled());
    const yearDay='2026-03-29';
    await cell(yearDay).press('ArrowDown');await focus('2026-03-30');
    await page.keyboard.press('ArrowRight');await focus('2026-04-06');
    await open(yearDay);await select().selectOption(knowledge);
    await note(knowledge).fill('Spring notes');await save();await focus(yearDay);
    const row=panel.locator('.progress-row[data-day="'+yearDay+'"]');
    await row.waitFor();await view(yearDay);await action('Edit progress').click();
    await note(knowledge).fill('Revised draft');
    const previous=(await reports(yearDay))[0];
    await command('progress','save',{day:yearDay,entries:[{...entry(knowledge,2),expected:previous.updated}]});
    await action('Save progress').click();await action('Keep my draft').click();
    await dialog().getByText('Review your entries before saving.').waitFor();
    assert.equal(await note(knowledge).inputValue(),'Revised draft');
    await save();await row.getByText('Revised draft').waitFor();
    await row.locator('button').click();await note(knowledge).fill('');await save();
    assert.deepEqual(await reports(yearDay),[]);assert.ok(await cell(yearDay).isEnabled());
    assert.equal(await row.count(),0);await open(yearDay);await close();
    await button('Previous year',panel).click();await button('Previous year',panel).click();
    assert.equal(await grid.locator('button').count(),366);
    await open('2024-02-29');await close();await toggle(false);await toggle(true);
    assert.equal(await cell('2024-02-29').getAttribute('tabindex'),'0');
    await toggle(false);assert.equal((await geometry()).summary,initial.reports.length+2+' reports in December');
    console.log('Header date bounds, annual creation, revision retry, list update, clearing and restoration passed');

    for(const [owner,day] of [[project,'2026-12-01'],[research,'2026-12-02']]){
      await page.locator('.collection-card[data-path="'+owner+'"]').click();
      if(owner===project){
        await projectReports();
        await button('All work',roadmap).press('Enter');
        await cell(today).press('Enter');
        const step=roadmap.locator('.rm-history-feed button[data-kind="step"]');
        await step.press('Enter');
        assert.equal(await dialog().locator('.task-step-text:focus').inputValue(),'Read the downstream gauge');
        await close();
        assert.ok(await step.evaluate(n=>n===document.activeElement));
        await button('Show all dates',roadmap).press('Enter');
        await focus(today);
        await button('Reports',roadmap).press('Enter');
        await button('Add to Roadmap',roadmap).click();
        await page.getByRole('menuitem',{name:'Log progress',exact:true}).click();
      }else{
        await page.locator('.workspace .progress-panel').waitFor();
        check(await geometry());
        await plus();
      }
      await date(today);assert.deepEqual(await owners(),[owner]);await close();
      await open(day);assert.deepEqual(await owners(),[owner]);assert.equal(await select().count(),0);
      await rate(owner,0);await save();
      assert.deepEqual((await reports(day))[0].evidence,[]);
      const count=(await disk()).reports.filter(r=>r.day.startsWith('2026-12-') && r.owner===owner && !r.removed).length;
      const summary=owner===project?await roadmap.locator('.rm-month-count').textContent():(await geometry()).summary;
      assert.equal(summary,count+' reports in December');
      await view(day);assert.deepEqual(await owners(),[owner]);await close('Close');
      if(owner===project){
        await focus(day);
        assert.ok(await cell('2026-12-11').isDisabled());
        await view(historical);assert.deepEqual(await owners(),[project]);await close('Close');
        await open(today);assert.deepEqual(await owners(),[project]);await close();
        await button('Previous month',roadmap).press('Enter');
        assert.equal(await cell('2026-11-30').count(),1);
        await button('Next month',roadmap).press('Enter');
        await roadmap.locator('[title="Show year"]').press('Enter');
        assert.equal(await grid.locator('button').count(),365);
        await cell('2026-03-29').press('ArrowDown');await focus('2026-03-30');
        await page.keyboard.press('ArrowRight');await focus('2026-04-06');
      }else await toggle(true);
      await open('2026-01-03');assert.deepEqual(await owners(),[owner]);await close();
      if(owner===project){
        const rows=roadmap.locator('.rm-history-feed button[data-kind="report"]');
        assert.equal(await rows.count(),count);
        await rows.first().press('Enter');await note(owner).waitFor();
        assert.deepEqual(await owners(),[owner]);await close();
        await button('Collapse Roadmap',roadmap).press('Enter');await settle();
      }else{
        assert.ok(await panel.locator('.progress-row').evaluateAll((nodes,o)=>nodes.every(n=>n.dataset.owner===o),owner));
        await toggle(false);
      }
      await button('Home').click();await page.locator('.home .progress-panel').waitFor();
    }
    await open(today);await rate((await owners())[0],1);await save();
    await view(today);assert.equal((await owners()).length,1);await action('Edit progress').click();
    assert.deepEqual(new Set(await owners()),new Set([research,project]));await close();
    const state=await disk(),plan=state.plan,entryIds=[fixture.entryId];
    const oath=(action,data)=>command('oath',action,{...data,operationId:randomUUID()});
    // A Project may remain permitted while its original history session ends.
    // Changing the scope must also withdraw the nested report window.
    await page.locator('.collection-card[data-path="'+project+'"]').click();
    await projectReports();await view(historical);
    await oath('start',{planId:plan.id,expectedRevision:plan.revision,minutes:1,entryIds,review:oathReview(state,plan,entryIds),nextStart:null});
    await wake();
    await page.locator('dialog[open]').waitFor({state:'hidden'});
    await button('Home').click();await page.locator('.home .progress-panel').waitFor();
    // On the Resource-only date the restricted Home must offer just the Project.
    for(const [time,day] of [[now,'2026-12-02'],[now+61000,'2026-12-05']]){
      if(time!==now)await wake(time);
      await open(day);
      assert.deepEqual(await select().locator('option').evaluateAll(ns=>ns.map(n=>n.value)),['',project]);
      await select().selectOption(project);await rate(project,1);await save();
      await assert.rejects(command('progress','save',{day,entries:[entry(research,3)]}),/Oath/);
      await view(historical);assert.deepEqual(await owners(),[project]);await close('Close');
    }
    await oath('end',{id:(await disk()).oath.id});await wake();
    await view(historical);assert.equal((await owners()).length,3);await close('Close');
    await view('2026-12-02');await action('Edit progress').click();
    assert.deepEqual(new Set(await owners()),new Set([research,project]));await close();
    console.log('Project, Resource, additional active workspaces in Edit, active and continuing Oath checks passed');

    // A visit alone can trigger offers. Only the deliberate commands get a
    // manual workspace field or a card without an existing report or activity.
    const quiet='2026-12-11';
    await advance(quiet);
    await command('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Morning review',items:[]});
    await wake();
    await page.locator('.collection-card[data-path="'+research+'"]').click();
    await page.locator('.workspace .progress-panel').waitFor();
    await button('Log progress').click();await date(quiet);assert.deepEqual(await owners(),[research]);await close();
    await button('Home').click();await button('Finish plan').click();await action('Finish plan').click();
    await action('Save progress').waitFor();assert.deepEqual(await owners(),[]);assert.equal(await select().count(),0);
    await close();
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());
    await action('Keep working').waitFor();assert.deepEqual(await owners(),[]);assert.equal(await select().count(),0);
    await close('Keep working');assert.deepEqual(await reports(quiet),[]);
    await plus();await date(quiet);await select().selectOption(research);
    await note(research).fill('Notes from the morning review.');await save();
    assert.deepEqual((await reports(quiet))[0].evidence,[]);
    await view(quiet);await close('Close');
    console.log('Visit-only Finish Plan and exit offers preserved, quiet-day header save passed');
  }
  if(!process.argv.includes('--layout'))await reportingChecks();

  async function layoutChecks(){
    const references=new Map();
    async function compareMonth(rows){
      for(const width of [1440,1920]){
        await size(width,width===1440?1000:1080);
        const m=await geometry();check(m);
        assert.equal(m.rows,rows);assert.equal(m.radius,'6px');
        // Screenshots scroll Home. Compare each panel in dashboard coordinates.
        const dashboard=await page.locator('.dashboard-panels').evaluate(root=>{
          const origin=root.getBoundingClientRect();
          return [...root.querySelectorAll(':scope > .panel')].map(n=>{
            const {x,y,width,height}=n.getBoundingClientRect();
            return [x-origin.x,y-origin.y,width,height];
          });
        });
        const fixed={dashboard,body:m.body,side:m.side,margins:m.margins,columns:m.columns};
        if(!references.has(width))references.set(width,fixed);
        assert.deepEqual(fixed,references.get(width));
        info.months.push({width,...m});
        console.log(m.first,width,m.side,m.margins,m.space);
        await shot(width+'-'+rows+'-weeks');
      }
      await size();
    }
    await advance('2026-12-20');
    await compareMonth(5);
    await advance('2026-12-31');
    assert.equal(await grid.locator(':disabled').count(),0);
    await advance('2027-01-01');
    assert.equal((await geometry()).summary,'0 reports in January');
    assert.equal(await grid.locator(':enabled').count(),1);
    const first='2027-01-01';
    await cell(first).press('ArrowLeft');await focus(first);
    await page.keyboard.press('ArrowRight');await focus(first);
    await cell(first).blur();
    const dates=()=>grid.locator('button').evaluateAll(nodes=>nodes.map(n=>[n.dataset.day,n.offsetLeft,n.offsetTop]));
    const positions=await dates();
    await advance('2027-01-02');assert.deepEqual(await dates(),positions);
    assert.equal(await grid.locator(':enabled').count(),2);
    for(const [month,rows,count] of [['2027-02',4,28],['2027-03',5,31],['2027-05',6,31]]){
      const day=month+'-20';
      await advance(day);
      const empty=await geometry();
      check(empty);assert.match(empty.summary,/^0 reports/);
      assert.equal(empty.first,month+'-01');assert.equal(empty.last,month+'-'+count);
      assert.equal(empty.count,count);assert.equal(empty.rows,rows);
      assert.equal(await grid.locator('button:disabled').count(),count-20);
      for(const [index,score] of [2,3,0,1,4,0,0,3,2,4,1,0,2,3,0,4,0,1,3].entries()){
        if(score)await command('progress','save',{day:month+'-'+String(index+1).padStart(2,'0'),entries:[entry(project,score)]});
      }
      await wake();
      const m=await geometry();check(m);
      assert.equal(m.radius,'6px');assert.match(m.summary,/^13 reports in /);
      assert.deepEqual(m.side,empty.side);assert.deepEqual(m.side,baseline.side);
      assert.deepEqual(m.panel,baseline.panel);assert.deepEqual(m.body,baseline.body);
      if(rows!==5)await compareMonth(rows);
    }
    const before=await geometry();
    const trial=async changes=>{
      const apply=values=>panel.evaluate((n,values)=>{
        for(const [key,value] of Object.entries(values))n.style.setProperty('--progress-'+key,value);
      },values);
      try {await apply(changes);return await geometry();}
      finally{
        await apply(Object.fromEntries(Object.keys(changes).map(k=>[k,''])));
        assert.deepEqual(await geometry(),before);
      }
    };
    const spaced=await trial({'square-gap':'11px','weekday-clearance':'14px','summary-clearance':'20px'});
    check(spaced,11,14,20);assert.ok(spaced.side[0]<before.side[0]);
    assert.deepEqual(spaced.panel,before.panel);
    const type=await trial({'weekday-font':'var(--type-section)','summary-font':'var(--type-body)'});
    check(type);assert.ok(type.heading>before.heading && type.summaryHeight>before.summaryHeight && type.side[0]<before.side[0]);
    const capped=await trial({'square-max':'31px','square-radius':'9px','today-stroke':'4px','future-intensity':'25%','grid-align':'start'});
    assert.deepEqual(capped.side,[31,31]);assert.equal(capped.radius,'9px');
    assert.notEqual(capped.today,before.today);assert.notEqual(capped.future,before.future);
    assert.ok(capped.offset.every(n=>n<0));assert.deepEqual(capped.panel,before.panel);
    assert.equal(capped.space[0],0);assert.ok(Math.abs(capped.summaryOffset)<0.05);assert.equal(capped.summaryGap,12);
    info.trials={spaced,type,capped,restored:true};
    info.workspaces=[];
    await advance('2027-02-20');
    for(const owner of [project,research]){
      await page.locator('.collection-card[data-path="'+owner+'"]').click();
      if(owner===project){
        await projectReports();
        const dates=await grid.locator('button').evaluateAll(cells=>cells.map(c=>[c.dataset.day,c.offsetTop,c.disabled]));
        assert.equal(dates.length,28);assert.equal(new Set(dates.map(d=>d[1])).size,4);
        assert.equal(dates.filter(d=>d[2]).length,8);
        info.workspaces.push({owner,rows:4,dates:dates.length});
        await button('Collapse Roadmap',roadmap).press('Enter');await settle();
      }else{
        await page.locator('.workspace .progress-panel').waitFor();await settle();
        const m=await geometry();check(m);assert.equal(m.rows,4);
        info.workspaces.push({owner,...m});
      }
      await button('Home').click();await page.locator('.home .progress-panel').waitFor();await settle();
    }
    await advance('2027-05-20');
    for(const [theme,textSize,density,width] of [['Classic Dark','Standard','Comfortable',1440],
      ['Classic Light','Large','Comfortable',1080],['Classic Dark','Extra large','Compact',380]]){
      await appearance(theme,textSize,density);await size(width,800);
      const m=await geometry();check(m);info.sizes.push({theme,textSize,density,width,...m});
      if(width===380)await shot('constrained-dark');
    }
    await toggle(true);
    assert.ok(await panel.locator('.heatmap').evaluate(n=>n.scrollWidth>n.clientWidth));
    await toggle(false);await size();await appearance('Classic Light','Standard');
    await advance('2028-02-29');const leap=await geometry();
    check(leap);assert.equal(leap.count,29);assert.equal(leap.last,'2028-02-29');
    await advance('2028-03-01');assert.equal((await geometry()).first,'2028-03-01');
    await advance('2028-03-25');const beforeDST=await dates();
    await advance('2028-03-26');assert.deepEqual(await dates(),beforeDST);
    info.zone=await page.evaluate(()=>Intl.DateTimeFormat().resolvedOptions().timeZone);
    if(out)await fs.writeFile(path.join(out,'measurements.json'),JSON.stringify(info,null,2)+'\n');
    console.log('Rollover, leap day, DST, sizes, both themes and reversible style edits passed');
  }
  if(!process.argv.includes('--reports'))await layoutChecks();
  assert.deepEqual(ui.errors,[]);
} catch(error){
  if(ui)console.error('Renderer errors',ui.errors,'Dialog',await ui.dialog().allTextContents());
  throw error;
} finally {
  if(ui)await ui.stop();
  await fs.rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
