// From Itacan after npm run build, run with light or dark. Each pass owns its profile.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {seed,legacy,project,folder,attached} from './fixture.mjs';

const scheme=process.argv[2];
assert.ok(['light','dark'].includes(scheme));
const theme=scheme==='light'?'Classic Light':'Classic Dark';
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-t0-'));
const dir=path.join(temp,'Library'),out=name=>path.join(import.meta.dirname,scheme+'-'+name);
const read=async()=>JSON.parse(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8'));
const get=(s,id)=>s.tasks.find(t=>t.id===id);
const pick=(obj,keys)=>Object.fromEntries(keys.map(k=>[k,obj[k]]));
const snapshots=s=>pick(s,['tasks','activity','reports','history','plan','scheduledPlans']);
const receipt={theme,viewport:{width:1440,height:940},screenshots:[]};
const fresh=t=>{for(const key of [...Object.keys(legacy),'successor'])assert.equal(Object.hasOwn(t,key),false,key);};
const empty=['Add start date','Add due date','Set importance','Add description'];
const configured=['Change start date','Change due date','Change importance','Edit description'];
let run;
async function launch(){
  run=await desktop(temp,dir);
  const {page,app}=run;
  await page.setViewportSize(receipt.viewport);
  const {served,electron,zoom}=await identity(page,app);
  const build={served,electron,zoom};
  if(receipt.build)assert.deepEqual(build,receipt.build);
  receipt.build=build;
  await page.locator('.home').waitFor();
}
async function stop(){
  const {errors}=run;
  await run.stop();run=null;
  assert.deepEqual(errors,[]);
}
async function until(check){
  for(let n=0;n<120;n++){
    const s=await read();
    if(check(s))return s;
    await run.page.waitForTimeout(50);
  }
  throw Error('Stored result missing for '+check);
}
async function exercise(ids,before){
  const {app,page,button,action,dialog}=run;
  const panel=page.locator('.work-panel:visible:has(> .task-list)').first();
  const calendar=page.locator('.calendar-panel:visible');
  const row=id=>panel.locator('.task-row[data-id="'+id+'"]');
  const title=id=>row(id).locator('.task-row-title .button.type-body');
  const group=(id,name)=>panel.locator('[data-task-group="'+name+'"] .task-row[data-id="'+id+'"]');
  const label=name=>dialog().getByLabel(name,{exact:true});
  const prop=name=>dialog().getByRole('button',{name:new RegExp('^'+name)});
  async function commands(){
    await label('Title').waitFor();
    return dialog().locator('.task-property > button').allTextContents();
  }
  const closed=()=>page.locator('dialog[open]').waitFor({state:'hidden'});
  async function shot(key,target){
    await page.mouse.move(1,1);
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    const file=key+'.png';
    await target.screenshot({path:out(file)});
    receipt.screenshots.push(scheme+'-'+file);
  }
  async function toggle(id,done){
    const summary=panel.locator('[data-task-group="Completed"] > summary');
    if(!done && !(await row(id).isVisible()))await summary.press('Enter');
    await row(id).locator('.task-row-title .check-target input').press('Space');
    await group(id,'Completed').waitFor({state:done?'attached':'detached'});
    const s=await until(s=>get(s,id).done===done);
    assert.deepEqual(s.tasks.map(t=>t.id),receipt.taskOrder);
    return s;
  }
  await group(ids.bound,'In Plan').waitFor();
  await group(ids.next,'Open').waitFor();
  await group(ids.future,'Future').waitFor({state:'attached'});
  await group(ids.first,'Completed').waitFor({state:'attached'});
  assert.equal(await panel.locator('[data-task-group="Window ended"]').count(),0);
  assert.equal(await row(ids.next).locator('.task-row-date').count(),0);
  assert.match(await row(ids.late).locator('.is-overdue').innerText(),/Overdue/);
  const initial=await read();
  assert.equal(initial.settings.theme,theme);
  assert.deepEqual(snapshots(initial),snapshots(before));
  receipt.before=snapshots(before);
  receipt.groups=await panel.locator('[data-task-group]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.taskGroup,...Array.from(n.querySelectorAll('.task-row'),r=>r.dataset.id)]));
  const entries=calendar.locator('.agenda-day button[data-key]');
  receipt.calendar=await entries.evaluateAll(nodes=>nodes.map(n=>({key:n.dataset.key,text:n.innerText,day:n.closest('.agenda-day').querySelector('strong').innerText})));
  assert.deepEqual(receipt.calendar.map(e=>e.key).sort(),[ids.late+'Due',ids.next+'Start',ids.bound+'Due',ids.future+'Start',ids.future+'Due'].sort());
  assert.match(receipt.calendar.find(e=>e.key===ids.future+'Start').text,/08:15/);
  await shot('tasks',panel);await shot('calendar',calendar);
  console.log('Initial load, retained grouping and Calendar');
  await calendar.locator('[data-key="'+ids.late+'Due"]').press('Enter');
  assert.equal(await label('Title').inputValue(),get(before,ids.late).title);
  await action('Cancel').press('Enter');await closed();

  const name='Prepare a transect map';
  const values={title:name,start:'2026-12-11',startTime:'09:15',due:'2026-12-12',dueTime:'14:30',importance:'Must do',description:'Mark both northern plots.'};
  await button('Add task').click();
  receipt.addCommands=await commands();assert.deepEqual(receipt.addCommands,empty);
  await shot('add',dialog());
  await label('Title').fill(name);
  await dialog().locator('.task-row-steps > summary').click();
  await label('Step text').fill('Check the scale');
  for(const key of ['Start','Due']){
    await action('Add '+key.toLowerCase()+' date').press('Enter');
    await label(key+' date').fill(values[key.toLowerCase()]);
    await label(key+' time').fill(values[key.toLowerCase()+'Time']);
  }
  await action('Set importance').click();await action('Must do').click();
  await action('Add description').click();await label('Description').fill(values.description);
  assert.deepEqual(await commands(),configured);
  assert.match(await dialog().locator('.task-row-date').getAttribute('aria-label'),/09:15.*14:30/);
  assert.equal(await dialog().locator('.task-necessity').getAttribute('data-importance'),'Must do');
  const draft=await read();
  assert.deepEqual(draft.tasks,before.tasks);
  await app.evaluate(()=>{
    const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
    fs.rename=async function(from,to){
      if(to.endsWith('itacan-work.json')){fs.rename=rename;throw Error('Review write failure');}
      return rename.call(this,from,to);
    };
  });
  await action('Add task').click();await dialog().getByText(/Review write failure/).waitFor();
  assert.deepEqual(await read(),draft);
  assert.equal(await label('Title').inputValue(),name);
  await action('Add task').click();await closed();
  const created=await until(s=>s.tasks.length===before.tasks.length+1);
  const added=created.tasks.at(-1),id=added.id;
  assert.deepEqual(pick(added,Object.keys(values)),values);fresh(added);
  assert.equal(added.steps[0].text,'Check the scale');
  receipt.addedAfterRetry=added;
  await group(id,'Future').waitFor({state:'attached'});
  await calendar.locator('[data-key="'+id+'Start"]').waitFor();
  await calendar.locator('[data-key="'+id+'Due"]').waitFor();
  await panel.locator('[data-task-group="Future"] > summary').press('Enter');
  await title(id).press('Enter');
  receipt.editCommands=await commands();assert.deepEqual(receipt.editCommands,configured);
  await shot('edit',dialog());
  for(const key of ['Start','Due']){
    await prop('Change '+key.toLowerCase()+' date').click();
    await label(key+' date').fill('');
    assert.equal(await label(key+' time').inputValue(),'');
    assert.ok(await label(key+' time').isDisabled());
  }
  await label('Title').fill(name+' key');
  assert.deepEqual(get(await read(),id),added);
  await action('Save').press('Enter');await closed();await group(id,'Open').waitFor();
  const edited=get(await read(),id);
  assert.deepEqual(edited,{...added,title:name+' key',start:'',startTime:'',due:'',dueTime:''});
  await calendar.locator('[data-key^="'+id+'"]').waitFor({state:'detached'});
  receipt.edited=edited;
  receipt.taskOrder=created.tasks.map(t=>t.id);
  await row(id).locator('.task-row-steps > summary').click();
  for(const done of [true,false]){
    await row(id).locator('.task-step-list input').press('Space');
    await until(s=>get(s,id).steps[0].done===done);
  }
  await toggle(id,true);await toggle(id,false);
  console.log('Add, failure, retry, Edit, date clearing and ordinary completion');
  await title(ids.next).press('Enter');assert.deepEqual(await commands(),[configured[0],...empty.slice(1)]);
  await action('Add description').click();await label('Description').fill('Use the new gauge.');
  await action('Save').click();await closed();
  assert.deepEqual(get(await read(),ids.next),{...get(before,ids.next),description:'Use the new gauge.'});
  receipt.occurrence=[];
  for(const done of [true,false,true]){
    const s=await toggle(ids.next,done);
    assert.deepEqual(get(s,ids.first),get(before,ids.first));
    receipt.occurrence.push({task:get(s,ids.next),total:s.tasks.length,events:s.activity.filter(e=>e.taskId===ids.next)});
  }
  assert.equal(receipt.occurrence[2].events.length,2);
  assert.equal(receipt.occurrence[2].events[1].reopened,true);
  console.log('Legacy edit and recompletion');
  await button('Quick Add').click();
  const quick='Review the field kit';
  await page.getByLabel('Capture text').fill(quick);
  await action('Create task…').click();assert.deepEqual(await commands(),empty);
  await action('Add task').click();
  const quickState=await until(s=>s.tasks.some(t=>t.title===quick));
  assert.equal(quickState.quickText,'');fresh(quickState.tasks.at(-1));
  if(await dialog().isVisible())await action('Close dialog').click();
  await button('Inbox').click();
  const inbox=before.inbox[0].text;
  await action(inbox).click();
  await action('Create task…').click();assert.deepEqual(await commands(),empty);
  await action('Add task').click();
  const filed=await until(s=>!s.inbox.length && s.tasks.some(t=>t.title===inbox));
  await action('Close').click();await closed();
  assert.equal(filed.tasks.length,created.tasks.length+2);
  receipt.captures=filed.tasks.slice(-2);
  assert.deepEqual(receipt.captures.map(t=>t.title),[quick,inbox]);
  receipt.captures.forEach(fresh);
  receipt.taskOrder=filed.tasks.map(t=>t.id);
  console.log('Quick Add and Inbox');

  await row(ids.bound).locator('.task-row-location').press('Enter');
  await page.locator('.desk .document-tab button[data-path="'+attached+'"]').waitFor();
  receipt.attached={path:attached,owner:await page.locator('.desk-rail [data-folder]').first().getAttribute('data-folder')};
  assert.equal(receipt.attached.owner,project);
  await button('Home').click();
  await page.locator('.collection-card[data-path="'+project+'"]').click();
  const files=page.locator('.workspace-work > .files').first().locator('.folder-browser');
  await files.locator('.file-tree > [data-folder="'+project+'"]').press('Enter');
  await files.locator('[data-tree-path="'+folder+'"]').press('Enter');
  const file=files.locator('.file-row[data-path="'+attached+'"]');
  await file.waitFor();
  const marker=file.locator('.explorer-plan-marker[data-plan-level="indirect"]');
  await marker.waitFor();
  receipt.fileRelevance=['indirect'];
  for(const done of [true,false]){
    const s=await toggle(ids.bound,done);
    await file.waitFor();
    await marker.waitFor({state:done?'detached':'visible'});
    receipt.fileRelevance.push(done?'absent':'indirect');
    assert.deepEqual(s.plan,before.plan);assert.deepEqual(s.scheduledPlans,before.scheduledPlans);
    assert.deepEqual(get(s,ids.bound),{...get(before,ids.bound),done});
  }
  await button('Home').click();await group(ids.bound,'In Plan').waitFor();
  const after=await read();
  assert.deepEqual(after.history,before.history);
  assert.deepEqual(after.reports,before.reports);
  assert.deepEqual(after.activity.filter(e=>e.taskId===ids.first),before.activity.filter(e=>e.taskId===ids.first));
  assert.deepEqual(get(after,ids.first),get(before,ids.first));
  assert.deepEqual(get(after,ids.future),get(before,ids.future));
  assert.deepEqual(after.scheduledPlans,before.scheduledPlans);
  assert.deepEqual(after.plan,before.plan);
  receipt.after=snapshots(after);
  console.log('Attached Resource, Files relevance, active and scheduled Plans');
}

async function commitments(ids){
  const {app,page,button,action,dialog}=run;
  async function advance(time){
    await page.clock.setFixedTime(new Date(time));
    await app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},time);
  }
  const row=page.locator('.work-panel:visible .task-row[data-id="'+ids.bound+'"]').first();
  const plan=receipt.before.plan;
  await button('The Oath').click();
  await dialog().locator('[data-entry="'+plan.entries[0].id+'"]').press('Space');
  await action('Custom').click();await dialog().getByLabel('Custom minutes').fill('1');
  await action('Review your Oath').click();await action('Take the Oath').click();
  await row.locator('.task-relevance').waitFor();
  receipt.permissions=[];
  for(const fulfilled of [false,true]){
    const signed=await read();
    assert.equal(signed.oath.status,'active');
    assert.equal(!!signed.oath.fulfilledAt,fulfilled);
    assert.deepEqual(signed.oath.taskIds,[ids.bound]);
    assert.deepEqual(signed.scheduledPlans,receipt.before.scheduledPlans);
    await row.locator('.task-row-title .button.type-body').press('Enter');
    assert.equal(await action('Delete task').count(),0);
    await action('Cancel').press('Enter');
    const errors=await page.evaluate(async ids=>{
      const session=(await window.itacan.home()).library.session;
      const errors=[];
      for(const [op,data] of [['delete',{id:ids.bound}],['complete',{id:ids.outside,done:true}]]){
        try{await window.itacan.task(session,op,data);}catch(e){errors.push(e.message);}
      }
      return errors;
    },ids);
    assert.equal(errors.length,2);
    errors.forEach(msg=>assert.match(msg,/Oath/i));
    const s=await read();
    assert.deepEqual(s.tasks,receipt.after.tasks);
    assert.deepEqual(s.reports,receipt.before.reports);
    assert.deepEqual(s.oath.pledgedEntries,signed.oath.pledgedEntries);
    receipt.permissions.push({fulfilled,status:s.oath.status,errors,pledgedEntries:s.oath.pledgedEntries});
    if(!fulfilled){
      await advance(Date.parse(s.oath.endsAt)+1000);
      await button('The Oath · Fulfilled').waitFor();
    }
  }
  assert.deepEqual(receipt.permissions[0].pledgedEntries,receipt.permissions[1].pledgedEntries);
  console.log('Oath restrictions while active and fulfilled but continuing');
  await button('The Oath · Fulfilled').click();await action('End Oath').click();
  const ended=await until(s=>!s.oath);
  await action('Done').click();
  assert.deepEqual(ended.oathHistory[0].pledgedEntries,receipt.permissions[0].pledgedEntries);
  const scheduled=receipt.before.scheduledPlans[0];
  await advance(Date.parse(scheduled.assignedAt)+1000);
  await page.locator('.work-panel:visible [data-task-group="In Plan"] .task-row[data-id="'+ids.future+'"]').waitFor();
  const activated=await until(s=>s.plan?.id===scheduled.id);
  assert.equal(activated.scheduledPlans.length,0);
  assert.deepEqual(activated.plan.entries,scheduled.entries);
  assert.equal(activated.history[0].entries[0].ref,ids.bound);
  assert.deepEqual(activated.reports,receipt.before.reports);
  assert.deepEqual(activated.tasks,receipt.after.tasks);
  receipt.handoff=pick(activated,['plan','history','oathHistory']);
  console.log('Original pledge, closed Plan and activation of the scheduled Plan');
}

try{
  const ids=await seed(dir,theme),before=await read();
  receipt.ids=ids;
  assert.equal(before.plan.entries[0].ref,ids.bound);
  assert.equal(before.scheduledPlans[0].entries[0].ref,ids.future);
  assert.ok(before.reports[0].evidence.some(e=>e.action==='task'));
  await launch();await exercise(ids,before);
  await stop();
  receipt.restarts=0;
  for(let n=0;n<2;n++){
    await launch();
    assert.deepEqual(snapshots(await read()),receipt.after);
    receipt.restarts++;
    if(n===1)await commitments(ids);
    await stop();
  }
  await fs.writeFile(out('records.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log(theme,'passed');
}catch(error){
  if(run)console.error(run.errors,(await run.page.locator('body').innerText()).slice(-600));
  throw error;
}finally{
  await run?.stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
