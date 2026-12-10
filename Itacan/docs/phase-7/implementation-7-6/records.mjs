import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {project,research,former,marsh,now} from '../implementation-7-5/fixture.mjs';
import {openLibrary} from '../../../main/library.cjs';
import {extra,empty} from './fixture.mjs';

export async function recordChecks(s,fixture){
  const {settings,action,dialog,field,page,button,panel,close,app,state,dir,result}=s;
  await settings('History');const list=()=>dialog().locator('.history-records');
  const more=action('Show more');await more.click();
  const taskCount=await list().locator('.progress-row').count();assert.ok(taskCount>50);
  const task=list().getByRole('button',{name:'Compare the north and south gauges',exact:true});await task.press('Enter');
  await dialog().getByRole('heading',{name:'Edit task'}).waitFor();await close('Cancel');
  assert.ok(await task.evaluate(n=>n===document.activeElement));
  await action('Plans').click();const occurrence=action('Morning survey');await occurrence.press('Enter');
  await dialog().getByRole('heading',{name:'Planner'}).waitFor();
  const history=(await state()).history.find(h=>h.id===fixture.pastId);
  const card=dialog().locator('[data-plan-key="'+history.occurrenceId+'"]');
  await card.getByText('Morning survey',{exact:true}).first().waitFor();
  assert.ok(await card.getByText(fixture.pledge,{exact:true}).count());await close();assert.ok(await occurrence.evaluate(n=>n===document.activeElement));
  await action('Oaths').click();await list().locator('summary').first().press('Enter');
  await list().getByText(fixture.pledge,{exact:true}).waitFor();await field('Oath year').selectOption('2025');
  await list().locator('summary').press('Enter');await list().getByText('Pledged in Resources/Literature',{exact:true}).waitFor();
  await field('History workspace').selectOption(research);assert.equal(await list().locator('summary').count(),1);
  await field('History workspace').selectOption(former);assert.equal(await list().locator('summary').count(),0);
  await field('History workspace').selectOption(research);await list().locator('summary').press('Enter');
  await action('Open '+research).press('Enter');await page.locator('dialog[open]').waitFor({state:'hidden'});
  await button('Expand Files').waitFor();assert.equal((await state()).lastWorkspace,research);
  await button('Home').click();await settings('History');
  await action('Activity').click();await field('History workspace').selectOption('All workspaces');
  const archived=list().locator('.progress-row').filter({hasText:'Archived workspace'});assert.ok(await archived.count()>0);assert.equal(await archived.locator('button').count(),0);
  await field('History workspace').selectOption(marsh);assert.equal(await archived.count(),0);
  assert.ok(await list().getByRole('button',{name:'Created · Former nesting stations.md'}).count());
  await action('Statistics').press('Enter');await dialog().getByText('Work distribution',{exact:true}).waitFor();
  const metric=name=>dialog().locator('.stat-card').filter({has:page.getByRole('heading',{name,exact:true})});
  const scope=field('Statistics workspace'),opts=await scope.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.equal(new Set(opts).size,opts.length);
  for(const name of [research,former,extra,empty])assert.ok(opts.includes(name));
  const inventory=await page.evaluate(async()=>window.itacan.statisticsNotes((await window.itacan.home()).library.session));
  assert.equal(new Set(inventory.map(r=>r.path)).size,inventory.length);
  assert.equal(inventory.filter(n=>n.owner===extra).length,2);assert.equal(inventory.filter(n=>n.path===fixture.attached).length,1);
  assert.ok(inventory.some(n=>n.owner===former) && inventory.some(n=>n.owner===research));
  const records=await state(),ranges={};
  for(const range of ['7 days','30 days','3 months','1 year','All time']){
    await action(range).click();await scope.selectOption('All workspaces');
    const dates=await metric('Notes').locator('small').last().textContent();
    const [start,end]=dates.split(' — ');
    const points=kind=>records.reports.filter(r=>r.day>=start && r.day<=end && r.owner.startsWith(kind+'/')).reduce((n,r)=>n+(r.score||0),0);
    const comparison='Projects '+points('Projects')+' pts · Resources '+points('Resources')+' pts';
    await metric('Projects vs Resources').getByText(comparison,{exact:true}).waitFor();
    const projects=await metric('Projects').innerText();
    await scope.selectOption(extra);await metric('Notes').getByText(/^2 notes currently/).waitFor();
    assert.equal(await metric('Projects').innerText(),projects);await metric('Projects vs Resources').getByText(comparison,{exact:true}).waitFor();
    await scope.selectOption(empty);await metric('Notes').getByText(/^0 notes currently/).waitFor();
    await metric('Work distribution').getByText('No reports in this selection.').waitFor();
    await scope.selectOption(project);await metric('Oaths').getByText(/1 started · 1 min committed/).waitFor();
    ranges[range]={dates,comparison};
  }
  assert.equal(await dialog().locator('footer').count(),0);await close();assert.ok(await action('Statistics').evaluate(n=>n===document.activeElement));
  await field('History workspace').selectOption('All workspaces');
  await action('Appearance').click();await field('Accent colour').selectOption('Plum');await action('History').click();await action('Activity').click();
  const moved=list().getByRole('button',{name:'Created · Gauge notebook.md',exact:true});
  await moved.press('Enter');await page.locator('dialog[open]').waitFor({state:'hidden'});
  await page.locator('.selected-pane').waitFor();
  const layout=(await state()).lastLayout;assert.equal(layout.panes[layout.active].file,research+'/Water-level archive.md');
  // A real dirty buffer still guards switching after the ordinary Settings draft has gone.
  await button('Edit',page.locator('.selected-pane')).click();
  const editor=page.locator('.selected-pane .cm-content');await editor.fill('Unsaved field measurements');
  await settings('Files & Data');await action('Switch library').click();
  await dialog().getByRole('heading',{name:'Save your changes?'}).waitFor();await close('Cancel');await close();
  assert.ok((await editor.innerText()).includes('Unsaved field measurements'));
  await page.keyboard.press('Control+s');await page.locator('.selected-pane').getByText('Saved',{exact:true}).waitFor();
  await button('Home').click();
  result.checks.history={taskRowsAfterPaging:taskCount,taskFocus:true,planOccurrence:history.occurrenceId,oathYearAndCapturedOwners:true,
    archivedRowsHadNoCommands:true,movedSource:layout.panes[layout.active].file,dirtyDocumentGuard:true};
  result.checks.statistics={ranges,options:opts,notes:inventory.length,additionalFolderNotes:2,attachedPhysicalCount:1,
    twoResourceIdentities:true,emptyScope:true,projectInventoryIndependent:true,scopedOathMinutes:1,returnFocus:true};
}

