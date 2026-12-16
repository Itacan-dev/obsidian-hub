import {selectMode,waitSaved} from './document-ui.mjs';
// Run from Itacan after npm run build. Optional --evidence <fresh directory>.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {oathReview} from '../build/app/contracts/oath-scope.cjs';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';

const scoped=process.argv.includes('--oath'),at=minutes=>Date.UTC(2026,11,12,9,minutes);
const before=process.argv.includes('--before'),out=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-sidebar-'));
const root=path.join(temp,'Library'),profile=path.join(temp,'Profile'),second=path.join(temp,'Second');
const project='Projects/Fieldwork',resource='Resources/Research',folder=project+'/Observations',attached=resource+'/Estuary',
  file=folder+'/Morning transect.md',other=folder+'/Tide chart.md',shared=attached+'/Survey.md',atRoot=project+'/Index.md',
  longName='Coastal monitoring and habitat restoration along the northern estuary',long='Projects/'+longName;
const errors=[],trace=[],shots=[],build=path.resolve('build/app');
const hash=data=>createHash('sha256').update(data).digest('hex');
const log=(event,data={})=>{trace.push({event,...data});console.log(JSON.stringify(trace.at(-1)));};
let app,page,session,lib,work;
const loc=s=>page.locator(s),btn=(name,area=page)=>area.getByRole('button',{name,exact:true});
const click=(name,area=page)=>btn(name,area).click();
const menuItem=name=>page.getByRole('menuitem',{name,exact:true});
const treeRow=p=>loc('.desk-rail [data-tree-path="'+p+'"]'),entry=p=>treeRow(p).locator('.tree-entry');
const dlg=()=>loc('dialog[open]').last(),dialogButton=name=>click(name,dlg());
const state=async()=>JSON.parse(await fs.readFile(path.join(root,'itacan-work.json'),'utf8'));
const disk=f=>fs.readFile(path.join(root,f),'utf8');
const call=(name,...args)=>page.evaluate(([method,...args])=>window.itacan[method](...args),[name,session,...args]);
const settle=async()=>{await page.waitForFunction(()=>!document.querySelector('#application').inert&&!document.querySelector('dialog[open]'));await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));};
const size=async(w,h)=>{await app.evaluate(({BrowserWindow},[w,h])=>{const win=BrowserWindow.getAllWindows()[0];win.setContentSize(w,h);},[w,h]);await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h]);await settle();};
async function restore(name){
  // The target may contain exactly the same file. Wait for the old desk to
  // detach before measuring a divider in its replacement.
  const old=await page.evaluateHandle(()=>document.querySelector('.desk'));
  try{
    await click('Presets');await menuItem('Restore '+name).click();
    await page.waitForFunction(previous=>!previous?.isConnected,old);
    await loc('.desk-grid').waitFor();await settle();
  }finally{await old.dispose();}
}
async function capture(id,title,part){
  if(!out)return;
  await page.evaluate(()=>document.fonts.ready.then(()=>true));await delay(140);
  const bytes=await (part||page).screenshot({type:'png'});
  const name=id+'.png';
  await fs.writeFile(path.join(out,name),bytes);
  shots.push({name,title,sha256:hash(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
}
async function seed(){
  for(const p of [root,profile,second])await fs.mkdir(p);
  lib=await openLibrary(root,true);work=new LibraryWork(lib,false,scoped?{now:()=>at(0)}:{});
  const replacement=await openLibrary(second,true);
  await replacement.create('Projects','Orchard','folder');await replacement.create('Projects/Orchard','Planting','note','Row three');
  await lib.create('Projects','Fieldwork','folder');await lib.create('Projects',longName,'folder');
  for(const name of ['Observations','Photographs','Reports'])await lib.create(project,name,'folder');
  await lib.create(resource,'Estuary','folder');
  await lib.create(attached,'Survey','note','# Estuary survey\n\nHigh tide follows the last sample by 25 minutes.');
  await lib.create(project,'Index','note','# Fieldwork index');
  await lib.create(folder,'Morning transect','note','# Morning transect\n\n## North bank\n\nThe first pair of oystercatchers landed on the outer sandbar at 07:40. The tide was still falling.\n\n- Counted eight nests along the reed bed\n- Marked the new channel on the survey map\n- Collected a water sample at station three\n\n## Next visit\n\nReturn at high tide to check the eastern boundary. Compare the salinity readings with last week’s samples.');
  await lib.create(folder,'Tide chart','note','April · spring tides');
  await lib.create(project+'/Reports','Colony totals','note','Only body mentions fireweed.');
  await lib.create(long,'Landing','note','A sheltered landing.');
  let deep=await lib.create(project+'/Reports','Annual survey','folder');
  for(const name of ['Eastern coast','Wetlands','Tidal channels','North inlet','Station four'])deep=await lib.create(deep,name,'folder');
  await lib.create(deep,'Unabridged observations from the north inlet research group','note','Measurements');
  await work.command('settings','save',{theme:'Classic Light',saveMode:'manual',editorMode:'read'});
  await work.command('workspace','attach',{project,folder:attached});
  const task=async(title,extra={})=>work.command('task','save',{owner:project,title,location:file,...extra});
  await task('Compare the salinity readings',{importance:'Should do'});
  await task('Send the corrected map to the field team');
  await task('Check the eastern boundary',{steps:[{text:'Look up high tide',done:false},{text:'Pack the GPS',done:false}]});
  await work.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),items:[{kind:'note',ref:file}],note:'Review the survey'});
  const layout=(workspace,path,folder,expanded=[])=>({workspace,folder,expanded,active:0,panes:[{tabs:[path],file:path,edit:false,views:{[path]:{workspace}}}]});
  await work.command('layout','remember',{layout:layout(project,file,folder,[folder])});
  for(const [name,value] of [['Field notes',layout(project,file,folder,[folder])],['Reference',layout(resource,shared,attached,[attached])],['Long project',layout(long,long+'/Landing.md',long)]]){
    await work.command('layout','preset',{name,layout:value});
  }
  if(scoped){
    const plan=work.latest.plan,entryIds=plan.entries.map(e=>e.id);
    for(const minute of [1,2]){
      const stamp=new Date(at(minute)).toISOString();
      await work.command('plan','schedule',{operationId:randomUUID(),newId:randomUUID(),assignedAt:stamp,timeZone:'UTC',
        day:stamp.slice(0,10),localTime:stamp.slice(11,16),items:[{kind:'workspace',ref:long}]});
    }
    await work.command('oath','start',{planId:plan.id,expectedRevision:plan.revision,entryIds,
      review:oathReview(work.latest,plan,entryIds),minutes:1,operationId:randomUUID(),nextStart:work.latest.scheduledPlans[0].assignedAt});
  }
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
}
async function launch(){
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  let entry=build;
  if(scoped){
    entry=path.join(temp,'clock.cjs');
    env.REVIEW_APP=build;env.REVIEW_TIME=String(at(0));
    await fs.writeFile(entry,`const {app}=require('electron'),RealDate=Date;
globalThis.reviewTime=Number(process.env.REVIEW_TIME);
globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[reviewTime]));}
  static now(){return reviewTime;}
};
app.setAppPath(process.env.REVIEW_APP);
require(process.env.REVIEW_APP+'/main/app.cjs');`);
  }
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,entry]});
  page=await app.firstWindow();page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));await page.context().setOffline(true);
  if(scoped)await page.clock.setFixedTime(new Date(at(0)));
  await btn('Expand Plan').waitFor();
  await app.evaluate(({BrowserWindow})=>{
    const win=BrowserWindow.getAllWindows()[0];
    if(!win.isVisible())return new Promise(resolve=>win.once('show',()=>resolve(true)));
  });
  if(!scoped){
    await app.evaluate(async({BrowserWindow})=>{
      const win=BrowserWindow.getAllWindows()[0];
      if(win.isMaximized())await new Promise(r=>{win.once('unmaximize',()=>r(true));win.unmaximize();});
    });
    await size(1360,900);
  }
  session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
}
async function stop(){
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.destroy());await app.close();app=null;
}
const headers=async surface=>{
  await settle();
  log(surface,{headers:await loc('.dashboard-panels .panel-header').evaluateAll(nodes=>nodes.map(el=>{
    const rect=n=>{const {x,y,width,height}=n.getBoundingClientRect();return [x,y,width,height]};
    return [el.querySelector('.panel-identity').textContent,rect(el),rect(el.querySelector('.panel-header-rule')),...[...el.querySelectorAll('.panel-actions button')].map(rect)];
  }))});
};
async function ordinary(){
  await headers('Home');
  if(!before){
    await loc('.dashboard-panels').evaluate(n=>{
      n.scrollIntoView({block:'start'});
      document.querySelector('#view').scrollBy(0,-160);
    });
    await capture('home','Home · shared dashboard consumers');
  }
  await click('Last File');await treeRow(file).waitFor();await settle();
  await loc('.rail-heading [data-plan-level=indirect]').waitFor();
  await page.mouse.move(1100,700);assert.equal(await page.evaluate(()=>innerWidth),1360);
  await capture(before?'before':'ordinary',before?'DD-0B · original Project sidebar':'DD-1 · the same Project and document');
  log('ordinary',{rail:await loc('.desk-rail').boundingBox(),panels:await loc('.rail-panels > .panel').evaluateAll(list=>list.map(n=>n.getBoundingClientRect().height))});
  await click('Workspace');await loc('.folder-browser').waitFor();
  await headers('Workspace');
  if(!before){
    await loc('.dashboard-panels').evaluate(n=>{
      n.scrollIntoView({block:'start'});
      document.querySelector('#view').scrollBy(0,-160);
    });
    await capture('workspace','Full workspace · Files, Tasks and Roadmap');
    await click('Expand Files');
    const choices=loc('.panel-switcher:visible');
    assert.deepEqual(await choices.locator('button').evaluateAll(nodes=>nodes.map(n=>n.title)),['Files','Tasks','Roadmap']);
    await click('Tasks',choices);await btn('Collapse Tasks').waitFor();
    await click('Files',choices);await click('Collapse Files');await btn('Expand Files').waitFor();
  }
  await click('Last File');await treeRow(file).waitFor();await settle();
}

