import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {makeFixture,project,resource,attached} from '../../phase-7/implementation-7-1/fixture.mjs';
import {now} from '../../phase-7/implementation-7-5/fixture.mjs';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';

// Run from Itacan/ against build/app. Each replay creates a new library and profile.
const tempRoot=await fs.realpath(os.tmpdir());
const temp=await fs.mkdtemp(path.join(tempRoot,'itacan-f1-continuity-'));
const library=path.join(temp,'Library');
const ref=attached+'/Reference table.md', privateFolder=resource+'/Private shelf', privateNote=privateFolder+'/Notebook.md';
const results={savedLayout:{},permissions:[],rendererErrors:[]};
let run,page;
const btn=name=>run.button(name);
const menu=name=>page.getByRole('menuitem',{name,exact:true});
const row=(surface,file)=>page.locator(surface+' [role=treeitem][data-tree-path="'+file+'"]');
const folder=dir=>row('.folder-browser',dir);
const rail=file=>row('.desk-rail',file);
const state=()=>page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));

async function launch() {
  run=await desktop(temp,library);
  page=run.page;
}
async function stop() {
  if (!run) return;
  results.rendererErrors.push(...run.errors);
  await run.stop();
  run=undefined;
}
async function desk(file,owner) {
  await page.locator('.selected-pane .tabs [aria-pressed=true][data-path="'+file+'"]').waitFor();
  await page.locator('.rail-heading [data-folder="'+owner+'"]').waitFor();
}
async function openFile(owner,dir,file) {
  if (!await page.locator('.home').count()) await btn('Home').click();
  await page.locator('.collection-card[data-path="'+owner+'"]').click();
  await folder(dir).press('Enter');
  await page.locator('.folder-browser .file-row[data-path="'+file+'"]').dblclick();
  await desk(file,owner);
}
async function expandDoorway() {
  if (await rail(attached).getAttribute('aria-expanded')!=='true') await rail(attached).press('ArrowRight');
  await rail(ref).waitFor();
}
async function save(name) {
  await btn('Presets').press('Enter');
  await menu('Save as new preset').press('Enter');
  await run.dialog().getByLabel('Name',{exact:true}).fill(name);
  await run.action('Save').press('Enter');
  await page.locator('dialog[open]').waitFor({state:'hidden'});
}
async function checkRestored(expectedWidth) {
  await desk(ref,project);
  await rail(ref).waitFor();
  assert.equal(await rail(attached).getAttribute('aria-expanded'),'true');
  assert.equal(await rail(ref).getAttribute('aria-current'),'page');
  assert.equal(await rail(ref).getAttribute('data-doorway'),attached);
  assert.equal(await page.locator('.desk-rail').evaluate(n=>n.offsetWidth),expectedWidth);
}
async function permissions(fulfilled) {
  await openFile(project,attached,ref);
  await expandDoorway();
  await rail(ref).press('Enter');
  await desk(ref,project);
  assert.equal(await rail(ref).getAttribute('aria-current'),'page');
  assert.equal(await rail(privateFolder).count(),0);
  assert.equal(await rail(resource).count(),0);
  assert.equal(await page.locator('.tabs [data-path="'+privateNote+'"]').count(),0);
  await rail(ref).press('Shift+F10');
  assert.ok(await menu('Add to Plan').isDisabled());
  await page.keyboard.press('Escape');
  await btn('Presets').press('Enter');
  await menu('Restore Attached doorway').waitFor();
  assert.equal(await menu('Restore Private shelf').count(),0);
  await page.keyboard.press('Escape');
  const access=await page.evaluate(async({attached,ref,privateFolder,privateNote})=>{
    const api=window.itacan,session=(await api.home()).library.session;
    const denied=async action=>{try {await action();} catch (error) {return error.message;} return null;};
    return {
      attachedListing:(await api.entries(session,attached)).some(entry=>entry.path===ref),
      opened:(await api.readNote(session,ref)).path,
      privateListing:await denied(()=>api.entries(session,privateFolder)),
      privateDocument:await denied(()=>api.readNote(session,privateNote))
    };
  },{attached,ref,privateFolder,privateNote});
  assert.ok(access.attachedListing);
  assert.equal(access.opened,ref);
  assert.match(access.privateListing,/Oath/);
  assert.match(access.privateDocument,/Oath/);
  const {oath}=await state();
  assert.ok(oath && !!oath.fulfilledAt===fulfilled);
  results.permissions.push({stage:fulfilled?'fulfilled and continuing':'active',owner:project,doorway:attached,
    opened:ref,attachedListed:true,privateListingDenied:true,privateDocumentDenied:true,privatePresetHidden:true,
    privateTabAbsent:true,duplicateAddToPlanDisabled:true,allowedPresetAvailable:true});
}
try {
  const fixture=await makeFixture(library);
  // The reusable Project fixture predates the desktop helper's fixed civil day.
  const store=new LibraryWork(await openLibrary(library),false,{now:()=>now});
  const {plan}=await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),
    items:[{kind:'task',ref:fixture.taskId},{kind:'note',ref}]});
  await launch();
  await openFile(project,attached,ref);
  await expandDoorway();
  const edge=()=>page.getByRole('separator',{name:'Workspace rail width'});
  await edge().press('End');
  await edge().press('ArrowLeft');
  const width=await page.locator('.desk-rail').evaluate(n=>n.offsetWidth);
  assert.ok(width>=170);
  await save('Attached doorway');
  const saved=(await state()).presets.find(p=>p.name==='Attached doorway').layout;
  assert.equal(saved.workspace,project);
  assert.ok(saved.expanded.includes(attached));
  assert.equal(saved.railWidth,width);
  await stop();
  await launch();
  await btn('Last File').press('Enter');
  await checkRestored(width);
  await rail(attached).press('ArrowLeft');
  await rail(ref).waitFor({state:'detached'});
  await edge().press('End');
  await btn('Home').click();
  await btn('Presets').press('Enter');
  await menu('Restore Attached doorway').press('Enter');
  await checkRestored(width);
  results.savedLayout={coldLastFile:true,restoredPresetAfterChangingDisclosureAndWidth:true,
    workspace:project,document:ref,expanded:saved.expanded,railWidth:width};
  console.log('Passed cold Last File and changed-state Preset restoration');

  await openFile(resource,privateFolder,privateNote);
  await save('Private shelf');
  await btn('The Oath').click();
  await run.dialog().locator('[data-entry="'+plan.entries[0].id+'"]').press('Space');
  await run.action('Custom').click();
  await run.dialog().getByLabel('Custom minutes').fill('1');
  await run.action('Review your Oath').click();
  await run.action('Take the Oath').click();
  await page.locator('.home').waitFor();
  await permissions(false);
  console.log('Passed active Oath');
  await page.clock.setFixedTime(new Date(now+61000));
  await run.app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},now+61000);
  await btn('The Oath · Fulfilled').waitFor();
  await permissions(true);
  await stop();
  assert.deepEqual(results.rendererErrors,[]);
  await fs.writeFile(path.join(import.meta.dirname,'continuity.json'),JSON.stringify(results,null,2)+'\n');
  console.log('Passed continuing Oath');
} finally {
  await stop();
  if (path.dirname(temp)===tempRoot) await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
