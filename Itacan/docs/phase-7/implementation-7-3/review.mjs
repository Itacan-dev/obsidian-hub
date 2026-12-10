import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {makeFixture,now,project,resource,attached,local} from '../implementation-7-1/fixture.mjs';

const refinement=process.argv.includes('--refinement');
const out=path.join(path.dirname(fileURLToPath(import.meta.url)),refinement?'refinement':''),build=path.resolve('build/app');
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-task-review-'));
const library=path.join(temp,'Field library'),ref=attached+'/Reference table.md';
const results={screens:{},checks:{},rendererErrors:[]};
let app,page,fixture;
const dialog=()=>page.locator('dialog[open]').last();
const btn=(name,area=page)=>area.getByRole('button',{name,exact:true});
const db=name=>btn(name,dialog());
const label=name=>dialog().getByLabel(name,{exact:true});
const face=()=>dialog().locator('.task-preview');
const prop=name=>dialog().locator('.task-property > button').filter({hasText:name});
const src=()=>page.getByRole('button',{name:'Task location',exact:true});
const stored=async()=>JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));
const pledge=async()=>(await stored()).tasks.find(t=>t.id===fixture.taskId);
const focus=n=>n.evaluate(e=>document.activeElement===e);
const stable=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function edit() {
  await page.locator('.task-list .task-row[data-id="'+fixture.taskId+'"] .task-row-title .button.type-body').press('Enter');
  await label('Title').waitFor();
}
async function theme(name,size='Standard') {
  await btn('Settings').click();await db('Appearance').click();
  await label('Theme').selectOption(name);await label('Text size').selectOption(size);
  await db('Save settings').click();await page.locator('dialog[open]').waitFor({state:'hidden'});await stable();
}
async function workspace(name,type='Project') {
  await dialog().locator('.destination-workspace').press('ArrowDown');
  await page.getByRole('menuitemradio',{name:name+' · '+type,exact:true}).press('Enter');
  await db('Change workspace, '+name).waitFor();
}
async function home() {
  if(!await page.locator('.home').count())await btn('Home').click();
  await page.locator('.home').waitFor();
}
async function shot(name) {
  await page.evaluate(()=>document.fonts.ready);await stable();
  const data=await dialog().evaluate(d=>{
    function box(n){if(!n)return;const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(x=>Math.round(x*10)/10);}
    const body=d.querySelector('.dialog-body'),row=d.querySelector('.task-preview .task-row');
    const list=d.querySelector('.picker-list');
    return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,text:document.documentElement.dataset.textSize,
      window:box(d),header:box(d.querySelector('header')),footer:box(d.querySelector('footer')),body:box(body),
      card:box(d.querySelector('.task-preview')),title:box(row?.querySelector('[aria-label=Title]')),date:box(row?.querySelector('.task-row-date')),
      list:box(list),listScroll:list && list.scrollHeight-list.clientHeight,overflow:body.scrollWidth-body.clientWidth};
  });
  assert.ok(data.overflow<=1,name+' body overflow');
  assert.ok(data.footer[1]+data.footer[3]<=data.viewport[1] && data.header[1]>=0,name+' chrome');
  if(data.date)assert.ok(data.title[0]+data.title[2]<=data.date[0]+1,name+' date overlaps title');
  results.screens[name]=data;
  await page.screenshot({path:path.join(out,name+'.png')});
}
async function visual(themeName) {
  const key=themeName==='Classic Dark'?'dark-':'light-';
  await theme(themeName);
  await btn('Add task').click();await label('Title').fill('Compare upstream and downstream readings');await shot(key+'add');await db('Cancel').click();
  await edit();const details=face().locator('details');
  await details.locator('summary').click();await shot(key+'edit');
  await details.locator('summary').click();await shot(key+'steps');await details.locator('summary').click();
  for(const [name,file] of [['Change start date','start'],['Change due date','due'],['Change importance','importance'],['Edit description','description']]){
    await prop(name).click();await shot(key+file);
  }
  await src().press('Enter');await db('Return to River transects').press('Enter');await db('Research / Field records').waitFor();
  await shot(key+'location');
  await db('Research / Field records').click();await db('Reference table.md').press('Enter');
  assert.equal(await dialog().locator('nav [aria-current]').innerText(),'Reference table.md');
  await shot(key+'attached');await db('Cancel').press('Enter');assert.ok(await focus(src()));
  await db('Cancel').click();
  await theme(themeName,'Extra large');await page.setViewportSize({width:480,height:620});await edit();
  await prop('Change due date').press('Enter');await shot(key+'constrained-editor');
  await src().press('Enter');await db('Return to River transects').press('Enter');
  await dialog().locator('.picker-list [data-path="'+local+'"]').press('Enter');await db('Station 29.md').waitFor();
  await shot(key+'constrained-location');
  const footer=await dialog().locator('footer').boundingBox();
  const rows=dialog().locator('.picker-list button');
  await rows.first().press('End');await stable();
  assert.ok(await focus(rows.last()));assert.ok(await dialog().locator('.picker-list').evaluate(n=>n.scrollTop>0));
  assert.deepEqual(await dialog().locator('footer').boundingBox(),footer);
  await db('Cancel').press('Enter');await db('Cancel').press('Enter');
  if(key==='dark-'){
    await page.setViewportSize({width:400,height:470});await edit();await prop('Change due date').press('Enter');
    const date=await label('Due date').boundingBox(),clock=await label('Due time').boundingBox();
    assert.ok(clock.y>=date.y+date.height && Math.abs(clock.x-date.x)<1);
    const fixed=await dialog().locator('footer').boundingBox();
    await label('Due time').focus();assert.deepEqual(await dialog().locator('footer').boundingBox(),fixed);
    await db('Cancel').press('Enter');results.checks.smallWindow={viewport:[400,470],nativeFieldsStack:true,fixedFooter:true};
  }
  await page.setViewportSize({width:1200,height:850});await theme(themeName);
}

