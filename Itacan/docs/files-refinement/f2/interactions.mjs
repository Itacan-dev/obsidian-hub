import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {now} from '../../phase-7/implementation-7-5/fixture.mjs';
import {project,resource,attached,second,deep,longFile,longRoute} from './fixture.mjs';

async function checkList(h){
  const {page,browser,workspace,visit,row,expand,menu,body,preview,metrics,settled,button}=h;
  await workspace(project);
  const roots=()=>browser.locator('[data-root]').evaluateAll(nodes=>nodes.map(n=>n.dataset.root));
  const original=await roots();
  await browser.locator('[data-root]').first().press('Alt+ArrowDown');
  await page.waitForFunction(path=>document.querySelectorAll('.folder-browser [data-root]')[1]?.dataset.root===path,original[0]);
  const reordered=await roots();
  await button('Create note or folder').click();assert.ok(await menu('New note').isDisabled());await page.keyboard.press('Escape');
  const target=await visit(project,deep);
  const entries=await page.evaluate(async path=>window.itacan.entries((await window.itacan.home()).library.session,path,true),target);
  const orders=[];
  for(const key of ['name','mtime','ctime'])for(let i=0;i<2;i++){
    const control=browser.locator('.file-columns [data-key='+key+']');
    await control.press('Enter');
    const ascending=!(await control.getAttribute('aria-description')).includes('descending');
    const filenames=await browser.locator('.file-row').evaluateAll(nodes=>nodes.map(n=>n.dataset.path));
    const values=filenames.map(path=>entries.find(entry=>entry.path===path)[key]);
    for(let n=1;n<values.length;n++){
      const diff=key==='name'?values[n-1].localeCompare(values[n],undefined,{numeric:true}):values[n-1]-values[n];
      assert.ok((ascending?1:-1)*diff<=0);
    }
    assert.equal(await control.locator('svg').getAttribute('data-intent'),ascending?'sortAscending':'sortDescending');
    orders.push(key+' '+(ascending?'ascending':'descending'));
  }
  assert.equal(new Set(orders).size,6);assert.deepEqual(await roots(),reordered);
  await expand(true);
  await body.getByText('Select a file to preview.',{exact:true}).waitFor();
  const allocation=(await metrics()).panes;
  const families={};
  for(const [name,intent,status] of [[longFile,'treeMarkdown','text'],['Canopy.jpg','treeImage','image'],
    ['Sampling protocol.pdf','treePdf','unsupported'],['Readings.csv','treeTable','unsupported']]){
    const item=row(target+'/'+name);await item.click();
    assert.equal(await item.locator('svg').getAttribute('data-intent'),intent);
    await preview.locator('[data-status='+status+']').waitFor();
    if(status==='image')await page.waitForFunction(()=>document.querySelector('.file-preview-content img')?.naturalWidth>0);
    if(status==='unsupported')assert.equal(await body.innerText(),'Preview unavailable for this file.');
    assert.equal(await preview.locator('h3').innerText(),name);
    assert.deepEqual((await metrics()).panes,allocation);families[name]={intent,status};
  }
  const late=row(target+'/'+longFile),early=row(target+'/Survey notes.md');
  for(const [item,time] of [[late,'14:51'],[early,'08:09']]){
    const date=item.locator('small').first();assert.equal(await date.innerText(),'11 Dec 2026, '+time);
    assert.ok((await item.getAttribute('aria-description')).includes(await date.getAttribute('title')));
    assert.equal(await item.locator('.file-name').getAttribute('title'),await item.getAttribute('data-path'));
  }
  await early.click();await early.press('F2');
  const name=page.getByLabel('Item name',{exact:true});assert.equal(await name.inputValue(),'Survey notes.md');await name.press('Escape');
  assert.ok(await early.evaluate(n=>n===document.activeElement));
  // Hold one real preview read in this disposable process, then change selection before it resolves.
  await h.run.app.evaluate((_,filename)=>{
    const fs=process.getBuiltinModule('node:fs/promises'),open=fs.open;
    fs.open=async function(file,...args){
      const handle=await open.call(this,file,...args);
      if(String(file).endsWith(filename)){fs.open=open;await new Promise(r=>globalThis.finishF2Preview=r);}
      return handle;
    };
  },longFile);
  await late.click();await preview.locator('[data-status=loading]').waitFor();
  for(let i=0;!(await h.run.app.evaluate(()=>!!globalThis.finishF2Preview));i++){
    assert.ok(i<100,'Preview read reached the hold');await new Promise(r=>setTimeout(r,15));
  }
  await early.click({modifiers:['Control']});await preview.locator('[data-status=multiple]').waitFor();
  await h.run.app.evaluate(()=>globalThis.finishF2Preview());await settled();
  assert.equal(await body.innerText(),'2 items selected. Select one file to preview.');
  assert.equal(await preview.locator('h3').innerText(),'Preview');assert.deepEqual((await metrics()).panes,allocation);
  const all=browser.locator('.file-row');await all.first().click();await all.last().click({modifiers:['Shift']});
  assert.equal(await body.innerText(),'5 items selected. Select one file to preview.');
  await all.last().press('Shift+F10');assert.ok(await menu('Copy paths').isEnabled());assert.equal(await menu('Rename').count(),0);
  await page.keyboard.press('Escape');await all.last().press('Escape');await preview.locator('[data-status=empty]').waitFor();
  assert.deepEqual((await metrics()).panes,allocation);await expand(false);
  const created=target+'/Field sample.md';
  await button('Create note or folder').click();await menu('New note').press('Enter');
  await name.waitFor();assert.equal(await name.inputValue(),'New note.md');
  await name.fill('Field sample');await name.press('Enter');await row(created).waitFor();
  await h.command(row(created),'Copy');await h.folder(project+'/Empty').click();
  await browser.locator('.file-list .empty').waitFor();await browser.locator('.file-list').press('Control+v');
  const copy=project+'/Empty/Field sample.md';await row(copy).waitFor();
  assert.equal(await fs.readFile(path.join(h.dir,copy),'utf8'),await fs.readFile(path.join(h.dir,created),'utf8'));
  await h.command(row(copy),'Cut');await h.folder(project+'/Reading room').click();
  await row(project+'/Reading room/Station').waitFor();await browser.locator('.file-list').press('Control+v');
  await row(project+'/Reading room/Field sample.md').waitFor();
  await assert.rejects(fs.stat(path.join(h.dir,copy)),{code:'ENOENT'});
  return {orders,originalRootOrder:original,reordered,families,minutePrecision:['11 Dec 2026, 14:51','11 Dec 2026, 08:09'],
    stablePreviewAllocation:allocation.map(p=>p[2]),heldReadReplacedByCount:2,rangeCount:5,rootCreationGuard:true,fullInlineRename:true,
    createdAndRenamed:created,copiedThenMoved:project+'/Reading room/Field sample.md'};
}

