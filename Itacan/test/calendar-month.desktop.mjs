// Run from Itacan after npm run build. Optional directory receives real renderer PNGs and a receipt.
import assert from 'node:assert/strict';
import path from 'node:path';
import {randomUUID as uuid} from 'node:crypto';
import {oathReview} from '../contracts/oath-scope.cjs';
import {planKey} from '../contracts/plan-time.cjs';
import {today,tomorrow,yesterday,zone,when,target,ref,record,passed,long,privateName,seed,inspect,runCalendar} from './calendar-driver.mjs';

function controls({panel,body,button,settle,offset}){
  const nav=panel.locator('.month-navigator'),grid=nav.getByRole('grid');
  const previous=button('Previous month',nav),next=button('Next month',nav);
  const disclosure=nav.locator('.month-disclosure');
  const date=day=>nav.locator('[data-date="'+day+'"]');
  const group=day=>body.locator('[data-day="'+day+'"]');
  const displayed=()=>nav.locator('.month-date').first().getAttribute('data-date').then(day=>day.slice(0,7));
  const viewed=()=>nav.locator('[aria-selected=true] button').getAttribute('data-date',{timeout:1500});
  const markers=()=>nav.locator('[data-occupied]').evaluateAll(nodes=>nodes.map(n=>n.dataset.date));
  const select=async day=>{
    await date(day).click();await settle();await settle();
    assert.equal(await viewed(),day);
    assert.ok(Math.abs(await offset(group(day)))<=1,'heading at top '+day);
  };
  const supplemental=()=>body.locator('.agenda-day:has(.agenda-empty-day):not(:has([aria-current=date]))').evaluateAll(nodes=>nodes.map(n=>n.dataset.day));
  const change=async n=>{
    for(let i=0;i<Math.abs(n);i++)await (n<0?previous:next).click();
    await settle();
  };
  return {nav,grid,previous,next,disclosure,date,group,displayed,viewed,markers,select,supplemental,change};
}

async function populated(name){
  const f=await seed(name);
  const start=await f.start('Field visit');
  f.at('08:15');await f.plan('reschedule',{...target(start),...when('14:00','2026-12-18')});
  f.at('09:00');await f.start('Map the transect');
  await f.event('Team call','07:30','07:50');
  await f.task('Send route',today,'08:30');
  await f.event('Station open','09:45','11:30');
  await f.task(long,today,'10:30');
  await f.event('Inspect the weather station','14:00','15:00');
  await f.task('File field notes');
  await f.allDay('Survey week',today,'2026-12-12');
  await f.event('Night survey','23:30','05:00',yesterday,tomorrow);
  await f.event('Last ferry','22:00','00:00','2026-12-03','2026-12-04');
  await f.allDay('Equipment returned','2026-11-26');
  await f.task('Send sample labels','2026-12-07');
  await f.task('Review temperature logs','2026-12-16','13:30');
  await f.event('Check the tide gauge','10:00','11:30','2026-12-16');
  await f.allDay('Winter break','2026-12-24','2026-12-26');
  await f.task('Submit annual report','2026-12-31','16:00');
  await f.event('New year count','23:00','02:00','2026-12-31','2027-01-01');
  await f.allDay('Fieldwork resumes','2027-01-11');
  return f;
}