const files=()=>loc('.rail-panels > .file-tree'),tasks=()=>loc('.rail-panels > .work-panel');
const toggle=which=> (which==='Files'?files():tasks()).locator('.panel-actions button').last();
const plus=()=>files().locator('.panel-actions button').first();
const filter=()=>loc('.rail-content > input');
const divider=()=>loc('.desk-grid > .divider');
const key=async key=>{await divider().press(key);await settle();};
const dimensions=()=>page.evaluate(()=>{
  const rect=n=>{const {x,y,width,height}=n.getBoundingClientRect();return [x,y,width,height].map(v=>Math.round(v*100)/100);};
  const get=sel=>document.querySelector(sel);
  const stack=get('.rail-content'),panels=get('.rail-panels');
  return {width:innerWidth,height:innerHeight,rail:rect(get('.desk-rail')),head:rect(get('.rail-heading')),nav:rect(get('.rail-navigation')),filter:rect(get('.rail-content > input')),
    panels:rect(panels),scroll:stack.scrollHeight-stack.clientHeight,
    overflow:[stack,panels,get('.rail-navigation'),get('.desk-rail')].map(n=>n.scrollWidth-n.clientWidth),
    columns:[...panels.children].map(p=>{
      if(p.hidden)return null;
      const row=p.querySelector('.panel-header-row'),left=row.firstElementChild,actions=row.lastElementChild,body=p.querySelector('.tree-rows,.task-list'),style=getComputedStyle(actions);
      const required=left.getBoundingClientRect().width+actions.getBoundingClientRect().width+parseFloat(getComputedStyle(row).columnGap)+parseFloat(style.marginRight);
      return {box:rect(p),row:rect(row),required,identity:rect(left),actions:rect(actions),buttons:[...actions.children].map(rect),rule:rect(p.querySelector('hr')),body:rect(body),bodyOverflow:body.scrollWidth-body.clientWidth,stacked:actions.offsetTop>=left.offsetTop+left.offsetHeight};
    })};
});
const drag=async target=>{
  const box=await divider().boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(target+box.width/2,y,{steps:5});await page.mouse.up();await settle();
};
const identity=()=>loc('.rail-heading h1');
const waitRow=async(p,on=true)=>{await treeRow(p).waitFor({state:on?'visible':'detached'});};
const query=async value=>{await filter().fill(value);await settle();};
const setFull=async which=>{await toggle(which).click();await settle();};
const selected=async p=>{await loc('.desk-rail [data-tree-path="'+p+'"][aria-current=page]').waitFor({state:'attached'});};
const active=async node=>assert.ok(await node.evaluate(n=>document.activeElement===n));
const ordinaryMode=async()=>{await files().waitFor();await tasks().waitFor();assert.equal(await loc('.rail-panels.one-panel').count(),0);};
const event=async()=>{await page.evaluate(()=>{window.updated=new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true}));});
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows()[0].webContents.send('work-changed',id),session);
  await page.evaluate(()=>window.updated);await settle();
};
const noFile=async p=>assert.rejects(disk(p),{code:'ENOENT'});
const waitDisk=async (p,text)=>{for(let i=0;i<60;i++){if(await disk(p).catch(()=>null)===text)return;await delay(35);}assert.fail('disk '+p);};
const testDrop=async (target,name)=>{
  return target.evaluate((button,name)=>{
    const dataTransfer=new DataTransfer();
    dataTransfer.items.add(new File(['sample'],name,{type:'text/plain'}));
    for(const type of ['dragover','drop']){
      button.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer}));
      if(type==='dragover' && !button.classList.contains('drop-folder')) {
        button.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer}));
        return false;
      }
    }
    return true;
  },name);
};
const owner=async (name)=>{await loc('.rail-heading').getByRole('heading',{name,exact:true}).waitFor();await settle();};
const createInput=()=>loc('.rail-create input');
async function newItem(name,kind='note'){
  await menuItem('New '+kind).click();await active(createInput());
  await createInput().fill(name);await createInput().press('Enter');await createInput().waitFor({state:'detached'});
}
async function preset(name){
  await click('Presets');await menuItem('Save as new preset').click();
  await dlg().getByLabel('Name',{exact:true}).fill(name);
  await dialogButton('Save');await dlg().waitFor({state:'hidden'});await settle();
}