async function editDraft() {
  const original=await stored(),old=await pledge();
  await edit();const handles=dialog().getByLabel('Reorder step');
  await handles.last().dragTo(handles.first(),{targetPosition:{x:4,y:2}});
  assert.equal(await label('Step text').first().inputValue(),old.steps[1].text);
  await label('Title').fill('Discarded field draft');await label('Task complete').check();
  await label('Step complete').last().check();await src().press('Enter');
  await workspace('Research','Resource');await db('Field records').click();await db('Reference table.md').click();
  await db('Select location').press('Enter');assert.ok(await focus(src()));
  assert.equal(await src().getAttribute('title'),'Research / Field records / Reference table.md');
  await db('Cancel').press('Enter');
  let disk=await stored();
  assert.deepEqual(disk.tasks,original.tasks);assert.deepEqual(disk.activity,original.activity);assert.deepEqual(disk.plan,original.plan);
  await edit();await db('Save').press('Enter');await page.locator('dialog[open]').waitFor({state:'hidden'});
  const taskTitle=page.locator('.task-list .task-row[data-id="'+fixture.taskId+'"] .button.type-body');
  assert.ok(await focus(taskTitle),'Home returns to the saved task');
  disk=await stored();assert.deepEqual(disk.activity,original.activity);assert.deepEqual(disk.tasks,original.tasks);
  await edit();await label('Step text').last().fill('Record the bank datum');
  await label('Step complete').last().check();await dialog().getByLabel('Reorder step').last().press('Alt+ArrowUp');
  assert.equal(await label('Step text').first().inputValue(),'Record the bank datum');
  await db('Add step').click();await label('Step text').last().fill('Photograph the gauge');
  await label('Step complete').last().check();
  await prop('Change due date').click();await label('Due date').fill('2026-12-10');await label('Due time').fill('16:30');
  assert.match(await face().locator('.task-row-date').innerText(),/10 Dec, 16:30/);
  await prop('Change importance').click();await db('Must do').click();
  assert.equal(await face().locator('.task-necessity').getAttribute('aria-label'),'Must do');
  await prop('Edit description').click();await label('Description').fill('Read both gauges before recording the difference.');
  await db('Read task description').press('Enter');assert.equal(await face().locator('.task-description').innerText(),await label('Description').inputValue());
  assert.deepEqual((await stored()).tasks,original.tasks);
  await db('Save').press('Enter');await page.locator('dialog[open]').waitFor({state:'hidden'});
  const saved=await pledge();assert.deepEqual(saved.steps.slice(0,2).map(s=>s.id),[old.steps[1].id,old.steps[0].id]);
  assert.equal(saved.steps[2].done,true);assert.equal(new Set(saved.steps.map(s=>s.id)).size,3);
  assert.equal(saved.done,false);assert.equal(saved.owner,project);assert.equal(saved.location,ref);
  disk=await stored();assert.deepEqual(disk.plan,original.plan);
  assert.equal(disk.activity.filter(e=>e.taskId===saved.id && e.action==='step' && !e.reopened).length,3);
  const oldActivity=disk.activity;
  await edit();await label('Step complete').first().uncheck();await db('Save').click();await page.locator('dialog[open]').waitFor({state:'hidden'});
  const activity=(await stored()).activity;
  assert.equal(activity.length,oldActivity.length);
  assert.equal(activity.find(e=>e.stepId===saved.steps[0].id).reopened,true);
  results.checks.edit={cancelPreserved:true,noOpPreserved:true,stableReorderedIds:true,pointerAndKeyboardOrder:true,
    focusReturnedToTask:true,completedSteps:3,reopenedEvents:1,planPreserved:true};
}

