// From Itacan: node test/roadmap.desktop.mjs [--evidence]. Uses the current development build.
import './hidden-desktop.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {mock} from 'node:test';
import {randomUUID} from 'node:crypto';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {createItem} from '../main/files.cjs';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';

const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-rm-ui-'));
const out=process.argv.includes('--evidence')?path.resolve('docs/roadmap/evidence'):tmp;
await fs.mkdir(out,{recursive:true});
console.log('Roadmap renderer',tmp);
const dir=path.join(tmp,'Field library'),today='2026-12-16',now=+new Date(today+'T14:00:00');
const project='Projects/River transects',blank='Projects/Field journal';
const file=path.join(dir,'itacan-work.json');
const disk=async()=>JSON.parse(await fs.readFile(file,'utf8'));
async function fixture(){
  await fs.mkdir(dir);
  const library=await openLibrary(dir,true),db=new LibraryWork(library);
  const task=(owner,title,done=false,steps=[])=>db.command('task','save',{owner,title,done,steps});
  const day=s=>mock.timers.setTime(+new Date('2026-'+s+'T10:00:00'));
  mock.timers.enable({apis:['Date'],now:+new Date('2026-09-01T10:00:00')});
  try{
    const category=(await db.command('category','save',{name:'Field studies',folders:[],artwork:{name:'Map.jpg',bytes:await fs.readFile('assets/project.jpg')}})).projectCategories[0];
    for(const owner of [blank,project,'Projects/Delta'])await db.command('category','create-project',{name:owner.slice(9),categoryId:category.id});
    for(const name of ['Field notes','Maps','Manuscript','Permissions'])await createItem(db,project,name,'folder');
    const note=(name)=>createItem(db,project,name,'note','# '+name+'\n\nThe ferry runs every 20 minutes.');
    const ref=await note('Transect register');await note('Survey timetable');
    for(const name of ['Choose a field site','Request a permit','Check the tide tables','Book a guide'])await task(blank,name);
    const phases=[
      ['Survey design','2026-09-01','2026-09-30'],['Pilot counts','2026-10-01','2026-11-12'],
      ['Winter fieldwork','2026-12-01','2026-12-31'],['Data analysis','2027-01-01','2027-01-31'],
      ['Writing and review','2027-02-01','2027-02-28']
    ].map(([title,start,end],i)=>({id:'phase-'+i,kind:'phase',title,start,end}));
    const marks=[['Route approved','2026-09-28','2026-09-29'],['Pilot complete','2026-10-14','2026-10-14'],['Access confirmed','2026-11-09','2026-11-09'],['Field notes ready','2026-12-25'],['Submit manuscript','2027-02-26']]
      .map(([title,start,achievedDay],i)=>({id:'mark-'+i,kind:'milestone',title,start,achieved:!!achievedDay,achievedDay}));
    const report=(date,score,summary)=>db.command('progress','save',{day:'2026-'+date,entries:[{owner:project,summary,score,expected:null}]});
    const plan=async(note,items)=>{
      const {plan:p}=await db.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),note,items});
      await db.command('plan','finish',{planId:p.id,expectedRevision:p.revision,operationId:randomUUID()});
    };
    day('09-03');await task(project,'Select three monitoring stations',true);
    day('09-18');await report('09-18',1,'Set the study boundary');
    day('10-14');await task(project,'Review the pilot counts',true);
    day('11-23');await task(project,'File the access letter',true);
    day('12-04');await report('12-04',4,'Mapped the winter route');
    day('12-07');await task(project,'Mark the high-water line',true);
    day('12-08');await task(project,'Calibrate the gauge',true);
    day('12-09');await report('12-09',null,'Moved the first transect upstream');
    day('12-10');const a=await task(project,'Read the upstream gauge',true);
    day('12-12');await db.command('task','complete',{id:a.tasks.at(-1).id,done:false});
    await plan('Private cross-project title',[{kind:'workspace',ref:project},{kind:'workspace',ref:'Projects/Delta'}]);
    day('12-13');await report('12-11',0,'Snow closed the crossing');
    day('12-14');await task(project,'Test the spare timer',true);
    day('12-15');await task(project,'Check field sheets',false,[{text:'Compare observer counts',done:true}]);
    day('12-16');await report('12-15',3,'The two observers agree');
    mock.timers.tick(1000);await plan('Walk the east bank',[{kind:'note',ref}]);
    mock.timers.tick(2000);await task(project,'Check the downstream gauge',true);
    for(const title of ['Confirm the ferry timetable','Return the spare gauge','Check transect labels','Send the route map to Liv'])await task(project,title);
    for(const after of [...phases,...marks])await db.command('roadmap','change',{owner:project,changes:[{before:null,after}]});
    await db.command('settings','save',{theme:'Classic Dark',textSize:'Standard',density:'Comfortable'});
  }finally{mock.timers.reset()}
}
let ui;
const measurements={};
async function run(){
 await fixture();
 ui=await desktop(tmp,dir);
 const {page,app,button,action,dialog}=ui;
 const panel=page.locator('.roadmap-panel:not(.panel-motion-slot)');
 const q=s=>panel.locator(s).first();
 const key=k=>page.keyboard.press(k);
 const hit=(name,area=panel)=>button(name,area).click();
 const pick=name=>page.getByRole('menuitem',{name,exact:true}).click();
 const wait=async()=>{
   await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
   await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
 };
 const wake=async()=>{
   await page.evaluate(()=>{window.mounted=false;document.addEventListener('itacan-work-updated',()=>{window.mounted=true},{once:true})});
   await app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume')},now);
   await page.waitForFunction(()=>window.mounted);await wait();
 };
 const session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
 const bridge=(group,action,data)=>page.evaluate(([s,g,a,p])=>window.itacan[g](s,a,p),[session,group,action,data]);
 const size=async(width=1440,height=1450)=>{await page.setViewportSize({width,height});await wait()};
 const appearance=async(theme,density,motion='System',textSize='Standard')=>{
   await bridge('settings','save',{theme,density,motion,textSize});await wake()
 };
 const open=async owner=>{
   await page.locator('.collection-card[data-path="'+owner+'"]').click();await panel.waitFor();await wait();
 };
 const shot=async(name,area=panel)=>{
   await page.mouse.move(1,1);await wait();
   await area.screenshot({path:path.join(out,name+'.png'),scale:'css'});
   console.log(name);
 };
 const boxes=()=>page.locator('.workspace-work').evaluate(el=>[...el.children].map(c=>{const {x,y,width,height}=c.getBoundingClientRect();return [x,y,width,height]}));
 const expand=async()=>{await button('Expand Roadmap',panel).press('Enter');await wait()};
 const closeNotice=async()=>{if(await button('Dismiss undo').count())await hit('Dismiss undo',page)};
 const newItem=async(kind,name)=>{
   await hit('Add to Roadmap');await pick('New '+kind);
   const input=dialog().locator('input[type=text]').first();
   await input.fill(name);await key('Enter');await page.locator('dialog[open]').waitFor({state:'hidden'});await wait()
 };
 await page.clock.setFixedTime(new Date(now));await wake();await size();
 await page.locator('.home .progress-panel').waitFor();
 await open(blank);measurements.empty=await boxes();await shot('empty');
 await hit('Start a phase');await shot('new-phase',dialog());await action('Cancel').click();
 await newItem('phase','Route planning');
 await closeNotice();await shot('structure');assert.equal(await q('.rm-drawer').count(),0);
 await q('.rm-stop').click();await wait();await hit('Phase options');await pick('Delete phase');await action('Delete phase').click();
 await wait();await closeNotice();if(await button('Collapse Roadmap').count()){await hit('Collapse Roadmap');await wait()}
 await q('.rm-starters').waitFor();
 const checklist=page.locator('.workspace .work-panel input[type=checkbox]').first();await checklist.check({force:true});
 await q('.rm-work, .rm-preview-row').waitFor();
 assert.equal(await button('Recent work').getAttribute('aria-expanded'),'true');
 for(let i=0;i<3;i++){
   await checklist.check({force:true});
   await page.waitForFunction(n=>document.querySelectorAll('.rm-preview-row').length>=n,i+2);
 }
 await shot('work');
 await hit('Recent work');await page.waitForTimeout(260);await shot('work-closed');
 await page.mouse.move(1,1);
 // Pause the actual CSS transitions at evenly spaced instants, then reverse at mid-travel.
 measurements.fold=[];
 for(const ms of [0,20,40,60,80,100,120,140,160,180,190]){
   const state=await panel.evaluate((n,t)=>{
     const fold=n.querySelector('.rm-fold'),box=node=>node.getBoundingClientRect();
     if(!t){
       n.querySelector('.rm-drawer-head [aria-expanded]').click();
       box(fold);
     }
     for(const a of n.getAnimations({subtree:true})){
       if(a instanceof CSSTransition){a.pause();a.currentTime=t;}
     }
     const rows=[...n.querySelectorAll('.rm-starter')];
     return {ms:t,height:box(fold).height,outer:box(n).height,
       axes:rows.map(r=>[...r.children].map(c=>box(c).x)),
       offset:box(n.querySelector('.rm-starters')).y-box(n.querySelector('.rm-middle')).y-
         (box(n.querySelector('.rm-middle')).height-box(n.querySelector('.rm-starters')).height)/2};
   },ms);
   measurements.fold.push(state);
   assert.deepEqual(state.axes[0],state.axes[1]);assert.ok(Math.abs(state.offset)<1);
   assert.equal(state.outer,measurements.empty[2][3]);
   assert.deepEqual(state.axes,measurements.fold[0].axes);
   if(out!==tmp)await page.screenshot({path:path.join(out,'fold-'+ms+'.png'),clip:await panel.boundingBox(),scale:'css'});
 }
 assert.ok(measurements.fold[2].height>0&&measurements.fold[2].height<measurements.fold.at(-1).height);
 measurements.reverse=await panel.evaluate(async n=>{
   const fold=n.querySelector('.rm-fold'),toggle=n.querySelector('.rm-drawer-head [aria-expanded]');
   const h=()=>fold.getBoundingClientRect().height;
   for(const a of n.getAnimations({subtree:true}))a.finish();
   const frame=()=>new Promise(r=>requestAnimationFrame(r));
   await frame();await frame();
   const open=h();toggle.click();h();
   for(let i=0;i<15&&h()>=open;i++)await frame();
   const mid=h();toggle.click();const turn=h();
   await new Promise(r=>setTimeout(r,270));
   return {open,mid,turn,final:h()};
 });
 const r=measurements.reverse;
 console.log(r);
 assert.ok(r.open>r.mid&&r.mid>0&&Math.abs(r.mid-r.turn)<1&&r.final===r.open);
 await hit('Recent work');await page.waitForTimeout(230);
 assert.ok(await q('.rm-fold').evaluate(n=>n.inert));
 assert.deepEqual(await boxes(),measurements.empty);
 await hit('Home',page);await open(project);await shot('both');await shot('project',page.locator('.workspace-work'));
 assert.deepEqual(await boxes(),measurements.empty);
 await hit('Recent work');await page.waitForTimeout(260);await shot('both-open');
 await expand();await shot('entire');await q('.rm-range').click();
 await page.getByText('12 weeks',{exact:true}).last().click();await shot('weeks');
 await q('.rm-phase-bar[data-id="phase-2"]').click();await shot('phase');
 await hit('Back to Roadmap');await q('.rm-all').click();await shot('history');
 await hit('Reports');await shot('reports');await q('.rm-history-month button[title="Show year"]').click();await shot('annual');
 await hit('Back to Roadmap');
 await q('[data-id="mark-3"]').click();await page.locator('.rm-detail').waitFor();await shot('milestone');
 await hit('Mark reached',page);await button('Undo').waitFor();assert.equal((await disk()).roadmaps[project].find(m=>m.id==='mark-3').achievedDay,today);
 await hit('Undo',page);await wait();
 const pilot=q('[data-id="mark-2"]');
 await pilot.click();await hit('Edit',page.locator('.rm-detail'));
 const actual=dialog().locator('input[type=date]').last();
 await actual.fill('2026-12-17');assert.equal(await actual.evaluate(n=>n.validity.rangeOverflow),true);
 await actual.fill('2026-12-15');await shot('edit-milestone',dialog());await action('Save').click();
 await button('Undo').waitFor();
 const changed=(await disk()).roadmaps[project].find(m=>m.id==='mark-2');
 assert.equal(changed.achievedDay,'2026-12-15');assert.equal(changed.start,'2026-11-09');
 await pilot.click();await hit('View report',page.locator('.rm-detail'));
 await dialog().getByText('The two observers agree').waitFor();await action('Close').click();
 await pilot.click();await hit('Reopen',page.locator('.rm-detail'));await wait();
 assert.equal((await disk()).roadmaps[project].find(m=>m.id==='mark-2').achieved,false);
 await hit('Undo',page);await wait();
 await pilot.click();await hit('Edit',page.locator('.rm-detail'));await action('Delete milestone').click();
 await action('Delete milestone').click();await pilot.waitFor({state:'detached'});
 await hit('Undo',page);await pilot.waitFor();await wait();
 await q('.rm-phase-name').first().waitFor();
 const records=async()=>(await disk()).roadmaps[project];
 const item=async id=>(await records()).find(i=>i.id===id);
 const manage=async label=>{await hit('Manage Winter fieldwork');await pick(label);await dialog().waitFor()};
 const undo=async()=>{await hit('Undo',page);await button('Undo').waitFor({state:'hidden'});await wait()};
 const submit=async label=>{await action(label).click();await dialog().waitFor({state:'hidden'});await button('Undo').waitFor();await wait()};
 const original=await records();
 for(const end of [false,true]){
   await manage('Start next phase');
   const toggle=dialog().locator('input[type=checkbox]');
   assert.equal(await toggle.isChecked(),false);
   if(end){
     await dialog().locator('select').selectOption('');
     await dialog().locator('input[type=text]').fill('Second sampling round');
     await toggle.check({force:true});
   }else await shot('handoff',dialog());
   await submit('Start');
   assert.equal((await item('phase-2')).end,end?'2026-12-15':'2026-12-31');
   assert.equal((end?(await records()).at(-1):await item('phase-3')).start,today);
   await undo();assert.deepEqual(await records(),original);
 }
 await manage('Finish phase');await submit('Finish');
 assert.equal((await item('phase-2')).finished,true);assert.equal((await item('phase-2')).end,today);
 await undo();assert.deepEqual(await records(),original);
 // Another authorized edit succeeds while the first dialog is still open.
 await manage('Edit phase');
 const before=await item('phase-2'),after={...before,end:'2026-12-29'};
 const change=(before,after)=>bridge('roadmap','change',{owner:project,changes:[{before,after}],expectedOath:null});
 await change(before,after);
 await dialog().locator('input[type=text]').fill('A draft title');await action('Save').click();
 await dialog().locator('.form-error:not(:empty)').waitFor();
 assert.equal(await dialog().locator('input[type=text]').inputValue(),'A draft title');
 assert.deepEqual(await item('phase-2'),after);await action('Cancel').click();
 await change(after,before);await wake();
 console.log('Both handoffs, explicit finish, Undo and stale form passed');
 await q('.rm-all').click();
 await q('.heat-day[data-day="2026-12-14"]').press('Enter');
 await hit('Start a phase here');assert.equal(await dialog().locator('input[type=date]').first().inputValue(),'2026-12-14');await action('Cancel').click();
 for(const global of [false,true]){
   if(global)await button('Log progress').last().click();
   else{await hit('Add to Roadmap');await pick('Log progress');}
   await dialog().locator('time[datetime="2026-12-14"]').waitFor();
   assert.deepEqual(await dialog().locator('.report-card').evaluateAll(ns=>ns.map(n=>n.dataset.owner)),[project]);
   await action('Cancel').click();
 }
 for(const name of ['Files','Tasks','Roadmap']){
   await hit(name,page.locator('.panel-switcher:visible'));await wait();
 }
 await hit('Show all dates');
 const row=panel.locator('.rm-history-row[data-kind=plan]').filter({hasText:'Walk the east bank'});
 await row.press('Enter');await shot('plan',dialog());
 await dialog().locator('.plan-entry button').press('Enter');
 await page.locator('.desk-rail').waitFor();await hit('Workspace',page);await wait();
 await row.waitFor();await wait();assert.ok(await row.evaluate(n=>document.activeElement===n));
 await hit('Back to Roadmap');await wait();assert.match(await q('.rm-range').innerText(),/12 weeks/);
 await hit('Collapse Roadmap');await wait();assert.equal(await button('Recent work').getAttribute('aria-expanded'),'true');
 const search=page.getByRole('combobox').first();await search.fill('Transect register');
 await page.getByRole('option',{name:/Transect register/}).first().waitFor();await key('Escape');
 console.log('Selected day, Project report routes, switcher, Plan, desk, return and search passed');
 await appearance('Classic Light','Compact','Reduced');await size(380,1240);
 await panel.evaluate(n=>n.scrollIntoView({block:'end',behavior:'instant'}));await wait();
 assert.equal(await panel.evaluate(n=>{const b=n.querySelector('header').getBoundingClientRect();return n.contains(document.elementFromPoint(b.right-12,b.top+14))}),true);
 await shot('light-compact');
 await hit('Recent work');
 measurements.reduced=await q('.rm-fold').evaluate(n=>({duration:getComputedStyle(n).transitionDuration,height:n.getBoundingClientRect().height}));
 assert.equal(measurements.reduced.height,0);assert.equal(measurements.reduced.duration,'0s');
 await size();await expand();await shot('light');
 await hit('Add to Roadmap');await pick('New phase');
 const draft=dialog().locator('input[type=text]');
 await draft.fill('Review interview notes');
 const held=path.join(dir,'unavailable.json');
 await fs.rename(file,held);
 try{
   await action('Create').click();
   await dialog().locator('.form-error:not(:empty)').waitFor();
   assert.equal(await draft.inputValue(),'Review interview notes');
   await panel.getByText('Project history could not be loaded.').waitFor();
 }finally{await fs.rename(held,file)}
 await dialog().locator('form').evaluate(f=>{f.requestSubmit();f.requestSubmit()});
 await dialog().waitFor({state:'hidden'});await wait();await closeNotice();
 assert.equal((await records()).filter(p=>p.title==='Review interview notes').length,1);
 await hit('Collapse Roadmap');await wait();await hit('Recent work');
 assert.equal(await button('Recent work').getAttribute('aria-expanded'),'true');
 const persisted=await records();assert.deepEqual(ui.errors,[]);
 await ui.stop();
 // Stress the projection after restart using recorded text with retired source IDs.
 const many=new LibraryWork(await openLibrary(dir));
 await many.transaction(state=>{
   const template=state.activity.find(e=>e.action==='task'&&e.owner===project&&!e.reopened);
   assert.ok(template);
   for(let i=0;i<20000;i++){
     const at=new Date(Date.UTC(2000,0,1+Math.floor(i/4),10,i%4)).toISOString();
     state.activity.push({...template,day:at.slice(0,10),at,taskId:'retired-'+i,title:'Earlier count '+i});
   }
 });
 ui=await desktop(tmp,dir,'restart');
 await ui.page.clock.setFixedTime(new Date(now));
 await ui.app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume')},now);
 await ui.page.locator('.collection-card[data-path="'+project+'"]').click();
 assert.equal(await ui.button('Recent work').getAttribute('aria-expanded'),'false');
 await ui.button('Expand Roadmap').click();
 await ui.page.locator('.rm-phase-name').filter({hasText:'Review interview notes'}).waitFor();
 assert.deepEqual(await records(),persisted);
 assert.match(await ui.page.locator('.rm-range').innerText(),/Entire project/);
 await ui.page.waitForFunction(()=>!document.querySelector('[data-panel-moving]'));
 const firstPage=performance.now();
 await ui.page.locator('.rm-all').press('Enter');
 await ui.button('Show more').waitFor();
 const rows=ui.page.locator('.rm-history-feed .rm-history-row');
 assert.equal(await rows.count(),50);
 const secondPage=performance.now();
 await ui.button('Show more').press('Enter');
 await rows.nth(99).waitFor();
 assert.equal(await rows.count(),100);
 measurements.large={addedRecords:20000,initialRows:50,expandedRows:100,
   firstPageMs:Math.round(secondPage-firstPage),nextPageMs:Math.round(performance.now()-secondPage)};
 assert.equal(await rows.last().evaluate(n=>n.matches('button')),false);
 console.log(measurements.large);
 console.log('Reduced motion, save failure, retry, duplicate submission and fresh process passed');
 assert.deepEqual(ui.errors,[]);
 await fs.writeFile(path.join(out,'measurements.json'),JSON.stringify(measurements,null,2));
}
try{await run()}catch(error){
 if(ui){console.error(ui.errors);console.error(await ui.page.locator('body').innerText().then(s=>s.slice(-660)).catch(()=>''));await ui.page.screenshot({path:path.join(tmp,'failure.png')}).catch(()=>{})}
 throw error;
}finally{await ui?.stop()}
