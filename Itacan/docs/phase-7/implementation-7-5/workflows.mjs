import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {now,project,research,knowledge,marsh,former,today,historical,backfill,archiveDay,busyDay} from './fixture.mjs';

export async function workflowChecks({page,app,fixture,results,stored,btn,db,dlg,panel,cell,card,score,note,close,date,expand,disclosure,workspace,home,focused,frames,directory,askClose}) {
  const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
  const reports=async(day,owner)=>(await stored()).reports.filter(r=>r.day===day && (!owner || r.owner===owner));
  const summary=async count=>{await panel().getByText(count+' report'+(count===1?'':'s')+' in the last 30 days',{exact:true}).waitFor();};
  const dayChooser=async day=>{
    await btn('Create progress report').click();await date(day);await dlg().locator('header time[datetime="'+day+'"]').waitFor();
  };
  const ids=async()=>{
    const cards=dlg().locator('.report-card');await cards.first().waitFor();
    return cards.evaluateAll(nodes=>nodes.map(c=>c.dataset.owner));
  };
  const settled=()=>page.waitForFunction(()=>!document.querySelector('[data-panel-moving]'));
  const annual=async()=>{await btn('Expand Progress').click();await btn('Collapse Progress').waitFor();await settled();};
  const compact=async()=>{await btn('Collapse Progress').click();await btn('Expand Progress').waitFor();await settled();};
  const disk=(fn,args)=>page.evaluate(fn,args);
  const base=(await stored()).reports.length;await summary(base);
  console.log('Checking saves, heatmaps and historical snapshots');
  await btn('Log progress').click();
  assert.ok(await focused(dlg().locator('[autofocus]')));await expand(project);await score(project,2).press('Space');
  await note(project).fill('Read and compared the two gauge records.');await expand(research);
  await note(research).fill('Followed up the winter references.');
  assert.equal((await reports(today)).length,0);
  await close('Save progress');await summary(base+2);assert.equal(await cell(today).getAttribute('data-level'),'2');
  const initialToday=(await reports(today,project))[0];
  const file=await disk(async owner=>{const s=(await window.itacan.home()).library.session;return window.itacan.create(s,owner,'Afternoon station log','note','Later measurement');},project);
  await btn('Log progress').click();await expand(project);await disclosure(project);
  await card(project).getByText('Created · Afternoon station log.md',{exact:true}).waitFor();
  await score(project,4).click();await close('Save progress');
  const later=(await reports(today,project))[0];assert.ok(later.evidence.some(e=>e.path===file));
  assert.equal(later.evidence.length,initialToday.evidence.length+1);assert.equal(later.created,initialToday.created);
  await summary(base+2);assert.equal(await cell(today).getAttribute('data-level'),'4');
  results.checks.today={created:2,countBefore:base,countAfter:base+2,intensities:[2,4],before:initialToday.evidence.length,after:later.evidence.length};

  for(const owner of [project,research]){
    await workspace(owner);const count=(await stored()).reports.filter(r=>r.owner===owner && !r.removed).length;await summary(count);
    await btn('Create progress report').click();assert.equal((await ids())[0],owner);await close('Cancel');
    await cell(today).press('Enter');assert.deepEqual(await ids(),[owner]);await db('Edit progress').click();assert.deepEqual(await ids(),[owner]);
    await close('Cancel');assert.ok(await focused(cell(today)));await home();
  }
  await cell(today).press('Enter');assert.deepEqual(new Set(await ids()),new Set([project,research]));await close('Close');

  const before=(await reports(historical,project))[0];
  assert.deepEqual(before.evidence,fixture.snapshot);
  let state=await stored();assert.equal(state.tasks.find(t=>t.id===fixture.reopenedId).done,false);
  assert.ok(state.activity.some(e=>e.recordedPath===fixture.original && e.path===research+'/Water-level archive.md'));
  await cell(historical).press('Enter');await disclosure(project);
  await card(project).getByText('Measure the upstream water level',{exact:true}).waitFor();
  await db('Edit progress').click();await expand(project);await score(project,3).click();
  await note(project).fill('Reviewed the original river observations.');await close('Save progress');
  const edited=(await reports(historical,project))[0];
  assert.deepEqual(edited.evidence,before.evidence);assert.equal(edited.created,before.created);
  assert.equal(edited.score,3);assert.equal(edited.summary,'Reviewed the original river observations.');
  const savedEmpty=(await reports(historical,knowledge))[0];
  await dayChooser(historical);await expand(knowledge);await note(knowledge).fill('Reviewed the existing reference list.');await close('Save progress');
  assert.deepEqual((await reports(historical,knowledge))[0].evidence,savedEmpty.evidence);
  // Follow the current route of the recorded file while keeping the captured title visible.
  await cell(historical).press('Enter');await disclosure(project);
  await btn('Created · Gauge notebook.md',card(project)).press('Enter');
  await page.locator('.selected-pane .prose').waitFor();assert.equal((await stored()).lastLayout.panes[(await stored()).lastLayout.active].file,research+'/Water-level archive.md');await home();
  results.checks.history={before:before.evidence,after:edited.evidence,originalDigest:digest(before.evidence),editedDigest:digest(edited.evidence),
    reopenedTask:true,movedSource:research+'/Water-level archive.md',legacyEmptyRetained:true};
  const archived=(await reports(archiveDay,marsh)).find(r=>r.removed);
  await annual();const archivedButton=btn(archived.summary,panel());await archivedButton.press('Enter');await disclosure(marsh);
  assert.equal(await card(marsh).locator('button').count(),0);assert.equal(await db('Edit progress').count(),0);
  assert.deepEqual(await card(marsh).locator('a[href]').evaluateAll(links=>links.map(a=>a.href)),['https://example.invalid/wetlands']);
  await card(marsh).getByText('Field studies · Archived workspace',{exact:true}).waitFor();
  await close('Close');await btn('Opened a new survey at the marsh.',panel()).press('Enter');
  assert.equal((await ids()).length,1);await card(marsh).getByText('Conservation',{exact:true}).waitFor();
  await note(marsh).fill('The replacement marsh survey.');await close('Save progress');
  assert.deepEqual((await reports(archiveDay,marsh)).find(r=>r.removed),archived);
  await btn('The replacement marsh survey.',panel()).waitFor();await compact();
  await cell(busyDay).press('Enter');assert.ok((await ids()).includes(former) && (await ids()).includes(research));
  assert.equal(await card(former).locator('.report-identity strong,.report-identity h3').textContent(),'Literature');await close('Close');
  results.checks.archive={occurrences:(await reports(archiveDay,marsh)).length,archivedSnapshot:digest(archived.evidence),archivedReadOnly:true,replacementEdited:true,coexistingResources:[former,research]};

  console.log('Checking backfill, failure and conflict retry');
  await dayChooser(backfill);assert.deepEqual(await ids(),[research]);await disclosure(research);
  await card(research).getByText('Check the chart scale',{exact:true}).waitFor();
  await note(research).fill('Rechecked the original estuary chart.');await date('2026-01-02');
  await db('Cancel').click();assert.equal(await note(research).inputValue(),'Rechecked the original estuary chart.');
  await date('2026-01-02');await db('Discard edits').click();await dlg().getByText('No recorded work or saved progress reports for this date.').waitFor();
  assert.ok(await db('Save progress').isDisabled());await close('Cancel');assert.equal((await reports(backfill)).length,0);
  await dayChooser(backfill);await score(research,0).press('Space');assert.ok(await note(research).isDisabled());await close('Save progress');
  await summary(base+3);assert.equal(await cell(backfill).getAttribute('data-level'),'0');assert.equal(await cell(backfill).getAttribute('aria-disabled'),'false');
  let saved=(await reports(backfill,research))[0];assert.ok(saved.evidence.some(e=>e.path===fixture.backFile));assert.ok(saved.evidence.some(e=>e.taskId===fixture.backTask));
  await workspace(research);await summary((await stored()).reports.filter(r=>r.owner===research && !r.removed).length);
  assert.equal(await cell(backfill).getAttribute('data-level'),'0');
  await annual();assert.equal(await panel().locator('.progress-row[data-day="'+backfill+'"]').count(),1);
  await cell(backfill).press('Enter');assert.deepEqual(await ids(),[research]);await close('Close');await compact();await home();
  await annual();const entry=panel().locator('.progress-row[data-day="'+backfill+'"] button');
  await entry.press('Enter');await score(research,0).press('Space');assert.ok(await note(research).isEnabled());
  await note(research).fill('Reflection without a rating.');
  await disk(async({day,owner,expected})=>{const s=(await window.itacan.home()).library.session;
    return window.itacan.progress(s,'save',{day,entries:[{owner,expected,score:1,summary:'Another saved revision.'}]});
  },{day:backfill,owner:research,expected:saved.updated});
  await db('Save progress').click();await db('Keep my draft').press('Enter');
  await dlg().getByRole('alert').getByText('Review your entries before saving.').waitFor();assert.equal(await note(research).inputValue(),'Reflection without a rating.');
  await close('Save progress');await btn('Reflection without a rating.',panel()).waitFor();
  const resolved=(await reports(backfill,research))[0];assert.equal(resolved.score,null);assert.deepEqual(resolved.evidence,saved.evidence);
  assert.ok(await focused(entry));
  await entry.press('Enter');await note(research).fill('Saved after the library returned.');
  const workFile=path.join(directory,'itacan-work.json'),held=path.join(directory,'review-held-work.json');
  await fs.rename(workFile,held);
  try {
    await db('Save progress').click();await dlg().locator('.form-error:not(:empty)').waitFor();
    assert.equal(await note(research).inputValue(),'Saved after the library returned.');
    results.checks.writeFailure=await dlg().locator('.form-error').textContent();
  } finally {await fs.rename(held,workFile);}
  await close('Save progress');assert.equal((await reports(backfill,research))[0].summary,'Saved after the library returned.');
  await entry.press('Enter');await note(research).fill('');await close('Save progress');
  assert.equal(await entry.count(),0);assert.equal((await reports(backfill)).length,0);
  assert.equal(await cell(backfill).getAttribute('aria-disabled'),'true');await compact();await summary(base+2);
  await workspace(research);assert.equal(await cell(backfill).getAttribute('aria-disabled'),'true');
  await annual();assert.equal(await panel().locator('.progress-row[data-day="'+backfill+'"]').count(),0);await compact();await home();
  results.checks.backfill={recordedPath:fixture.backFile,countWithZero:base+3,countAfterClear:base+2,explicitZero:true,unrated:true,discard:true,conflictRetry:true,failedWriteRetry:true,removedFromAnnual:true};

  console.log('Checking active and continuing Oath scope');
  await btn('The Oath').click();await dlg().locator('[data-entry="'+fixture.entryId+'"]').press('Space');
  await db('Custom').click();await dlg().getByLabel('Custom minutes').fill('1');await db('Review your Oath').click();await db('Take the Oath').click();
  await page.locator('dialog[open]').waitFor({state:'hidden'});
  const permissions=[];
  for(const fulfilled of [false,true]){
    if(fulfilled){await page.clock.setFixedTime(new Date(now+61000));await app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},now+61000);await btn('The Oath · Fulfilled').waitFor();}
    await btn('Log progress').click();assert.deepEqual(await ids(),[project]);await close('Cancel');
    await cell(historical).press('Enter');assert.deepEqual(await ids(),[project]);await disclosure(project);
    assert.equal(await btn('Created · Gauge notebook.md',card(project)).count(),0);
    await card(project).getByText('Created · Gauge notebook.md',{exact:true}).waitFor();
    await db('Edit progress').click();await expand(project);
    await note(project).fill(fulfilled?'Reviewed while continuing Oathbound.':'Reviewed during the Oath.');await close('Save progress');
    assert.deepEqual((await reports(historical,project))[0].evidence,before.evidence);
    const denied=await disk(async({owner,day})=>{const s=(await window.itacan.home()).library.session;
      return window.itacan.progress(s,'save',{day,entries:[{owner,score:1,summary:'Outside scope',expected:null}]}).then(()=>null,e=>e.message);
    },{owner:research,day:today});
    assert.match(denied,/Oath/);
    const oath=(await stored()).oath;assert.equal(!!oath.fulfilledAt,fulfilled);permissions.push({fulfilled,visible:[project],inScopeEdit:true,denied});
  }
  await btn('The Oath · Fulfilled').click();await db('End Oath').click();await db('End Oath').waitFor({state:'detached'});
  await close('Done');results.checks.oath=permissions;
  // A fresh visit can offer a report even after its workspace's previous save. Plan membership itself contributes no evidence.
  await workspace(project);await home();const recordsBefore=(await stored()).reports,eventsBefore=(await stored()).activity;
  await btn('Finish plan').click();await db('Finish plan').click();await db('Save progress').waitFor();await close('Cancel');
  state=await stored();assert.deepEqual(state.reports,recordsBefore);assert.deepEqual(state.activity,eventsBefore);assert.equal(state.plan,null);
  await askClose();await db('Close without reporting').waitFor();await close('Keep working');await frames();
  results.checks.finishPlan={offeredAfterFinish:true,additionalActivities:0,additionalReports:0,closeCanKeepWorking:true};
  // A Plan alone supplies neither a report offer nor a workspace row in a fresh library.
  const quietDir=path.join(path.dirname(directory),'Quiet library');await fs.mkdir(quietDir);
  const quiet=new LibraryWork(await openLibrary(quietDir,true),false,{now:()=>now});
  const plan=()=>({newId:randomUUID(),operationId:randomUUID(),note:'Review the weekly schedule',items:[{kind:'workspace',ref:knowledge}]});
  await quiet.command('plan','start',plan());
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},quietDir);
  await btn('Settings').click();await db('Files & Data').click();await db('Switch library').click();await page.locator('dialog[open]').waitFor({state:'hidden'});
  await btn('Finish plan').click();await db('Finish plan').click();await btn('Hide').waitFor();
  assert.equal(await page.locator('dialog[open]').count(),0);
  await disk(async data=>window.itacan.plan((await window.itacan.home()).library.session,'start',data),plan());
  await workspace(knowledge);await home();await btn('Planner').click();
  await db('Finish Plan').click();await db('Finish Plan').click();await db('Save progress').waitFor();
  assert.equal(await dlg().locator('.report-card').count(),0);assert.ok(await db('Save progress').isDisabled());
  await db('Cancel').click();await db('Close dialog').click();await askClose();
  assert.equal(await dlg().locator('.report-card').count(),0);
  const quietState=await quiet.transaction();assert.equal(quietState.activity?.length || 0,0);assert.equal(quietState.reports?.length || 0,0);
  await Promise.all([app.waitForEvent('close'),db('Close without reporting').evaluate(b=>requestAnimationFrame(()=>b.click()))]);
  Object.assign(results.checks.finishPlan,{planAloneOffered:false,visitOnlyPlannerOffer:'empty',closeWithoutReporting:true});
}