async function routes(){
  await owner('Fieldwork');
  const label=loc('.rail-heading'),box=await identity().boundingBox();
  await label.evaluate(n=>{n.style.justifyItems='start';n.style.paddingInlineStart='0';});
  await capture('aligned','Reversible comparison · identity aligned with the filter edge');
  await label.evaluate(n=>n.removeAttribute('style'));
  assert.deepEqual(await identity().boundingBox(),box);
  assert.equal(await loc('.rail-heading button,.rail-heading [data-intent=folder],.rail-library').count(),0);
  assert.equal(await loc('.rail-heading .context-label').textContent(),'Project');
  assert.equal(await identity().getAttribute('tabindex'),null);
  await treeRow(project).locator('[data-plan-level=indirect]').waitFor();
  assert.equal(await testDrop(identity(),'Header.txt'),false);
  await click('Settings');await dialogButton('Files & Data');await btn('Switch library',dlg()).waitFor();await dialogButton('Close dialog');await settle();
  await click('Workspace');await loc('.file-row[aria-selected=true][data-path="'+file+'"]').waitFor();await settle();
  await click('Last File');await waitRow(file);
  await treeRow(project).focus();await treeRow(project).press('Shift+F10');
  assert.ok(await menuItem('New note').isDisabled());assert.ok(await menuItem('New folder').isEnabled());
  await page.keyboard.press('Escape');await active(treeRow(project));await treeRow(project).press('Enter');
  await loc('.folder-browser').waitFor();await loc('.file-row[data-path="'+atRoot+'"]').waitFor();
  await click('Create note or folder');assert.ok(await menuItem('New note').isDisabled());await page.keyboard.press('Escape');
  assert.equal(await testDrop(loc('.file-tree > button'),'Root-drop.txt'),false);
  await click('Last File');await selected(file);
  await noFile(project+'/Header.txt');await noFile(project+'/Root-drop.txt');
  log('Static Project identity, Settings, return selection, keyboard root, dashboard eligibility');
}
const strip=()=>loc('.rail-panels .panel-switcher');
const destination=name=>btn(name,strip());
async function checkSelector(name){
  const panel=name==='Files'?files():tasks();
  await panel.waitFor();await (name==='Files'?tasks():files()).waitFor({state:'hidden'});
  assert.equal(await strip().count(),1);
  assert.deepEqual(await strip().locator('button').evaluateAll(nodes=>nodes.map(n=>[
    n.getAttribute('aria-label'),n.textContent,n.getAttribute('aria-current'),!!n.querySelector('svg')
  ])),['Files','Tasks'].map(label=>[label,label===name?name:'',label===name?'true':null,true]));
  assert.equal(await panel.locator('.panel-actions button').first().getAttribute('aria-label'),
    name==='Files'?'Create note or folder':'Add task');
  assert.equal(await toggle(name).getAttribute('aria-label'),'Restore both panels from '+name);
  const widths=await strip().evaluate(n=>[n.clientWidth,n.scrollWidth]);
  assert.equal(widths[0],widths[1],name+' switch strip '+widths);
  return widths;
}
async function switching(){
  await query('transect');await selected(file);
  const layout=(await state()).lastLayout;
  const pane=await loc('.panes').boundingBox();
  await setFull('Files');await checkSelector('Files');
  await page.mouse.move(1100,700);await capture('selector-files','Files expanded · Tasks available beside Files');
  await plus().click();await menuItem('New note').waitFor();
  assert.ok((await loc('.action-menu').textContent()).includes(folder));
  await page.keyboard.press('Escape');
  await loc('.rail-panels').evaluate(host=>{
    const observer=new MutationObserver(()=>{host.dataset.changed='true';});
    observer.observe(host,{attributes:true,attributeFilter:['class']});
    window.endSwitchCheck=()=>{observer.disconnect();return !host.dataset.changed;};
  });
  const retained=await strip().elementHandle();
  for(const name of ['Tasks','Files']){
    await destination(name).click();await settle();await checkSelector(name);await active(destination(name));
    assert.ok(await retained.evaluate(n=>n===document.querySelector('.rail-panels .panel-switcher')));
    assert.equal(await filter().inputValue(),'transect');await selected(file);
    assert.deepEqual(await loc('.panes').boundingBox(),pane);
    await page.mouse.move(1100,700);
    if(name==='Tasks'){
      await capture('selector-tasks','Direct switch to Tasks · filter and document retained');
      await click('Add task',tasks());await dlg().waitFor();assert.match(await dlg().innerText(),/Morning transect/);
      await page.keyboard.press('Escape');await settle();
    }else await capture('selector-back','Direct switch back to Files · same selection');
  }
  assert.ok(await page.evaluate(()=>window.endSwitchCheck()));
  await retained.dispose();
  await setFull('Files');await ordinaryMode();await active(toggle('Files'));
  assert.equal(await strip().count(),0);
  assert.deepEqual((await state()).lastLayout,layout);
  await page.mouse.move(1100,700);await capture('selector-restored','Restored · both ordinary panels and the same filter');
  await setFull('Tasks');await destination('Tasks').focus();
  for(const [key,name] of [['ArrowRight','Files'],['End','Tasks'],['Home','Files'],['ArrowLeft','Tasks'],['ArrowLeft','Files']]){
    await page.keyboard.press(key);await active(destination(name));
  }
  await page.keyboard.press('Enter');await checkSelector('Files');await active(destination('Files'));
  await page.keyboard.press('Escape');await ordinaryMode();await active(toggle('Files'));
  await query('');assert.equal(await treeRow(folder).getAttribute('aria-expanded'),'true');
  log('Files → Tasks → Files → ordinary, same selector, both plus actions, keyboard, filter and layout',{pane});
}
async function filtering(){
  await query('colony');await waitRow(project+'/Reports/Colony totals.md');
  await capture('match','Filter · a closed branch reveals its matching child');
  await treeRow(project+'/Reports').locator('[data-toggle]').click();await waitRow(project+'/Reports/Colony totals.md',false);
  await query('');await waitRow(file);assert.equal(await treeRow(project+'/Reports').getAttribute('aria-expanded'),'false');
  await query('Photogr');await waitRow(project+'/Photographs');await waitRow(file,false);
  await query('Research / Estuary');await waitRow(shared);
  await query('fireweed');await loc('.file-tree [role=status]').waitFor();
  assert.equal(await loc('.tree-line').count(),1);await waitRow(project);
  await capture('empty','No matching entries · the root remains a route');
  await query('');await selected(file);
  await query('chart');await waitRow(other);
  await setFull('Tasks');await capture('tasks','Tasks expanded · the independent filter retains the query');
  await filter().focus();await event();await active(filter());assert.ok(await files().isHidden());
  await filter().evaluate(n=>n.dispatchEvent(new Event('input',{bubbles:true})));assert.ok(await files().isHidden());
  await query('transect');await ordinaryMode();await selected(file);await active(filter());
  await setFull('Tasks');await query('');await ordinaryMode();await active(filter());
  await setFull('Files');await query('chart');await waitRow(other);assert.ok(await tasks().isHidden());
  await entry(other).click();await selected(other);await settle();assert.ok(await tasks().isHidden());
  assert.equal(await filter().inputValue(),'chart');await query('');await waitRow(file);await entry(file).click();await selected(file);
  await settle();await capture('files','Files expanded · the same tree and selected document');
  await setFull('Files');await ordinaryMode();await capture('restored','Both mounted panels restored');
  log('Filter, empty state, disclosure, attachment qualifier, same-owner switch and trusted changes');
}
async function creation(){
  await plus().click();await menuItem('New note').waitFor();
  assert.ok((await loc('.action-menu').textContent()).includes(folder));
  await capture('create','Files plus · the active document’s parent');
  await menuItem('New note').click();await createInput().press('Escape');await active(plus());
  await plus().click();await menuItem('New note').click();await active(createInput());
  await toggle('Tasks').evaluate(n=>n.click());await active(toggle('Tasks'));await createInput().waitFor({state:'detached'});
  await setFull('Tasks');await plus().click();await menuItem('New note').click();await createInput().fill('Tide chart');await createInput().press('Enter');
  await loc('#message').waitFor();await createInput().waitFor();await loc('#message').click();
  assert.equal(await disk(other),'April · spring tides');
  await createInput().fill('Count sheet');await createInput().press('Enter');await waitRow(folder+'/Count sheet.md');await selected(file);
  await active(plus());
  await treeRow(project+'/Photographs').press('Shift+F10');await newItem('Photo log');
  await waitRow(project+'/Photographs/Photo log.md');await selected(file);
  await entry(atRoot).click();await selected(atRoot);await settle();await plus().click();await menuItem('New folder').waitFor();
  assert.ok(await menuItem('New note').isDisabled());await capture('root','A root note · folder creation remains available');
  await newItem('Archive','folder');await waitRow(project+'/Archive');await selected(atRoot);
  await selectMode(page,'Edit');const source=page.getByRole('textbox',{name:'Markdown source'});
  await source.fill('Revised fieldwork index');await source.press('Control+s');await waitDisk(atRoot,'Revised fieldwork index');
  await waitSaved(page);
  assert.equal(await testDrop(entry(project),'Blocked.txt'),false);
  await assert.rejects(call('create',project,'Blocked','note',undefined,undefined,{workspace:project}),/inside/);
  await assert.rejects(call('importFiles',project,[],project),/inside/);
  assert.equal(await testDrop(entry(folder),'Reading.txt'),true);
  await waitDisk(folder+'/Reading.txt','sample');await waitRow(folder+'/Reading.txt');await noFile(project+'/Blocked.txt');
  await entry(folder+'/Count sheet.md').dragTo(entry(project));await waitDisk(project+'/Count sheet.md','');
  await noFile(folder+'/Count sheet.md');await waitRow(project+'/Count sheet.md');await selected(atRoot);
  log('Parent create, duplicate, cancel and focus, exact context, root folder, root edit, external copy and internal move');
  await treeRow(attached).locator('[data-toggle]').click();await waitRow(shared);await entry(shared).click();await selected(shared);await owner('Fieldwork');
  await plus().click();await menuItem('New note').waitFor();
  assert.ok((await loc('.action-menu').textContent()).includes(attached+' via Fieldwork'));
  await capture('attached','Resource folder through Fieldwork · physical destination and Project');
  await newItem('Sandbank');await waitRow(attached+'/Sandbank.md');await selected(shared);
  await noFile(project+'/Sandbank.md');
  await click('Add task',tasks());await dlg().waitFor();
  assert.match(await dlg().innerText(),/Survey/);await page.keyboard.press('Escape');await settle();
  await plus().click();await menuItem('New note').click();await createInput().fill('Withheld');
  await call('workspace','detach',{project,folder:attached});await createInput().press('Enter');
  await loc('#message').filter({hasText:/no longer available/}).waitFor();await noFile(attached+'/Withheld.md');
  await event();await createInput().waitFor({state:'detached'});await loc('#message').click();
  await call('workspace','attach',{project,folder:attached});await event();
  log('Attachment placement, contextual task and stale doorway rejection');
}