async function browsing(){
  const f=await populated('browsing');
  await inspect(f,async ui=>{
    const {app,page,panel,body,work,command,button,focus,back,position,offset,preferences,settle,viewport,scroll,toggle,shot,choose,field,close,wake}=ui;
    const {nav,grid,previous,next,date,group,displayed,viewed,markers,select,supplemental,change}=controls(ui);
    await viewport(1320,1250);
    assert.ok(!await nav.isVisible());
    assert.equal(await panel.getByRole('grid').count(),0);
    await shot('compact','Compact Calendar remains Agenda-only.');
    await toggle();await grid.waitFor();
    assert.equal(await displayed(),'2026-12');
    assert.equal(await viewed(),today);
    assert.equal(await date(today).getAttribute('aria-current'),'date');
    assert.match(await date(today).getAttribute('aria-label'),/Thursday.*December.*10.*2026.*Today.*Viewed in Agenda.*Has entries/);
    const occupied=[3,7,9,10,11,12,16,18,24,25,26,31].map(n=>'2026-12-'+String(n).padStart(2,'0'));
    assert.deepEqual(await markers(),occupied);
    await shot('light','Classic Light · Today and the viewed date coincide. The Agenda combines all three kinds of entry.');
    await preferences('Classic Dark');await shot('dark','Classic Dark · The December grid and the same continuous Agenda.');
    await preferences();
    const before=await position(),revision=(await work()).revision;
    assert.ok(!await back.isVisible());
    await change(1);assert.equal(await displayed(),'2027-01');
    assert.deepEqual(await markers(),['2027-01-01','2027-01-11']);
    assert.equal(await position(),before);assert.ok(await back.isVisible());
    await shot('independent','Browse January independently while the Agenda stays in December.');
    await change(-1);assert.equal(await displayed(),'2026-12');
    await change(1);await wake();await viewport(1260,1220);
    assert.equal(await displayed(),'2027-01');assert.equal(await position(),before);
    await back.click();await settle();assert.equal(await displayed(),'2026-12');
    assert.equal(await position(),before);assert.ok(!await back.isVisible());
    await select('2026-12-16');await shot('occupied','A selected date with a morning event and a deadline. Today retains its outline.');
    assert.equal(await body.locator('.agenda-day').count(),occupied.length+3);
    await select('2026-12-13');assert.deepEqual(await supplemental(),['2026-12-13']);
    assert.deepEqual(await markers(),occupied);
    await shot('empty-day','The inserted empty Sunday sits before the next occupied date. It has no dot.');
    await select('2026-12-14');assert.deepEqual(await supplemental(),['2026-12-14']);
    await change(-1);await select('2026-11-01');
    assert.deepEqual(await supplemental(),['2026-11-01']);
    assert.equal(await body.locator('.agenda-day').first().getAttribute('data-day'),'2026-11-01');
    await shot('before','November 1 precedes the earliest entry. Later records remain reachable.');
    await change(2);await select('2027-01-01');
    assert.equal(await group('2027-01-01').locator('.agenda-state').innerText(),'Continued');
    await shot('january','January 1 · An overnight event continues over the year boundary.');
    await select('2027-01-11');assert.equal(await supplemental().then(days=>days.length),0);
    await shot('last','The final occupied date can reach the top of the Agenda.');
    await change(1);assert.deepEqual(await markers(),[]);
    await select('2027-02-15');assert.equal(await nav.locator('.month-week:not(.type-meta)').count(),4);
    await shot('empty-month','February 2027 · A four-week month beyond all entries. Only the selected empty date is added.');
    await toggle(false);assert.ok(!await nav.isVisible());assert.ok(Math.abs(await offset(group('2027-02-15')))<=1);
    await toggle();assert.equal(await viewed(),'2027-02-15');
    const strip=page.locator('.panel-switcher:visible');
    await button('Tasks',strip).click();await button('Calendar',strip).click();await settle();
    assert.equal(await viewed(),'2027-02-15');assert.ok(Math.abs(await offset(group('2027-02-15')))<=1);
    assert.equal((await work()).revision,revision,'navigation has no persistent effects');
    await choose('New event','Add event');assert.equal(await field('Start date').inputValue(),today);await close('Cancel');
    assert.equal(await viewed(),'2027-02-15');
    await scroll(await position()-48);
    assert.deepEqual(await supplemental(),[]);assert.equal(await displayed(),'2027-01');
    await change(1);await scroll(0);assert.equal(await displayed(),'2026-11');
    await back.click();await settle();assert.equal(await position(),before);
    passed('December and January, independent arrows, occupied, empty and out-of-range jumps, one transient group, no writes, Today creation, expansion and switching');
    await select('2026-12-13');
    await command('event','create',{title:'Ad hoc survey',allDay:true,startDay:'2026-12-13',endDay:'2026-12-13',operationId:uuid()});
    await wake();assert.deepEqual(await supplemental(),[]);assert.equal(await group('2026-12-13').count(),1);
    assert.ok((await markers()).includes('2026-12-13'));assert.equal(await viewed(),'2026-12-13');
    await change(1);
    const mark=await offset(group('2026-12-13'));
    await command('event','create',{title:'Earlier entry',allDay:true,startDay:'2026-12-05',endDay:'2026-12-05',operationId:uuid()});
    await wake();assert.equal(await displayed(),'2027-01');
    assert.ok(Math.abs(await offset(group('2026-12-13'))-mark)<=1);
    await preferences('Classic Dark','Large','Compact','Reduced');
    assert.equal(await displayed(),'2027-01');await select('2027-01-01');
    await scroll(await position()-85);assert.equal(await displayed(),'2026-12');
    assert.equal(await viewed(),'2026-12-31');
    await change(1);await body.hover();await page.mouse.wheel(0,-140);await settle();
    await page.waitForFunction(()=>document.querySelector('.month-date')?.dataset.date.startsWith('2026-12'));
    await select('2026-12-22');await toggle(false);await button('Research').click();await button('Home').click();await body.waitFor();
    await toggle();assert.deepEqual(await supplemental(),[]);assert.ok(!await back.isVisible());
    assert.equal(await viewed(),today);
    passed('Temporary date promoted on insert, record and preference changes preserve independent month and anchor, deliberate scroll follows, fresh Home reset');
  });
}