async function validation() {
  await btn('Add task').click();await label('Title').fill('Check the new gauge');
  await prop('Add start date').click();const date=label('Start date');
  await date.focus();await date.press('ArrowLeft');await date.press('ArrowLeft');await date.press('1');await date.press('2');
  assert.ok(await date.evaluate(e=>e.validity.badInput),'partial native date');
  await prop('Set importance').click();await db('Should do').click();
  await db('Add task').click();assert.ok(await date.isVisible());assert.ok(await date.evaluate(e=>e.validity.badInput));
  await date.fill('2026-12-06');await label('Start time').fill('08:00');
  await prop('Add due date').click();await label('Due date').fill('2026-12-04');await db('Add task').click();
  await dialog().getByText(/Start must precede/).waitFor();
  await label('Due date').fill('2026-12-07');await label('Due time').fill('14:20');
  await prop('Repeat task').click();await label('Repeat frequency').selectOption('weekly');
  await label('Repeat interval').fill('367');await prop('Add description').click();
  await label('Description').fill('Survey before the tide turns.');await db('Add task').click();
  assert.ok(await label('Repeat interval').isVisible());assert.equal(await label('Repeat interval').inputValue(),'367');
  await label('Repeat interval').fill('2');await db('Add task').click();await dialog().getByText(/Repeating tasks need/).waitFor();
  await prop('Change start date').click();await label('Start time').fill('');
  await prop('Change due date').click();await label('Due time').fill('');
  await prop('Add until date').click();await label('Until date').fill('2026-12-09');
  await prop('Add planned date').click();await label('Planned date').fill('2026-12-06');
  await face().locator('summary').click();await label('Step text').fill('   ');await face().locator('summary').click();
  await db('Add task').click();assert.ok(await label('Step text').isVisible());assert.ok(await focus(label('Step text')));
  await label('Step text').fill('Record the zero point');await label('Step complete').check();
  await label('Task complete').check();assert.ok(await face().locator('.task-row.is-completed').isVisible());
  const before=await stored();
  // Fail one real metadata replacement in this disposable Electron process.
  await app.evaluate(()=>{
    const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
    fs.rename=async function(from,to){
      if(to.endsWith('itacan-work.json')){fs.rename=rename;throw Error('Review write failure');}
      return rename.call(this,from,to);
    };
  });
  await db('Add task').click();await dialog().getByText(/Review write failure/).waitFor();
  assert.equal(await label('Title').inputValue(),'Check the new gauge');assert.deepEqual((await stored()).tasks,before.tasks);
  await db('Add task').click();await page.locator('dialog[open]').waitFor({state:'hidden'});
  const after=await stored(),created=after.tasks.filter(t=>t.title==='Check the new gauge');
  assert.equal(created.length,2);const first=created.find(t=>t.done),next=created.find(t=>!t.done);
  assert.equal(first.successor,next.id);assert.equal(next.start,'2026-12-20');
  assert.deepEqual(after.activity.filter(e=>e.taskId===first.id).map(e=>e.action).sort(),['step','task']);
  await btn('Settings').click();await db('History').click();await db('Check the new gauge').press('Enter');
  await label('Title').waitFor();await prop('Change recurrence').click();await label('Repeat frequency').selectOption('');
  for(const [name,key] of [['Change start date','Start date'],['Change due date','Due date'],['Change until date','Until date'],['Change planned date','Planned date']]){
    await prop(name).click();await label(key).fill('');
  }
  await prop('Change importance').click();await db('None').click();
  await prop('Edit description').click();await label('Description').fill('');
  assert.equal(await face().locator('.task-row-date,.task-necessity,.task-description-toggle').count(),0);
  await db('Remove step').click();await db('Save').click();await page.locator('.task-form').waitFor({state:'detached'});
  const cleared=(await stored()).tasks.find(t=>t.id===first.id);
  for(const key of ['start','due','until','planned','repeat','importance','description'])assert.equal(cleared[key],'');
  assert.equal(cleared.done,true);assert.equal(cleared.successor,next.id);assert.equal(cleared.steps.length,0);
  await db('Cancel').click();
  results.checks.validation={partialNativeDate:true,invalidRange:true,unfinishedInterval:true,unfinishedStep:true,
    writeFailure:'draft retained',retry:{committedTasks:1,recurringSuccessors:1,events:['step','task']},optionalFieldsCleared:true};
}

