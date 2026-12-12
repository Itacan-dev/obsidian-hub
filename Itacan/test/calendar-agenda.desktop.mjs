// Run from Itacan after npm run build. Optional directory receives real renderer PNGs and a receipt.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID as uuid,createHash} from 'node:crypto';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';
import {identity} from '../docs/phase-4h/implementation-review/measure.mjs';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {oathReview} from '../contracts/oath-scope.cjs';
import {localInstants,planKey} from '../contracts/plan-time.cjs';

const out=process.argv[2],temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-agenda-'));
const today='2026-12-10',tomorrow='2026-12-11',yesterday='2026-12-09',zone='Europe/Stockholm';
const when=(localTime,day=today,timeZone=zone)=>({day,localTime,timeZone,assignedAt:localInstants(day,localTime,timeZone)[0]});
const clock=(time,day)=>Date.parse(when(time,day).assignedAt);
const target=p=>({planId:p.id,expectedRevision:p.revision});
const ref=t=>({kind:'task',ref:t.id});
const record={checks:[],captures:[],geometry:[],rendererErrors:[]};
function passed(message){record.checks.push(message);console.log(message);}
const owner='Resources/Research';
const long='Compare the winter field observations with the annotated September survey before submitting the annual report';
const privateName='Restricted species inventory and unpublished cross-site observations';
async function seed(name){
  const dir=path.join(temp,name);
  await fs.mkdir(dir);
  const library=await openLibrary(dir,true);
  let now=clock('08:00');
  const store=new LibraryWork(library,false,{now:()=>now});
  const command=(group,action,data)=>store.command(group,action,{...data,operationId:uuid()});
  const plan=(action,data)=>command('plan',action,data);
  const start=async(note,items=[])=>(await plan('start',{newId:uuid(),note,items})).plan;
  const schedule=async(note,at,items=[])=>{
    const newId=uuid();
    return (await plan('schedule',{newId,...at,note,items})).scheduledPlans.find(p=>p.id===newId);
  };
  const task=async(title,due=today,dueTime='',extra={})=>
    (await store.command('task','save',{title,owner,due,dueTime,...extra})).tasks.at(-1);
  const event=(title,time,end,day=today,last=day)=>command('event','create',
    {title,allDay:false,start:{day,time},end:{day:last,time:end},location:'North station',description:'Meet at the main entrance.'});
  const allDay=(title,startDay=today,endDay=startDay)=>command('event','create',{title,allDay:true,startDay,endDay});
  return {library,dir,store,plan,start,schedule,task,event,allDay,at:(time,day)=>{now=clock(time,day);}};
}
async function inspect(f,run){
  const ui=await desktop(temp,f.dir,path.basename(f.dir)+'-profile');
  const {app,page,button,action,dialog,errors}=ui;
  const panel=page.locator('.calendar-panel:not(.panel-motion-slot)'),body=panel.locator('.calendar-agenda');
  const plus=button('Create in Calendar',panel),menu=page.getByRole('menu',{name:'Create in Calendar'});
  const row=(title,day)=>body.locator((day?'[data-day="'+day+'"] ':'')+'.agenda-entry').filter({has:page.getByText(title,{exact:true})});
  const field=name=>dialog().getByLabel(name,{exact:true});
  const heading=name=>dialog().getByRole('heading',{name,exact:true}).waitFor();
  const closed=()=>page.locator('dialog[open]').waitFor({state:'detached'});
  const click=name=>action(name).click();
  const close=async(name='Close dialog')=>{await click(name);await closed();};
  const settle=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const viewport=async(width=1320,height=960)=>{await page.setViewportSize({width,height});await settle();};
  const work=()=>page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));
  const command=(group,action,data)=>page.evaluate(async({group,action,data})=>
    window.itacan[group]((await window.itacan.home()).library.session,action,data),{group,action,data});
  async function wake(time,day=today){
    const value=time && clock(time,day);
    if(value)await page.clock.setFixedTime(new Date(value));
    await page.evaluate(()=>{window.updated=false;document.addEventListener('itacan-work-updated',()=>{window.updated=true;},{once:true});});
    await app.evaluate(({powerMonitor},value)=>{if(value)globalThis.reviewTime=value;powerMonitor.emit('resume');},value);
    await page.waitForFunction(()=>window.updated);await settle();
  }
  async function preferences(theme='Classic Light',textSize='Standard',density='Comfortable',motion='System'){
    await command('settings','save',{theme,textSize,density,motion});await wake();
  }
  async function choose(label,name){
    await plus.click();await menu.getByRole('menuitem',{name:label,exact:true}).click();await heading(name);await settle();
  }
  async function shot(key,caption,area=panel){
    if(!out)return;
    await page.mouse.move(1,1);await settle();
    const file=key+'.png',bytes=await area.screenshot({path:path.join(out,file)});
    record.captures.push({file,caption,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),
      sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  const motionDone=async()=>{
    await page.locator('.dashboard-panels[data-panel-moving]').waitFor({state:'detached'});await settle();
  };
  const toggle=async(expand=true)=>{
    await button((expand?'Expand':'Collapse')+' Calendar',panel).click();await motionDone();
    assert.equal(await panel.evaluate(n=>n.hasAttribute('data-expanded')),expand);
  };
  const focus=node=>node.evaluate(n=>document.activeElement===n);
  const position=()=>body.evaluate(n=>n.scrollTop);
  const scroll=async top=>{await body.evaluate((n,y)=>{n.scrollTop=y;},top);await settle();await settle();};
  const offset=node=>node.evaluate(n=>n.getBoundingClientRect().top-n.closest('.calendar-agenda').getBoundingClientRect().top);
  const back=button('Back to today',panel);
  try{
    await body.waitFor();await viewport();
    const {served,electron,zoom}=await identity(page,app);
    if(record.served)assert.deepEqual(served,record.served);
    Object.assign(record,{served,electron,zoom,zone});
    assert.equal(await page.evaluate(()=>Intl.DateTimeFormat().resolvedOptions().timeZone),zone);
    assert.equal(await page.evaluate(()=>typeof window.itacanCalendar),'undefined');
    await run({...ui,panel,body,plus,menu,row,field,heading,closed,click,close,settle,viewport,work,command,wake,preferences,
      choose,shot,motionDone,toggle,focus,position,scroll,offset,back});
    record.rendererErrors.push(...errors);assert.deepEqual(errors,[]);
  }catch(error){
    console.error('Renderer errors',errors,'Dialog',await dialog().allTextContents(),'Message',await page.locator('#message').allTextContents());
    throw error;
  }finally{await ui.stop();}
}

async function positioning(){
  const f=await seed('positioning');
  for(let i=0;i<10;i++)await f.event('Log '+i,'0'+i+':00','0'+i+':15');
  const first=await f.task('Next reading',today,'10:01');
  for(let i=0;i<9;i++)await f.allDay('Survey '+i);
  await inspect(f,async({app,page,panel,body,row,work,command,wake,shot,settle,scroll,position,offset,back,toggle,focus})=>{
    const height=()=>body.evaluate(n=>n.clientHeight);
    const bottom=async node=>Math.round(await offset(node)+(await node.boundingBox()).height);
    const one=await position();
    assert.ok(one>0);assert.ok(Math.abs(await bottom(row('Next reading'))-await height())<=1);
    // The second eligible start is separated by nine already-underway all-day events.
    await command('event','create',{title:'Next stop',allDay:true,startDay:'2027-01-04',endDay:'2027-01-04',operationId:uuid()});
    await wake();await page.reload();await body.waitFor();await settle();
    assert.ok(Math.abs(await position()-one)<2);
    await toggle();assert.ok(await bottom(row('Next stop'))<=await height()+1);
    await toggle(false);assert.ok(Math.abs(await position()-one)<2);
    const extra=(await command('task','save',{title:'Second reading',owner,due:today,dueTime:'10:02'})).tasks.at(-1);
    await wake();assert.ok(Math.abs(await position()-one)<2);
    await back.click();await settle();
    assert.ok(Math.abs(await bottom(row('Second reading'))-await height())<=1);
    const two=await position();
    assert.ok(two>one);
    await toggle();assert.ok(await position()<2);
    await toggle(false);assert.ok(Math.abs(await position()-two)<2);
    await scroll(0);await back.click();await settle();assert.ok(Math.abs(await position()-two)<2);
    record.positions={one,two,viewport:await height()};
    await shot('minimum','Dense morning · Minimum movement reveals the two upcoming readings under Today.');
    // Cross the renderer boundary without a command or a work-changed notification.
    const before=clock('10:01')-350;
    await page.clock.setFixedTime(new Date(before));
    await app.evaluate((_,value)=>{globalThis.reviewTime=value;},before);
    await wake();
    await row('Next reading').focus();await page.clock.setFixedTime(new Date(clock('10:01')+1));
    await row('Next reading').getByText('Overdue').waitFor();
    assert.ok(await focus(row('Next reading')));assert.ok(Math.abs(await position()-two)<2);
    await wake('10:01');
    await scroll(one);const anchor=row('Log 4');
    const beforeDelete=await offset(anchor);
    const old=(await work()).events.find(e=>e.title==='Log 4');
    await anchor.focus();
    await command('event','delete',{id:old.id,expectedRevision:old.revision,operationId:uuid()});await wake();
    assert.ok(await focus(row('Log 5')));assert.ok(Math.abs(await offset(row('Log 5'))-beforeDelete)<2);
    await command('task','complete',{id:first.id,done:true,expected:first});
    await command('task','complete',{id:extra.id,done:true,expected:extra});await wake();
    const last=(await work()).events.find(e=>e.title==='Next stop');
    await command('event','delete',{id:last.id,expectedRevision:last.revision,operationId:uuid()});await wake();
    if(await back.isVisible())await back.click();await settle();
    assert.ok(await position()<=1);
    passed('One, two and zero upcoming positions, distant second fallback, taller viewport, return action, live deadline timer and focused neighbor after deletion');
  });
}

async function creation(){
  const f=await seed('creation');
  await f.task('Start only','','',{start:today});
  await inspect(f,async({app,page,panel,body,button,action,menu,plus,row,field,dialog,work,command,wake,heading,closed,click,close,choose,shot,settle,focus,position,scroll,offset,back,toggle})=>{
    assert.equal(await panel.locator('.agenda-empty-day').innerText(),'No entries');
    assert.doesNotMatch(await panel.innerText(),/Start only|Next week|Connect calendar/);
    await shot('empty','An empty native Calendar. The task with only Start stays in Tasks.');
    await choose('New Plan','Planner');
    await field('Plan note').waitFor();
    assert.ok((await work()).plan.provisional);
    assert.equal(await body.locator('button').count(),0);
    await close();
    assert.equal((await work()).plan,null);
    await button('New plan').click();await field('Plan note').waitFor();await close();
    assert.equal((await work()).plan,null);
    await button('Add task',page.locator('.work-panel:not(.plan-panel)')).click();
    assert.equal(await action('Add due date').getAttribute('aria-expanded'),'false');await close('Cancel');
    await choose('New task','Add task');
    assert.equal(await action('Add due date').getAttribute('aria-expanded'),'true');
    assert.equal(await field('Due date').inputValue(),'');
    await field('Title').fill('Review bibliography');
    await shot('add-task','Calendar opens Add task with Due expanded and optional.',dialog());
    await close('Add task');
    assert.ok((await work()).tasks.some(t=>t.title==='Review bibliography' && !t.due));
    assert.equal(await body.locator('button').count(),0);
    passed('Empty, Start only, optional Due, undated task, abandoned provisional and ordinary Task and Plan creation defaults');
    const data={title:'Old notebook',allDay:true,startDay:'2026-03-15',endDay:'2026-03-15',operationId:uuid()};
    await command('event','create',data);await wake();
    await page.reload();await body.waitFor();await settle();
    assert.ok(await position()>0);assert.ok(Math.abs(await offset(body.locator('[data-day="'+today+'"]')))<2);
    await scroll(0);assert.ok(await back.isVisible());
    await shot('sparse','One earlier record and an empty Today. Unoccupied dates are omitted.');
    await choose('New event','Add event');
    assert.ok(!await field('All day').isChecked());
    for(const part of ['Start','End']){
      assert.equal(await field(part+' date').inputValue(),today);
      assert.equal(await field(part+' time').inputValue(),'');
    }
    await close('Cancel');assert.equal((await work()).events.length,1);
    await choose('New event','Add event');
    await field('Title').fill('Morning briefing');
    await field('Start time').fill('10:15');await field('End time').fill('10:45');
    await shot('add-event','Add event from an earlier date. The new timed draft uses Today.',dialog());
    await app.evaluate((_,file)=>{
      const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
      fs.rename=async function(from,to){
        if(to!==file)return rename.call(this,from,to);
        fs.rename=rename;
        throw Error('Simulated write failure');
      };
    },path.join(f.dir,'itacan-work.json'));
    await click('Add event');await dialog().getByText(/Simulated write failure/).waitFor();
    assert.equal((await work()).events.length,1);await close('Add event');
    assert.equal((await work()).events.length,2);
    assert.equal(await position(),0);
    await row('Morning briefing').press('Enter');await heading('Edit event');
    await field('Title').fill('Field briefing');await close('Save');
    await row('Field briefing').waitFor();assert.ok(await focus(row('Field briefing')));
    await row('Field briefing').click();await click('Delete');await heading('Delete event?');await click('Delete');await closed();
    assert.equal(await row('Field briefing').count(),0);
    await back.click();await settle();assert.ok(!await back.isVisible());
    passed('Past-only default, browsing, Today draft, cancellation, write failure, retry, keyboard edit, focus restoration and confirmed deletion');
    await scroll(0);await choose('New Plan','Planner');
    assert.equal(await field('Planner date').inputValue(),today);
    await field('Plan note').fill('Field preparations');
    await close();await row('Field preparations').waitFor();
    assert.ok(await row('Field preparations').locator('.agenda-state').innerText()==='Active');
    await choose('New Plan','Planner');
    await dialog().locator('.plan-card:has(.planner-start) textarea[data-control=note]').fill('Discarded field visit');await click('Cancel');await close();
    assert.equal(await row('Discarded field visit').count(),0);
    await choose('New Plan','Planner');
    await dialog().locator('.plan-card:has(.planner-start) textarea[data-control=note]').fill('Evening visit');
    await field('Starting time').fill('18:30');
    await shot('new-plan','The existing Planner draft with an active Plan already in place.',dialog());
    await click('Schedule');await row('Evening visit').waitFor();await close();
    assert.equal((await work()).scheduledPlans.length,1);
    await toggle();await choose('New task','Add task');await field('Title').fill('Submit log');
    await field('Due date').fill(today);await field('Due time').fill('11:00');await close('Add task');
    await row('Submit log').click();await heading('Edit task');assert.equal(await field('Title').inputValue(),'Submit log');
    await shot('edit-task','A deadline opens its existing Edit task window.',dialog());await close('Cancel');
    const task=async()=>(await work()).tasks.find(t=>t.title==='Submit log');
    for(const done of [true,false]){
      const expected=await task();await command('task','complete',{id:expected.id,expected,done});await wake();
      assert.equal(await row('Submit log').count(),done?0:1);
    }
    const expected=await task();
    await command('task','delete',{id:expected.id,expected});
    await row('Submit log').click();await row('Submit log').waitFor({state:'detached'});
    assert.equal(await dialog().count(),0);
    passed('Immediate Plan, discarded and committed schedules, expanded creation, timed task, Edit task, completion, reopening and stale deletion');
    await plus.click();await menu.waitFor();assert.equal(await menu.getByRole('menuitem').count(),3);await page.keyboard.press('Escape');
    await app.evaluate((_,file)=>{
      const fs=process.getBuiltinModule('node:fs/promises'),read=fs.readFile;
      fs.readFile=async function(name,...args){
        if(name!==file)return read.call(this,name,...args);
        fs.readFile=read;throw Error('Simulated read failure');
      };
    },path.join(f.dir,'itacan-work.json'));
    await plus.click();await body.getByText('Calendar unavailable').waitFor();assert.equal(await body.locator('button').count(),0);
    await wake();await row('Evening visit').waitFor();
    passed('Failed authoritative read withdraws the list, successful resume recovers it');
  });
}

async function mixed(){
  const f=await seed('mixed');
  await f.library.create('Projects','Shoreline','folder');
  const source='Resources/Research/Station log.md';
  await fs.writeFile(path.join(f.dir,source),'Field measurements');
  await f.store.command('layout','preset',{name:'Study',layout:{active:0,panes:[{tabs:[source],file:source,edit:false}]}});
  const first=await f.start('Field visit\nBring the survey map');
  f.at('08:15');
  await f.plan('reschedule',{...target(first),...when('14:00')});
  const old=f.store.latest.history[0];
  f.at('09:00');
  const active=await f.start('Map the transect');
  await f.event('Last ferry','22:00','00:00',yesterday,today);
  await f.event('Night survey','23:30','05:00',yesterday,tomorrow);
  await f.event('Team call','07:30','07:50');
  await f.task('Send route',today,'08:30');
  await f.event('Station open','09:45','11:30');
  await f.task(long,today,'10:30');
  await f.event('Field visit','14:00','15:00');
  await f.task('Field visit',today,'14:00');
  await f.task('File notes');
  await f.allDay('Survey week',today,'2026-12-12');
  await f.event('Water samples','17:00','18:00',tomorrow);
  await f.allDay('Equipment returned','2026-12-06');
  await f.allDay('Safety course','2026-12-07');
  await f.task('Check permission','2026-12-08','17:00');
  const remote=await f.schedule('Tokyo handover',when('01:20',tomorrow,'Asia/Tokyo'));
  await f.schedule('Prepare charts',when('18:30'));
  await inspect(f,async({app,page,panel,body,button,action,menu,plus,row,field,dialog,work,command,wake,heading,click,close,shot,settle,viewport,preferences,motionDone,toggle,focus,position,scroll,offset,back})=>{
    const todayRows=body.locator('[data-day="'+today+'"] .agenda-entry');
    assert.equal(await panel.count(),1);
    assert.deepEqual(await panel.locator('.panel-actions button').evaluateAll(nodes=>nodes.map(n=>n.title)),['Create in Calendar','Expand Calendar']);
    assert.deepEqual(await todayRows.evaluateAll(nodes=>nodes.map(n=>[n.dataset.kind,n.querySelector('.agenda-time').textContent])),[
      ['event','07:30'],['plan','08:00'],['task','08:30'],['plan','09:00'],['event','09:45'],['task','10:30'],
      ['event','14:00'],['plan','14:00'],['task','14:00'],['plan','17:20'],['plan','18:30'],['task','–'],['event','–'],['event','All day']]);
    assert.deepEqual(await row('Field visit').evaluateAll(nodes=>nodes.map(n=>n.dataset.kind)),['plan','event','plan','task']);
    assert.equal(await row('Last ferry').count(),1);
    assert.equal(await row('Night survey').count(),3);
    assert.equal(await row('Survey week').count(),3);
    assert.ok(!await back.isVisible());
    const measured=()=>panel.evaluate(panel=>{
      const list=panel.querySelector('.calendar-agenda'),group=list.querySelector('[aria-current=date]').parentElement;
      const row=group.querySelector('.agenda-entry'),state=group.querySelector('.agenda-state');
      const width=n=>n.getBoundingClientRect().width,height=n=>n.getBoundingClientRect().height;
      const rows=[...list.querySelectorAll('.agenda-entry')],title=n=>n.querySelector('.agenda-title');
      return {panel:width(panel),panelHeight:height(panel),viewport:list.clientHeight,day:width(group),heading:height(group.firstChild),
        row:height(row),time:width(row.firstElementChild),icon:width(row.querySelector('svg')),gap:getComputedStyle(row).columnGap,
        title:getComputedStyle(title(row)).fontSize,status:getComputedStyle(state).fontSize,scroll:list.scrollTop,
        overflow:list.scrollWidth-list.clientWidth,minTitle:Math.min(...rows.map(n=>width(title(n)))),
        titleSpread:Math.max(...rows.map(n=>title(n).getBoundingClientRect().x))-Math.min(...rows.map(n=>title(n).getBoundingClientRect().x))};
    });
    const restore=async()=>{if(await back.isVisible())await back.click();await settle();};
    const normal=await measured();
    record.compact=normal;
    const originalTop=await position();
    assert.ok(Math.abs(await offset(todayRows.nth(6))+normal.row-normal.viewport)<2 || Math.abs(await offset(body.locator('[data-day="'+today+'"]')))<2);
    await shot('light','Classic Light · Rescheduled, overdue, active, elapsed and upcoming records at the default position.');
    await plus.click();await menu.waitFor();assert.deepEqual(await menu.getByRole('menuitem').allTextContents(),['New event','New Plan','New task']);
    assert.deepEqual(await menu.locator('svg').evaluateAll(nodes=>nodes.map(n=>n.dataset.intent)),['panelCalendar','panelPlan','panelTasks']);
    await shot('menu','Calendar creation uses the three existing semantic identities.',page);
    await page.keyboard.press('Escape');assert.ok(await focus(plus));
    await row(long).focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
    const inspection=panel.locator('.agenda-full-title:popover-open');
    await inspection.waitFor();assert.equal(await inspection.textContent(),long);
    await shot('inspection','Keyboard inspection exposes a clipped title without adding another tab stop.',page);
    await page.keyboard.press('Escape');
    await restore();await plus.focus();await preferences('Classic Dark');await shot('dark','Classic Dark · Same records and chronology.');
    await toggle();record.expanded=await measured();
    assert.ok(!await back.isVisible());
    await shot('expanded-dark','Classic Dark · Continuous Agenda at the proposed centered width.');
    const strip=page.locator('.panel-switcher:visible');
    const destinations=async()=>strip.locator('button').evaluateAll(nodes=>nodes.map(n=>n.title));
    assert.deepEqual(await destinations(),['Calendar','Plan','Tasks','Workspaces','Progress']);
    for(const name of ['Plan','Tasks','Workspaces','Progress','Calendar']){
      await button(name,strip).click();await settle();assert.ok(await focus(button(name,strip)));
      assert.equal(await page.locator('.home-panels').getAttribute('data-expanded-panel'),name);
    }
    await preferences();await restore();
    await shot('expanded-light','Classic Light · A timed continuation and all-day dates below the timed entries.');
    await panel.evaluate(n=>n.style.setProperty('--agenda-expanded-width','none'));
    record.unconstrained=await measured();await shot('wide-trial','Width trial · The same expanded Agenda using the entire available width.');
    await panel.evaluate(n=>n.style.removeProperty('--agenda-expanded-width'));
    await toggle(false);assert.ok(Math.abs(await position()-originalTop)<2);
    await scroll(0);assert.ok(await back.isVisible());
    await shot('earlier','Earlier occupied dates. Back to today returns to the calculated default.');
    await toggle();assert.ok(await position()<2);
    await toggle(false);assert.ok(await position()<2);await restore();assert.ok(Math.abs(await position()-originalTop)<2);
    await scroll(originalTop+normal.row*3);
    const anchor=todayRows.nth(3);
    const before=await offset(anchor);
    await toggle();assert.ok(Math.abs(await offset(anchor)-before)<2);
    await toggle(false);assert.ok(Math.abs(await offset(anchor)-before)<2);
    await command('event','create',{title:'Early arrival',allDay:false,start:{day:today,time:'06:00'},end:{day:today,time:'06:30'},operationId:uuid()});
    await wake();assert.ok(Math.abs(await offset(row('Map the transect'))-before)<2);
    await restore();
    await panel.evaluate(panel=>{
      panel.querySelector('.panel-actions button:last-child').click();
      panel.querySelector('.panel-switcher button[aria-label=Tasks]').click();
    });
    await motionDone();
    assert.equal(await page.locator('.home-panels').getAttribute('data-expanded-panel'),'Tasks');
    await button('Calendar',strip).click();await toggle(false);
    const moving=await panel.evaluate(panel=>{
      const toggle=()=>panel.querySelector('.panel-actions button:last-child').click();
      toggle();const active=panel.hasAttribute('data-panel-moving');toggle();toggle();return active;
    });
    record.motionObserved=moving;
    await motionDone();assert.ok(await panel.evaluate(n=>n.hasAttribute('data-expanded')));
    await toggle(false);
    await preferences('Classic Light','Standard','Comfortable','Reduced');
    assert.equal(await panel.evaluate(n=>{n.querySelector('.panel-actions button:last-child').click();return n.hasAttribute('data-panel-moving');}),false);
    await toggle(false);
    passed('Simultaneous entries, exclusive midnight, spans, keyboard inspection, five Home destinations, default and browsing anchors, insertion, reversal and reduced motion');
    for(const theme of ['Classic Light','Classic Dark'])for(const text of ['Standard','Large','Extra large'])for(const density of ['Comfortable','Compact']){
      await viewport(400,800);await preferences(theme,text,density,'Reduced');await restore();
      const compact=await measured();assert.ok(compact.overflow<=1 && compact.minTitle>10 && compact.titleSpread<1,JSON.stringify(compact));
      if(theme==='Classic Dark' && text==='Extra large' && density==='Compact')await shot('constrained','400 px window · Classic Dark, Extra large text and Compact density.');
      assert.ok(Math.abs(await offset(body.locator('[data-day="'+today+'"]'))-
        Math.min(0,compact.viewport-compact.heading-8*compact.row-1))<2,JSON.stringify(compact));
      if(theme==='Classic Light' && text==='Standard' && density==='Compact')await shot('density','Compact density · Tighter vertical padding and the same aligned time lane.');
      await toggle();const expanded=await measured();
      const bounds=await panel.evaluate(n=>[n,...n.querySelectorAll('header,.panel-header-row,.panel-switcher,.panel-actions,.panel-actions button')].map(e=>[e.className,e.getBoundingClientRect().left,e.getBoundingClientRect().right,e.clientWidth,e.scrollWidth]));
      assert.ok(bounds.at(-1)[2]<=bounds[0][2],JSON.stringify(bounds));
      if(theme==='Classic Dark' && text==='Extra large' && density==='Compact'){
        await viewport(400,1500);
        await shot('narrow-expanded','Constrained expansion · The switch strip scrolls independently of the plus and collapse actions.');
      }
      assert.ok(expanded.overflow<=1 && expanded.minTitle>10 && expanded.titleSpread<1,JSON.stringify(expanded));
      record.geometry.push({theme,text,density,compact,expanded});
      await toggle(false);
    }
    passed('Measured compact and expanded layouts across two themes, three text sizes and both densities at a constrained window width');
    await viewport();await preferences();await restore();
    const selected=async(plan,title)=>{
      await heading('Planner');assert.equal(await field('Planner date').inputValue(),plan.day);
      const open=dialog().locator('.plan-card:has(.plan-card-toggle[aria-expanded=true])');
      assert.equal(await open.getAttribute('data-plan-key'),planKey(plan));
      assert.ok(await focus(open.locator('.plan-card-toggle')));
      if(title)await shot(title,title==='historical'?'Planner selects the exact recorded interval.':'Planner uses the original Tokyo date and clock.',dialog());
      await close();
    };
    await row('Field visit').first().press('Enter');await selected(old,'historical');
    await row('Field visit').nth(2).click();await selected(first);
    await row('Tokyo handover').click();await selected(remote,'original-zone');
    await row('Map the transect').click();await selected(active);
    for(const title of ['Night survey','Survey week'])for(const day of [yesterday,today,tomorrow,'2026-12-12']){
      const entry=row(title,day);
      if(!await entry.count())continue;
      await entry.click();await heading('Edit event');assert.equal(await field('Title').inputValue(),title);
      assert.equal(await field('Start date').inputValue(),title==='Night survey'?yesterday:today);
      if(title==='Night survey' && day===tomorrow)await shot('continuation','A continuation opens the full original interval.',dialog());
      await close('Cancel');assert.ok(await focus(entry));
    }
    passed('Exact historical and live same-ID routing, active appointment, assigned Tokyo date, timed and all-day occurrence routes and return focus');
    for(const name of ['Shoreline','Research']){
      await scroll(0);await button(name).click();await button('Expand Files').click();await motionDone();
      assert.deepEqual(await destinations(),['Files','Tasks','Progress']);
      await button('Home').click();await body.waitFor();await settle();assert.ok(!await back.isVisible());assert.ok(await position()>0);
    }
    passed('Unchanged Project and Resource switch strips and fresh Home default');
    const cdp=await page.context().newCDPSession(page);
    const changeZone=async timezoneId=>{
      await cdp.send('Emulation.setTimezoneOverride',{timezoneId});
      await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await settle();
    };
    await changeZone('America/New_York');
    assert.equal(await row('Tokyo handover').locator('.agenda-time').innerText(),'11:20');
    assert.equal(await row('Send route').locator('.agenda-time').innerText(),'08:30');
    await changeZone(zone);
    await wake('10:31');assert.equal(await row(long).locator('.agenda-state').innerText(),'Overdue');
    await wake('09:59');assert.equal(await row(long).locator('.agenda-state').count(),0);
    await wake('11:30');assert.ok(await row('Station open').evaluate(n=>n.classList.contains('elapsed')));
    // A Home layout command can reconcile a Plan without any Plan command or resume.
    await button('Presets').click();
    await page.getByRole('menuitem',{name:'Manage Study'}).click();
    await page.getByRole('menuitem',{name:'Rename'}).click();
    await field('Name').fill('Station desk');
    await page.clock.setFixedTime(new Date(clock('14:05')));
    await app.evaluate((_,value)=>{globalThis.reviewTime=value;},clock('14:05'));
    await close('Rename');await row('Field visit').nth(2).getByText('Active').waitFor();
    assert.equal((await work()).plan.id,first.id);
    await page.locator('.plan-panel .plan-card-note').filter({hasText:'Field visit'}).waitFor();
    passed('Home preset rename installs a reconciled Plan activation without a Plan command or resume');
    assert.equal(await row('Field visit').nth(2).locator('.agenda-state').innerText(),'Active');
    const plan=(await work()).plan;
    await command('plan','reschedule',{...target(plan),...when('16:00'),operationId:uuid()});await wake();
    assert.equal(await row('Field visit').count(),5);
    await wake('19:00');
    assert.equal(await row('Tokyo handover').locator('.agenda-state').innerText(),'Never activated');
    await scroll(await position()+await offset(row('Station open'))-normal.heading);
    await shot('history','Delayed wake · Historical outcomes are taken from the recorded Plan intervals.');
    await wake('00:01',tomorrow);
    assert.equal(await body.locator('.agenda-heading[aria-current=date]').evaluate(n=>n.parentElement.dataset.day),tomorrow);
    assert.equal(await row('File notes').locator('.agenda-state').innerText(),'Overdue');
    assert.equal(await row('Prepare charts').locator('.agenda-state').innerText(),'Day ended');
    passed('Renderer zone correction, civil deadlines, resume, reverse clock, event end, activation, rescheduling, Never activated and midnight');
  });
}

async function oath(){
  const f=await seed('oath');
  const privateTask=await f.task('Private deadline',today,'11:00',{owner:'Resources/Knowledge'});
  const selected=await f.task('Check station log',today,'10:40');
  await f.event('Lunch at the station','12:00','13:00');
  const history=await f.start('Private history');
  await f.plan('finish',target(history));
  f.at('09:30');
  const bound=await f.start('Record observations',[ref(selected)]);
  const due=await f.schedule(privateName,when('10:20'),[ref(privateTask)]);
  const next=await f.schedule('Private handoff',when('10:30'),[{kind:'workspace',ref:'Resources/Knowledge'}]);
  await f.schedule('Pack field kit',when('11:30'));
  await inspect(f,async({app,page,panel,body,button,action,menu,plus,row,field,dialog,work,command,wake,heading,click,close,choose,shot,settle,focus,back})=>{
    const pledge=async()=>{
      const entryIds=[bound.entries[0].id];
      const data={...target(bound),minutes:20,nextStart:due.assignedAt,entryIds,operationId:uuid(),review:oathReview(await work(),bound,entryIds)};
      return (await command('oath','start',data)).oath;
    };
    const restricted=async()=>{
      assert.doesNotMatch(await panel.evaluate(n=>n.outerHTML),/Private|Restricted species|unpublished/);
      assert.doesNotMatch(await panel.ariaSnapshot(),/Private|Restricted species|unpublished/);
      assert.doesNotMatch(await page.locator('.oath-due').evaluateAll(nodes=>nodes.map(n=>n.outerHTML).join('')),/Private|Restricted species/);
      assert.equal(await row('Pack field kit').count(),1);
      assert.equal(await row('Scheduled Plan').count(),2);
    };
    await row(privateName).focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
    await panel.locator('.agenda-full-title:popover-open').waitFor();
    await plus.click();await menu.waitFor();
    const oath=await pledge();await wake();await menu.waitFor({state:'detached'});
    await restricted();
    assert.ok(await focus(plus));
    const neutral=row('Scheduled Plan').first();
    assert.equal(await neutral.getAttribute('aria-disabled'),'true');await neutral.press('Enter');assert.equal(await dialog().count(),0);
    await shot('oath','Active Oath · Authorized event, task, note-only Plan and timing-only appointments.');
    await plus.click();await menu.waitFor();assert.deepEqual(await menu.getByRole('menuitem').evaluateAll(nodes=>nodes.map(n=>n.disabled)),[true,false,false]);
    await shot('oath-menu','New event is disabled while Plan and task creation remain available.',page);
    await page.keyboard.press('Escape');
    await choose('New Plan','Planner');assert.doesNotMatch(await dialog().evaluate(n=>n.outerHTML),/Restricted species|Private handoff/);
    await click('Cancel');await close();
    await choose('New task','Add task');await close('Cancel');
    await row('Pack field kit').click();await heading('Planner');
    assert.doesNotMatch(await dialog().evaluate(n=>n.outerHTML),/Restricted species|Private handoff/);await close();
    const details=async()=>{
      await row('Lunch at the station').click();await heading('Event details');
      assert.match(await dialog().innerText(),/Meet at the main entrance/);
      assert.equal(await dialog().locator('input,textarea,[data-submit-action]').count(),0);
      assert.equal(await action('Delete').count(),0);
    };
    await details();await shot('details','Read-only event inspection preserves the event identity and details.',dialog());await close();
    const event=(await work()).events[0];
    for(const action of ['create','edit','delete'])await assert.rejects(command('event',action,{id:event.id,expectedRevision:event.revision,operationId:uuid()}),/read-only/);
    passed('Active Oath, invalidated menu, restricted DOM and accessibility, neutral Planner siblings, permitted creation, event inspection and denied writes');
    await wake('10:20');await restricted();assert.ok((await work()).oath.fulfilledAt);
    await details();await close();
    await neutral.click();await heading('The Oath');assert.ok(await focus(action('Update Plan')));
    assert.doesNotMatch(await dialog().innerText(),/Restricted species/);
    await shot('handoff','Fulfilled and continuing · A due row opens the authorized Oath choices.',dialog());
    await click('Continue current Plan');await action('Continue current Plan').waitFor({state:'detached'});await close();
    assert.equal(await neutral.locator('.agenda-state').innerText(),'Deferred');
    await shot('deferred','Continue current Plan defers the first appointment. The protected Plan stays active.');
    await neutral.click();await heading('The Oath');assert.match(await dialog().innerText(),/Deferred until release/);await close();
    await wake('10:30');await restricted();
    await row('Scheduled Plan').last().click();await heading('The Oath');await click('Update Plan');
    await row('Private handoff').waitFor();await close();
    assert.equal((await work()).plan.id,next.id);
    assert.equal(await row('Check station log').count(),0);
    assert.equal(await row('Private deadline').count(),1);
    assert.equal(await row('Private history').count(),0);
    assert.equal((await work()).oath.id,oath.id);
    await shot('updated','Update Plan changes the permitted workspace and keeps the Oath in force.');
    await button('The Oath · Fulfilled').click();await click('End Oath');await row('Private history').waitFor();await close();
    assert.equal(await row(privateName).locator('.agenda-state').innerText(),'Never activated');
    await row('Lunch at the station').click();await heading('Edit event');await close('Cancel');
    passed('Fulfillment, Continue current Plan, deferred inspection, Update Plan with changed scope, explicit release and historical restoration');
  });
}

try{
  if(out)await fs.mkdir(out,{recursive:true});
  await positioning();
  await creation();
  await mixed();
  await oath();
  if(out)await fs.writeFile(path.join(out,'renderer.json'),JSON.stringify(record,null,2)+'\n');
}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