async function keyboard(){
  const f=await populated('keyboard');
  await inspect(f,async ui=>{
    const {app,page,panel,body,button,position,offset,focus,back,settle,toggle,shot,viewport,preferences,wake,command,scroll}=ui;
    const {nav,grid,next,previous,date,group,displayed,viewed,markers,change,select,supplemental,disclosure}=controls(ui);
    await viewport(1320,1250);
    await toggle();
    const press=async key=>{await page.keyboard.press(key);await settle();};
    const stop=async day=>{
      assert.equal(await grid.locator('button[tabindex="0"]').count(),1);
      assert.ok(await focus(date(day)),day+' focus');
    };
    const start=await position();
    await next.focus();await press('Tab');await stop(today);
    await press('ArrowRight');await stop(tomorrow);await press('ArrowDown');await stop('2026-12-18');
    await press('Home');await stop('2026-12-14');await press('End');await stop('2026-12-20');
    await press('ArrowUp');await stop('2026-12-13');
    await shot('keyboard','Focus is on Sunday the 13th. The filled 10th is still the viewed date.');
    await press('PageDown');await stop('2027-01-13');
    await press('PageUp');await stop('2026-12-13');
    await press('Shift+PageDown');await stop('2027-12-13');await press('Shift+PageUp');
    await date('2026-12-31').focus();await press('ArrowRight');await stop('2027-01-01');
    await press('ArrowLeft');await stop('2026-12-31');
    await date('2026-12-16').hover();
    assert.equal(await position(),start);assert.equal(await viewed(),today);
    await date('2026-12-16').focus();await press('Enter');await stop('2026-12-16');
    assert.equal(await viewed(),'2026-12-16');
    await press('Tab');assert.ok(await focus(body));await press('Tab');
    assert.ok(await focus(group('2026-12-16').locator('button').first()));
    await date('2026-12-19').focus();await press('Space');await stop('2026-12-19');
    assert.deepEqual(await supplemental(),['2026-12-19']);
    await command('event','create',{title:'Observer call',allDay:true,startDay:'2026-12-19',endDay:'2026-12-19',operationId:uuid()});
    await wake();await stop('2026-12-19');assert.match(await date('2026-12-19').getAttribute('aria-label'),/Has entries/);
    await scroll(0);assert.equal(await displayed(),'2026-11');await stop('2026-11-26');
    await date('2026-11-26').focus();
    await panel.evaluate(n=>n.querySelector('[aria-label="Collapse Calendar"]').click());await ui.motionDone();
    assert.ok(await focus(button('Expand Calendar',panel)));assert.ok(!await nav.isVisible());
    await toggle();await back.click();await settle();
    await date(today).focus();
    await viewport(400,1350);
    assert.ok(await focus(disclosure));
    assert.equal(await disclosure.getAttribute('aria-expanded'),'false');assert.ok(!await grid.isVisible());
    await press('Enter');await press('Tab');assert.ok(await focus(next));await press('Tab');await stop(today);
    await date('2026-12-24').focus();await press('ArrowDown');await stop('2026-12-31');
    await viewport(400,800);
    // The usual expanded dashboard is taller. Constrain just its content, then restore.
    const region=panel.locator('.calendar-content');
    await region.evaluate(n=>n.style.maxBlockSize='420px');await settle();
    assert.ok(await nav.evaluate(n=>n.scrollHeight>n.clientHeight && n.clientHeight<=210));
    assert.ok(await body.evaluate(n=>n.clientHeight>=190));
    const visible=async day=>assert.ok(await date(day).evaluate(n=>{
      const r=n.getBoundingClientRect(),nav=n.closest('nav');
      return r.top>=nav.querySelector('.month-bar').getBoundingClientRect().bottom-1 && r.bottom<=nav.getBoundingClientRect().bottom+1;
    }),day+' clear of sticky bar');
    await visible('2026-12-31');
    await press('ArrowRight');await stop('2027-01-01');await visible('2027-01-01');
    await press('ArrowLeft');await stop('2026-12-31');await visible('2026-12-31');
    await date(today).focus();
    await region.evaluate(n=>n.style.removeProperty('max-block-size'));await settle();
    await viewport(1250,1250);await stop(today);
    await viewport(400,1350);await stop(today);
    await disclosure.click();assert.equal(await disclosure.getAttribute('aria-expanded'),'false');
    await viewport(1250,1250);await stop(today);
    passed('Roving grid, arrow, week and page boundaries, hover, Enter, Space, Agenda entry, scope-safe occupancy refresh, focus on month follow, collapse and responsive switches');
    await date(today).focus();await press('Shift+PageDown');await press('PageDown');await press('PageDown');
    assert.equal(await displayed(),'2028-02');assert.equal(await grid.locator('button').count(),29);
    await date('2028-02-29').focus();await press('Shift+PageUp');await stop('2027-02-28');
    assert.equal(await grid.locator('button').count(),28);
    await press('Shift+PageDown');await press('ArrowRight');await press('Enter');await stop('2028-02-29');
    await shot('leap','Leap day · Keyboard selection in February 2028.');
    await press('Tab');assert.ok(await focus(body));await press('Tab');
    assert.ok(await focus(body.locator('.agenda-entry').last()));
    assert.deepEqual(await supplemental(),[]);
    assert.equal(await displayed(),(await viewed()).slice(0,7));
    await back.click();await settle();
    await date(today).focus();await press('Shift+PageDown');await press('PageDown');await press('PageDown');
    await change(2);assert.equal(await displayed(),'2028-04');assert.equal(await nav.locator('.month-week:not(.type-meta)').count(),5);
    await change(3);assert.equal(await displayed(),'2028-07');assert.equal(await nav.locator('.month-week:not(.type-meta)').count(),6);
    await back.click();await settle();
    assert.equal(await position(),start);assert.equal(await viewed(),today);
    passed('Leap and common February, clamped month movement, five and six week grids and return after independent browsing');
  });
}

