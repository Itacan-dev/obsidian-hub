import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {project,resource,attached,second,deep,planned,taskFile,paper,other,attachedTask,now,target} from './fixture.mjs';

async function changePlan(h,action,data={}){
  const active=(await h.state()).plan;
  return h.operation('plan',action,{...active && target(active),operationId:randomUUID(),...data});
}
async function remove(h,ref){
  const plan=(await h.state()).plan;
  return changePlan(h,'remove',{id:plan.entries.find(e=>e.ref===ref).id});
}
async function rename(h,from,to){
  const row=h.row(from);await row.click();await row.press('F2');
  const input=h.page.getByLabel('Item name',{exact:true});assert.equal(await input.inputValue(),from.split('/').at(-1));
  await input.fill(to.split('/').at(-1));await input.press('Enter');await h.row(to).waitFor();await h.settled();
}
function appointment(minutes){
  const time=new Date(now+minutes*60000);
  return {assignedAt:time.toISOString(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,
    day:time.toLocaleDateString('sv-SE'),localTime:time.toTimeString().slice(0,5)};
}
async function schedule(h,minutes,note,items){
  const data={...appointment(minutes),newId:randomUUID(),operationId:randomUUID(),note,items};
  await h.operation('plan','schedule',data);return data.newId;
}

export async function changes(h){
  const {page,browser,row,tree,level,heading,menu,result}=h;
  await h.workspace(project);await h.visit(project,deep);
  await level(row(planned),'direct');await level(row(taskFile),'indirect');
  const field=tree(project+'/Fieldwork'),order=()=>browser.locator('[data-root]').evaluateAll(ns=>ns.map(n=>n.dataset.root));
  const priorOrder=await order();
  await field.press('Alt+ArrowDown');
  await page.waitForFunction(([before,p])=>[...document.querySelectorAll('.folder-browser [data-root]')].findIndex(n=>n.dataset.root===p)===before+1,
    [priorOrder.indexOf(project+'/Fieldwork'),project+'/Fieldwork']);
  await level(field,'indirect');assert.ok(await field.evaluate(n=>n===document.activeElement));
  await field.press('Alt+ArrowUp');await h.settled();
  assert.deepEqual(await order(),priorOrder);
  await row(planned).click();await row(planned).press('Shift+F10');await page.keyboard.press('Escape');
  await row(planned).evaluate(n=>{window.f3Row=n;window.f3Tree=n.closest('.folder-browser').querySelector('[data-tree-path]');});
  await remove(h,planned);await level(row(planned),'indirect');
  await h.operation('task','complete',{id:h.taskIds[1],done:true});await level(row(planned),null);
  assert.ok((await h.state()).plan.entries.some(e=>e.ref===h.taskIds[1]));
  await h.operation('task','complete',{id:h.taskIds[1],done:false});await level(row(planned),'indirect');
  assert.ok(await row(planned).evaluate(n=>window.f3Row===n && n===document.activeElement && window.f3Tree.isConnected));
  await row(planned).press('Shift+F10');await menu('Add selected files to plan').press('Enter');await level(row(planned),'direct');
  await remove(h,h.taskIds[0]);await level(row(taskFile),null);
  await changePlan(h,'add',{kind:'task',ref:h.taskIds[0]});await level(row(taskFile),'indirect');
  await remove(h,project);await level(heading(project),'indirect');
  await changePlan(h,'add',{kind:'workspace',ref:project});await level(heading(project),'direct');
  const renamed=project+'/'+deep+'/Renamed record.md';
  await rename(h,planned,renamed);await level(row(renamed),'direct');
  assert.ok((await h.state()).tasks.find(t=>t.id===h.taskIds[1]).location===renamed);
  await row(renamed).press('Control+x');await tree(project+'/Empty').press('Enter');
  await browser.locator('.file-list .empty').waitFor();await browser.locator('.file-list').press('Control+v');
  const moved=project+'/Empty/Renamed record.md';await level(row(moved),'direct');
  await level(tree(project+'/Empty'),'indirect');
  await row(moved).click();await row(moved).press('Delete');await h.run.action('Delete').click();
  await row(moved).waitFor({state:'detached'});await level(tree(project+'/Empty'),null);
  const afterDelete=await h.state();assert.ok(afterDelete.plan.entries.some(e=>e.kind==='note' && e.missing));
  await h.doorway(attached);await level(row(attachedTask),'indirect');await level(tree(second),null);
  await h.open(paper,project);
  const railPaper=h.rail(paper),railProtocol=h.rail(attachedTask);
  if(await h.rail(attached).getAttribute('aria-expanded')!=='true')await h.rail(attached).press('ArrowRight');
  await level(railPaper,'direct');await railPaper.focus();
  const railTop=await railPaper.evaluate(n=>{window.f3DeskRow=n;return n.closest('.tree-rows').scrollTop;});
  await h.operation('task','complete',{id:h.taskIds[2],done:true});await level(railProtocol,null);
  await h.operation('task','complete',{id:h.taskIds[2],done:false});await level(railProtocol,'indirect');
  await remove(h,paper);await level(railPaper,null);
  assert.equal(await railPaper.evaluate(n=>n===window.f3DeskRow && n===document.activeElement && n.closest('.tree-rows').scrollTop),railTop);
  await railPaper.press('Shift+F10');await menu('Add to Plan').press('Enter');await level(railPaper,'direct');
  await h.back(paper);
  await tree(attached).press('Shift+F10');await menu('Detach from Project').press('Enter');
  await tree(attached).waitFor({state:'detached'});await level(tree(second),null);
  await h.workspace(resource);await row(attached).press('Enter');await level(row(paper),'direct');await level(row(attachedTask),null);
  await changePlan(h,'finish');await level(row(paper),null);await level(heading(resource),null);
  const finished=await h.state();assert.ok(finished.history.length && !finished.plan);
  const scheduled=await schedule(h,2,'Next observation',[{kind:'note',ref:paper}]);
  await level(row(paper),null);await h.wake(now+120000);await level(row(paper),'direct');
  assert.equal((await h.state()).plan.id,scheduled);
  await h.wake(now+180000);
  await changePlan(h,'replace',{newId:randomUUID(),note:'Read a second shelf',items:[{kind:'note',ref:other}]});
  await level(row(paper),null);await h.workspace(resource);await h.visit(resource,'Methods/Papers');await level(row(other),'direct');
  await h.workspace(resource);const methods=resource+'/Archive methods',destination=resource+'/Empty/Archive methods';
  await rename(h,resource+'/Methods',methods);await level(row(methods),'indirect');
  await row(methods).press('Control+x');await tree(resource+'/Empty').press('Enter');
  await browser.locator('.file-list .empty').waitFor();await browser.locator('.file-list').press('Control+v');
  await level(row(destination),'indirect');
  const relocated=destination+'/Papers/Reference notes.md';
  await h.workspace(project);await h.doorway(destination+'/Papers');await level(row(relocated),'direct');
  await tree(second).waitFor({state:'detached'});
  await h.workspace(resource);await h.visit(resource,'Empty/Archive methods/Papers');await level(row(relocated),'direct');
  await changePlan(h,'delete');await level(row(relocated),null);await level(heading(resource),null);
  result.coverage={treeOrderRestored:true,retainedRowAndFocus:true,completeRetainsPlanEntry:true,
    directAndIndirectPrecedence:true,taskAndWorkspaceEdits:true,renamed,moved,deletedMemberMissing:true,detachment:true,
    mountedDeskRowFocusAndScroll:true,scheduledActivation:true,finishedHistoryExcluded:true,replacement:true,
    renamedAndMovedAttachmentAncestor:relocated,activeDeletion:true};
}

export async function returns(h){
  const {browser,page,button,menu,tree,row,rail,result}=h;
  const room=project+'/Reading room',late=room+'/Transect 35.md';
  await h.workspace(project);await h.visit(project,'Reading room');await h.expand(true);
  const disclosure=()=>browser.locator('[aria-expanded=true][data-tree-path]').evaluateAll(ns=>ns.map(n=>n.dataset.treePath));
  if(await tree(room).getAttribute('aria-expanded')!=='true')await tree(room).press('ArrowRight');
  await tree(room+'/Station').press('ArrowRight');await tree(room+'/Station/38').waitFor();
  const branches=await disclosure();
  await h.open(late,project);await h.back(late);
  await tree(room).waitFor();
  assert.deepEqual(await disclosure(),branches);
  const view=await row(late).evaluate(n=>{
    const list=n.parentElement,box=n.getBoundingClientRect(),area=list.getBoundingClientRect();
    return {visible:box.top>=area.top-1 && box.bottom<=area.bottom+1,scroll:list.scrollTop,selected:n.getAttribute('aria-selected')};
  });
  assert.ok(view.visible && view.scroll>0);
  await changePlan(h,'add',{kind:'note',ref:late});await h.level(row(late),'direct');
  await remove(h,late);await h.level(row(late),null);
  assert.equal(await row(late).evaluate(n=>n.parentElement.scrollTop),view.scroll);
  assert.deepEqual(await h.selected(),[late]);assert.ok(await button('Workspace').evaluate(n=>n===document.activeElement));
  await button('Last File').press('Enter');await page.locator('.tabs [aria-pressed=true][data-path="'+late+'"]').waitFor();await h.back(late);
  const renamed=room+'/Renamed transect.md';await rename(h,late,renamed);
  await button('Last File').press('Enter');await page.locator('.tabs [aria-pressed=true][data-path="'+renamed+'"]').waitFor();await h.back(renamed);
  await h.doorway(attached);await h.open(paper,project);
  const edge=page.getByRole('separator',{name:'Workspace rail width'});await edge.press('End');await edge.press('ArrowLeft');
  const width=await page.locator('.desk-rail').evaluate(n=>n.offsetWidth);
  await button('Presets').press('Enter');await menu('Save as new preset').press('Enter');
  await h.run.dialog().getByLabel('Name',{exact:true}).fill('F3 attached source');await h.run.action('Save').press('Enter');
  await page.locator('dialog[open]').waitFor({state:'hidden'});await h.back(paper);
  await h.workspace(resource);await h.visit(resource,deep);await h.open(resource+'/'+deep+'/Survey notes.md',resource);
  await button('Presets').press('Enter');await menu('Restore F3 attached source').press('Enter');
  await page.locator('.rail-heading [data-folder="'+project+'"]').waitFor();await h.settled();
  assert.equal(await page.locator('.desk-rail').evaluate(n=>n.offsetWidth),width);
  await h.back(paper);await h.open(paper,project);
  // The desk can work on a different file while its saved dashboard folder stays on Papers.
  if(await rail(second).getAttribute('aria-expanded')!=='true')await rail(second).press('ArrowRight');
  await rail(other).press('Enter');await page.locator('.tabs [aria-pressed=true][data-path="'+other+'"]').waitFor();
  await h.back(null);await row(paper).waitFor();assert.equal(await row(other).count(),0);
  await h.open(paper,project);
  if(process.platform==='win32'){
    const script="$f=[IO.File]::Open($env:ITACAN_F3_FIXTURE_FILE,'Open','Read','None'); try { [Console]::WriteLine('locked'); [void][Console]::ReadLine() } finally { $f.Dispose() }";
    const hold=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{
      windowsHide:true,env:{...process.env,ITACAN_F3_FIXTURE_FILE:path.join(h.dir,paper)},stdio:['pipe','pipe','inherit']});
    const closed=once(hold,'close');
    try {
      const ready=await Promise.race([once(hold.stdout,'data'),closed.then(()=>{throw Error('The fixture lock closed before acquisition.');})]);
      assert.equal(String(ready[0]).trim(),'locked');
      await h.back(null);await h.level(row(paper),null);
    }finally{hold.stdin.end('\n');await closed;}
    await h.wake();await h.level(row(paper),'direct');await h.open(paper,project);
    result.exclusiveReadLock={selectionSuppressed:true,markerSuppressed:true,restoredAfterUnlock:true};
  }
  // An external filesystem move is deliberately outside managed reference rewriting.
  await fs.rename(path.join(h.dir,paper),path.join(h.dir,attached,'Moved externally.md'));
  await h.back(null);await row(attached+'/Moved externally.md').waitFor();
  await h.open(attached+'/Moved externally.md',project);
  await h.operation('workspace','detach',{project,folder:attached});
  await h.back(null);await h.heading(project).waitFor();await tree(attached).waitFor({state:'detached'});
  await h.workspace(resource);await h.visit(resource,deep);
  const unavailable=resource+'/'+deep+'/Survey notes.md';await h.open(unavailable,resource);
  await fs.unlink(path.join(h.dir,unavailable));
  await h.back(null);await row(unavailable).waitFor({state:'detached'});
  const surviving=resource+'/'+deep+'/Sampling protocol.pdf';await h.open(surviving,resource);
  await fs.rename(path.join(h.dir,resource,deep),path.join(h.dir,resource,'Offline observations'));
  await h.back(null);await browser.locator('.folder-crumbs').getByText('Contents',{exact:true}).waitFor();
  assert.equal(await page.locator('.desk').count(),0);
  result.coverage={offscreenReturn:view,retainedListOffsetAcrossPlanEdits:view.scroll,retainedDisclosure:branches,focus:'Workspace',compact:true,renamedLastFile:renamed,
    preset:{document:paper,workspace:project,railWidth:width},otherPhysicalFolderSkipped:true,externalMoveSkipped:true,
    detachedDoorwayReturnsToProject:true,deletedDocumentSkipped:true,missingDirectoryReturnsToResourceRoot:true};
}

