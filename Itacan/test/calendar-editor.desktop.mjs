// Run from Itacan after npm run build. Optional argument saves PNGs and a JSON receipt.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash,randomUUID as uuid} from 'node:crypto';
import {build} from 'esbuild';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';
import {identity} from '../docs/phase-4h/implementation-review/measure.mjs';
import {oathReview} from '../contracts/oath-scope.cjs';
import {presentation} from './calendar-editor-layout.mjs';

const out=process.argv[2],temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-event-editor-'));
const library=path.join(temp,'Library');
const disk=async()=>JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));
const events=async()=>(await disk()).events || [];
const result={captures:[],checks:[]};
function passed(message){console.log(message);result.checks.push(message);}

// Append just the invocation to the renderer entry in memory. Keep the actual
// ctx, install path, Electron bridge, application CSS and main process intact.
async function mount(app,page) {
  const built=await build({entryPoints:['renderer/app.js'],outdir:'build/app/public',write:false,
    bundle:true,format:'esm',assetNames:'fonts/[name]-[hash]',
    loader:{'.woff2':'file','.woff':'file','.ttf':'file'},external:['/assets/*'],minify:true,legalComments:'eof',
    plugins:[{name:'event-visit',setup(builder){
      builder.onLoad({filter:/[\\/]renderer[\\/]app\.js$/},async({path:file})=>({
        contents:await fs.readFile(file,'utf8')+
          "\nimport {eventEditor} from './calendar/event-editor.js';"+
          "window.reviewEvent=id=>eventEditor(ctx,id);window.reviewReload=()=>ctx.reloadWork();"
      }));
    }}]});
  const js=built.outputFiles.find(file=>file.path.endsWith('app.js'));
  for(const file of built.outputFiles)if(file!==js)
    assert.ok(Buffer.from(file.contents).equals(await fs.readFile(file.path)),file.path);
  result.controlledEntry=createHash('sha256').update(js.contents).digest('hex');
  await app.evaluate((_,{file,text})=>{
    const files=process.getBuiltinModule('node:fs/promises'),read=files.readFile;
    files.readFile=async function(name,...args) {
      if(name!==file)return read.call(this,name,...args);
      files.readFile=read;
      return Buffer.from(text);
    };
  },{file:js.path,text:js.text});
  await page.reload();
  await page.locator('.calendar-agenda').waitFor();
  await page.waitForFunction(()=>!!window.reviewEvent);
}

