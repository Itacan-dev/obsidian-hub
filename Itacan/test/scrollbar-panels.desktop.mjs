// Run from Itacan after the development build. Compare the same live controls
// across native and enhanced policies using a private library and fixed date.
import './hidden-desktop.mjs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir,mkdtemp,realpath,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {localInstants} from '../contracts/plan-time.cjs';

const tmp=await mkdtemp(path.join(await realpath(tmpdir()),'itacan-panel-scroll-'));
const profile=path.join(tmp,'profile'),dir=path.join(tmp,'library'),entry=path.join(tmp,'clock.cjs');
const date=i=>new Date(2026,11,15+i).toLocaleDateString('sv-SE');
const timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
const now=+new Date(2026,11,15,9);
const scale=Number(process.argv[2] || 1);
assert.ok([1,1.25,1.5,2].includes(scale));
const owners=['Projects/Winter survey','Resources/Research'];
async function seed(){
  await mkdir(profile);await mkdir(dir);
  const library=await openLibrary(dir,true),work=new LibraryWork(library,undefined,{now:()=>now});
  await library.create('Projects','Winter survey','folder');
  const items=[];
  for(const owner of owners){
    const location=await library.create(owner,'Route','note','Morning field visit.');
    for(let i=1;i<=21;i++){
      const title='Verify the return time for field visit '+i;
      const state=await work.command('task','save',{title,owner,location,due:date(i%7),dueTime:'11:00'});
      if(owner===owners[0] && i<=18)items.push({kind:'task',ref:state.tasks.find(t=>t.title===title).id});
    }
  }
  await work.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),items,note:'Morning fieldwork'});
  for(let i=1;i<=17;i++){
    const day=date(i),localTime='11:30';
    const [assignedAt]=localInstants(day,localTime,timeZone);
    await work.command('plan','schedule',{operationId:randomUUID(),newId:randomUUID(),day,assignedAt,
      timeZone,localTime,note:'Prepare the next survey '+i});
  }
  await work.transaction(state=>{
    state.reports=Array.from({length:17},(_,i)=>owners.map(owner=>{
      const day=date(-1-i),stamp=day+'T11:00:00Z';
      return {day,owner,created:stamp,updated:stamp,evidence:[],score:i%5,summary:'Reviewed access and mapped the river path '+i};
    })).flat();
  });
  await writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}));
  await writeFile(entry,[
    "const {app}=require('electron');app.setAppPath(process.env.PANELS_APP);",
    "const Clock=Date;globalThis.Date=class extends Clock{constructor(...a){super(...(a.length?a:["+now+"]))}static now(){return "+now+"}};",
    "require(process.env.PANELS_APP+'/main/app.cjs');"
  ].join('\n'));
}

// Compare the content and its hit targets. Borrowed panel padding deliberately
// changes the scrollport rectangle, never the positions of the rows inside it.
function geometry(n){
  const box=e=>e.getBoundingClientRect(),host=n.closest('.panel.bounded-panel,dialog');
  const r=box(n),b=box(host),style=getComputedStyle(n),px=x=>parseFloat(x);
  const content=[...n.children].filter(e=>e.getClientRects().length);
  const rect=e=>{const c=box(e);return [c.x-b.x,c.y-b.y,c.width,c.height];};
  // The Plan summary's pseudo-element extends its button across the card.
  const targets=[...n.querySelectorAll('button,input,summary,textarea,select,.plan-summary,.task-row-date,.stat-card')].filter(e=>e.getClientRects().length);
  if(n.matches('.heatmap'))content.push(host.querySelector('.progress-reports .progress-row,.rm-history-feed .rm-history-row'));
  const x=n.scrollWidth-n.clientWidth,y=n.scrollHeight-n.clientHeight;
  const lane=n.offsetWidth-n.clientWidth-px(style.borderLeftWidth)-px(style.borderRightWidth);
  const bottom=n.offsetHeight-n.clientHeight-px(style.borderTopWidth)-px(style.borderBottomWidth);
  return {x,y,lane,bottom,enhanced:n.classList.contains('scrollport'),state:[n.className,r.width,r.height,style.marginInlineEnd,style.paddingInlineEnd],
    gap:Math.min(...targets.map(e=>r.right-lane-box(e).right)),
    below:Math.min(...targets.map(e=>r.bottom-bottom-box(e).bottom)),
    bounds:[b.width,b.height,n.scrollLeft,n.scrollTop,...[...content,...targets].flatMap(rect)]};
}