async function checkRoutesAndNeighbors(h){
  const {page,workspace,visit,width,row,browser,button,folder,command,run,settled}=h;
  await workspace(project);await width(620,1140);await visit(project,longRoute);
  const route=browser.locator('.folder-crumbs');
  const positions=()=>route.evaluate(n=>{
    const last=n.querySelector('[aria-current]').getBoundingClientRect(),box=n.getBoundingClientRect();
    return {scroll:n.scrollLeft,max:n.scrollWidth-n.clientWidth,currentEnd:last.right,routeEnd:box.right};
  });
  const revealed=await positions();assert.ok(revealed.scroll>0 && revealed.currentEnd<=revealed.routeEnd+1);
  const root=route.getByRole('button',{name:'Return to Forest survey'});
  await root.focus();assert.ok((await positions()).scroll<revealed.scroll);await root.press('Enter');
  await route.getByText('Contents',{exact:true}).waitFor();
  await width(1440);
  const doorways=[];
  for(const base of [attached,second]){
    await folder(base).click();const ref=base+'/Reference notes.md';await row(ref).waitFor();
    doorways.push({path:ref,route:await route.innerText(),origin:await browser.locator('[data-tree-path="'+base+'"] .tree-origin').innerText()});
    await root.press('Enter');await route.getByText('Contents',{exact:true}).waitFor();
  }
  assert.notEqual(doorways[0].origin,doorways[1].origin);
  await folder(attached).click();const ref=attached+'/Reference notes.md';await row(ref).press('Enter');
  await page.locator('.selected-pane .tabs [aria-pressed=true][data-path="'+ref+'"]').waitFor();
  await page.locator('.rail-heading [data-folder="'+project+'"]').waitFor();
  const rail=page.locator('.desk-rail [role=treeitem][data-tree-path="'+attached+'"]');
  if(await rail.getAttribute('aria-expanded')!=='true')await rail.press('ArrowRight');
  const file=page.locator('.desk-rail [data-tree-path="'+ref+'"]');
  await file.press('ArrowLeft');await file.focus();
  const desk=await file.evaluate(n=>({role:n.getAttribute('role'),height:n.offsetHeight,glyph:n.querySelector('.tree-entry svg').getBoundingClientRect().width,
    intent:n.querySelector('.tree-entry svg').dataset.intent,filesVariable:getComputedStyle(n).getPropertyValue('--files-date-width')}));
  assert.deepEqual(desk,{role:'treeitem',height:32,glyph:17,intent:'treeMarkdown',filesVariable:''});
  await button('Workspace').click();await row(ref).waitFor();
  assert.equal(await browser.locator('.file-row[aria-selected=true]').count(),0);
  await command(row(ref),'Move');
  const crumbs=run.dialog().locator('.destination-crumbs');
  if(!await crumbs.isVisible()){
    await run.action('Choose workspace').click();
    await page.getByRole('menu').getByText('Forest survey · Project',{exact:true}).click();
  }
  const picker=await crumbs.evaluate(n=>({border:getComputedStyle(n).borderTopWidth,padding:getComputedStyle(n.querySelector('button')).paddingInlineStart}));
  assert.deepEqual(picker,{border:'1px',padding:'8px'});await run.dialog().press('Escape');await settled();
  const search=page.getByRole('combobox',{name:'Search this project'});await search.fill('Survey notes');
  await page.locator('.search-results:not([inert]) [role=option]').first().waitFor();await search.press('ArrowDown');
  const searchShadow=await page.locator('.search-results [aria-selected=true]').evaluate(n=>getComputedStyle(n).boxShadow);
  assert.match(searchShadow,/2px 0px/);await search.press('Escape');
  await button('Inbox').click();const inbox=run.dialog().locator('.inbox-row').first();
  await inbox.click();const inboxShadow=await inbox.evaluate(n=>getComputedStyle(n).boxShadow);assert.match(inboxShadow,/2px 0px/);
  await run.dialog().press('Escape');
  return {revealed,doorways,desk,picker,searchShadow,inboxShadow};
}