async function selectionAndRoutes() {
  const before=await stored();
  await btn('Planner').click();await db(fixture.pledge).press('Enter');await label('Title').waitFor();
  await db('Cancel').press('Enter');await stable();assert.ok(await focus(db(fixture.pledge)),'Planner restores the edited entry');
  await db('Add to Plan').press('Enter');
  await db('Compare bank photographs').press('Space');
  assert.equal((await stored()).tasks.find(t=>t.title==='Compare bank photographs').done,false);
  assert.equal(await dialog().locator('.plan-task-state input').count(),0);
  await db('Cancel').press('Enter');await db('Close dialog').press('Enter');
  const search=page.getByRole('combobox',{name:'Search Itacan'});
  await search.fill(fixture.pledge);await page.getByRole('option',{name:new RegExp(fixture.pledge)}).click();
  assert.equal(await label('Title').inputValue(),fixture.pledge);await db('Cancel').press('Enter');
  assert.ok(await focus(search),'Task search returns to its combobox');await search.fill('');
  const calendar=page.locator('.calendar-agenda');
  await calendar.getByRole('button',{name:'Due · Catalogue seasonal observations'}).press('Enter');
  assert.equal(await label('Title').inputValue(),'Catalogue seasonal observations');await db('Save').press('Enter');
  assert.ok(await focus(calendar.getByRole('button',{name:'Due · Catalogue seasonal observations'})),'Calendar returns to its dated entry');
  const compact=page.locator('.plan-panel .task-row[data-id="'+fixture.taskId+'"]');
  assert.equal(await compact.locator('.task-description-toggle,.task-row-date,details').count(),0);
  assert.ok(await compact.getByRole('checkbox').isEnabled());
  const ordinary=page.locator('.task-list .task-row[data-id="'+fixture.taskId+'"]');
  assert.ok(await ordinary.locator('.task-row-date').isVisible());assert.ok(await ordinary.locator('summary').isVisible());
  await btn('River transects').click();await page.locator('#application:not([inert]) .workspace').waitFor();
  await btn('Add task').press('Enter');
  assert.equal(await src().getAttribute('title'),'River transects');await db('Cancel').press('Enter');
  await page.locator('.folder-browser [data-folder="'+attached+'"]').click();
  await page.locator('.file-row[data-path="'+ref+'"]').dblclick();
  await page.locator('#application:not([inert]) .desk-rail').waitFor();
  await btn('Add task').press('Enter');assert.match(await src().getAttribute('title'),/River transects.*Research.*Reference table/);
  await label('Title').fill('Review from the document desk');await db('Add task').click();
  await page.locator('.task-form').waitFor({state:'detached'});
  const task=(await stored()).tasks.find(t=>t.title==='Review from the document desk');
  assert.equal(task.owner,project);assert.equal(task.location,ref);
  await home();await btn('Research').click();await page.locator('#application:not([inert]) .workspace').waitFor();
  await btn('Add task').click();assert.equal(await src().getAttribute('title'),'Research');
  await db('Cancel').press('Enter');await home();
  assert.deepEqual((await stored()).plan,before.plan);
  results.checks.routes=['Home','Project','Resource','attached document desk','Planner','search','Calendar','History','compact Plan','Add to Plan selection'];
}