export async function restrictionChecks(s,fixture){
  const {page,app,action,dialog,field,button,settings,close,dir,temp,state,result}=s;
  // Hold one physical directory read only in this disposable process, across the signing boundary.
  await app.evaluate((_,directory)=>{
    const fs=process.getBuiltinModule('fs/promises'),original=fs.readdir;
    fs.readdir=async function(folder,...args){
      if(String(folder).endsWith(directory)){
        fs.readdir=original;
        await new Promise(resolve=>{globalThis.releaseInventory=resolve;});
      }
      return original.call(this,folder,...args);
    };
  },path.join('Resources','Watershed'));
  await page.evaluate(async()=>{
    const id=(await window.itacan.home()).library.session;
    window.reviewInventory=window.itacan.statisticsNotes(id).then(()=>false,e=>e.message);
  });
  for(let i=0;!await app.evaluate(()=>!!globalThis.releaseInventory);i++){
    assert.ok(i<100,'Pending physical inventory read');await new Promise(r=>setTimeout(r,20));
  }
  await button('The Oath').click();await dialog().locator('[data-entry="'+fixture.entryId+'"]').press('Space');
  await action('Custom').click();await field('Custom minutes').fill('1');await action('Review your Oath').click();await action('Take the Oath').click();
  await page.locator('dialog[open]').waitFor({state:'hidden'});
  await app.evaluate(()=>globalThis.releaseInventory());
  const pendingDenial=await page.evaluate(()=>window.reviewInventory);assert.match(pendingDenial,/Oath/);
  const receipts=[];
  for(const fulfilled of [false,true]){
    if(fulfilled){
      await page.clock.setFixedTime(new Date(now+61000));
      await app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},now+61000);
      await button('The Oath · Fulfilled').waitFor();
    }
    await settings('History');assert.equal(await action('Plans').count(),0);assert.equal(await action('Statistics').count(),0);
    assert.ok(await field('History workspace').isDisabled());assert.equal(await field('History workspace').inputValue(),project);
    await action('Activity').click();const outside=dialog().locator('.progress-row').filter({hasText:'Created · Gauge notebook.md'});assert.equal(await outside.locator('button').count(),0);
    const gates=await page.evaluate(async({attached,research})=>{
      const id=(await window.itacan.home()).library.session;
      const denied=promise=>promise.then(()=>false,e=>e.message);
      return {statistics:await denied(window.itacan.statisticsNotes(id)),external:await denied(window.itacan.openWebLink('https://example.invalid/')),
        attached:await window.itacan.documentPath(id,attached),outside:await denied(window.itacan.documentPath(id,research+'/Water-level archive.md'))};
    },{attached:fixture.attached,research});
    assert.match(gates.statistics,/Oath/);assert.match(gates.external,/Oath/);assert.match(gates.outside,/Oath/);assert.equal(gates.attached,fixture.attached);
    await action('Files & Data').click();await action('Switch library').click();await close(fulfilled?'Continue Oathbound':'Keep Oath');await close();
    const oath=(await state()).oath;assert.equal(!!oath.fulfilledAt,fulfilled);receipts.push({fulfilled,gates,guardKeptOath:true});
  }
  await button('The Oath · Fulfilled').click();await action('End Oath').click();await action('Done').waitFor();await close('Done');
  const other=path.join(temp,'Second library');await fs.mkdir(other);await openLibrary(other,true);
  for(const library of [other,dir]){
    await app.evaluate(({dialog},p)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[p]});},library);
    await settings('Files & Data');await action('Switch library').click();await page.locator('dialog[open]').waitFor({state:'hidden'});
    const name=await page.evaluate(async()=>(await window.itacan.home()).library.name);assert.equal(name,path.basename(library));
    if(library===other){assert.equal(await page.locator('html').getAttribute('data-theme'),'Classic Light');await settings('History');await action('Statistics').click();await dialog().getByText('No Projects in this library.').waitFor();await close();await close();}
  }
  result.checks.restrictions=receipts;result.checks.pendingInventoryDenial=pendingDenial;
  result.checks.switching={destination:'Second library',returned:'Field library',emptyLibrary:true};
}
