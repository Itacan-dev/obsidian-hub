import assert from 'node:assert/strict';
import {moveItem} from '../../../main/files.cjs';
import {projectReports,rollingStart} from '../../../renderer/progress/report-projection.js';

const today='2026-12-05',forest='Projects/Forest survey',coast='Projects/Coastal survey',research='Resources/Research';
const local=(day,delta)=>{const date=new Date(day+'T12:00:00');date.setDate(date.getDate()+delta);return date.toLocaleDateString('sv-SE');};
const entry=(owner,score,summary)=>({owner,score,summary,expected:null});
const reused='Projects/Wetland acoustics',archiveDate='2026-01-03';

export async function seedProgress(store){
  const save=(day,...entries)=>store.command('progress','save',{day,entries});
  await save('2024-02-29',entry(forest,3,'Leap-day canopy inventory'));
  await save('2025-12-31',entry(coast,2,'End-of-year shore measurements'));
  const {projectCategoriesByPath}=await store.transaction();
  await save(archiveDate,entry(reused,3,'Earlier wetland microphone survey'));
  await moveItem(store,reused,null,null,true);
  await store.command('category','create-project',{name:'Wetland acoustics',categoryId:projectCategoriesByPath[reused]});
  await save(archiveDate,entry(reused,2,'Replacement wetland microphone survey'));
  const notes=['Compared canopy photographs','Recorded transect measurements','Reviewed the sampling notes','Checked the species register'];
  for(let offset=338,index=0;offset>0;offset-=7,index++){
    const day=local(today,-offset);
    await save(day,entry(forest,1+index%4,notes[index%4]));
  }
  for(const [offset,owner,score,text] of [
    [1,coast,3,'Mapped the gravel shore'],[4,research,2,'Annotated the field guide'],[8,coast,1,'Labeled the sample bags'],
    [10,research,4,'Completed the seasonal bibliography'],[16,coast,3,'Reviewed transect coverage'],[22,research,1,'Filed reference photographs']
  ])await save(local(today,-offset),entry(owner,score,text));
  await save(today,entry(forest,0,''),entry(research,null,'Weather prevented fieldwork. Rescheduled the survey.'));
}

