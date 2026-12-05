import assert from 'node:assert/strict';

const today='2026-12-05';
function event(id,title,day,start,end){
  return {id,title,accountId:'field-office',calendarId:'appointments',
    start:new Date(day+'T'+start+':00').toISOString(),end:new Date(day+'T'+end+':00').toISOString()};
}
const allDay=(id,title,start,end)=>({id,title,allDay:true,start,end,accountId:'field-office',calendarId:'appointments'});
const longTitle='Joint review of winter habitat observations with the northern field station and wetland monitoring team';

export function populatedCalendar(){
  const events=[];
  for(const [date,title] of [['2026-11-30','Equipment briefing'],['2026-12-03','Methods workshop'],['2026-12-04','Sampling review'],
    ['2026-12-06','Station visit'],['2026-12-07','Canopy review'],['2026-12-11','Volunteer briefing'],['2026-12-12','Field interviews'],['2027-01-08','Survey planning']]){
    for(let i=0;i<4;i++)events.push(event(date+'-'+i,title+' · '+['Alder','Ash','Birch','Cedar'][i],date,String(10+i)+':00',String(10+i)+':40'));
  }
  for(const [i,title] of ['Station opening','Morning observations','Crew coordination','Gauge readings','Site access','Instrument calibration','Transect notes','Sample handover'].entries()){
    const hour=String(5+Math.floor(i/2)).padStart(2,'0'),minute=i%2?'30':'00';
    events.push(event('early-'+i,title,today,hour+':'+minute,hour+':'+(i%2?'55':'25')));
  }
  events.push(event('ongoing','Field safety briefing',today,'09:45','10:20'),
    event('first','Estuary sampling',today,'10:30','11:00'),
    event('second',longTitle,today,'10:30','11:45'),
    event('third','Orchard measurements',today,'12:30','13:30'),
    {...event('night','Overnight acoustic survey',today,'23:00','23:59'),end:new Date('2026-12-06T04:30:00').toISOString()},
    allDay('conference','Regional ecology conference','2026-12-04','2026-12-07'),
    allDay('equipment','Equipment delivery',today,'2026-12-06'));
  return {status:'ready',complete:true,events};
}