async function checkScrolling(h){
  const {page,browser,workspace,visit,row,body,preview,expand,button,settled}=h;
  await workspace(project);const room=await visit(project,'Reading room'),station=room+'/Station',book=room+'/Notebook.md';
  const colliding=row(room+'/Station.md');
  assert.equal(await colliding.locator('.file-name').innerText(),'Station.md');
  assert.equal(await row(station).locator('.file-name').innerText(),'Station');
  assert.deepEqual(await row(station).locator('small').allTextContents(),['—','—']);
  assert.equal(await row(station).locator('svg').getAttribute('data-intent'),'folder');
  await expand(true);await row(room+'/Survey archive.bin').click();
  assert.equal(await row(room+'/Survey archive.bin').locator('svg').getAttribute('data-intent'),'treeFile');
  await preview.locator('[data-status=unsupported]').waitFor();await row(room+'/Survey archive.bin').press('Shift+F10');
  assert.ok(await h.menu('Open').isDisabled());await page.keyboard.press('Escape');await row(station).click();
  await preview.locator('[data-status=empty]').waitFor();
  for(const branch of [room,station]){
    const node=browser.locator('[data-tree-path="'+branch+'"]');
    if(await node.getAttribute('aria-expanded')!=='true')await node.press('ArrowRight');
  }
  await browser.locator('[data-tree-path="'+station+'/38"]').waitFor();
  await row(book).click();await body.locator('pre').waitFor();
  const positions=()=>browser.evaluate(n=>['.tree-rows','.file-list','.file-preview-content'].map(s=>n.querySelector(s).scrollTop));
  const tops=[];
  for(const [index,selector] of ['.tree-rows','.file-list','.file-preview-content'].entries()){
    const prev=await positions();
    await browser.locator(selector).evaluate((n,index)=>n.scrollTop=100+index*30,index);
    const current=await positions();assert.equal(current[index],100+index*30);
    prev.forEach((v,i)=>{if(i!==index)assert.equal(current[i],v);});tops.push(current);
  }
  await expand(false);assert.deepEqual((await positions()).slice(0,2),tops[2].slice(0,2));
  assert.ok(await button('Expand Files').evaluate(n=>n===document.activeElement));
  const interrupted=await page.evaluate(async()=>{
    const work=document.querySelector('.workspace-work'),tree=work.querySelector('.tree-rows'),list=work.querySelector('.file-list');
    work.querySelector('[aria-label="Expand Files"]').click();
    const animations=work.getAnimations({subtree:true});
    for(const animation of animations){animation.pause();animation.currentTime=85;}
    await new Promise(resolve=>requestAnimationFrame(resolve));
    work.querySelector('.files [aria-label="Collapse Files"]').click();
    for(const animation of work.getAnimations({subtree:true}))animation.play();
    return {animations:animations.length,closing:!!work.querySelector('[data-continuous-closing]'),
      sameTree:tree===work.querySelector('.tree-rows'),sameList:list===work.querySelector('.file-list')};
  });
  assert.ok(interrupted.animations && interrupted.closing && interrupted.sameTree && interrupted.sameList);await settled();await expand(true);
  assert.equal(await row(book).getAttribute('aria-selected'),'true');await body.locator('pre').waitFor();
  assert.deepEqual((await positions()).slice(0,2),tops[2].slice(0,2));
  return {fullCollisionName:'Station.md',otherFile:'treeFile',folderDates:'dashes',independentScroll:tops,interrupted,
    afterReopening:await positions(),restoredFocus:'Expand Files'};
}