async function staleAndDelayed() {
  await edit();await db('Delete task').press('Enter');await db('Cancel').press('Enter');
  assert.ok(await focus(db('Delete task')));
  const task=await pledge(),step=task.steps[0];
  await label('Title').fill('Uncommitted older title');
  await page.evaluate(async({id,step})=>{
    const {library}=await window.itacan.home();
    await window.itacan.task(library.session,'step',{id,stepId:step.id,done:!step.done});
  },{id:task.id,step});
  const current=await stored();
  await db('Save').press('Enter');await dialog().getByText(/This task changed/).waitFor();
  assert.equal(await label('Title').inputValue(),'Uncommitted older title');
  assert.deepEqual((await stored()).tasks,current.tasks);assert.deepEqual((await stored()).activity,current.activity);
  await db('Cancel').press('Enter');await edit();
  assert.equal(await label('Step complete').first().isChecked(),!step.done);
  await src().press('Enter');await db('Return to River transects').press('Enter');
  // Hold a real directory read while this picker navigates to another workspace.
  await app.evaluate((_,relative)=>{
    const fs=process.getBuiltinModule('node:fs/promises'),original=fs.readdir;
    const gates=globalThis.folderReview={started:Promise.withResolvers(),release:Promise.withResolvers(),finished:Promise.withResolvers()};
    fs.readdir=async function(dir,...args) {
      if(!String(dir).split('\\').join('/').endsWith('/'+relative))return original.call(this,dir,...args);
      fs.readdir=original;gates.started.resolve();await gates.release.promise;
      try{return await original.call(this,dir,...args);}finally{gates.finished.resolve();}
    };
  },local);
  await dialog().locator('.picker-list [data-path="'+local+'"]').press('Enter');
  await app.evaluate(()=>Promise.race([globalThis.folderReview.started.promise,new Promise((_,no)=>setTimeout(()=>no(Error('Directory read did not start')),4000))]));
  assert.ok(await db('Select location').isDisabled());
  await workspace('Research','Resource');await db('Private shelf').waitFor();
  await app.evaluate(async()=>{globalThis.folderReview.release.resolve();await globalThis.folderReview.finished.promise;delete globalThis.folderReview;});
  await stable();assert.ok(await db('Private shelf').isVisible());assert.equal(await db('Station 29.md').count(),0);
  await db('Select location').press('Enter');assert.ok(await focus(src()));assert.equal(await src().getAttribute('title'),'Research');
  await db('Cancel').press('Enter');
  results.checks.concurrency={staleDraftRetained:true,concurrentStepPreserved:true,delayedListingDiscarded:true,nestedFocusRestored:true};
}

async function captureAndMedia() {
  await btn('Quick Add').click();
  const lines=['First independent observation','Second independent observation'];
  for(const text of lines) {
    await label('Capture text').fill(text);await db('Create note…').click();
    assert.equal(await label('Name').count(),0);assert.equal(await dialog().getByText(text,{exact:true}).count(),0);
    await workspace('River transects');await db('Create note').click();
    await dialog().locator('.capture-form:not([inert])').waitFor();
  }
  await db('Close dialog').press('Enter');
  const names=(await fs.readdir(path.join(library,project))).filter(name=>name.startsWith('Quick Add')).sort();
  assert.equal(names.length,2);
  const base=names.find(n=>!n.endsWith(' 2.md'));assert.match(base,/^Quick Add — 2026-12-05 \d\d-\d\d\.md$/);
  const numbered=base.slice(0,-3)+' 2.md';assert.ok(names.includes(numbered));
  assert.deepEqual(await Promise.all([base,numbered].map(n=>fs.readFile(path.join(library,project,n),'utf8'))),lines);
  await btn('Settings').click();await db('Appearance').click();await dialog().getByText('Home covers',{exact:true}).click();
  const morning=dialog().getByRole('group',{name:'Morning',exact:true});
  await btn('Choose library image',morning).press('Enter');await db('River transects').click();await db('Field records').click();
  assert.equal(await db('Sampling methods.pdf').count(),0);await db('Sampling site.jpg').click();await db('Choose').press('Enter');
  await morning.getByText(local+'/Sampling site.jpg',{exact:true}).waitFor();
  await db('Music').click();await label('Local music player').selectOption('Enabled');await db('Save settings').click();
  await btn('Settings').click();await db('Music').click();await db('Open music player').click();await db('Add local track').click();
  await db('River transects').click();await db('Field records').click();
  assert.equal(await db('Sampling site.jpg').count(),0);await db('Gauge.wav').click();await db('Add track').press('Enter');
  await db('Gauge.wav').waitFor();await db('Close').click();await db('Cancel').click();
  results.checks.pickers={quickNotes:[base,numbered],captureTextPreserved:true,image:local+'/Sampling site.jpg',audio:local+'/Gauge.wav'};
}