async function dense(){
  const f=await seed('dense');
  for(let i=0;i<24;i++)await f.event('Log '+i,'08:00','09:00');
  await f.task('First',today,'11:00');
  await f.task('Second',today,'12:00');
  await inspect(f,async ui=>{
    const {panel,body,row,viewport,toggle,back,settle,position,offset,shot}=ui;
    const {disclosure,viewed,select,change}=controls(ui);
    record.defaults=[];
    await toggle();
    for(const width of [1320,400]){
      await viewport(width,1000);
      if(width===400){await disclosure.click();await settle();}
      if(await back.isVisible()){await back.click();await settle();}
      const start=await position(),height=await body.evaluate(n=>n.clientHeight);
      const bottom=await offset(row('Second'))+(await row('Second').boundingBox()).height;
      assert.ok(start>0 && Math.abs(bottom-height)<2,JSON.stringify({start,height,bottom}));
      await change(1);await settle();assert.ok(await back.isVisible());
      assert.equal(await position(),start);
      await back.click();await settle();await settle();
      assert.equal(await viewed(),today);assert.equal(await position(),start);
      await select(today);assert.ok(await position()<1);
      await back.click();await settle();await settle();assert.equal(await position(),start);
      record.defaults.push({width,start,height,bottom});
    }
    passed('Dense expanded Agenda keeps minimum two-upcoming default on month browse, heading jump and return at both widths');
  });
}