export async function interactionReview(h){
  await h.width(1440);
  h.result.list=await checkList(h);
  h.result.routesAndNeighbors=await checkRoutesAndNeighbors(h);
  h.result.scrollAndMotion=await checkScrolling(h);
}

export async function scopeReview(h){
  const {page,run,workspace,visit,expand,preview,body,folder,row,command,button,settled}=h;
  const preference=async value=>{
    await button('Settings').click();await run.action('Files & Data').click();
    await run.dialog().getByLabel('Show preview in expanded Files').setChecked(value);
    await run.action('Close dialog').click();await settled();
  };
  await workspace(project);await expand(true);await command(h.browser.locator('.file-list'),'Hide file preview');
  await workspace(resource);await expand(true);assert.ok(await preview.isVisible());
  await preference(false);assert.ok(await preview.isHidden());await preference(true);assert.ok(await preview.isVisible());
  await workspace(project);await expand(true);assert.ok(await preview.isHidden());
  await command(h.browser.locator('.file-list'),'Show file preview');
  await workspace(resource);await visit(resource,deep);const privateNote=resource+'/'+deep+'/Survey notes.md';
  await expand(true);await row(privateNote).click();await body.locator('pre').waitFor();
  await button('The Oath').click();await run.dialog().locator('[data-entry="'+h.pledge+'"]').press('Space');
  await run.action('Custom').click();await run.dialog().getByLabel('Custom minutes').fill('1');
  await run.action('Review your Oath').click();await run.action('Take the Oath').click();await page.locator('.home').waitFor();
  assert.equal(await page.locator('.file-preview-content').count(),0);
  const stages=[];
  for(const stage of ['Active','Fulfilled and continuing']){
    if(stages.length){
      await page.clock.setFixedTime(new Date(now+61000));
      await run.app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},now+61000);
      await button('The Oath · Fulfilled').waitFor();
    }
    await workspace(project);await expand(true);
    for(const location of [attached,second]){
      await folder(location).click();const ref=location+'/Reference notes.md';await row(ref).click();
      await body.getByText('Reference in '+location,{exact:true}).waitFor();
    }
    const access=await page.evaluate(async({privateNote,attached,second})=>{
      const api=window.itacan,s=(await api.home()).library.session;
      return Promise.all([attached+'/Reference notes.md',second+'/Reference notes.md',privateNote].map(async p=>(await api.filePreview(s,p)).status));
    },{privateNote,attached,second});
    assert.deepEqual(access,['text','text','restricted']);assert.equal(await folder(resource).count(),0);
    for(const [location,alreadyInPlan] of [[second,false],[attached,true]]){
      await folder(location).click();await row(location+'/Reference notes.md').press('Shift+F10');
      assert.equal(await h.menu('Add selected files to plan').isDisabled(),alreadyInPlan);await page.keyboard.press('Escape');
    }
    stages.push({stage,access,duplicateDisabled:true,eligibleUnlistedNote:true});
  }
  h.result.preferences={perLibrary:true,sessionOverride:true};h.result.permissions=stages;h.result.privatePreviewDisposed=true;
}