async function recoverDocuments() {
  await btn('Presets').click();await page.getByRole('menuitem',{name:'Restore Missing field note'}).press('Enter');
  await btn('Relink document').press('Enter');await db('Field records').click();
  assert.equal(await db('Sampling methods.pdf').count(),0);await db('Return to River transects').click();
  await db('Research / Field records').click();await db('Reference table.md').click();await db('Choose').press('Enter');
  await page.locator('.document-tools').getByRole('heading',{name:'Reference table',exact:true}).waitFor();
  const layout=(await stored()).lastLayout;assert.equal(layout.panes[layout.active].views[ref].workspace,project);
  await home();await btn('River transects').click();await page.locator('#application:not([inert]) .workspace').waitFor();
  const folder=project+'/Temporary measurements',moved=project+'/Archived measurements',file=folder+'/Reading.md';
  await page.locator('.folder-browser [data-folder="'+folder+'"]').click();await page.locator('.file-row[data-path="'+file+'"]').dblclick();
  await page.getByRole('heading',{name:'Reading',exact:true}).waitFor();await btn('Edit').click();
  await page.locator('.cm-content[contenteditable=true]').fill('Saved from the recovered buffer');
  await fs.rename(path.join(library,folder),path.join(library,moved));
  await btn('Save').click();await btn('Save a copy').click();await db('Save copy').click();
  await db('River transects').click();await db('Research / Field records').click();await db('Choose').click();
  await page.getByRole('heading',{name:'Reading copy',exact:true}).waitFor();
  assert.equal(await fs.readFile(path.join(library,attached,'Reading copy.md'),'utf8'),'Saved from the recovered buffer');
  assert.equal(await fs.readFile(path.join(library,moved,'Reading.md'),'utf8'),'Original observation');
  results.checks.documentRecovery={relinked:ref,workspace:project,recoveredCopy:attached+'/Reading copy.md',originalPreserved:true};
  await home();
}

async function scopeReview(){
  const before=await stored();
  await btn('The Oath').click();await dialog().locator('[data-entry="'+fixture.entryId+'"]').press('Space');
  assert.deepEqual((await stored()).tasks,before.tasks);
  await db('Custom').click();await label('Custom minutes').fill('1');await db('Review your Oath').click();await db('Take the Oath').click();
  await page.locator('dialog[open]').waitFor({state:'hidden'});await page.locator('#application:not([inert]) .home').waitFor();
  async function check(fulfilled){
    assert.equal(await page.locator('.calendar-agenda').getByRole('button',{name:/Catalogue seasonal observations/}).count(),0);
    await page.locator('.calendar-agenda').getByRole('button',{name:new RegExp(fixture.pledge)}).first().waitFor();
    await page.locator('.task-list .task-row[data-id="'+fixture.taskId+'"] .button.type-body').click();
    await label('Title').waitFor();assert.equal(await db('Delete task').count(),0);await src().click();
    await db('Return to River transects').click();await db('Research / Field records').waitFor();
    await dialog().locator('.destination-workspace').press('ArrowDown');
    assert.deepEqual(await page.getByRole('menuitemradio').allTextContents(),['River transects · Project']);
    await page.keyboard.press('Escape');
    await db('Research / Field records').click();await db('Reference table.md').click();await db('Select location').press('Enter');
    assert.equal(await src().getAttribute('title'),'River transects / Research / Field records / Reference table.md');
    await db('Cancel').click();
    const denied=await page.evaluate(async(id)=>{
      const session=(await window.itacan.home()).library.session;
      const errors=[];
      for(const operation of [()=>window.itacan.entries(session,'Resources/Research'),()=>window.itacan.task(session,'delete',{id})]){
        try{await operation();}catch(e){errors.push(e.message);}
      }
      return errors;
    },fixture.taskId);
    assert.equal(denied.length,2);assert.ok(denied.every(s=>/Oath/.test(s)));
    const disk=await stored();assert.equal(disk.oath.status,'active');
    assert.equal(!!disk.oath.fulfilledAt,fulfilled);assert.deepEqual(disk.tasks,before.tasks);
    return {fulfilled,attachedReadable:true,denied};
  }
  const active=await check(false);await page.clock.setFixedTime(new Date(now+61000));
  await app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},now+61000);
  await btn('The Oath · Fulfilled').waitFor();results.checks.oath=[active,await check(true)];
}