async function layout(){
  const f=await populated('layout');
  await inspect(f,async ui=>{
    const {panel,viewport,toggle,shot,preferences,settle,offset,button}=ui;
    const {grid,disclosure,viewed,select,group}=controls(ui);
    const measure=()=>panel.evaluate(panel=>{
      const get=s=>panel.querySelector(s),box=n=>n.getBoundingClientRect();
      const content=get('.calendar-content'),nav=get('.month-navigator'),date=get('.month-date'),list=get('.calendar-agenda');
      const style=getComputedStyle(content),gap=parseFloat(style.columnGap),text=parseFloat(style.fontSize);
      const gutter=list.offsetWidth-list.clientWidth,sidebar=box(nav).width;
      const overflow=selector=>Math.max(0,...[...panel.querySelectorAll(selector)].map(n=>n.scrollWidth-n.clientWidth));
      return {viewport:innerWidth,content:content.clientWidth,stacked:content.hasAttribute('data-stacked'),text,gutter,
        sidebar,monthHeight:box(nav).height,cell:box(date).width,cellHeight:box(date).height,
        target:box(get('.month-bar button:not([hidden])')).height,heading:getComputedStyle(get('.month-bar h3')).fontSize,
        weekday:getComputedStyle(get('.month-week.type-meta')).fontSize,gap,rowGap:parseFloat(style.rowGap),
        monthGap:parseFloat(getComputedStyle(get('.month-week')).columnGap),
        dot:getComputedStyle(get('.month-date[data-occupied]'),'::after').width,
        agenda:list.clientWidth,height:list.clientHeight,available:content.clientHeight,
        left:box(nav).left-box(content).left,right:box(content).right-box(list).right,
        minimum:Math.ceil(sidebar+2*gap+parseFloat(style.getPropertyValue('--calendar-rule-width'))+22*text+gutter),
        overflow:overflow('.calendar-content,.month-navigator,.month-bar,.month-grid,.month-week > span,.month-date,.calendar-agenda,.agenda-entry,.agenda-state'),
        headerFit:panel.querySelectorAll('.panel-actions button').length===2 && [...panel.querySelectorAll('.panel-actions button')].every(n=>box(n).left>=box(panel).left && box(n).right<=box(panel).right),
        smallestTitle:Math.min(...[...panel.querySelectorAll('.agenda-title')].map(n=>n.clientWidth))};
    });
    const check=async(stacked,open=true)=>{
      const m=await measure();
      assert.equal(m.stacked,stacked,JSON.stringify(m));
      assert.ok(!m.overflow && m.headerFit && m.smallestTitle>0 && m.height>0,JSON.stringify(m));
      assert.ok(await grid.isVisible()===open);
      if(open)assert.ok(m.cell>=28 && m.cellHeight>=36,JSON.stringify(m));
      if(!stacked)assert.ok(Math.abs(m.left-m.right)<=1 && m.agenda<=720,JSON.stringify(m));
      else assert.ok(m.monthHeight<=m.available/2+1);
      return m;
    };
    await viewport(1320,1250);await toggle();
    const base=await check(false);
    const style=async(key,value)=>{
      await panel.locator('.calendar-content').evaluate((n,[k,v])=>n.style.setProperty(k,v),[key,value]);await settle();
    };
    await style('--month-cell','44px');
    const larger=await check(false);
    assert.equal(larger.sidebar-base.sidebar,56);
    await shot('larger-trial','Size trial · 44 px cells in place of 36 px. The Agenda still has its own cap.');
    await style('--month-cell','');assert.deepEqual(await measure(),base);
    await style('justify-content','start');
    const left=await measure();assert.ok(left.left===0 && left.right>base.right);
    await shot('left-trial','Alignment trial · The same group against the left edge, with the spare space on the right.');
    await style('justify-content','');assert.deepEqual(await measure(),base);
    record.trials={base,larger,left};
    passed('Reversible navigator size and group alignment trials, exact geometry restored');
    await select('2026-12-16');
    for(const theme of ['Classic Light','Classic Dark'])for(const size of ['Standard','Large','Extra large'])for(const density of ['Comfortable','Compact']){
      await viewport(1320,1250);await preferences(theme,size,density,'Reduced');await settle();
      const wide=await check(false);
      assert.equal(wide.agenda,720);assert.equal(await viewed(),'2026-12-16');
      await viewport(800,1200);
      let boundary=800;
      for(let i=0;i<5;i++){
        const delta=wide.minimum-(await measure()).content;
        if(!delta)break;
        boundary+=delta;await viewport(boundary,1200);
      }
      const edge=await check(false);
      await viewport(boundary-1,1200);await check(true,false);
      assert.ok(edge.agenda>=Math.floor(22*edge.text));
      await viewport(400,800);const closed=await check(true,false);
      const sample=theme==='Classic Light' && size==='Standard' && density==='Comfortable';
      if(sample){
        await viewport(400,1500);await shot('narrow-closed','Narrow Calendar · The month disclosure starts closed.');await viewport(400,800);
      }
      await disclosure.click();await settle();
      const open=await check(true);
      assert.equal(await viewed(),'2026-12-16');
      if(sample || (theme==='Classic Dark' && size==='Extra large' && density==='Compact')){
        await viewport(400,1500);
        await shot(sample?'narrow-open':'large',sample?'The same navigator opens above the Agenda.':'Extra large text · Compact density and Classic Dark at a constrained width.');
      }
      await viewport(1320,1250);await check(false);
      await viewport(400,800);await check(true);
      await disclosure.click();await settle();await check(true,false);
      record.geometry.push({theme,size,density,wide,edge,closed,open});
    }
    await viewport(1320,1250);await toggle(false);await toggle();
    assert.ok(Math.abs(await offset(group('2026-12-16')))<=1);
    await preferences();
    await toggle(false);
    record.motionObserved=await panel.evaluate(n=>{
      const toggle=()=>n.querySelector('.panel-actions button:last-child').click();
      toggle();const active=n.hasAttribute('data-panel-moving');toggle();toggle();return active;
    });
    await ui.motionDone();assert.ok(await button('Collapse Calendar',panel).isVisible());
    assert.equal(await viewed(),'2026-12-16');
    passed('Both themes, all text and density pairs, measured stacking boundaries, open and closed at 400 × 800, retained disclosure and browsing, reduced and reversing motion');
  });
}