export async function handoff(h){
  const {button,run,page,tree,row,level,heading,result}=h;
  const later=resource+'/'+deep+'/Survey notes.md';
  await schedule(h,2,'Continue survey',[{kind:'note',ref:planned}]);
  const next=await schedule(h,3,'Research handoff',[{kind:'note',ref:later}]);
  const initial=(await h.state()).plan,entry=initial.entries.find(e=>e.kind==='workspace' && e.ref===project);
  await button('The Oath').click();await run.dialog().locator('[data-entry="'+entry.id+'"]').press('Space');
  await run.action('Custom').click();await run.dialog().getByLabel('Custom minutes').fill('1');
  await run.action('Review your Oath').click();await run.action('Take the Oath').click();await page.locator('.home').waitFor();
  await h.workspace(project);await h.doorway(attached);await level(row(paper),'direct');await level(row(attachedTask),'indirect');
  async function denied(){
    return page.evaluate(async({resource,later})=>{
      const api=window.itacan,session=(await api.home()).library.session;
      const markers=await api.explorerPlanRelevance(session,resource).then(()=>false,()=>true);
      return {markers,preview:(await api.filePreview(session,later)).status};
    },{resource,later});
  }
  assert.deepEqual(await denied(),{markers:true,preview:'restricted'});
  await h.wake(now+121000);await button('The Oath · Fulfilled').waitFor();await level(row(paper),'direct');
  assert.deepEqual(await denied(),{markers:true,preview:'restricted'});
  await button('The Oath · Fulfilled').click();await run.action('Continue current Plan').click();
  await run.dialog().press('Escape');await h.settled();assert.equal((await h.state()).plan.id,initial.id);
  await h.open(paper,project);await h.back(paper);
  await h.workspace(project);await h.visit(project,deep);await h.open(planned,project);
  await h.wake(now+181000);await button('The Oath · Fulfilled').click();await run.action('Update Plan').click();
  if(await run.dialog().isVisible())await run.dialog().press('Escape');
  await page.locator('.home').waitFor();assert.equal(await page.locator('.desk').count(),0);
  const state=await h.state();assert.equal(state.plan.id,next);assert.equal(state.oath.pledgePlanId,initial.id);
  const projectCard=page.locator('.collection-card[data-path="'+project+'"]');assert.ok(await projectCard.isDisabled());
  await h.workspace(resource);await h.visit(resource,deep);await level(row(later),'direct');await level(heading(resource),'indirect');
  assert.deepEqual(await h.selected(),[]);assert.equal(await tree(project).count(),0);
  const privateDenied=await page.evaluate(async p=>{
    const api=window.itacan,session=(await api.home()).library.session;return (await api.filePreview(session,p)).status;
  },planned);
  assert.equal(privateDenied,'restricted');
  result.coverage={activePrivateDenied:true,continuingPrivateDenied:true,continuedPlan:initial.id,updatedPlan:next,
    retainedPledge:true,restrictedDeskDisposed:true,staleSelectionAbsent:true,newFileDirect:true};
}