let app;
try {
  await seed();
  const env={...process.env,PANELS_APP:path.resolve(process.env.PANELS_APP || 'build/app')};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-GB','--force-device-scale-factor='+scale,
    '--user-data-dir='+profile,entry]});
  const page=await app.firstWindow(),errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date(now));
  await page.emulateMedia({reducedMotion:'reduce'});
  const settled=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r));});
  };
  const button=(name,root=page)=>root.getByRole('button',{name,exact:true});
  const press=async(name,root)=>{await button(name,root).press('Enter');await settled();};
  const viewport=async(width,height=980)=>{await page.setViewportSize({width,height});await settled();};
  const mode=async value=>{
    await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.send('scrollbar-policy',value),value);
    await page.waitForFunction(value=>(document.documentElement.dataset.scrollbars || 'native')===value,value);
    await settled();
  };
  const port=selector=>page.locator(selector).first();
  const reveal=async(...selectors)=>{
    await mode('auto');
    const active=page.locator('.scroll-visible');
    assert.equal(await active.count(),0);
    for(const selector of selectors){
      const node=port(selector);
      await node.scrollIntoViewIfNeeded();
      const {x,y,width,height}=await node.boundingBox();
      await page.mouse.move(x+width/2,y+height/2);
      await settled();
      assert.equal(await active.count(),1,selector+' should be the only revealed region');
      assert.ok(await node.evaluate(n=>n.classList.contains('scroll-visible')),selector+' ownership');
    }
    await page.mouse.move(1,1);
    await mode('always');
  };
  const test=async(name,selector,axis='y')=>{
    const node=port(selector);
    await node.waitFor();
    await mode('native');
    const before=await node.evaluate(geometry);
    await mode('always');
    const after=await node.evaluate(geometry);
    const delta=Math.max(...before.bounds.map((v,i)=>Math.abs(v-after.bounds[i])));
    if(delta>0.05)for(const m of [before,after])console.log(name,m.state,m.x,m.y,m.lane,m.bottom,m.bounds.slice(0,30));
    assert.equal(after.bounds.length,before.bounds.length,name+' content');
    assert.ok(delta<=.05,name+' content moved by '+delta);
    assert.deepEqual([after.x,after.y],[before.x,before.y],name+' range');
    assert.ok(after.enhanced && after[axis]>0,name+' scrollable');
    assert.ok((axis==='x'?before.bottom:before.lane)>0,name+' native slot');
    const lane=axis==='x'?after.bottom:after.lane;
    assert.equal(lane,16,name+' lane');
    const gap=axis==='x'?after.below:after.gap;
    assert.ok(gap>=4-.001,name+' separation '+gap);
    if(axis==='y')assert.equal(after.x,0,name+' unintended overflow');
    console.log(name,{range:after[axis],lane,gap,delta});
  };
  const offset=(selector,value)=>port(selector).evaluate((n,y)=>{if(y!=null)n.scrollTop=y;return n.scrollTop;},value);
  const close=async()=>{const count=await page.locator('dialog[open]').count();await page.keyboard.press('Escape');
    await page.waitForFunction(count=>document.querySelectorAll('dialog[open]').length<count,count);await settled();};
  const columns=n=>getComputedStyle(n).gridTemplateColumns.split(' ').length;
  const boundary=async(selector,widths,expected,read=columns,container)=>{
    for(const policy of ['native','always']){
      await mode(policy);
      const actual=[];
      for(const width of widths){
        if(container){
          await container.evaluate((n,width)=>n.style.maxInlineSize=width+'px',width);
          await settled();
        }else await viewport(width);
        actual.push(await port(selector).evaluate(read));
      }
      assert.deepEqual(actual,expected,selector+' '+policy+' at '+widths);
    }
    if(container)await container.evaluate(n=>n.style.removeProperty('max-inline-size'));
    await viewport(1440);
    console.log(selector,widths,expected);
  };
  await port('.plan-compact-list.has-overflow').waitFor();
  assert.equal(await page.evaluate(()=>devicePixelRatio),scale);
  await boundary('.dashboard-panels',[752,753,1068,1069],[1,2,2,3]);

  await press('Expand Calendar');
  await test('Expanded Agenda','.event-agenda-list');
  const calendar=port('.calendar-content');
  await mode('native');
  const threshold=await calendar.evaluate(n=>{
    const style=getComputedStyle(n);
    return Math.ceil(n.querySelector('.month-navigator').getBoundingClientRect().width+2*parseFloat(style.columnGap)+
      parseFloat(style.getPropertyValue('--calendar-rule-width'))+22*parseFloat(style.fontSize)+parseFloat(style.getPropertyValue('--agenda-scrollbar')));
  });
  await boundary('.calendar-content',[threshold-1,threshold],[true,false],n=>n.hasAttribute('data-stacked'),calendar);
  await viewport(400,800);
  await port('.month-disclosure').press('Enter');
  await calendar.evaluate(n=>n.style.maxBlockSize='420px');
  await settled();
  await test('Stacked month','.month-navigator');
  await test('Stacked Agenda','.event-agenda-list');
  await reveal('.month-navigator','.event-agenda-list');
  await port('.month-date[data-date="2026-12-31"]').focus();
  assert.ok(await port('.month-date[data-date="2026-12-31"]').evaluate(n=>
    n.getBoundingClientRect().bottom<=n.closest('nav').getBoundingClientRect().bottom+1));
  await calendar.evaluate(n=>n.style.removeProperty('max-block-size'));
  await viewport(1440);
  await press('Collapse Calendar');
  await viewport(664,415);
  await press('Create in Calendar');
  await page.getByRole('menuitem',{name:'New event'}).press('Enter');
  await test('Event editor','.event-form');
  await close();
  await press('Add task');
  await test('Task editor','.task-form');
  await close();
  await viewport(1440);

  const planTop=await offset('.plan-compact-list',112);
  await press('Expand Plan');
  const selected='.plan-column:nth-child(2) .plan-column-list';
  const later='.plan-column:last-child .plan-column-list';
  await test('Selected date',selected);
  await test('Later dates',later);
  await reveal(selected,later);
  await boundary('.plan-columns',[615,616],[2,3],columns,port('.plan-panel-body'));
  await viewport(664,540);
  await test('Stacked Plan',selected);
  assert.equal(await port(later).evaluate(n=>getComputedStyle(n).overscrollBehaviorY),'contain');
  const laterTop=await offset(later,57);
  const selectedTop=await offset(selected,91);
  await press('Collapse Plan');
  assert.equal(await offset('.plan-compact-list'),planTop);
  await press('Expand Plan');
  assert.equal(await offset(later),laterTop);
  assert.equal(await offset(selected),selectedTop);
  await press('Collapse Plan');
  await press('Edit plan',port('.plan-footer'));
  await test('Planner','.planner-body');
  await press('Add to Plan',port('.planner-body'));
  await test('Plan picker','.plan-picker .picker-list');
  const choices=port('.plan-picker .picker-list').locator('button:enabled');
  for(let i=0;i<8;i++)await choices.nth(i).press('Enter');
  await port('.plan-review summary').press('Enter');
  await test('Review selected','.plan-review');
  await reveal('.plan-picker .picker-list','.plan-review');
  await close();await close();
  await viewport(1440);
  await press('Settings');await press('Statistics');
  await port('.stat-card').waitFor();
  await test('Statistics','.statistics-grid');
  // At fractional scales the two 1px dialog borders round to device pixels.
  await boundary('.statistics-grid',Number.isInteger(scale)?[786,787]:[785,786],[1,2]);
  await close();await close();

  await press('Expand Workspaces');
  assert.deepEqual(await port('.project-grid').evaluate(n=>[getComputedStyle(n).scrollbarWidth,
    getComputedStyle(n).scrollbarGutter,n.classList.contains('scrollport')]),['thin','stable',false]);
  await press('Collapse Workspaces');
  for(const strip of ['.project-grid','.resource-grid'])assert.equal(await port(strip).evaluate(n=>getComputedStyle(n).scrollbarWidth),'none');

  for(const owner of ['Home',...owners]){
    if(owner!=='Home'){
      await port('.collection-card[data-path="'+owner+'"]').press('Enter');
      await port('.workspace .task-row').waitFor();
    }
    await test(owner+' Tasks','.task-list');
    const compact=await offset('.task-list',112);
    await press('Expand Tasks');
    await test(owner+' expanded Tasks','.task-list');
    await press('Collapse Tasks');
    assert.equal(await offset('.task-list'),compact);
    if(owner===owners[0]){
      await press('Expand Roadmap');
      await press('All history',port('.roadmap-panel'));
      await press('Reports',port('.roadmap-panel'));
      await port('.rm-history-month [title="Show year"]').press('Enter');await settled();
      const feed='.rm-history-feed',annual='.heatmap[data-period=annual]';
      assert.ok(await port(annual).evaluate(n=>{
        const day=n.querySelector('[aria-current=date]').getBoundingClientRect(),plot=n.getBoundingClientRect();
        return day.left>=plot.left && day.right<=plot.right;
      }),'Project year opens on the active month');
      await test(owner+' reports',feed);
      await test(owner+' annual plot',annual,'x');
      await reveal(annual,feed);
      const plot=port(annual);
      const left=await plot.evaluate(n=>{n.scrollLeft=72;return n.scrollLeft;});
      const top=await offset(feed,93);
      assert.ok(left>0 && top>0);
      // Editing replaces the history view from the committed snapshot.
      // Both independent ranges and the triggering row must be restored.
      const source=port(feed).locator('button[data-kind=report]').nth(2);
      await source.press('Enter');
      const editor=port('dialog[open]');
      await editor.getByLabel('Reflection for '+owner).fill('Updated field visit notes');
      await press('Save progress',editor);
      assert.equal(await plot.evaluate(n=>n.scrollLeft),left);
      assert.equal(await offset(feed),top);
      assert.ok(await source.evaluate(n=>n===document.activeElement));
      await port('.rm-history-month [title="Show month"]').press('Enter');await settled();
      await viewport(496,780);
      await test(owner+' stacked history','.rm-history-columns');
      await press('Collapse Roadmap');
      await press('Home');await viewport(1440);
      continue;
    }
    await press('Expand Progress');
    await test(owner+' reports','.progress-reports');
    await viewport(496,780);
    await test(owner+' annual plot','.heatmap[data-period=annual]','x');
    await reveal('.heatmap[data-period=annual]','.progress-reports');
    const plot=port('.heatmap[data-period=annual]');
    const left=await plot.evaluate(n=>{n.scrollLeft=n.scrollWidth;return n.scrollLeft;});
    const top=await offset('.progress-reports',93);
    await press('Collapse Progress');
    await press('Expand Progress');
    assert.equal(await plot.evaluate(n=>n.scrollLeft),left);
    assert.equal(await offset('.progress-reports'),top);
    await press('Collapse Progress');
    if(owner!=='Home')await press('Home');
    await viewport(1440);
  }
  assert.deepEqual(errors,[]);
  console.log('Dashboard scrolling and restoration passed');
}finally{
  // No user state is involved. Skip the report prompt on leaving a workspace.
  if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});
  if(path.dirname(tmp)===await realpath(tmpdir()) && path.basename(tmp).startsWith('itacan-panel-scroll-'))
    await rm(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
