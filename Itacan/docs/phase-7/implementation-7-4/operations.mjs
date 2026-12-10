import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

export async function operations({page,app,fixture,now,btn,db,dialog,label,list,row,detail,stored,disk,library,project,local,attached,workspace,filter,selection,results,photo,pdf,csv,txt,md,missing,edited}){
  const checks=results.checks;
  const close=()=>db('Close').press('Enter');
  const settled=()=>dialog().locator('.inbox:not([inert]),.capture-form:not([inert])').waitFor();
  const exists=async name=>(await stored()).inbox.some(i=>i.name===name || i.text?.split('\n')[0]===name);
  const search=()=>label('Search Inbox');
  async function send(text){
    await label('Capture text').fill(text);await db('Send to Inbox').press('Enter');await settled();
  }
  async function transfer(type,names){
    await dialog().locator('.capture-form').evaluate((body,{type,names})=>{
      const data=new DataTransfer();
      for(const name of names)data.items.add(new File(['Independent bytes for '+name],name,{type:'text/plain'}));
      const event=type==='drop'?new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:data}):
        new ClipboardEvent(type,{bubbles:true,cancelable:true,clipboardData:data});
      body.dispatchEvent(event);
    },{type,names});
    await db('Remove '+names[0]).waitFor();await settled();
  }
  console.log('Stored attachments, formats and deletion');
  await btn('Inbox').click();
  for(const name of [photo,pdf,md,txt]){
    await row(name).click();await db('Open').press('Enter');await dialog().getByRole('heading',{name,exact:true}).waitFor();
    if(name===pdf){await dialog().locator('.pdf-text-layer span').first().waitFor();assert.ok(await label('PDF page').isVisible());}
    if(name===photo)await page.waitForFunction(()=>document.querySelector('.capture-reader .media-image')?.naturalWidth>0);
    if(name===md){await dialog().locator('.prose strong').waitFor();assert.equal(await dialog().getByRole('link').count(),0);}
    if(name===txt)assert.equal(await dialog().locator('pre').textContent(),'Daily gauge summary');
    await close();
    assert.ok(await db('Open').evaluate(n=>n===document.activeElement));
  }
  await row(csv).click();await detail().getByText(/CSV file ·/).waitFor();assert.equal(await db('Open').count(),0);assert.ok(await db('Add file to…').isEnabled());
  const info=(await stored()).inbox.find(i=>i.name===txt);
  const statuses=await page.evaluate(async({id})=>{
    const {library}=await window.itacan.home();
    const status=async(collection,record,session)=>(await fetch('itacan://app/capture/'+collection+'/'+record+'?library='+session,{method:'HEAD'})).status;
    return Promise.all([status('inbox',id,library.session),status('inbox',id,'other'),status('staged',id,library.session),status('inbox','unknown',library.session)]);
  },info);
  assert.deepEqual(statuses,[200,404,404,404]);
  await row(missing).click();await detail().getByText(/Stored copy unavailable/).waitFor();assert.equal(await db('Open').count(),0);
  assert.ok(await db('Add file to…').isDisabled());
  await row(photo).click({modifiers:['Control']});await db('Add 1 file to…').waitFor();
  await row(missing).click();await db('Recheck '+missing).waitFor();
  const missingRecord=(await stored()).inbox.find(i=>i.name===missing);
  const recovered=path.join(library,'Inbox attachments',missingRecord.id+'-'+missing);
  await fs.copyFile('assets/project.jpg',recovered);await db('Recheck '+missing).press('Enter');await db('Open').waitFor();
  await fs.unlink(recovered);await row(missing).click();await db('Recheck '+missing).waitFor();
  await db('Delete').click();await db('Cancel').press('Enter');assert.ok(await exists(missing));await db('Delete').click();await db('Remove').press('Enter');await settled();assert.equal(await exists(missing),false);
  await close();checks.attachments={opened:[photo,pdf,md,txt],unsupportedFiling:csv,relocatedOriginals:true,legacySize:true,statuses,missingRecheck:true,eligibleFileSubset:1,missingDeletedAfterConfirmation:true};

  console.log('Quick capture, generated naming and staged bytes');
  await btn('Quick Add').click();
  await dialog().locator('.capture-form').evaluate(body=>{
    const data=new DataTransfer();data.setData('text/plain','A dropped field observation');
    body.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:data}));
  });
  assert.equal(await label('Capture text').inputValue(),'A dropped field observation');await db('Clear').click();await settled();
  await transfer('paste',['Clip.txt']);await transfer('drop',['Drop A.txt','Drop B.txt']);
  await db('Remove Drop B.txt').press('Enter');await settled();await db('Send to Inbox').press('Enter');await settled();
  assert.ok(await exists('Clip.txt') && await exists('Drop A.txt'));assert.equal(await exists('Drop B.txt'),false);
  const generated=['First minute note','Second minute note'];
  for(const text of generated){
    await label('Capture text').fill(text);await db('Create note…').click();assert.equal(await label('Name').count(),0);
    await workspace();await db('Create note').click();await settled();
  }
  const names=(await fs.readdir(path.join(library,project))).filter(n=>n.startsWith('Quick Add'));
  assert.equal(names.length,2);const base=names.find(n=>!n.endsWith(' 2.md')),suffix=base.slice(0,-3)+' 2.md';
  assert.deepEqual([await disk(project+'/'+base),await disk(project+'/'+suffix)],generated);
  for(const t of ['Winter transect\nFirst of a pair','Survey brief\nSecond of a pair'])await send(t);
  await label('Capture text').fill('Return to this draft');await db('Close dialog').press('Enter');await btn('Quick Add').click();
  assert.equal(await label('Capture text').inputValue(),'Return to this draft');await db('Clear').click();await settled();await db('Close dialog').click();
  checks.quick={generated:[base,suffix],filePaste:1,fileDrop:2,stagedDiscard:true,draftReopened:true};

  console.log('Search subset, partial success and retry');
  await btn('Inbox').click();await row('Survey brief').click();
  await label('Captured text').fill('Survey brief\nEdited note with a shared PAIR marker.');
  await row('Winter transect').click({modifiers:['Control']});await search().fill('of a pair');
  await dialog().getByText('2 selected · 1 hidden').waitFor();await db('Create note…').click();await workspace();
  assert.equal(await label('Name').inputValue(),'Winter transect');
  await label('Name').fill('Survey brief');const original=await disk(project+'/Survey brief.md');
  await db('Create note').click();await dialog().getByText(/already has that name/).waitFor();
  assert.equal(await disk(project+'/Survey brief.md'),original);assert.ok(await exists('Winter transect') && await exists('Survey brief'));
  await db('Cancel').press('Enter');await settled();await search().fill('');await row('Survey brief').click();
  assert.match(await label('Captured text').inputValue(),/shared PAIR/);
  // The pending second edit stays outside the one visible capture's filing operation.
  await row('Winter transect').click({modifiers:['Control']});await search().fill('of a pair');
  await db('Create note…').click();await workspace();await db('Create note').click();await settled();
  assert.ok(!await exists('Winter transect') && await exists('Survey brief'));await dialog().getByText('1 selected · 1 hidden').waitFor();
  await search().fill('');await row('Survey brief').click();assert.match(await label('Captured text').inputValue(),/shared PAIR/);
  await row('Gauge readings').click();await row('Trace the winter channel').click({modifiers:['Control']});
  const collision=project+'/Trace the winter channel.md';await fs.writeFile(path.join(library,collision),'Keep this original');
  await db('Create 2 notes…').click();await workspace();await db('Create notes').click();
  await dialog().getByText(/1 of 2 notes filed.*already has that name/).waitFor();assert.equal(await disk(project+'/Gauge readings.md'),edited);
  assert.equal(await disk(collision),'Keep this original');assert.ok(!await exists('Gauge readings') && await exists('Trace the winter channel'));
  await db('Research / Field records').press('Enter');await db('Create notes').click();await settled();
  assert.ok(!await exists('Trace the winter channel'));assert.match(await disk(attached+'/Trace the winter channel.md'),/deeper pools/);
  await assert.rejects(fs.stat(path.join(library,attached,'Gauge readings.md')),{code:'ENOENT'});
  await row('Prepare the survey pack').click();await db('Sort by').press('Enter');await page.getByRole('menuitemradio',{name:'Oldest first'}).press('Enter');
  await settled();await close();await btn('Inbox').click();await db('Sort by').click();assert.equal(await page.getByRole('menuitemradio',{name:'Oldest first'}).getAttribute('aria-checked'),'true');await page.keyboard.press('Escape');
  await row(csv).click();await row('Clip.txt').click({modifiers:['Control']});await db('Add 2 files to…').press('Enter');await workspace();
  await fs.writeFile(path.join(library,project,'Clip.txt'),'Original measurements');
  await db('Add files').click();await dialog().getByText(/1 of 2 attachments filed.*already has that name/).waitFor();
  assert.equal(await disk(project+'/'+csv),'station,depth\n1,0.82');assert.equal(await disk(project+'/Clip.txt'),'Original measurements');
  assert.ok(!await exists(csv) && await exists('Clip.txt'));
  await db('Research / Field records').click();await db('Add files').click();await settled();
  assert.equal(await disk(attached+'/Clip.txt'),'Independent bytes for Clip.txt');
  await assert.rejects(fs.stat(path.join(library,attached,csv)),{code:'ENOENT'});
  assert.ok(!await exists(csv) && await exists('Drop A.txt'));
  await row('Drop A.txt').click();await row('Drop A.txt').press('Shift+F10');await page.getByRole('menuitem',{name:'Delete',exact:true}).press('Enter');
  await db('Remove').press('Enter');await settled();assert.ok(!await exists('Drop A.txt'));
  await row('Prepare the survey pack').click();await label('Captured text').fill('  ');
  assert.ok(await db('Create task…').isDisabled());await row('Station 01 observation').click({modifiers:['Control']});
  assert.ok(await db('Create task…').isEnabled());assert.equal(await db('Create 2 tasks…').count(),0);
  await search().fill('unmatched');await close();
  await dialog().getByText('Capture text is required.').waitFor();assert.equal(await label('Captured text').inputValue(),'  ');
  assert.ok(await exists('Prepare the survey pack'));await label('Captured text').fill('Prepare the survey pack\nRechecked after validation.');
  await close();
  checks.filing={hiddenStayedSelected:true,editedHiddenCaptureSurvived:true,explicitCollisionPreserved:true,partialCommitted:project+'/Gauge readings.md',retry:attached+'/Trace the winter channel.md',duplicateOnRetry:false,sortPersisted:true,partialFileRetry:true,invalidEditRecovered:true};
  await btn('Inbox').click();await row('Station 01 observation').click();await row('Station 02 observation').click({modifiers:['Control']});
  await db('Create 2 tasks…').click();await workspace();await db('Research / Field records').click();await db('Create 2 tasks').click();await settled();await close();
  const filedTasks=(await stored()).tasks.filter(t=>/^Station 0[12] observation$/.test(t.title));
  assert.equal(filedTasks.length,2);assert.ok(filedTasks.every(t=>t.owner===project && t.location===attached));
  assert.ok(!await exists('Station 01 observation') && !await exists('Station 02 observation'));
  checks.filing.bulkTasks={count:2,owner:project,physicalLocation:attached};

  console.log('Dirty open note and conflict');
  await btn('River transects').click();await page.locator('.file-row[data-path="'+project+'/Survey brief.md"]').dblclick();
  await btn('Edit').click();const source=page.getByRole('textbox',{name:'Markdown source'});
  const buffer='# Survey brief\n\nUnsaved gauge notes.';await source.fill(buffer);
  await btn('Inbox').click();await row('Survey brief').click();await db('Add to note…').click();await workspace();await db('Survey brief.md').click();
  await label('Position').selectOption({label:'End of note'});
  const file=path.join(library,project,'Survey brief.md');
  await fs.writeFile(file,'External change');await db('Add to note').click();await dialog().getByText(/changed on disk/).waitFor();
  assert.ok(await exists('Survey brief'));assert.equal(await fs.readFile(file,'utf8'),'External change');
  // Restore the exact prior file bytes. Re-select verifies the same buffer and revision again.
  await fs.writeFile(file,original);await db('Survey brief.md').click();await db('Add to note').click();await settled();await close();
  const appended=buffer+'\n\nSurvey brief\nEdited note with a shared PAIR marker.';
  assert.equal(await source.locator('.cm-line').evaluateAll(lines=>lines.map(l=>l.textContent).join('\n')),appended);
  assert.equal(await fs.readFile(file,'utf8'),appended);assert.ok(!await exists('Survey brief'));
  await btn('Home').click();checks.append={externalConflictPreserved:true,dirtyBufferCommitted:true,observedDiskAndEditor:true};

  console.log('Active and fulfilled continuing Oath');
  const pre=(await stored()).tasks;
  await btn('The Oath').click();await dialog().locator('[data-entry="'+fixture.entryId+'"]').press('Space');
  await db('Custom').click();await label('Custom minutes').fill('1');await db('Review your Oath').click();await db('Take the Oath').click();
  await page.locator('dialog[open]').waitFor({state:'hidden'});
  checks.oath=[];
  for(const fulfilled of [false,true]){
    if(fulfilled){await page.clock.setFixedTime(new Date(now+61000));await app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},now+61000);await btn('The Oath · Fulfilled').waitFor();}
    await btn('Inbox').click();await row(photo).click();await detail().getByText(/Open restricted by Oath/).waitFor();
    assert.equal(await db('Open').count(),0);assert.equal(await detail().locator('img').count(),0);
    const record=(await stored()).inbox.find(i=>i.name===photo);
    const denied=await page.evaluate(async id=>{
      const session=(await window.itacan.home()).library.session;
      const response=await fetch('itacan://app/capture/inbox/'+id+'?library='+session);
      let message;try{await window.itacan.entries(session,'Resources/Research');}catch(error){message=error.message;}return [response.status,message];
    },record.id);assert.equal(denied[0],403);assert.match(denied[1],/Oath/);
    await db('Add file to…').press('Enter');await dialog().locator('.destination-workspace').press('ArrowDown');
    assert.deepEqual(await page.getByRole('menuitemradio').allTextContents(),['River transects · Project']);await page.keyboard.press('Escape');
    await db('Research / Field records').click();assert.ok(await db('Add file').isEnabled());
    if(fulfilled)await db('Add file').press('Enter');else await db('Cancel').press('Enter');
    await settled();await close();const state=await stored();assert.equal(state.oath.status,'active');assert.equal(!!state.oath.fulfilledAt,fulfilled);
    assert.deepEqual(state.tasks,pre);checks.oath.push({fulfilled,storedOpenStatus:denied[0],parentDenied:true,permittedAttachedFolder:attached,committed:fulfilled});
  }
  await fs.access(path.join(library,attached,photo));assert.ok(!await exists(photo));
}