async function records(){
  const f=await seed('records'),other=await seed('other');
  await other.allDay('New library only','2026-12-27');
  await f.task('Start only','','',{start:'2026-12-04'});
  await f.task('Check equipment','2026-12-08');
  await f.event('Late shift','22:00','00:00','2026-12-01','2026-12-02');
  await f.event('Midnight watch','22:00','04:00','2026-12-05','2026-12-06');
  await f.allDay('Workshop','2026-12-15','2026-12-17');
  await inspect(f,async ui=>{
    const {app,page,panel,body,button,action,field,choose,close,plus,toggle,wake,work,command,settle,viewport,focus,row}=ui;
    const {date,markers,nav,change,select,viewed,supplemental,displayed}=controls(ui);
    await viewport(1320,1250);await toggle();
    const days=(...numbers)=>numbers.map(n=>'2026-12-'+String(n).padStart(2,'0'));
    const check=async(...numbers)=>assert.deepEqual(await markers(),days(...numbers));
    await check(1,5,6,8,15,16,17);
    await choose('New event','Add event');await field('Title').fill('Draft');
    await check(1,5,6,8,15,16,17);await close('Cancel');
    await choose('New Plan','Planner');assert.ok((await work()).plan.provisional);
    await check(1,5,6,8,15,16,17);await close();await wake();
    assert.equal((await work()).plan,null);await check(1,5,6,8,15,16,17);
    const task=async()=>(await work()).tasks.find(t=>t.title==='Check equipment');
    await date('2026-12-08').focus();
    for(const done of [true,false]){
      const expected=await task();
      await command('task','complete',{id:expected.id,expected,done});await wake();
      assert.equal((await markers()).includes('2026-12-08'),!done);
      assert.ok(await focus(date('2026-12-08')));
    }
    const expected=await task();
    await command('task','save',{id:expected.id,expected,title:expected.title,owner:expected.owner,due:'',dueTime:''});await wake();
    await check(1,5,6,15,16,17);
    const event=async()=>(await work()).events.find(e=>e.title==='Workshop');
    const edit=await event();
    await command('event','edit',{id:edit.id,expectedRevision:edit.revision,title:edit.title,operationId:uuid(),
      allDay:true,startDay:'2026-12-18',endDay:'2026-12-18'});await wake();await check(1,5,6,18);
    const remove=await event();
    await command('event','delete',{id:remove.id,expectedRevision:remove.revision,operationId:uuid()});await wake();await check(1,5,6);
    passed('Empty Today, Start only, provisional Plan and draft omitted. Task completion, reopening and Due removal, overnight span, exclusive midnight, multi-day edit and deletion');
    const plan=(await command('plan','start',{newId:uuid(),note:'Visit',items:[],operationId:uuid()})).plan;
    await wake();await check(1,5,6,10);
    await command('plan','reschedule',{...target(plan),...when('11:00','2026-12-21'),operationId:uuid()});await wake();
    await check(1,5,6,10,21);
    const history=(await work()).history.find(h=>h.id===plan.id);
    assert.deepEqual(await row('Visit').evaluateAll(nodes=>nodes.map(n=>JSON.parse(n.dataset.occurrence))),
      [['plan',plan.id,planKey(history)],['plan',plan.id,null]]);
    await select('2026-12-21');await change(1);await wake('00:15',tomorrow);
    assert.equal(await displayed(),'2027-01');await change(-1);assert.equal(await viewed(),'2026-12-21');
    const current=()=>nav.locator('[aria-current=date]').getAttribute('data-date');
    assert.equal(await current(),tomorrow);
    const cdp=await page.context().newCDPSession(page);
    const changeZone=async timezoneId=>{
      await cdp.send('Emulation.setTimezoneOverride',{timezoneId});
      await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await settle();
    };
    await changeZone('America/New_York');assert.equal(await current(),today);await check(1,5,10,21);
    await changeZone(zone);assert.equal(await current(),tomorrow);await check(1,5,6,10,21);
    assert.equal(await viewed(),'2026-12-21');
    passed('Historical and rescheduled Plan keys, midnight rollover and device-zone changes update true occupancy while preserving browsing');
    await select('2026-12-19');
    await app.evaluate((_,file)=>{
      const fs=process.getBuiltinModule('node:fs/promises'),read=fs.readFile;
      fs.readFile=async function(name,...args){
        if(name!==file)return read.call(this,name,...args);
        fs.readFile=read;throw Error('Simulated read failure');
      };
    },path.join(f.dir,'itacan-work.json'));
    await plus.click();await body.getByText('Calendar unavailable').waitFor();
    assert.equal(await nav.isVisible(),false);assert.equal(await nav.locator('[data-date]').count(),0);
    assert.doesNotMatch(await panel.evaluate(n=>n.outerHTML),/Has entries|No entries/);
    await wake();await check(1,5,6,10,21);assert.deepEqual(await supplemental(),[]);
    const session=()=>page.evaluate(async()=>(await window.itacan.home()).library.session);
    const old=await session();await select('2026-12-20');await change(1);
    await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},other.dir);
    await button('Settings').click();await action('Files & Data').click();await button('Switch library').click();
    await row('New library only').waitFor();await settle();
    assert.notEqual(await session(),old);assert.equal(await nav.isVisible(),false);
    await toggle();await check(27);assert.deepEqual(await supplemental(),[]);
    assert.doesNotMatch(await panel.innerText(),/Midnight watch|Visit/);
    await assert.rejects(page.evaluate(old=>window.itacan.work(old),old));
    passed('Failed authoritative read withdraws grid and transient group, recovery recomputes dates, library switch disposes stale state and rejects old session');
  });
}