try {
  await fs.mkdir(out,{recursive:true});
  fixture=await makeFixture(library);
  const file=path.join(library,'itacan-work.json'),seed=await stored();
  const task=seed.tasks.find(t=>t.id===fixture.taskId);
  seed.tasks.find(t=>t.title==='Catalogue seasonal observations').due='2026-12-06';
  const missing=project+'/Old notebook.md';
  seed.presets.push({name:'Missing field note',layout:{active:0,workspace:project,folder:project,
    panes:[{file:missing,tabs:[missing],edit:false,views:{[missing]:{workspace:project}}}]}});
  await fs.mkdir(path.join(library,project,'Temporary measurements'));
  await fs.writeFile(path.join(library,project,'Temporary measurements','Reading.md'),'Original observation');
  const wav=Buffer.alloc(124,128);wav.write('RIFF',0);wav.writeUInt32LE(116,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);
  wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(80,40);
  await fs.writeFile(path.join(library,local,'Gauge.wav'),wav);
  Object.assign(task,{location:ref,start:'2026-12-06',due:'2026-12-08',dueTime:'15:45',
    description:'Use the marked gauge on the upstream bank. Check the reading against the reference table before recording it.'});
  task.steps[0].done=true;
  seed.activity.unshift({action:'step',taskId:task.id,stepId:task.steps[0].id,step:task.steps[0].text,title:task.title,
    owner:project,path:ref,day:'2026-12-05',at:new Date(now).toISOString()});
  await fs.writeFile(file,JSON.stringify(seed,null,2));
  const start=path.join(temp,'clock.cjs');
  await fs.writeFile(start,[
    'const {app}=require("electron");globalThis.reviewTime=Number(process.env.ITACAN_REVIEW_TIME);',
    'const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]));}static now(){return globalThis.reviewTime;}};',
    'app.setAppPath(process.env.ITACAN_REVIEW_APP);require(process.env.ITACAN_REVIEW_APP+"/main/app.cjs");'
  ].join('\n'));
  const env={...process.env,ITACAN_REVIEW_APP:build,ITACAN_REVIEW_TIME:String(now)};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(temp,'profile'),start]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);page.on('pageerror',err=>results.rendererErrors.push(err.message));
  await page.context().setOffline(true);await page.clock.setFixedTime(new Date(now));await page.setViewportSize({width:1200,height:850});
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await btn('Choose a folder').click();await btn('Expand Tasks').waitFor();
  const {electron:version,served}=await identity(page,app);Object.assign(results,{electron:version,served});
  if(refinement){
    const {presentations,collisions}=await import('./refinement/checks.mjs');
    for(const name of ['Classic Light','Classic Dark'])await presentations(name,{page,theme,edit,dialog,label,db,prop,face,src,shot,focus,stored,local,results});
    await collisions({page,library,project,results});
    await editDraft();await validation();
  }else{
    for(const name of ['Classic Light','Classic Dark']){console.log(name);await visual(name);}
    for(const check of [editDraft,validation,selectionAndRoutes,staleAndDelayed,captureAndMedia,recoverDocuments,scopeReview]){console.log(check.name);await check();}
  }
  assert.deepEqual(results.rendererErrors,[]);
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
} finally {
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));
    await app.close();
  }
  await fs.rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:180});
}
