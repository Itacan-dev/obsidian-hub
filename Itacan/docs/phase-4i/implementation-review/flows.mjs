import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {evidence,paint} from './evidence.mjs';

export async function run(ctx){
  const {app,page,btn,db,dlg,close,size,openLibrary,populated,settle,theme,out}=ctx;
  const {record,menu,save,shot,ax,event}=await evidence(ctx,'flows');
  const item=name=>menu.getByRole('menuitem',{name,exact:true});
  const radio=name=>menu.getByRole('menuitemradio',{name,exact:true});
  const key=k=>page.keyboard.press(k);
  const esc=()=>key('Escape');
  const focused=node=>node.evaluate(e=>document.activeElement===e);
  const clear=async()=>{await page.locator('.action-menu').waitFor({state:'detached'});};
  async function contained(w,h){
    const b=await menu.boundingBox();
    assert.ok(b.x>=3.9 && b.y>=3.9 && b.x+b.width<=w-3.9 && b.y+b.height<=h-3.9,JSON.stringify(b));
    return b;
  }
  await size(1440,900);await openLibrary('Choose a folder',populated);
  const card=btn('Canopy survey'),presets=btn('Presets').first();
  await card.click({button:'right'});assert.equal(await menu.getAttribute('aria-label'),'Canopy survey actions');
  record.home=await menu.evaluate(paint);record.entry=await item('Open').evaluate(paint);
  assert.ok(Math.abs(record.entry.box[3]-36.30)<.1);await shot('home-context');record.homeAX=await ax();
  if(theme==='light'){
    await app.evaluate(({app})=>app.setAccessibilitySupportEnabled(true));await settle();
    record.uia=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(out,'../uia.ps1'),String(record.runtime.pid)],{encoding:'utf8',timeout:20000,windowsHide:true}));
    assert.equal(record.uia.length,6);assert.ok(record.uia.find(r=>r.name==='Open'&&r.focus));
  }
  await item('Rename').hover();await shot('command-hover',item('Rename'));await page.mouse.down();
  try{await shot('command-held',item('Rename'));await page.mouse.move(0,0);}finally{await page.mouse.up();}
  await key('Home');await shot('command-focus',item('Open'));await shot('command-rest',item('Add to plan'));
  await key('ArrowUp');assert.ok(await focused(item('Delete')));await key('ArrowDown');assert.ok(await focused(item('Open')));
  await key('End');await key('Home');await event('Home arrow wrap and endpoints');await esc();assert.ok(await focused(card));await clear();
  for(const direction of ['Tab','Shift+Tab']){
    await card.focus();await key(direction);const target=await page.evaluateHandle(()=>document.activeElement);
    await card.press('Shift+F10');await menu.waitFor();await key(direction);await clear();
    assert.ok(await target.evaluate(e=>e===document.activeElement),direction);await event('Native sequential '+direction);
  }
  await card.press('ContextMenu');await menu.waitFor();await presets.click();await menu.waitFor();
  assert.ok(await item('No presets').isDisabled());assert.ok(await focused(presets));await shot('empty-disabled');
  await key('Tab');await clear();assert.equal(await presets.getAttribute('aria-expanded'),'false');
  await presets.press('Enter');await esc();assert.ok(await focused(presets));
  await card.press('Shift+F10');await menu.waitFor();await page.mouse.click(1,1);await clear();assert.equal(await focused(card),false);
  await page.getByRole('button',{name:/^Inbox( \(|$)/}).first().click();const inboxSort=db('Sort by');
  await inboxSort.press('Enter');assert.equal(await menu.evaluate(e=>e.parentElement.tagName),'DIALOG');
  await shot('inbox-sort');await shot('inbox-dialog',dlg());assert.equal(await menu.getAttribute('aria-label'),'Inbox sort order');
  const initial=await menu.getByRole('menuitemradio',{checked:true}).textContent();
  await key('ArrowDown');assert.equal(await menu.getByRole('menuitemradio',{checked:true}).textContent(),initial);
  const activations=await menu.evaluateHandle(e=>{const counter={count:0};e.addEventListener('click',()=>counter.count++,{capture:true});return counter;});
  await key('Space');assert.equal(await activations.evaluate(c=>c.count),1);await activations.dispose();await clear();await page.waitForFunction(()=>!document.querySelector('.inbox').inert);
  assert.ok(await focused(inboxSort));await inboxSort.press('Enter');
  assert.equal(await radio('Oldest first').getAttribute('aria-checked'),'true');record.inboxAX=await ax();
  await key('Tab');await clear();assert.ok(await dlg().evaluate(e=>e.contains(document.activeElement)));await close();
  await page.getByRole('button',{name:/^Inbox( \(|$)/}).first().click();await db('Sort by').click();assert.equal(await radio('Oldest first').getAttribute('aria-checked'),'true');await esc();await close();
  await card.click();const sort=btn('Sort by').first();
  const file=page.locator('.files .file-row').filter({hasText:'Observations.md'});
  await sort.click();const sortBox=await sort.boundingBox(),below=await menu.boundingBox();
  assert.ok(Math.abs(below.y-sortBox.y-sortBox.height)<1);await page.mouse.move(0,0);await shot('files-sort-rest');
  const allocation=()=>menu.locator('svg').evaluateAll(es=>es.map(e=>[e.getBoundingClientRect().x,e.getBoundingClientRect().width]));
  if(theme==='light'){
    record.sortUIA=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(out,'sort-uia.ps1'),String(record.runtime.pid)],{encoding:'utf8',timeout:15000,windowsHide:true}));
    assert.ok(record.sortUIA.some(r=>r.name==='Name · Ascending' && r.enabled));await save();
  }
  const before=await allocation();await radio('Name · Descending').click();await clear();await sort.click();
  assert.equal(await radio('Name · Descending').getAttribute('aria-checked'),'true');assert.deepEqual(await allocation(),before);
  await esc();
  const work=JSON.parse(await fs.readFile(path.join(populated,'itacan-work.json'),'utf8'));
  const explorer=work.explorers['Projects/Canopy survey'];
  record.persisted={inbox:work.inboxSort,files:[explorer.sort,explorer.direction]};
  assert.deepEqual(record.persisted,{inbox:'Oldest',files:['name',-1]});
  await file.press('ContextMenu');await menu.waitFor();await shot('files-context');
  for(const enter of ['Enter','Space','ArrowRight']){
    await item('Open in…').focus();await key(enter);await item('New tab').waitFor();
    assert.ok(await focused(item('New tab')));await shot('file-placement');
    await key(enter==='Enter'?'ArrowLeft':'Escape');assert.ok(await focused(item('Open in…')));assert.equal(await page.locator('.action-menu').count(),1);
  }
  await esc();assert.ok(await focused(file));await clear();
  for(const [x,y] of [[0,0],[1439,899],[0,899],[1439,0]]){
    await file.evaluate((e,[x,y])=>e.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y,button:2})),[x,y]);
    await menu.waitFor();const bounds=await contained(1440,900);
    if(!x)assert.equal(bounds.x,4);if(!y)assert.equal(bounds.y,4);
    if(x&&y)await page.screenshot({path:path.join(out,'standalone-'+theme,'corner.png')});await event('Pointer '+x+','+y);await esc();
  }
  await file.press('Shift+F10');await menu.waitFor();const anchor=await file.boundingBox(),above=await menu.boundingBox();
  assert.ok(Math.abs(above.y+above.height-anchor.y)<1);await event('Keyboard context above anchor');
  const first=menu.getByRole('menuitem').first();const label=await first.textContent();
  await size(752,800);await page.locator('html').evaluate(e=>e.dataset.textSize='Extra large');
  try{
    await first.evaluate(e=>e.textContent='Open the selected reference document in the adjacent workspace '.repeat(5));
    await settle();await contained(752,800);record.stress={menu:await menu.evaluate(paint),row:await first.evaluate(paint)};
    assert.ok(Math.abs(record.stress.row.client[1]-143)<=1);assert.ok(await focused(first));
    await page.screenshot({path:path.join(out,'standalone-'+theme,'stress-corrected.png')});
    await first.evaluate(e=>e.textContent='X'.repeat(160));await settle();record.unbroken=await first.evaluate(paint);
    assert.equal(record.unbroken.client[0],record.unbroken.scroll[0]);await contained(752,800);
  } finally {if(await first.count())await first.evaluate((e,text)=>e.textContent=text,label);}
  await esc();await size(380,420);await file.press('ContextMenu');await menu.waitFor();
  const pageTop=await page.evaluate(()=>scrollY);await key('End');await settle();
  const bottom=await contained(380,420),last=await item('Copy path').boundingBox();
  assert.ok(await focused(item('Copy path')) && last.y+last.height<=bottom.y+bottom.height);
  assert.ok(await menu.evaluate(e=>e.scrollTop>0));assert.equal(await page.evaluate(()=>scrollY),pageTop);await shot('last-visible');
  await key('Home');assert.equal(await menu.evaluate(e=>e.scrollTop),0);await esc();
  await size(1440,900);await page.locator('html').evaluate(e=>e.dataset.textSize='Standard');
  await file.press('Shift+F10');await menu.waitFor();
  const scrolled=await file.evaluate(e=>{for(let p=e.parentElement;p;p=p.parentElement){if(p.scrollHeight>p.clientHeight+30 && /auto|scroll/.test(getComputedStyle(p).overflowY)){p.scrollTop=p.scrollTop>0?0:100;return true;}}});
  assert.ok(scrolled);await clear();await event('Owning panel scrolled');
  await file.evaluate(e=>e.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true})));await menu.waitFor();
  assert.ok((await menu.boundingBox()).x>4);await esc();
  const original=await file.elementHandle();await file.press('Shift+F10');await menu.waitFor();
  await original.evaluate(e=>{e.fixtureClone=e.cloneNode(true);e.replaceWith(e.fixtureClone);});
  try {await clear();assert.ok(await focused(file));await event('Remounted file focus');}
  finally{await original.evaluate(e=>{e.fixtureClone.replaceWith(e);delete e.fixtureClone;});}
  await file.press('Shift+F10');await menu.waitFor();
  await original.evaluate(e=>{e.fixturePlace=document.createComment('file');e.before(e.fixturePlace);e.remove();});
  try{await clear();assert.ok(await focused(sort));await event('Removed file uses Files fallback');}
  finally{await original.evaluate(e=>{e.fixturePlace.replaceWith(e);delete e.fixturePlace;});}
  await sort.click();await sort.evaluate(e=>e.disabled=true);
  try{await clear();assert.ok(await focused(btn('New folder').first()));await event('Disabled sort fallback');}
  finally{await sort.evaluate(e=>e.disabled=false);}
  await file.press('Enter');await page.locator('.reading-title').waitFor();
  const tab=page.locator('.document-tab button[data-path]').first();await tab.press('ContextMenu');await item('Close tab').waitFor();await esc();assert.ok(await focused(tab));
  const title='Canopy survey field notes and annotated reference observations for all twelve sampling stations';
  await presets.click();await item('Save as new preset').click();await dlg().locator('input').fill(title);await db('Save').click();await dlg().waitFor({state:'hidden'});
  await presets.press('Enter');const primary=item('Restore '+title),manage=item('Manage '+title);
  await shot('preset-root');record.presetAX=await ax();
  for(const how of ['pointer','Enter','Space','ArrowRight','ContextMenu','Shift+F10','right-click']){
    const secondary=['pointer','Enter','Space'].includes(how),opener=secondary?manage:primary;
    if(how==='pointer') await opener.click();else if(how==='right-click')await opener.click({button:'right'});else await opener.press(how);
    await item('Rename').waitFor();assert.ok(await focused(item('Rename')));assert.equal(await presets.getAttribute('aria-expanded'),'true');
    assert.ok(await item('Move up').isDisabled());await key('End');await key('ArrowUp');assert.ok(await focused(item('Update preset')));
    if(how==='Enter'){record.managementAX=await ax();await shot('preset-management');}
    await key(how==='Enter'?'ArrowLeft':'Escape');assert.ok(await focused(opener));await event(how+' returns to '+(secondary?'Manage':'Restore'));
    if(how==='Enter')await shot('preset-return');
  }
  await esc();await clear();assert.ok(await focused(presets));
  await size(380,650);await page.locator('html').evaluate(e=>e.dataset.textSize='Extra large');await presets.press('Enter');
  await manage.focus();await shot('long-preset');record.long={menu:await contained(380,650),primary:await primary.evaluate(paint),manage:await manage.evaluate(paint)};
  assert.ok(Math.abs(record.long.primary.box[2]-310.61)<1 && Math.abs(record.long.manage.box[2]-39.39)<1);
  await manage.press('Enter');await item('Rename').press('Enter');await dlg().locator('input').waitFor();assert.ok(await focused(dlg().locator('input')));await clear();await close();
  const c=await page.context().newCDPSession(page);
  async function listeners(){
    const counts={};
    for (const expression of ['document','window']){
      const {result}=await c.send('Runtime.evaluate',{expression});
      const {listeners}=await c.send('DOMDebugger.getEventListeners',{objectId:result.objectId});
      counts[expression]=listeners.filter(l=>['scroll','resize','keydown'].includes(l.type)).map(l=>l.type).sort();
    }
    return counts;
  }
  await settle();const originalListeners=await listeners();
  await presets.press('Enter');record.activeListeners=await listeners();await esc();await clear();
  for(let i=0;i<8;i++){await presets.press('Enter');await manage.press('Enter');await esc();await esc();await clear();}
  await settle();record.restoredListeners=await listeners();assert.deepEqual(record.restoredListeners,originalListeners);
  assert.ok(record.activeListeners.document.length>originalListeners.document.length);await c.detach();
  await event('Repeated replacement and cleanup');await save();
}