async function oath(){
  const f=await seed('oath');
  f.at('08:00',yesterday);
  const history=await f.start('Private history');
  await f.plan('finish',target(history));
  f.at('09:30');
  const privateTask=await f.task('Private deadline','2026-12-13','11:00',{owner:'Resources/Knowledge'});
  const selected=await f.task('Check station log','2026-12-14','10:40');
  await f.event('Lunch at the station','12:00','13:00');
  const bound=await f.start('Record observations',[ref(selected)]);
  const due=await f.schedule(privateName,when('10:20'),[ref(privateTask)]);
  const next=await f.schedule('Private handoff',when('10:30'),[{kind:'workspace',ref:'Resources/Knowledge'}]);
  await f.schedule('Pack field kit',when('11:30'));
  await f.schedule('Private follow-up',when('15:00','2026-12-17'),[ref(privateTask)]);
  await inspect(f,async ui=>{
    const {panel,viewport,button,action,row,work,command,wake,click,close,heading,shot,toggle,focus,settle}=ui;
    const {nav,date,markers,viewed}=controls(ui);
    await viewport(1320,1250);await toggle();
    const publicDays=[yesterday,today,'2026-12-13','2026-12-14','2026-12-17'];
    assert.deepEqual(await markers(),publicDays);
    const restricted=async()=>{
      assert.doesNotMatch(await panel.evaluate(n=>n.outerHTML),/Private|Restricted species|unpublished/);
      assert.doesNotMatch(await panel.ariaSnapshot(),/Private|Restricted species|unpublished/);
      assert.equal(await row('Scheduled Plan').count(),3);
      assert.deepEqual(await markers(),[today,'2026-12-14','2026-12-17']);
      assert.equal(await nav.locator('[aria-label*="Has entries"]').count(),3);
      assert.equal(await nav.locator('[data-date][title]').count(),0);
      assert.match(await date('2026-12-17').getAttribute('aria-label'),/Has entries$/);
      assert.equal(await viewed(),today);
    };
    await date(yesterday).focus();
    const entryIds=[bound.entries[0].id];
    const pledge={...target(bound),minutes:20,nextStart:due.assignedAt,entryIds,operationId:uuid(),review:oathReview(await work(),bound,entryIds)};
    const active=(await command('oath','start',pledge)).oath;
    await wake();await restricted();assert.ok(await focus(date(yesterday)));
    await shot('oath','Active Oath · The 17th has an authorized timing-only Plan. The restricted history on the 9th and deadline on the 13th have no dots.');
    await wake('10:20');await restricted();assert.ok((await work()).oath.fulfilledAt);
    await row('Scheduled Plan',today).first().click();await heading('The Oath');
    await click('Continue current Plan');await action('Continue current Plan').waitFor({state:'detached'});await close();
    assert.equal(await row('Scheduled Plan',today).first().locator('.agenda-state').innerText(),'Deferred');
    await wake('10:30');await restricted();
    await row('Scheduled Plan',today).last().click();await heading('The Oath');await click('Update Plan');
    await row('Private handoff').waitFor();await close();await settle();
    assert.equal((await work()).plan.id,next.id);assert.equal((await work()).oath.id,active.id);
    assert.deepEqual(await markers(),[today,'2026-12-13','2026-12-17']);
    await button('The Oath · Fulfilled').click();await click('End Oath');await row('Private history').waitFor();await close();await settle();
    assert.deepEqual(await markers(),publicDays);
    passed('Oath scope removes unique Task and historical dates, preserves timing-only dates and focus, continues through fulfillment, deferral, handoff and explicit release');
  });
}

await runCalendar(browsing,keyboard,dense,layout,records,oath);