function checkGeometry(g,ratio=true){
  assert.deepEqual(g.overflow,[0,0,0,0]);
  const [a,b]=g.columns;
  if(ratio){
    assert.ok(a && b);
    assert.ok(Math.abs(a.box[3]/(a.box[3]+b.box[3])-.7)<.003,'70/30');
  }
  for(const p of g.columns.filter(Boolean)){
    const [create,expand]=p.buttons;
    assert.ok(create[0]<expand[0]&&create[1]===expand[1]);
    assert.ok(p.buttons.every(r=>r[2]>=36&&r[3]>=36&&r[0]>=p.box[0]&&r[0]+r[2]<=p.box[0]+p.box[2]));
    // The current shared panel header keeps its spacing with a zero-width rule.
    assert.ok(p.body[3]>=71.9&&p.rule[1]>expand[1]+expand[3]&&p.rule[3]===0);
    assert.equal(p.stacked,p.row[2]+.01<p.required);
    if(ratio)assert.equal(p.bodyOverflow,0);
  }
}
async function appearance(values){
  await call('settings','save',values);await event();
  for(const [key,value] of Object.entries(values))assert.equal((await state()).settings[key],value);
}
async function geometry(){
  await restore('Field notes');await waitRow(file);
  await size(1360,1000);
  const names=['full','half','custom','minimum'];
  for(const theme of ['Classic Light','Classic Dark'])for(const textSize of ['Standard','Large','Extra large'])for(const density of ['Comfortable','Compact']){
    const motion=density==='Compact'?'Reduced':'System';
    await appearance({theme,textSize,density,motion});
    assert.equal(await loc('html').getAttribute('data-theme'),theme);
    await key('End');
    const full=await dimensions();assert.equal(full.rail[2],532);
    const measured={};
    for(const [i,name] of names.entries()){
      if(i===1)await key('ArrowLeft');if(i===2)await drag(309);if(i===3)await drag(170);
      const g=await dimensions();checkGeometry(g);
      assert.equal(g.rail[2],[532,266,309,170][i]);
      assert.equal(g.scroll,0);
      if(i===3){
        assert.ok(g.columns.every(p=>p.stacked));
        if(theme==='Classic Light'&&textSize==='Standard'&&density==='Comfortable'){
          await plus().focus();await page.keyboard.press('Tab');await active(toggle('Files'));
          await capture('minimum','170 px open rail · keyboard focus and a second action line');
          const actions=loc('.rail-panels .panel-actions');
          await actions.evaluateAll(nodes=>nodes.forEach(n=>n.style.marginInlineStart='0'));
          await capture('leading','Reversible comparison · actions below the identity at the leading edge');
          await actions.evaluateAll(nodes=>nodes.forEach(n=>n.removeAttribute('style')));
          await active(toggle('Files'));assert.deepEqual((await dimensions()).columns,g.columns);
        }
        if(theme==='Classic Dark'&&textSize==='Extra large'&&density==='Compact')
          await capture('large','Classic Dark · Extra large text and Compact density at 170 px');
      }
      measured[name]=g;
    }
    const transition=[];
    for(const [i,p] of full.columns.entries()){
      const first=Math.ceil(p.required+full.rail[2]-p.row[2]);
      for(const width of [first-1,first]){
        await drag(width);const g=await dimensions();checkGeometry(g);
        assert.equal(g.columns[i].stacked,width<first);
        transition.push({name:i?'Tasks':'Files',width,required:p.required,available:g.columns[i].row[2],stacked:g.columns[i].stacked});
      }
    }
    await drag(170);
    for(const panel of ['Files','Tasks']){
      await setFull(panel);const g=await dimensions();checkGeometry(g,false);
      g.selector=await checkSelector(panel);
      assert.equal(g.columns.filter(Boolean).length,1);measured[panel]=g;await setFull(panel);
    }
    log('geometry',{theme,textSize,density,motion,measured,transition});
  }
  await key('End');await restore('Reference');await owner('Research');await waitRow(shared);await ordinaryMode();
  assert.equal(await loc('.rail-heading .context-label').textContent(),'Resource');
  await capture('resource','Classic Dark · Research as its own Resource workspace');
  await setFull('Tasks');await restore('Long project');await owner(longName);await ordinaryMode();await drag(265);
  assert.equal(await identity().getAttribute('title'),longName);
  await capture('long','Long Project · full name on hover, constrained alignment');
  await restore('Field notes');await waitRow(file);await drag(170);
  await size(900,740);
  const intermediate=await dimensions();
  checkGeometry(intermediate,false);
  assert.equal(intermediate.scroll,0);
  assert.ok(intermediate.columns[0].body[3]>intermediate.columns[1].body[3]);
  await size(900,510);
  const short=await dimensions();checkGeometry(short,false);assert.ok(short.scroll>0);
  for(const p of short.columns)assert.equal(p.body[3],72);
  await setFull('Files');
  const expandedFiles=await dimensions();checkGeometry(expandedFiles,false);
  assert.ok(expandedFiles.columns[0].body[3]>=short.columns[0].body[3]*2);
  assert.ok(expandedFiles.scroll<short.scroll);
  await setFull('Files');await ordinaryMode();
  await capture('short','Short window · upper part of the scrollable stack');
  await query('Unabridged');const deep=loc('.tree-line').last();await deep.filter({hasText:'Unabridged'}).waitFor();
  await filter().press('Tab');await active(plus());await plus().press('Tab');await active(toggle('Files'));
  await toggle('Files').press('Tab');await page.keyboard.press('End');
  await active(deep);assert.ok((await deep.getAttribute('aria-description')).includes('Station four'));
  const deepView=await deep.evaluate(row=>{
    const rect=n=>{const {x,y,right,bottom}=n.getBoundingClientRect();return {x,y,right,bottom};};
    const label=rect(row.querySelector('.tree-label')),stack=rect(row.closest('.rail-content')),tree=rect(row.closest('.tree-rows'));
    return {label,stack,tree};
  });
  assert.ok(deepView.label.x>=deepView.tree.x&&deepView.label.right<=deepView.tree.right+1&&deepView.label.y<deepView.stack.bottom);
  log('Deep label revealed',deepView);
  await capture('deep','Keyboard End · deep match and its full browsing name');
  await page.keyboard.press('Tab');await active(btn('Add task',tasks()));await page.keyboard.press('Tab');await active(toggle('Tasks'));
  await capture('lower','Short window · keyboard access to the lower header');
  await toggle('Tasks').press('Enter');await settle();await active(toggle('Tasks'));
  const expanded=await dimensions();checkGeometry(expanded,false);assert.ok(await files().isHidden());
  assert.ok(expanded.columns[1].body[3]>=short.columns[1].body[3]*2);
  assert.ok(expanded.scroll<short.scroll);
  await checkSelector('Tasks');
  await destination('Files').click();await settle();await checkSelector('Files');
  await destination('Tasks').click();await settle();await checkSelector('Tasks');
  await capture('compact','Constrained Tasks expansion · the compact task collection stays mounted');
  await toggle('Tasks').press('Space');await settle();await ordinaryMode();
  const focused=await toggle('Tasks').boundingBox();
  assert.ok(focused.y>=short.head[1]+short.head[3]&&focused.y+focused.height<=short.rail[3]);
  await filter().focus();await filter().press('Tab');await plus().press('Enter');
  await menuItem('New note').press('Enter');await active(createInput());
  await createInput().press('Escape');await active(plus());
  log('short fallback',{intermediate,short,expandedFiles,expanded});
  // The exceptional label exceeds the short viewport. Check its complete
  // keyboard presentation in the same narrow rail with more vertical room.
  await size(900,740);
  await toggle('Files').press('Enter');await settle();
  await toggle('Files').press('Tab');await page.keyboard.press('End');
  await active(deep);await settle();
  const bounds=await deep.locator('.tree-label').boundingBox(),body=await files().locator('.tree-rows').boundingBox();
  assert.ok(bounds.y>=body.y-1&&bounds.y+bounds.height<=body.y+body.height+1);
  assert.ok(bounds.x>=body.x-1&&bounds.x+bounds.width<=body.x+body.width+1);
  await capture('deepfull','Files expanded · the full focused name at 170 px in a taller window');
  await setFull('Files');await ordinaryMode();
  await size(1360,900);
  await appearance({theme:'Classic Light',textSize:'Standard',density:'Comfortable',motion:'System'});
  await query('');await key('End');
}
async function continuity(){
  await restore('Field notes');await waitRow(file);await selected(file);
  const old=await call('work');
  await call('plan','add',{kind:'workspace',ref:project,planId:old.plan.id,expectedRevision:old.plan.revision,operationId:randomUUID()});
  await event();await loc('.rail-heading [data-plan-level=direct]').waitFor();await treeRow(project).locator('[data-plan-level=direct]').waitFor();
  await treeRow(project).focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Home');
  await capture('direct','Direct Plan relevance · keyboard focus on the root route');
  await entry(other).click({button:'right'});await menuItem('Open in…').click();await menuItem('Right split').click();await loc('.pane').nth(1).waitFor();await settle();
  await selectMode(page,'Edit',loc('.pane').nth(1));
  const editor=page.getByRole('textbox',{name:'Markdown source'});
  await editor.fill('High tide at 09:22');await page.waitForFunction(async p=>{
    const {library}=await window.itacan.home();return (await window.itacan.getDraft(library.session,p))?.text==='High tide at 09:22';
  },other);
  await event();await active(editor);
  const continuity=await page.evaluate(()=>{
    window.kept=[...document.querySelectorAll('.pane,.document-pane,.tree-rows,.task-list,.panel-actions button,.cm-editor')];
    return [...document.querySelectorAll('.pane')].map(n=>[n.getBoundingClientRect().width,n.querySelector('[aria-pressed=true]').dataset.path]);
  });
  const persisted=(await state()).lastLayout;
  await setFull('Tasks');await active(toggle('Tasks'));
  assert.ok(await files().isHidden());assert.equal(await loc('.desk-rail').getByRole('tree').count(),0);
  assert.ok(!/treeitem|Create note or folder/.test(await loc('.desk-rail').ariaSnapshot()));
  assert.equal(await loc('.task-collection').getAttribute('data-presentation'),'compact');
  for(const target of [btn('Add task',tasks()),destination('Tasks'),destination('Files'),filter()]){
    await page.keyboard.press('Shift+Tab');await active(target);
  }
  await setFull('Tasks');await setFull('Files');
  assert.ok(!/Add task|Expand Tasks/.test(await loc('.desk-rail').ariaSnapshot()));
  await event();assert.ok(await tasks().isHidden());
  const after=await page.evaluate(()=>{
    if(!window.kept.every(n=>n.isConnected))throw Error('remounted a body or editor');
    return [...document.querySelectorAll('.pane')].map(n=>[n.getBoundingClientRect().width,n.querySelector('[aria-pressed=true]').dataset.path]);
  });
  assert.deepEqual(after,continuity);assert.equal(await editor.innerText(),'High tide at 09:22');
  assert.equal(await disk(other),'April · spring tides');assert.deepEqual((await state()).lastLayout,persisted);
  await editor.press('Control+s');await waitDisk(other,'High tide at 09:22');await waitSaved(page);
  await drag(305);assert.ok(await tasks().isHidden());await click('Hide workspace rail');
  await btn('Show workspace rail').press('Shift+F10');await menuItem('Save as new preset').waitFor();
  await menuItem('Save as new preset').click();await dlg().getByLabel('Name',{exact:true}).fill('Hidden');
  await dialogButton('Save');await dlg().waitFor({state:'hidden'});await settle();
  const hidden=(await state()).presets.find(p=>p.name==='Hidden').layout;
  assert.ok(hidden.railClosed);assert.equal(hidden.railWidth,305);assert.deepEqual(hidden.expanded,persisted.expanded);
  await click('Show workspace rail');await settle();assert.ok(await tasks().isHidden());
  await preset('Reading');const saved=(await state()).presets.find(p=>p.name==='Reading').layout;
  assert.equal(saved.railWidth,305);assert.equal(saved.railClosed,false);
  assert.deepEqual(saved.split,persisted.split);assert.deepEqual(saved.expanded,persisted.expanded);
  assert.ok(Object.keys(saved).every(k=>['active','workspace','folder','panes','split','railWidth','railClosed','expanded','explorer'].includes(k)));
  await restore('Hidden');await btn('Show workspace rail').waitFor();await click('Show workspace rail');await ordinaryMode();
  await setFull('Tasks');await restore('Reading');await ordinaryMode();await selected(other);
  assert.equal((await dimensions()).rail[2],305);
  await setFull('Tasks');await click('Home');await settle();await click('Last File');await ordinaryMode();await selected(other);
  await setFull('Files');await stop();await launch();await click('Last File');await ordinaryMode();await selected(other);
  log('Split, selected tabs, editor, keyboard, accessibility, serialization, Preset, Home, Last File and restart',{continuity,after,layoutFields:Object.keys(saved)});
  await restore('Field notes');await waitRow(file);
  await drag(300);const b=await divider().boundingBox(),y=b.height/2;
  await page.mouse.move(b.x+2,y);await page.mouse.down();
  const widths=[];
  for(const x of [141,140,159,160]){
    await page.mouse.move(x+2,y);await delay(60);
    widths.push(await loc('.desk-rail').evaluate(n=>n.offsetWidth));
  }
  await page.mouse.up();assert.deepEqual(widths,[170,0,0,170]);
  await key('Home');await btn('Show workspace rail').waitFor();await key('ArrowRight');assert.equal((await dimensions()).rail[2],170);
  await key('End');log('Resize hysteresis',{positions:[141,140,159,160],widths});
}
async function browsing(){
  for(let i=1;i<=27;i++){
    await lib.create(folder,'Reading '+i,'note','Field record '+i);
    await call('task','save',{title:'Check station '+i,owner:project,location:file,description:'Confirm the calibration recorded before the river crossing.'});
  }
  await call('task','save',{title:'Request the next expedition permit',owner:project,start:'2099-08-16'});
  await call('task','save',{title:'Confirm the tide window for the northern survey station and record the revised departure time',importance:'Must do',owner:project,location:file,due:'2099-09-10',steps:[{text:'Contact the harbour office',done:false}]});
  await event();await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await waitRow(folder+'/Reading 27.md');
  const summary=loc('details[data-task-group=Future] summary');
  await summary.click();
  const positions=()=>page.evaluate(()=>[...document.querySelectorAll('.tree-rows,.task-list')].map(n=>n.scrollTop));
  await page.evaluate(()=>{for(const n of document.querySelectorAll('.tree-rows,.task-list'))n.scrollTop=n.scrollHeight;});
  const base=await positions();assert.ok(base.every(v=>v>0));
  const clamped=[];
  for(const [i,panel] of ['Files','Tasks'].entries()){
    await setFull(panel);const pos=(await positions())[i];assert.ok(pos<base[i]);clamped.push(pos);
    await event();await setFull(panel);const restored=await positions();
    assert.ok(restored.every((n,i)=>Math.abs(n-base[i])<=1),JSON.stringify({restored,base}));
    assert.ok(await summary.evaluate(n=>n.parentElement.open));await selected(file);
  }
  await setFull('Tasks');await loc('.task-list').evaluate(n=>n.scrollTop=119);
  await setFull('Tasks');assert.equal((await positions())[1],119);
  await setFull('Files');await loc('.tree-rows').evaluate(n=>n.scrollTop=199);await setFull('Files');
  assert.equal((await positions())[0],199);
  await setFull('Files');
  for(const [name,index,value] of [['Tasks',1,119],['Files',0,199]]){
    await destination(name).click();await settle();assert.equal((await positions())[index],value);
  }
  await setFull('Files');assert.deepEqual(await positions(),[199,119]);
  const first=async()=>loc('.tree-rows').evaluate(n=>{
    const top=n.getBoundingClientRect().top;
    const items=[...n.querySelectorAll('.tree-line')],at=items.findIndex(i=>i.getBoundingClientRect().bottom>top);
    return {path:items[at].dataset.treePath,next:items[at+1].dataset.treePath,offset:items[at].getBoundingClientRect().top-top};
  });
  const prior=await first();await setFull('Tasks');
  await fs.rename(path.join(root,prior.path),path.join(temp,'retired.md'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await waitRow(prior.path,false);
  await setFull('Tasks');const next=await first();assert.equal(next.path,prior.next);assert.ok(Math.abs(next.offset-prior.offset)<1);
  log('Clamping, deliberate reposition and removed anchor',{base,clamped,prior,next});
  await setFull('Tasks');await drag(170);await loc('.task-list').evaluate(n=>n.scrollTop=0);await settle();
  assert.equal((await dimensions()).columns[1].bodyOverflow,0);
  await capture('metadata','Narrow task metadata · importance, steps and compact partition controls');
  await key('End');await setFull('Tasks');await query('No such file');
  await loc('.file-tree [role=status]').waitFor();
  await fs.rename(path.join(root,attached),path.join(temp,'detached'));
  await query('absent');await loc('.tree-rows .empty').filter({hasText:'unavailable'}).waitFor();
  assert.ok(await loc('.file-tree [role=status]').isHidden());
  await fs.rename(path.join(temp,'detached'),path.join(root,attached));
  await query('');await waitRow(file);
  log('Unavailable branch distinguished from empty results');
}
async function oath(){
  async function advance(minutes){
    await page.clock.setFixedTime(new Date(at(minutes)));
    await app.evaluate(({powerMonitor},now)=>{globalThis.reviewTime=now;powerMonitor.emit('resume');},at(minutes));
    await btn('The Oath · Fulfilled').waitFor();
  }
  await click('Last File');await selected(file);await owner('Fieldwork');
  await treeRow(attached).locator('[data-toggle]').click();await waitRow(shared);await entry(shared).click();await selected(shared);
  await plus().click();await newItem('Permitted');await waitRow(attached+'/Permitted.md');
  await assert.rejects(call('create',long,'Denied','folder',undefined,undefined,{workspace:long}),/Oath/i);
  await assert.rejects(call('create',attached,'Wrong doorway','note',undefined,undefined,{workspace:resource}),/Oath/i);
  await capture('oath','Active Oath · attached Survey through the permitted Project');
  await setFull('Tasks');await advance(1);await click('Continue current Plan');
  await page.waitForFunction(async()=>!!(await window.itacan.work((await window.itacan.home()).library.session)).scheduledPlans[0]?.deferredOathId);
  assert.ok(await files().isHidden());
  await assert.rejects(call('importFiles',long,[],long),/Oath/i);
  await setFull('Tasks');await selected(shared);
  await plus().click();await newItem('Continued');await waitRow(attached+'/Continued.md');
  await setFull('Files');await plus().click();await menuItem('New note').click();await createInput().fill('Withdrawn');
  await advance(2);await click('Update Plan');
  await loc('.desk-rail').waitFor({state:'detached'});await settle();
  assert.equal(await loc('.rail-create,.tree-line,.rail-panels,.action-menu').count(),0);
  assert.ok((await state()).oath.owners.includes(long));
  await noFile(attached+'/Withdrawn.md');
  await assert.rejects(call('create',attached,'Withdrawn','note',undefined,undefined,{workspace:project,file:shared}),/Oath/i);
  await assert.rejects(call('readNote',shared),/Oath/i);
  await click('The Oath · Fulfilled');await dialogButton('End Oath');await dialogButton('Done');await settle();
  await restore('Field notes');await waitRow(file);await ordinaryMode();await owner('Fieldwork');
  await plus().click();await newItem('Released');await waitRow(folder+'/Released.md');
  log('Active and continuing Oath, attached creation, handoff while Tasks hidden and creation open, release');
  await setFull('Files');
  await app.evaluate(({dialog},selected)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[selected]});},second);
  await click('Settings');await dialogButton('Files & Data');await dialogButton('Switch library');await settle();
  await btn('Orchard').waitFor();
  assert.notEqual((await page.evaluate(()=>window.itacan.home())).library.session,session);
  await assert.rejects(call('create',folder,'Stale','note',undefined,undefined,{workspace:project,file}),/library changed/i);
  await noFile(folder+'/Stale.md');
  await click('Orchard');await loc('.folder-browser').waitFor();
  await loc('.file-row').first().dblclick();await owner('Orchard');await ordinaryMode();
  log('Library replacement and stale-session denial');
}
async function sidebar(){
  await routes();
  await switching();
  await filtering();
  await creation();
  await geometry();
  await continuity();
  await browsing();
}
try{
  if(out)await fs.mkdir(out,{recursive:true});
  await seed();await launch();
  if(scoped)await oath();
  else {await ordinary();if(!before)await sidebar();}
  assert.deepEqual(errors,[]);
  const appHash=hash(await fs.readFile(path.join(build,'public/app.js')));
  const cssHash=hash(await fs.readFile(path.join(build,'public/app.css')));
  if(out)await fs.writeFile(path.join(out,'results.json'),JSON.stringify({appHash,cssHash,trace,shots,errors},null,2)+'\n');
  console.log('PASS',trace.length,'records',shots.length,'captures',appHash);
}catch(e){
  if(page&&!page.isClosed()){
    console.error((await loc('body').innerText()).slice(0,770),errors);
    if(out)await page.screenshot({path:path.join(out,'error.png')}).catch(()=>{});
  }
  throw e;
}finally{
  if(app)await stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:4});
}