export async function progressChecks({page,btn,dlg,theme,results,paints,command,shot,disk,resetClock}){
  const root=page.locator('.home .progress-panel');
  const body=root.locator(':scope > .progress-body');
  const cells=body.locator('.heat-day');
  const cell=day=>body.locator('.heat-day[data-day="'+day+'"]');
  const list=body.locator('.progress-reports');
  const summary=body.locator('.progress-summary');
  const reportBtn=name=>dlg().getByRole('button',{name,exact:true});
  const viewport=page.viewportSize();
  const saved=(await disk()).reports;
  const newest=projectReports(saved).reports;
  const windowReports=newest.filter(r=>r.day>=rollingStart(today) && r.day<=today);
  const count=windowReports.length;
  const record=results.progress={countPolicy:'Each eligible saved workspace/day record',rolling:{records:count,
    populatedDates:new Set(windowReports.map(r=>r.day)).size,range:[rollingStart(today),today]},themes:{}};
  async function checkSummary(n){
    await summary.getByText(n+' report'+(n===1?'':'s')+' in the last 30 days',{exact:true}).waitFor();
  }
  async function checkDate(){
    return cells.evaluateAll(nodes=>nodes.map(node=>{
      const {x,y,width,height}=node.getBoundingClientRect();
      return {day:node.dataset.day,level:Number(node.dataset.level),x,y,width,height};
    }));
  }
  const zero=cell(today),empty=cell(local(today,-3));
  await checkSummary(count);assert.equal(await cells.count(),30);
  const positions=await checkDate();assert.deepEqual(positions.map(r=>r.day),Array.from({length:30},(_,i)=>local(today,i-29)));
  assert.ok(positions.every(r=>Math.abs(r.width-r.height)<.02 && Math.abs(r.width-positions[0].width)<.02));
  assert.equal(positions[4].x,positions[0].x);assert.equal(positions[5].y,positions[0].y);
  assert.ok(positions[5].x>positions[0].x && positions[29].x===positions[28].x && positions[29].y>positions[28].y);
  assert.equal(await zero.getAttribute('aria-current'),'date');assert.equal(await zero.getAttribute('data-level'),'0');
  assert.equal(await zero.getAttribute('aria-disabled'),'false');assert.equal(await empty.getAttribute('aria-disabled'),'true');
  await empty.press('Enter');assert.equal(await page.locator('dialog[open]').count(),0);
  await zero.focus();await zero.press('ArrowLeft');assert.equal(await page.evaluate(()=>document.activeElement.dataset.day),local(today,-5));
  await zero.press('Enter');await dlg().getByRole('heading',{name:forest,exact:true}).waitFor();
  assert.deepEqual((await dlg().locator('.report-card h3').allTextContents()).sort(),[forest,research].sort());
  await reportBtn('Close').click();assert.ok(await zero.evaluate(n=>n===document.activeElement));
  record.multiWorkspaceDay={day:today,owners:[forest,research],count:2,level:0};

  // Both schemes, desk-independent scope, empty-year behavior and actual size owners.
  for(const scheme of ['Classic Light','Classic Dark']){
    const key=scheme==='Classic Light'?'light':'dark';
    await theme(scheme);await page.mouse.move(0,0);await paints();
    await shot('progress-compact-'+key,root);
    const metrics=()=>zero.evaluate(n=>{
      const panel=n.closest('.progress-panel'),r=n.getBoundingClientRect();
      const css=getComputedStyle(n),summary=panel.querySelector('.progress-summary');
      return {square:r.width,gap:parseFloat(getComputedStyle(n.parentElement).columnGap),radius:css.borderRadius,
        fill:css.backgroundColor,todayEdge:css.boxShadow,accent:css.getPropertyValue('--accent-indicator').trim(),
        tracks:getComputedStyle(panel.closest('.dashboard-panels')).gridTemplateRows,panelHeight:panel.offsetHeight,
        summaryY:summary.offsetTop};
    });
    const before=await metrics();
    await root.evaluate(n=>{n.style.setProperty('--progress-square-max','31px');n.style.setProperty('--progress-square-gap','3px');
      n.style.setProperty('--progress-square-radius','9px');n.style.setProperty('--progress-today-stroke','4px');});
    const adjusted=await metrics();
    assert.equal(adjusted.square,31);assert.equal(adjusted.radius,'9px');assert.equal(adjusted.gap,3);
    assert.equal(adjusted.panelHeight,before.panelHeight);assert.equal(adjusted.tracks,before.tracks);
    assert.equal(adjusted.fill,before.fill);assert.notEqual(adjusted.todayEdge,before.todayEdge);
    await root.evaluate(n=>['--progress-square-max','--progress-square-gap','--progress-square-radius','--progress-today-stroke'].forEach(p=>n.style.removeProperty(p)));
    assert.deepEqual(await metrics(),before);
    await command('Expand Progress');assert.equal(await cells.count(),365);
    assert.equal(await zero.getAttribute('data-level'),'0');assert.ok(await cell('2026-12-06').isDisabled());
    const dates=await list.locator('.progress-row').evaluateAll(ns=>ns.map(n=>n.dataset.day));
    assert.ok(dates.length>=15 && dates.every((d,i)=>d.startsWith('2026-') && (!i || d<=dates[i-1])));
    await shot('progress-expanded-'+key,root);
    const position=await list.evaluate(n=>{n.scrollTop=180;return n.scrollTop;});assert.ok(position>0);
    const annual=body.locator('.heatmap'),y=(await annual.boundingBox()).y;
    await zero.press('Enter');await reportBtn('Close').click();
    assert.equal(await list.evaluate(n=>n.scrollTop),position);assert.equal((await annual.boundingBox()).y,y);
    assert.equal(await list.locator('.progress-row').count(),dates.length);assert.ok(await zero.evaluate(n=>n===document.activeElement));
    if(key==='light'){
      const annualCount=newest.filter(r=>r.day.startsWith('2026-')).length;
      assert.equal(dates.length,50);assert.ok(annualCount>50 && annualCount<=100);
      await list.getByRole('button',{name:'Show more',exact:true}).press('Enter');
      assert.equal(await list.locator('.progress-row').count(),annualCount);
      assert.equal(await list.getByRole('button',{name:'Show more',exact:true}).count(),0);
      assert.ok(await list.locator('.progress-row button').nth(50).evaluate(n=>n===document.activeElement));
      const archived=list.getByRole('button',{name:'Earlier wetland microphone survey',exact:true});
      await archived.click();await dlg().getByRole('heading',{name:reused+' (removed)',exact:true}).waitFor();
      assert.deepEqual(await dlg().locator('.report-card h3').allTextContents(),[reused+' (removed)']);
      assert.equal(await reportBtn('Edit progress').count(),0);assert.equal(await reportBtn('Save progress').count(),0);
      await reportBtn('Close').click();
      assert.ok(await archived.evaluate(n=>n===document.activeElement));
      const replacement=list.getByRole('button',{name:'Replacement wetland microphone survey',exact:true});
      await replacement.click();
      assert.equal(await dlg().getByLabel('Reflection for '+reused,{exact:true}).inputValue(),'Replacement wetland microphone survey');
      await reportBtn('Cancel').click();
      record.pagination={firstPage:dates.length,all:annualCount,focusedIndex:50};
      record.archivedOwner={day:archiveDate,owner:reused,archivedReadOnly:true,reusedPathEditable:true};
    }
    await list.evaluate(n=>n.scrollTop=0);
    await root.getByRole('button',{name:'Previous year',exact:true}).click();
    await list.getByRole('button',{name:'End-of-year shore measurements'}).waitFor();
    assert.equal(await list.locator('.progress-row').count(),1);
    await root.getByRole('button',{name:'Previous year',exact:true}).click();
    assert.equal(await cells.count(),366);await cell('2024-02-29').press('Enter');
    await dlg().getByText('Leap-day canopy inventory',{exact:true}).waitFor();await reportBtn('Close').click();
    assert.equal(await cell('2024-02-29').getAttribute('tabindex'),'0','Leap-day focus retained when its report closes');
    await command('Collapse Progress');await command('Expand Progress');
    assert.equal(await cells.count(),366);assert.equal(await cell('2024-02-29').getAttribute('tabindex'),'0');
    await root.getByRole('button',{name:'Previous year',exact:true}).click();
    await list.getByText('No progress reports in 2023.',{exact:true}).waitFor();await shot('progress-empty-year-'+key,root);
    for(let i=0;i<3;i++)await root.getByRole('button',{name:'Next year',exact:true}).click();
    await command('Collapse Progress');record.themes[key]={before,adjusted,annualListEntries:dates.length,listScrollAfterDayClick:position};
  }

  // Verify a real creation, draft protection during a date change, correction,
  // and explicit clearing of the saved record through its own editor.
  await theme('Classic Light');
  await btn('Create progress report').click();
  const reflection='Reflection for '+research;
  const researchRow=dlg().locator('.report-card').filter({has:page.getByLabel(reflection)});
  if(!(await researchRow.evaluate(n=>n.open)))await researchRow.locator('summary').first().click();
  await dlg().getByLabel(reflection).fill('Unsaved field note');
  const backfill=local(today,-3);
  const chooseDate=async(day)=>{
    await reportBtn('Choose report date').click();await dlg().getByLabel('Report date',{exact:true}).fill(day);await reportBtn('Use date').click();
  };
  await chooseDate(backfill);await reportBtn('Cancel').click();assert.equal(await dlg().getByLabel(reflection).inputValue(),'Unsaved field note');
  await chooseDate(backfill);await reportBtn('Discard edits').click();
  await reportBtn('Add workspace').click();await reportBtn('Research').click();
  await dlg().getByLabel(reflection).fill('Recovered coastal observations');await reportBtn('Save progress').click();
  await checkSummary(count+1);assert.equal(await cell(backfill).getAttribute('data-level'),'0');
  await command('Expand Progress');
  const findEntry=text=>list.getByRole('button',{name:text,exact:true});
  await findEntry('Recovered coastal observations').click();
  await dlg().getByLabel(reflection).fill('Corrected coastal observations');await reportBtn('Save progress').click();
  await page.locator('dialog[open]').waitFor({state:'hidden'});
  await findEntry('Corrected coastal observations').waitFor();
  assert.ok(await findEntry('Corrected coastal observations').evaluate(n=>n===document.activeElement));
  await findEntry('Corrected coastal observations').press('Enter');await dlg().getByLabel(reflection).fill('');
  await reportBtn('Save progress').click();
  await command('Collapse Progress');await checkSummary(count);
  record.backfill={day:backfill,checked:['draft retained on cancel','reflection-only creation','list edit and focus return','clearing record']};

  for(const [kind,path] of [['Project',forest],['Resource',research]]){
    await page.locator('.home .collection-card[data-path="'+path+'"]').click();
    const grid=page.locator('.workspace .progress-panel'),day=grid.locator('.heat-day[data-day="'+today+'"]');
    await day.press('Enter');await dlg().getByRole('heading',{name:path,exact:true}).waitFor();
    assert.deepEqual(await dlg().locator('.report-card h3').allTextContents(),[path]);
    await reportBtn('Close').click();await btn('Home').click();await checkSummary(count);
    (record.scoped ||= {})[kind]={owner:path,countOnMultiWorkspaceDay:1};
  }
  // Foreground checks use the app's normal local-day/wake refresh path.
  async function dateChange(day){
    await page.clock.setSystemTime(new Date(day+'T10:00:00'));
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await page.waitForFunction(expected=>document.querySelector('.home .progress-panel .heat-day[aria-current="date"]')?.dataset.day===expected,day);
  }
  await dateChange('2024-03-01');let rolling=await checkDate();
  assert.equal(rolling[0].day,'2024-02-01');assert.equal(rolling[28].day,'2024-02-29');await checkSummary(1);
  await dateChange('2027-01-01');rolling=await checkDate();assert.equal(rolling[0].day,'2026-12-03');
  const before=rolling.map(r=>r.day);
  await dateChange('2027-01-02');assert.deepEqual((await checkDate()).slice(0,29).map(r=>r.day),before.slice(1));
  await dateChange('2027-02-08');await checkSummary(0);
  for(const scheme of ['Classic Light','Classic Dark']){
    await theme(scheme);await shot('progress-empty-compact-'+(scheme==='Classic Light'?'light':'dark'),root);
  }
  record.calendarBoundaries={leapDate:'2024-02-29',nextDayShift:1,newYearStart:'2026-12-03',emptyDates:30};
  await resetClock();await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await checkSummary(count);
  await page.setViewportSize({width:540,height:820});
  await theme('Classic Dark','Compact','Extra large');await command('Expand Progress');
  const annual=body.locator('.heatmap');
  const header=await root.locator('.panel-header-row').evaluate(n=>{
    const strip=n.querySelector('.panel-switcher'),center=n.querySelector('.progress-years');
    return {stacked:n.classList.contains('stacked'),stripWidth:strip.clientWidth,stripContent:strip.scrollWidth,
      secondRow:center.getBoundingClientRect().top>=strip.getBoundingClientRect().bottom-.5};
  });
  assert.ok(header.stacked && header.secondRow && header.stripWidth>=header.stripContent-1);
  const sizes=await annual.evaluate(n=>({client:n.clientWidth,scroll:n.scrollWidth,side:n.querySelector('.heat-day').getBoundingClientRect().width}));
  assert.ok(sizes.side>=9 && sizes.client<600 && sizes.scroll>sizes.client && await list.evaluate(n=>n.clientHeight>0));
  const offsets={annualLeft:await annual.evaluate(n=>{n.scrollLeft=80;return n.scrollLeft;}),listTop:await list.evaluate(n=>{n.scrollTop=180;return n.scrollTop;})};
  assert.ok(offsets.annualLeft>0 && offsets.listTop>0);
  await command('Collapse Progress');await command('Expand Progress');
  assert.deepEqual({annualLeft:await annual.evaluate(n=>n.scrollLeft),listTop:await list.evaluate(n=>n.scrollTop)},offsets);
  // At this width the expanded surface is taller than the viewport. Capture what a
  // person can see, with the working header below the shell's sticky navigation.
  await root.evaluate(n=>{
    const view=n.closest('#view'),bar=n.closest('.home').querySelector(':scope > .app-bar');
    view.scrollTop+=n.getBoundingClientRect().top-view.getBoundingClientRect().top-(bar?.offsetHeight || 0)-4;
  });
  await page.mouse.move(0,0);await paints();
  assert.ok(await root.locator('.progress-years strong').evaluate(n=>{
    const b=n.getBoundingClientRect();
    return n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
  }));
  await shot('progress-constrained-dark');record.constrained={...sizes,...offsets,header};
  await command('Collapse Progress');await page.setViewportSize(viewport);await theme('Classic Light');
  console.log('Verified recorded report projection, date grids, scoped access, settings-independent geometry, annual browsing and editable backfill.');
}