let run;
try {
  if(out)await fs.mkdir(out,{recursive:true});
  await fs.mkdir(library);
  run=await desktop(temp,library);
  const {app,page,button,action,dialog}=run;
  const {served,electron,zoom}=await identity(page,app);
  const zone=await app.evaluate(()=>Intl.DateTimeFormat().resolvedOptions().timeZone);
  assert.equal(zone,'Europe/Stockholm','Run with the Stockholm fixture zone.');
  const cdp=await page.context().newCDPSession(page);
  const setZone=async timeZone=>{
    const observed=await app.evaluate((_,value)=>{
      process.env.TZ=value;
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    },timeZone);
    assert.equal(observed,timeZone);
    await cdp.send('Emulation.setTimezoneOverride',{timezoneId:timeZone});
  };
  await setZone(zone);
  Object.assign(result,{electron,served,zoom,zone});
  async function ordinary() {
    const {page}=run;
    const calendar=page.locator('.calendar-panel');
    await page.locator('.calendar-agenda').waitFor();
    assert.equal(await calendar.locator('.panel-actions button').count(),2);
    assert.equal(await calendar.locator('.event-agenda-list').count(),1);
    const events=await page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session).then(s=>s.events));
    const ids=await calendar.locator('[data-kind=event]').evaluateAll(nodes=>nodes.map(n=>JSON.parse(n.dataset.occurrence)[1]));
    assert.deepEqual([...new Set(ids)].sort(),events.map(e=>e.id).sort());
  }
  await ordinary();
  await mount(app,page);
  const editor=page.locator('dialog[open]:has(.event-form)');
  const label=name=>editor.getByLabel(name,{exact:true});
  const title=label('Title'),allDay=label('All day'),location=label('Location'),description=label('Description');
  const start=label('Start date'),end=label('End date'),from=label('Start time'),until=label('End time');
  const firstOffset=label('Start offset'),lastOffset=label('End offset');
  const click=name=>action(name).click();
  const focus=control=>control.evaluate(node=>node===document.activeElement);
  const settle=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const viewport=async(width=1200,height=900)=>{await page.setViewportSize({width,height});await settle();};
  const command=(group,action,data)=>page.evaluate(async({group,action,data})=>
    window.itacan[group]((await window.itacan.home()).library.session,action,data),{group,action,data});
  const reload=()=>page.evaluate(()=>window.reviewReload());
  async function preferences(theme='Classic Light',textSize='Standard',density='Comfortable'){
    await command('settings','save',{theme,textSize,density});await reload();await settle();
  }
  async function shot(key,target=editor){
    if(!out)return;
    await page.mouse.move(1,1);await settle();
    const file=key+'.png';
    await target.screenshot({path:path.join(out,file)});
    result.captures.push(file);
  }
  async function open(id,heading=id?'Edit event':'Add event'){
    await page.evaluate(id=>{window.visit=window.reviewEvent(id);},id);
    await editor.getByRole('heading',{name:heading,exact:true}).waitFor();
    await settle();
  }
  async function close(saved=false) {
    await editor.waitFor({state:'detached'});
    assert.equal(!!await page.evaluate(()=>window.visit),saved);
  }
  async function submit(name){await click(name);await close(true);}
  const error=text=>editor.locator('.form-error').filter({hasText:text}).waitFor();
  const cancel=async()=>{await click('Cancel');await close();};
  async function range(day,time,finalDay,finish){
    await start.fill(day);await end.fill(finalDay);await from.fill(time);await until.fill(finish);
  }
  await viewport();await preferences();
  await button('Settings').focus();
  await open();
  assert.ok(await focus(title));
  const today=await page.evaluate(()=>new Date().toLocaleDateString('sv-SE'));
  const defaults=await editor.locator('input,textarea').evaluateAll(nodes=>nodes.map(i=>i.type==='checkbox'?i.checked:i.value));
  assert.deepEqual(defaults,['',false,today,'',today,'','','']);
  result.defaults=defaults;
  await shot('light-add');
  await page.keyboard.press('Tab');assert.ok(await focus(allDay));
  await page.keyboard.press('Space');assert.ok(await from.isHidden() && await until.isHidden());
  await page.keyboard.press('Space');await page.keyboard.press('Tab');assert.ok(await focus(start));
  await title.fill('Draft');await from.fill('14:20');
  await page.keyboard.press('Escape');await close();
  assert.ok(await focus(button('Settings')));
  await open();await title.fill('Dismiss me');await click('Close dialog');await close();
  assert.deepEqual(await events(),[]);
  await preferences('Classic Dark');await open();await shot('dark-add');
  await title.fill('   ');await click('Add event');assert.ok(await focus(title));
  await title.fill('Bird survey');await click('Add event');assert.ok(await focus(from));
  await range('2026-12-11','14:20','2026-12-13','17:00');
  result.pickers=[];
  for(const [input,key] of [[start,'ArrowRight'],[from,'ArrowDown']]){
    const before=await input.inputValue();
    await input.press('Alt+ArrowDown');
    await page.waitForFunction(()=>!!document.querySelector('input:open'));
    await page.waitForTimeout(300);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.querySelector('input:open'));
    assert.ok(await editor.isVisible());
    const box=await input.locator('..').locator(':scope > .icon').boundingBox();
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
    await page.waitForFunction(()=>!!document.querySelector('input:open'));
    await page.waitForTimeout(300);
    await page.keyboard.press(key);await page.keyboard.press('Enter');
    await page.waitForFunction(()=>!document.querySelector('input:open'));
    const picked=await input.inputValue();
    await input.press('ArrowUp');
    const typed=await input.inputValue();
    result.pickers.push({name:await input.getAttribute('aria-label'),before,picked,typed});
    assert.notEqual(before,picked);assert.notEqual(typed,picked);
  }
  await from.press('Backspace');assert.ok(await from.evaluate(i=>i.validity.badInput));
  await click('Add event');assert.ok(await focus(from));
  await click('Remove start time');assert.equal(await from.inputValue(),'');
  await from.fill('10:20');await start.press('Backspace');
  assert.ok(await start.evaluate(i=>i.validity.badInput));
  await click('Remove start date');assert.ok(await from.isDisabled());
  assert.equal(await from.inputValue(),'');assert.equal(await until.inputValue(),'17:00');
  await start.fill('2026-12-10');assert.ok(await from.isEnabled());
  await click('Remove end date');assert.ok(await until.isDisabled());assert.equal(await until.inputValue(),'');
  await end.fill('2026-12-11');await from.fill('19:30');await until.fill('00:00');
  await allDay.check();await allDay.uncheck();
  assert.deepEqual([await from.inputValue(),await until.inputValue()],['19:30','00:00']);
  await cancel();assert.deepEqual(await events(),[]);
  passed('Defaults, keyboard, native picker selection, Escape, partial fields, clearing, reversible modes and Cancel');

  await preferences();await open();
  await title.fill('Field recording');await location.fill('South observation deck');
  await description.fill('Record the dawn chorus.');await description.press('Enter');await page.keyboard.type('Check the windscreen before departure.');
  await range('2026-12-11','06:30','2026-12-11','06:30');
  await click('Add event');await error(/after the start/);await shot('invalid-range');
  await until.fill('05:00');await click('Add event');await error(/after the start/);
  await range('2026-03-29','02:15','2026-03-29','03:15');
  await click('Add event');await error(/Start time does not exist/);
  await from.fill('01:30');await until.fill('02:30');await click('Add event');await error(/End time does not exist/);
  assert.deepEqual(await events(),[]);
  await range('2026-12-11','06:30','2026-12-11','08:15');
  await title.press('Enter');await close(true);
  const [record]=await events();
  assert.equal(record.revision,0);assert.equal(record.timeZone,zone);
  assert.equal(record.description,'Record the dawn chorus.\nCheck the windscreen before departure.');
  await open(record.id);await shot('light-edit');await cancel();
  await preferences('Classic Dark');await open(record.id);await shot('dark-edit');
  await range('2026-12-11','23:30','2026-12-12','01:15');await submit('Save');
  await open(record.id);await shot('overnight');
  result.conversions={overnight:(await events())[0]};
  await until.fill('00:00');await submit('Save');
  result.conversions.midnight=(await events())[0];
  await open(record.id);await allDay.check();
  assert.deepEqual([await start.inputValue(),await end.inputValue()],['2026-12-11','2026-12-12']);
  await submit('Save');
  const midnight=(await events())[0];
  result.conversions.inclusive=midnight;
  assert.equal(midnight.id,record.id);assert.equal(midnight.end,'2026-12-13');assert.ok(!midnight.timeZone);
  await open(record.id);assert.equal(await end.inputValue(),'2026-12-12');
  await editor.getByText('The end date is included.').waitFor();
  await shot('all-day');await allDay.uncheck();
  assert.equal(await from.inputValue(),'');assert.equal(await until.inputValue(),'');
  await range('2026-12-11','06:30','2026-12-11','08:15');await submit('Save');
  assert.equal((await events())[0].id,record.id);assert.equal((await events())[0].revision,4);
  await preferences();await open();await title.fill('Equipment return');await allDay.check();
  await start.fill('2024-02-29');await end.fill('2024-02-28');await click('Add event');await error(/on or after/);
  await end.fill('2024-02-29');await allDay.uncheck();
  await from.fill('18:30');await from.press('Backspace');
  assert.ok(await from.evaluate(i=>i.validity.badInput));
  await allDay.check();await submit('Add event');
  const single=(await events())[1];
  assert.equal(single.end,'2024-03-01');assert.ok(!('location' in single || 'description' in single || 'timeZone' in single));
  await open(single.id);assert.equal(await end.inputValue(),'2024-02-29');
  await end.fill('2024-03-01');await submit('Save');
  assert.equal((await events())[1].end,'2024-03-02');
  passed('Timed and all-day creation, past and future edits, overnight and midnight conversions, inclusive ends, gaps and positive durations');


  await open();await title.fill('Bird survey');
  await range('2026-10-25','02:30','2026-10-25','02:30');
  await click('Add event');assert.ok(await focus(firstOffset));
  const options=await firstOffset.locator('option').evaluateAll(nodes=>nodes.map(n=>[n.text,n.value]));
  assert.equal(options.length,3);assert.equal(options[0][1],'');
  const early=options[1][1],late=options[2][1];
  await firstOffset.selectOption(early);await click('Add event');assert.ok(await focus(lastOffset));
  await lastOffset.selectOption(early);await click('Add event');await error(/after the start/);
  await firstOffset.selectOption(late);await click('Add event');await error(/after the start/);
  await firstOffset.selectOption(early);await lastOffset.selectOption(late);
  await from.fill('02:35');assert.equal(await firstOffset.inputValue(),'');assert.equal(await lastOffset.inputValue(),late);
  await from.fill('02:30');await firstOffset.selectOption(early);
  await end.fill('2026-10-26');assert.ok(await lastOffset.isHidden());
  await end.fill('2026-10-25');assert.equal(await lastOffset.inputValue(),'');
  await lastOffset.selectOption(late);await allDay.check();assert.equal(await editor.locator('select:visible').count(),0);
  await allDay.uncheck();assert.equal(await firstOffset.inputValue(),'');assert.equal(await lastOffset.inputValue(),'');
  await firstOffset.selectOption(early);await lastOffset.selectOption(late);
  await shot('repeated-hour');await submit('Add event');
  const fold=(await events())[2];assert.equal(fold.start,early);assert.equal(fold.end,late);
  await open(fold.id);
  assert.deepEqual([await firstOffset.inputValue(),await lastOffset.inputValue()],[early,late]);
  await location.fill('Eastern ridge');await location.press('Enter');await close(true);
  const updated=(await events())[2];assert.equal(updated.start,early);assert.equal(updated.end,late);
  result.repeatedHour={options,stored:[updated.start,updated.end]};
  await setZone('America/New_York');await open(record.id);
  await editor.getByText('Times in Europe/Stockholm · Device time zone is America/New_York').waitFor();
  assert.equal(await from.inputValue(),'06:30');await shot('entry-zone');
  await until.fill('09:00');await submit('Save');
  const travel=(await events())[0];
  assert.equal(travel.timeZone,zone);assert.equal(travel.start,record.start);assert.equal(travel.end,'2026-12-11T08:00:00.000Z');
  result.travel={device:'America/New_York',entry:travel.timeZone,start:travel.start,end:travel.end};
  await open(single.id);await allDay.uncheck();
  await range('2024-02-29','23:30','2024-03-03','00:20');await submit('Save');
  const multi=(await events())[1];
  assert.equal(multi.timeZone,'America/New_York');assert.equal(multi.id,single.id);
  assert.equal(multi.start,'2024-03-01T04:30:00.000Z');assert.equal(multi.end,'2024-03-03T05:20:00.000Z');
  result.conversions.timedAfterTravel=multi;
  await open(single.id);await allDay.check();await submit('Save');
  assert.equal((await events())[1].end,'2024-03-04');
  await setZone(zone);
  passed('Independent repeated-hour choices, invalidation, retained instants and original-zone editing after travel');

  // Inject faults at the same final rename used by the production transaction.
  async function fault(mode) {
    await app.evaluate((_,{file,mode})=>{
      const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
      fs.rename=async function(from,to) {
        if(to!==file)return rename.call(this,from,to);
        fs.rename=rename;
        if(mode==='hold') {
          await new Promise(resolve=>globalThis.resumeSave=resolve);
          return rename.call(this,from,to);
        }
        if(mode==='after')await rename.call(this,from,to);
        throw Error('Simulated write failure '+mode+' replacement');
      };
    },{file:path.join(library,'itacan-work.json'),mode});
  }
  await open();await title.fill('Dawn census');await allDay.check();
  const before=await events();
  await fault('before');await click('Add event');await error(/before replacement/);
  assert.deepEqual(await events(),before);assert.equal(await title.inputValue(),'Dawn census');
  await title.fill('Dawn census II');await fault('after');await click('Add event');await error(/after replacement/);
  const uncertain=await events();assert.equal(uncertain.length,before.length+1);
  assert.equal(uncertain.at(-1).title,'Dawn census II');
  await submit('Add event');assert.deepEqual(await events(),uncertain);
  const target=uncertain.at(-1);
  await open(target.id);await title.fill('Edit once');
  await fault('after');await click('Save');await error(/after replacement/);
  await title.fill('Different terms');await click('Save');await error(/changed or was deleted/);
  assert.equal((await events()).at(-1).title,'Edit once');
  await title.fill('Edit once');
  await submit('Save');
  const once=(await events()).at(-1);assert.equal(once.revision,1);assert.equal(once.id,target.id);
  await open(once.id);await title.fill('Held');await fault('hold');
  await action('Save').evaluate(node=>{node.click();node.click();node.form.requestSubmit();});
  for(let n=0;n<50 && !await app.evaluate(()=>!!globalThis.resumeSave);n++)await page.waitForTimeout(30);
  assert.ok(await editor.locator('form').evaluate(f=>f.inert));
  await page.keyboard.press('Escape');assert.ok(await editor.isVisible());
  assert.equal((await events()).at(-1).revision,1);
  await app.evaluate(()=>globalThis.resumeSave());await close(true);
  const held=(await events()).at(-1);assert.equal(held.revision,2);
  const direct=(action,data)=>command('event',action,{...data,operationId:uuid()});
  const change={id:held.id,expectedRevision:held.revision,title:'Newer record',allDay:true,startDay:today,endDay:today};
  await open(held.id);await title.fill('Stale');
  await direct('edit',change);await click('Save');await error(/changed or was deleted/);
  assert.equal(await title.inputValue(),'Stale');
  assert.equal((await events()).at(-1).title,'Newer record');
  await click('Delete');await click('Delete');await error(/changed or was deleted/);
  await cancel();await open(held.id);assert.equal(await title.inputValue(),'Newer record');
  await direct('delete',{id:held.id,expectedRevision:3});
  await click('Save');await error(/changed or was deleted/);await cancel();
  await assert.rejects(page.evaluate(id=>window.reviewEvent(id),held.id),/deleted/);
  passed('Pre-commit failure, changed draft, lost create and edit acknowledgements, pending exclusion, stale and deleted records');

  await open(single.id);await click('Delete');
  const confirm=page.getByRole('dialog',{name:'Delete event?'});
  await confirm.waitFor();assert.ok(await focus(action('Cancel')));
  await shot('delete',confirm);
  await page.keyboard.press('Escape');await confirm.waitFor({state:'detached'});
  assert.ok(await focus(action('Delete')));
  await click('Delete');await click('Cancel');assert.ok(await focus(action('Delete')));
  assert.ok((await events()).find(e=>e.id===single.id));
  await click('Delete');await fault('after');await click('Delete');await error(/after replacement/);
  await click('Delete');await click('Delete');await close(true);
  assert.ok(!(await events()).find(e=>e.id===single.id));
  passed('Confirmed whole-event deletion, safe focus, cancellation, Escape, focus return and retry after lost acknowledgement');

  await presentation({cdp,page,editor,record,label,shot,button,action,open,preferences,cancel,viewport,settle,result});
  passed('Reversible geometry, both densities, native segment fit, long input, fixed edges and Task editor regression');

  await button('Expand Plan').click();
  await button('Planner').click();
  await dialog().getByLabel('Planner date').fill('2027-10-31');await click('New Plan');
  const plannerTime=dialog().getByLabel('Starting time',{exact:true}),offset=dialog().getByLabel('Clock offset');
  await plannerTime.fill('02:30');await offset.waitFor();
  assert.equal(await offset.inputValue(),'');assert.equal(await offset.locator('option').count(),3);
  await offset.selectOption({index:2});assert.equal(await offset.inputValue(),'2027-10-31T01:30:00.000Z');
  await plannerTime.fill('03:30');await offset.waitFor({state:'hidden'});
  await click('Cancel');await page.keyboard.press('Escape');
  await page.locator('.planner-body').waitFor({state:'detached'});
  await button('Collapse Plan').click();
  assert.equal((await disk()).scheduledPlans.length,0);
  passed('Planner kept its own inputs and selected the second repeated hour without committing a draft');

  // A bound editor and any nested confirmation must both cease to be usable.
  await open(record.id);await title.fill('Unsaved, before Oath');await click('Delete');
  await confirm.waitFor();
  const oathStart=async()=>{
    const plan=(await command('plan','start',{newId:uuid(),operationId:uuid(),note:'Field session',
      items:[{kind:'workspace',ref:'Resources/Research'}]}));
    const entryIds=[plan.plan.entries[0].id];
    return (await command('oath','start',{operationId:uuid(),planId:plan.plan.id,expectedRevision:0,
      entryIds,minutes:1,nextStart:null,review:oathReview(plan,plan.plan,entryIds)})).oath;
  };
  const oath=await oathStart();
  await reload();await close();await confirm.waitFor({state:'detached'});
  assert.equal((await events())[0].title,record.title);
  const readonly=async(phase)=>{
    await assert.rejects(page.evaluate(()=>window.reviewEvent()),/read-only/);
    await open(record.id,'Event details');
    const actual=await editor.locator('dd').allTextContents();
    assert.equal(actual[0],record.title);assert.equal(actual[1],'No');
    assert.match(actual[2],/2026-12-11.*06:30/);assert.match(actual[3],/2026-12-11.*09:00/);
    assert.deepEqual(actual.slice(4),[zone,record.location,record.description]);
    assert.deepEqual(await editor.locator('footer button').allTextContents(),['Close']);
    assert.equal(await editor.locator('input,textarea,select,.destructive-entry,[data-submit-action]').count(),0);
    assert.equal(await editor.locator('dd').last().evaluate(n=>{
      const range=document.createRange();range.selectNodeContents(n);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
      const value=selection.toString();selection.removeAllRanges();return value;
    }),record.description);
    if(phase==='active')await shot('details');
    for(const action of ['create','edit','delete'])
      await assert.rejects(direct(action,{...change,id:record.id,expectedRevision:travel.revision}),/read-only/);
    await click('Close');await close();
    result[phase]=actual;
  };
  await readonly('active');
  await app.evaluate((_,at)=>{globalThis.reviewTime=at;},Date.parse(oath.endsAt));
  await page.clock.setFixedTime(new Date(oath.endsAt));await reload();
  assert.ok((await disk()).oath.fulfilledAt);
  await preferences('Classic Dark');await readonly('continuing');
  await open(fold.id,'Event details');
  assert.match(await editor.innerText(),/GMT\+02:00[\s\S]*GMT\+01:00/);
  await page.keyboard.press('Escape');await close();
  await command('oath','end',{id:oath.id,operationId:uuid()});await reload();
  await open(record.id);assert.equal(await title.inputValue(),record.title);
  await location.fill('South deck');await submit('Save');
  assert.equal((await events())[0].location,'South deck');
  passed('Oath scope withdrawal including nested confirmation, selectable details, active and continuing write denial and release');

  await open();const words='Kingfisher habitat '.repeat(22).trim();
  await title.fill(words);await location.fill('W'.repeat(250));
  await description.fill((words+'\n').repeat(6).trim());await allDay.check();await submit('Add event');
  const long=(await events()).at(-1);
  await open();await title.fill('Withdraw this draft');
  const active=(await disk()).plan,entryIds=[active.entries[0].id];
  const again=(await command('oath','start',{operationId:uuid(),planId:active.id,expectedRevision:active.revision,
    entryIds,minutes:1,nextStart:null,review:oathReview(await disk(),active,entryIds)})).oath;
  await reload();await close();
  await preferences('Classic Dark','Extra large','Compact');await viewport(400,680);
  await open(long.id,'Event details');
  assert.deepEqual(await editor.locator('dd').allTextContents(),[long.title,'Yes',long.start,long.start,long.location,long.description]);
  assert.ok(await editor.locator('dl').evaluate(n=>n.scrollWidth===n.clientWidth && n.offsetHeight>n.parentElement.clientHeight));
  await page.keyboard.press('Shift+Tab');
  assert.ok(await focus(editor.getByRole('region',{name:'Event information'})));
  await page.keyboard.press('End');
  await page.waitForFunction(()=>document.querySelector('.event-form').scrollTop>0);
  await click('Close');await close();
  await app.evaluate((_,at)=>{globalThis.reviewTime=at;},Date.parse(again.endsAt));
  await page.clock.setFixedTime(new Date(again.endsAt));await reload();
  await command('oath','end',{id:again.id,operationId:uuid()});await reload();
  assert.equal((await events()).length,3);
  assert.deepEqual((await disk()).activity || [],[]);assert.deepEqual((await disk()).reports || [],[]);
  await viewport();await preferences();await ordinary();
  passed('Add draft withdrawal, long all-day inspection, no unintended event, activity or report, ordinary Home retained');

  const saved=await events();
  await open(record.id);await title.fill('Wrong library');
  const other=path.join(temp,'Second');await fs.mkdir(other);
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},other);
  await page.evaluate(()=>window.itacan.chooseLibrary());
  await click('Save');await error(/library changed/);await cancel();
  assert.deepEqual(await events(),saved);
  assert.deepEqual(await page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session).then(s=>s.events)),[]);
  assert.deepEqual(run.errors,[]);
  await run.stop();run=null;
  // Verify a cold ordinary launch without the in-memory invocation or its Chromium cache.
  run=await desktop(temp,library,'restart');
  await ordinary();
  assert.equal(await run.page.evaluate(()=>typeof window.reviewEvent),'undefined');
  assert.deepEqual((await identity(run.page,run.app)).served,served);
  assert.deepEqual(await run.page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session).then(s=>s.events)),saved);
  assert.deepEqual(run.errors,[]);
  result.rendererErrors=run.errors;
  passed('Superseded library session rejected, second library untouched and cold ordinary restart with the original events');
  if(out)await fs.writeFile(path.join(out,'renderer.json'),JSON.stringify(result,null,2)+'\n');
} finally {
  await run?.stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