export async function calendarChecks({page,btn,shot,theme,results,paints,command,settle,setCalendar,resetClock}){
  const record=results.calendar={},panel=page.locator('.event-agenda'),body=panel.locator('.event-agenda-list');
  const back=panel.getByRole('button',{name:'Back to today',exact:true});
  const groups=body.locator('.agenda-event-day');
  const group=day=>body.locator('[data-day="'+day+'"]');
  const row=title=>group(today).locator('.agenda-event').filter({has:page.getByText(title,{exact:true})});
  const initialViewport=page.viewportSize();
  const calendar=populatedCalendar();
  async function replace(snapshot){await setCalendar(snapshot);await paints();}
  async function reset(){if(await back.isVisible())await back.press('Enter');await paints();}
  const geometry=()=>body.evaluate(n=>{
    const entries=[...n.querySelectorAll('[data-day="2026-12-05"] .agenda-event')];
    const b=n.getBoundingClientRect(),day=n.querySelector('[data-day="2026-12-05"]'),
      head=day.querySelector('.agenda-heading').getBoundingClientRect();
    const relative=r=>[r.top-b.top,r.bottom-b.top].map(v=>Math.round(v*100)/100);
    const box=title=>relative(entries.find(el=>el.lastElementChild.textContent===title).getBoundingClientRect());
    return {scrollTop:n.scrollTop,height:n.clientHeight,todayStart:day.getBoundingClientRect().top-b.top+n.scrollTop,
      sticky:relative(head),first:box('Estuary sampling'),second:relative(entries.find(el=>el.textContent.includes('Joint review')).getBoundingClientRect())};
  });
  const close=(a,b,label)=>assert.ok(Math.abs(a-b)<2,label+' '+a+' / '+b);
  const scrollDay=async(day,offset=0)=>{
    await group(day).evaluate((n,dy)=>{
      const scroller=n.parentElement;
      scroller.scrollTop+=n.getBoundingClientRect().top-scroller.getBoundingClientRect().top+dy;
    },offset);await paints();
  };
  const dayOffset=day=>group(day).evaluate(n=>n.getBoundingClientRect().top-n.parentElement.getBoundingClientRect().top);
  try{
    await resetClock();await replace(calendar);await reset();
    assert.deepEqual(await groups.locator('.agenda-heading').allTextContents(),['Monday, 30 Nov','Thursday, 3 Dec','Yesterday','Today','Tomorrow','Monday','Friday','Saturday, 12 Dec','Friday, 8 Jan 2027']);
    const ordinary=await row('Estuary sampling').locator('.agenda-time').innerText();assert.equal(ordinary,'10:30');
    assert.equal(await row('Morning observations').evaluate(n=>n.matches('.elapsed')),true);
    assert.equal(await row('Field safety briefing').evaluate(n=>n.matches('.elapsed')),false);
    const untimed=await group(today).locator('.agenda-event').evaluateAll(nodes=>nodes.filter(n=>n.firstChild.textContent==='–').map(n=>n.lastChild.textContent));
    assert.deepEqual(untimed,['Equipment delivery','Overnight acoustic survey','Regional ecology conference']);
    assert.equal(await body.getByText('Overnight acoustic survey',{exact:true}).count(),2);
    assert.equal(await body.getByText('Regional ecology conference',{exact:true}).count(),3);
    assert.equal(await body.getByRole('button').count(),0);
    const base=await geometry();
    assert.ok(base.scrollTop>base.todayStart && base.first[0]>=base.sticky[1]-1);
    close(base.second[1],base.height,'minimum distance to show second commitment');
    assert.equal(await back.isVisible(),false);
    record.compact=base;
    const long=row(longTitle).locator('.agenda-event-title');
    assert.equal(await long.getAttribute('title'),longTitle);
    await long.focus();await long.press('Shift+Tab');await page.keyboard.press('Tab');
    await panel.locator('.agenda-full-title:popover-open').waitFor();
    assert.equal(await panel.locator('.agenda-full-title').innerText(),longTitle);
    assert.equal(await long.evaluate(n=>getComputedStyle(n).whiteSpace),'nowrap');
    await long.press('Escape');
    // Continue browsing with the keyboard. Escape only closes title inspection.
    await body.focus();await body.press('Home');await back.waitFor();
    await back.press('Enter');
    const returned=await body.evaluate(async n=>{
      const positions=[n.scrollTop],until=performance.now()+240;
      while(performance.now()<until){
        await new Promise(resolve=>requestAnimationFrame(resolve));positions.push(n.scrollTop);
      }
      return positions;
    });
    assert.ok(returned.every(position=>Math.abs(position-base.scrollTop)<2),
      'Back to today supersedes the active keyboard scroll: '+returned.join(', '));
    for(const scheme of ['Classic Light','Classic Dark']){
      const key=scheme.endsWith('Dark')?'dark':'light';
      await theme(scheme);await reset();await shot('calendar-compact-'+key,panel);
      const live=await body.elementHandle();
      await command('Expand Calendar');
      assert.ok(await body.evaluate((node,prior)=>node===prior,live));await live.dispose();
      const expanded=await geometry();close(expanded.todayStart,expanded.scrollTop,'expanded default starts at Today');
      await shot('calendar-expanded-'+key,panel);record.expanded=expanded;
      await command('Collapse Calendar');
      close((await geometry()).scrollTop,base.scrollTop,'compact default restored');
      await replace({status:'ready',complete:true,events:[]});
      assert.equal(await groups.count(),0);assert.equal(await body.innerText(),'No events');
      await shot('calendar-empty-'+key,panel);
      for(const [status,label] of [['unavailable','Unable to load events'],['disconnected','Connect calendar']]){
        await replace({status,events:[]});
        assert.equal(await body.innerText(),label);
        assert.equal(await body.getByRole('button').count(),0);
        await shot('calendar-'+status+'-'+key,panel);
      }
      await replace(calendar);await reset();
    }
    await replace({status:'loading',complete:false,events:[]});assert.match(await body.innerText(),/Loading events/);
    await replace({status:'ready',complete:false,events:[]});assert.match(await body.innerText(),/Calendar data is incomplete/);
    const history=calendar.events.filter(e=>e.id.startsWith('2026-12-03'));
    await replace({status:'unavailable',events:history});
    assert.match(await body.innerText(),/Unable to load events/);assert.equal(await group('2026-12-03').locator('.agenda-event').count(),4);
    await replace({status:'ready',complete:true,events:history});await reset();
    assert.equal(await group(today).locator('h3').innerText(),'Today');
    assert.equal(await group(today).locator('p').innerText(),'No events');
    close(await dayOffset(today),0,'historical-only calendar still starts at Today');

    await replace(calendar);await scrollDay('2026-12-03',55);
    const anchor=await dayOffset('2026-12-03');
    await shot('calendar-browsing-dark',panel);
    close(await group('2026-12-03').locator('h3').evaluate(n=>n.getBoundingClientRect().top-n.closest('.scroll-body').getBoundingClientRect().top),0,'sticky heading');
    const later=event('new-earlier-event','Additional archive meeting','2026-10-25','09:00','09:50');
    await replace({...calendar,events:[later,...calendar.events.filter(e=>e.id!=='third'),{...calendar.events.find(e=>e.id==='first'),title:'Estuary measurements'}]});
    close(await dayOffset('2026-12-03'),anchor,'synchronization anchor');
    assert.equal(await body.getByText('Orchard measurements',{exact:true}).count(),0);
    assert.equal(await body.getByText('Estuary measurements',{exact:true}).count(),1);
    await command('Expand Calendar');close(await dayOffset('2026-12-03'),anchor,'expansion anchor');
    await command('Collapse Calendar');close(await dayOffset('2026-12-03'),anchor,'collapse anchor');
    const anchorInfo=await group('2026-12-03').evaluate(n=>{
      const top=n.querySelector('h3').getBoundingClientRect().bottom;
      const row=[...n.querySelectorAll('.agenda-event')].find(row=>row.getBoundingClientRect().bottom>top+.5);
      return {id:JSON.parse(row.dataset.occurrence)[2],next:row.nextElementSibling?.dataset.occurrence,
        offset:row.getBoundingClientRect().top-n.parentElement.getBoundingClientRect().top};
    });
    assert.ok(anchorInfo.next);
    await replace({...calendar,events:calendar.events.filter(e=>e.id!==anchorInfo.id)});
    const replacementOffset=await group('2026-12-03').evaluate((n,key)=>{
      const row=[...n.querySelectorAll('.agenda-event')].find(row=>row.dataset.occurrence===key);
      return row.getBoundingClientRect().top-n.parentElement.getBoundingClientRect().top;
    },anchorInfo.next);
    close(replacementOffset,anchorInfo.offset,'next surviving row anchors a deleted occurrence');
    await replace(calendar);await reset();
    await theme('Classic Dark','Compact','Extra large');await page.setViewportSize({width:740,height:900});await paints();await reset();
    const enlarged=await geometry();
    await shot('calendar-constrained-dark',panel);
    // A reduced body allocation demonstrates the physical one-row fallback with the actual header and rows.
    const oneRow=Math.ceil(enlarged.sticky[1]-enlarged.sticky[0]+enlarged.first[1]-enlarged.first[0]+5);
    await body.evaluate((n,h)=>n.style.maxBlockSize=h+'px',oneRow);await paints();await reset();
    const constrained=await geometry();
    assert.ok(constrained.first[0]>=constrained.sticky[1]-1 && constrained.first[1]<=constrained.height+1 && constrained.second[1]>constrained.height);
    const onlyOne=calendar.events.filter(e=>e.start.slice(0,10)<=today && (e.id.startsWith('early-') || e.id==='first'));
    await replace({...calendar,events:onlyOne});await reset();
    const single=await row('Estuary sampling').evaluate(n=>{
      const r=n.getBoundingClientRect(),scroll=n.parentElement.parentElement.getBoundingClientRect(),h=n.parentElement.firstChild.getBoundingClientRect();
      return {top:r.top-scroll.top,bottom:r.bottom-scroll.top,headerBottom:h.bottom-scroll.top,height:scroll.height};
    });
    assert.ok(single.top>=single.headerBottom-1 && single.bottom<=single.height+1);
    await body.evaluate(n=>n.style.removeProperty('max-block-size'));await paints();
    record.continuity={historicalAnchor:anchor,sync:true,deletedAnchorPreserved:true,expandCollapse:true,keyboardFullTitle:true,oneRow:constrained,onlyOne:single,enlarged};

    // A cached historical anchor survives real timer callbacks at an event end and leap-day midnight.
    await page.clock.setSystemTime(new Date('2028-02-28T23:59:55'));
    const leap={status:'ready',complete:true,events:[
      ...history,event('ends','Late depot check','2028-02-28','23:00','23:59'),
      {id:'cross-midnight',title:'Night readings',start:new Date('2028-02-28T23:58:00').toISOString(),end:new Date('2028-02-28T23:59:58').toISOString()},
      allDay('symposium','Leap-day symposium','2028-02-29','2028-03-01'),event('march','March briefing','2028-03-01','10:00','11:00')]};
    await replace(leap);assert.equal(await group('2028-02-29').locator('h3').innerText(),'Tomorrow');
    await scrollDay('2026-12-03');
    const clockAnchor=await dayOffset('2026-12-03');
    await page.clock.fastForward(7000);await paints();
    await page.waitForFunction(()=>document.querySelector('[data-day="2028-02-29"] .agenda-heading')?.textContent==='Today');
    assert.equal(await group('2028-02-28').locator('h3').innerText(),'Yesterday');
    assert.ok(await body.getByText('Night readings',{exact:true}).evaluate(n=>n.parentElement.matches('.elapsed')));
    assert.equal(await group('2028-03-01').getByText('Leap-day symposium').count(),0);
    close(await dayOffset('2026-12-03'),clockAnchor,'clock anchor');
    record.clock={midnight:'2028-02-29',elapsed:true,exclusiveEnd:true,browsingPreserved:true};
    record.states=['historical only','complete empty','disconnected','unavailable','loading','partial empty','cached error'];
  }finally{
    await resetClock();await replace(calendar);await page.setViewportSize(initialViewport);
    if(await btn('Collapse Calendar').isVisible())await command('Collapse Calendar');
    await theme('Classic Light');await settle();await reset();
  }
}
