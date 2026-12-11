import assert from 'node:assert/strict';
import {names,project,resource,note,attached,attachment} from './fixture.mjs';

export async function pointer(h){
  const {page,run,result,title,checkbox,row,shot,stable,summary}=h;
  await run.app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.show();w.focus();});
  await page.bringToFront();await stable();
  await page.mouse.click(1,1);
  const trace=node=>node.evaluate(n=>{
    const r=n.getBoundingClientRect(),s=getComputedStyle(n);
    return {foreground:document.hasFocus(),hover:n.matches(':hover'),focus:n.matches(':focus-visible'),box:[r.x,r.y,r.width,r.height],background:s.backgroundColor,color:s.color,outline:s.outline};
  });
  const capture=async (key,node,hover)=>{
    if(hover)await node.hover();await stable();
    const before=await trace(node);
    await shot(key,row(0),{pointer:true,detailed:true});
    const after=await trace(node);result.behavior[key]={before,after};console.log(key,before.hover,after.hover,before.focus,after.focus);
  };
  await capture('pointer-check',checkbox(0),true);
  await capture('pointer-title',title(0),true);
  await page.mouse.move(1,1);await checkbox(0).press('Tab');await capture('key-title',title(0),false);
  await title(0).press('Shift+Tab');await capture('key-check',checkbox(0),false);
  await summary(0).press('Enter');await page.mouse.click(1,1);
  await capture('pointer-step',row(0).locator('.task-step-list input').nth(1),true);
}

export async function narrow(h){
  const {page,button,action,dialog,panel,prop,title,stable,shot,stored,label,change,viewport,result,row,summary,checkbox,group,state,id,list}=h;
  await change('settings','save',{textSize:'Extra large'});await viewport(620,710);
  const record=async (key,i)=>{
    await row(i).evaluate(n=>n.scrollIntoView({block:'start'}));await stable();
    result.behavior[key]=await row(i).evaluate(n=>{
      function extent(a){
        if(!a)return null;
        const s=getComputedStyle(a),r=a.getBoundingClientRect();
        return {x:r.x-n.getBoundingClientRect().x,width:r.width,height:r.height,overflowX:a.scrollWidth-a.clientWidth,overflowY:a.scrollHeight-a.clientHeight,wrap:s.overflowWrap,overflow:s.overflow};
      }
      const read=s=>extent(n.querySelector(s));
      return {rail:n.closest('.desk-rail')?.offsetWidth,panel:extent(n.closest('.panel')),list:extent(n.closest('.task-list')),row:extent(n),date:read('.task-row-date'),title:read('.task-row-title .type-body'),info:read('.task-description-toggle'),path:read('.task-row-location')};
    });
    await shot(key,panel,{detailed:true});if(!key.startsWith('minimum')&&!key.startsWith('half'))await shot(key+'-row',row(i),{detailed:true});
  };
  await record('long',3);await title(3).press('Enter');await label('Title').waitFor();
  await shot('long-edit',dialog(),{detailed:true});await action('Task location').focus();await shot('long-location',dialog());await action('Cancel').press('Enter');
  await record('dates-home',7);
  await title(7).press('Enter');await label('Title').waitFor();await shot('dates-edit',dialog(),{detailed:true});await action('Cancel').press('Enter');
  await row(0).locator('.task-row-location').press('Enter');await page.locator('.desk').waitFor();
  await row(0).waitFor();await shot('desk-narrow',page.locator('.desk-rail'),{detailed:true});
  await record('desk-first',0);await record('desk-long',3);await record('desk-dates',7);
  await group('Future').press('Enter');await record('desk-range',5);
  const rail=page.locator('.desk-rail'),divider=page.getByRole('separator',{name:'Workspace rail width'});
  await divider.press('ArrowLeft');await record('half-first',0);await divider.press('End');await stable();
  const d=await divider.boundingBox(),w=(await rail.boundingBox()).width;
  const x=d.x+d.width/2,y=d.y+d.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+165-w,y,{steps:10});await page.mouse.up();await stable();
  assert.equal((await rail.boundingBox()).width,170);
  await record('minimum-first',0);await record('minimum-long',3);await record('minimum-dates',7);await record('minimum-range',5);
  await viewport();await record('minimum-tall',0);
  await change('settings','save',{textSize:'Standard'});await row(0).waitFor();
  await record('minimum-standard',0);await record('minimum-standard-long',3);
  await divider.press('End');await divider.press('ArrowLeft');await record('half-standard',0);
}

export async function editors(h){
  const {page,button,action,dialog,panel,prop,title,stable,shot,stored,label,change,viewport,result}=h;
  const click=name=>action(name).press('Enter');
  const capture=(key,detailed=false)=>shot(key,dialog(),{detailed});
  const face=()=>dialog().locator('.task-preview .task-row');
  const edit=async i=>{await title(i).press('Enter');await label('Title').waitFor();await stable();};
  const original=await stored(0);
  await button('Add task').press('Enter');await label('Title').waitFor();await capture('add',true);
  await label('Title').fill(names[0]);
  await face().locator('summary').press('Enter');await label('Step text').fill('Prepare comparison');
  await prop('Set importance').press('Enter');await click('Must do');
  await capture('add-draft');await click('Cancel');
  await edit(0);await capture('edit-steps',true);
  await face().locator('summary').click();await capture('edit',true);
  for(const [name,key] of [['Change importance','importance'],['Change due date','dates'],['Edit description','description'],['Repeat task','repeat']]){
    await prop(name).press('Enter');await capture(key,true);
  }
  await click('Task location');await capture('location');await click('Cancel');await click('Cancel');
  assert.deepEqual(await stored(0),original);
  await edit(7);await capture('all-dates');
  await prop('Change recurrence').press('Enter');await capture('configured-repeat',true);
  await click('Cancel');await change('settings','save',{textSize:'Extra large'});await viewport(620,710);
  await edit(0);await capture('editor-constrained',true);
  const header=await dialog().locator('header').boundingBox(),footer=await dialog().locator('footer').boundingBox();
  await prop('Change due date').press('Enter');await label('Due date').evaluate(n=>n.scrollIntoView({block:'end',container:'nearest'}));
  await capture('date-constrained',true);
  assert.deepEqual(await dialog().locator('header').boundingBox(),header);
  assert.deepEqual(await dialog().locator('footer').boundingBox(),footer);
  result.behavior={cancelPreserved:true,stationaryHeaderFooter:true,header,footer,bodyScroll:await dialog().locator('.task-form').evaluate(n=>n.scrollTop)};
  await click('Cancel');
}

export async function plans(h){
  const {page,button,action,dialog,panel,shot,plan,stable,expand,row,summary,result,state}=h;
  await plan();
  const area=page.locator('.plan-panel:visible');
  await row(0,area).waitFor();
  await shot('in-plan',panel,{detailed:true});await shot('plan',area,{detailed:true});
  assert.equal(await row(0,area).locator('.task-row-steps,.task-row-date,.task-description-toggle').count(),0);
  await expand(true,'Plan');await summary(0,area).press('Enter');await shot('plan-expanded',area,{detailed:true});
  await expand(false,'Plan');
  await button('Planner').click();await action('Add to Plan').waitFor();
  assert.equal(await dialog().locator('.task-row-steps').count(),0);
  await shot('planner',dialog(),{detailed:true});
  await action('Add to Plan').press('Enter');await action(names[3]).press('Space');
  assert.ok(await action(names[0]).isDisabled());assert.equal(await dialog().locator('.plan-task-state input').count(),0);
  await shot('add-to-plan',dialog());await action('Add selected (1)').press('Enter');await action('Remove '+names[3]).waitFor();
  await action('Remove '+names[3]).press('Enter');await action('Remove '+names[3]).waitFor({state:'detached'});
  await action('Close dialog').press('Enter');await stable();
  const initial=(await state()).plan;assert.equal(initial.entries.length,3);
  await button('The Oath').click();
  await dialog().locator('[data-entry="'+initial.entries[0].id+'"]').press('Space');
  await action('Custom').click();await dialog().getByLabel('Custom minutes').fill('1');
  await shot('make-oath',dialog());await action('Review your Oath').click();
  await shot('review-oath',dialog());await action('Take the Oath').click();
  await row(0).locator('.task-relevance').waitFor();await shot('oath-tasks',panel,{detailed:true});
  await shot('oath-plan',area);
  await h.title(0).press('Enter');assert.equal(await action('Delete task').count(),0);await action('Cancel').press('Enter');
  const before=await state();
  const time=Date.parse(before.oath.endsAt)+1000;
  await page.clock.setFixedTime(new Date(time));
  await h.run.app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},time);
  await button('The Oath · Fulfilled').waitFor();
  await h.title(0).press('Enter');assert.equal(await action('Delete task').count(),0);await action('Cancel').press('Enter');
  const continued=await state();assert.ok(continued.oath.fulfilledAt);
  result.behavior={pickerSelectionAndRemoval:true,currentMemberDisabled:true,oathDeletionSuppressed:['active','continuing'],
    membership:await row(0).locator('.task-relevance').textContent(),fulfilledAt:continued.oath.fulfilledAt,continuingStatus:continued.oath.status};
}

export async function behavior(h){
  const {page,button,action,dialog,panel,prop,title,stable,shot,stored,label,change,viewport,result,row,summary,checkbox,group,state,id,list}=h;
  const b=result.behavior;
  async function stripe(scope){
    return scope.evaluate(n=>{
      const bar=n.querySelector('.task-necessity');
      if(!bar)return null;
      const s=getComputedStyle(bar),r=bar.getBoundingClientRect();
      return {value:bar.dataset.importance,fill:s.backgroundColor,width:r.width,height:r.height,visibility:s.visibility,opacity:s.opacity};
    });
  }
  const edit=async i=>{await title(i).press('Enter');await label('Title').waitFor();await stable();};
  const close=async(name='Save')=>{await action(name).press('Enter');await page.locator('dialog[open]').waitFor({state:'hidden'});await stable();};
  const waitTask=async(i,done)=>{
    const closed=panel.locator('[data-task-group="Completed"] .task-row[data-id="'+id(i)+'"]');
    await closed.waitFor({state:done?'attached':'detached'});await stable();
  };
  const enter=async i=>{await row(i).scrollIntoViewIfNeeded();await stable();};
  b.importance={};
  for(const [key,value,submit] of [['cancel','Should do',false],['save','Should do',true],['change','Must do',true]]){
    const before=(await stored(2)).importance;
    await edit(2);await prop(before?'Change importance':'Set importance').press('Enter');await action(value).press('Space');
    const draft=await stripe(dialog()),panelBefore=await stripe(row(2)),storedBefore=(await stored(2)).importance;
    assert.equal(draft.value,value);assert.equal(before,storedBefore);assert.equal(panelBefore?.value||'',storedBefore);
    if(!submit)await shot('draft',dialog());
    await close(submit?'Save':'Cancel');
    const after=(await stored(2)).importance,panelAfter=await stripe(row(2));
    assert.equal(after,submit?value:before);assert.equal(panelAfter?.value||'',after);
    b.importance[key]={draft,panelBefore,storedBefore,panelAfter,after};
  }
  await page.reload();await row(2).waitFor();await stable();await enter(2);
  b.importance.reloaded=await stripe(row(2));assert.equal(b.importance.reloaded.value,'Must do');
  await shot('saved',panel,{detailed:true});await checkbox(2).press('Space');await waitTask(2,true);
  b.completionFocus=await group('Completed').evaluate(n=>n===document.activeElement);
  await group('Completed').press('Enter');await enter(2);
  b.importance.completed=await stripe(row(2));assert.equal((await stored(2)).done,true);
  await shot('saved-done',row(2),{detailed:true});
  await checkbox(2).click();await waitTask(2,false);
  b.importance.reopened=await stripe(row(2));assert.equal((await stored(2)).done,false);
  await enter(0);await summary(0).press('Enter');
  const step=row(0).locator('.task-step-list input').nth(1);
  await step.hover();await shot('step-hover',row(0),{pointer:true,detailed:true});
  await step.press('Space');await summary(0).filter({hasText:'2 of 3'}).waitFor();
  b.steps={count:await summary(0).innerText(),saved:(await stored(0)).steps[1].done,focus:await step.evaluate(n=>document.activeElement===n),priority:await stripe(row(0))};
  await shot('step-focus',row(0),{detailed:true});
  await step.click();await summary(0).filter({hasText:'1 of 3'}).waitFor();
  assert.equal((await stored(0)).steps[1].done,false);
  await title(0).press('Shift+F10');await page.getByRole('menu').waitFor();
  b.menu=await page.getByRole('menuitem').allTextContents();await page.keyboard.press('Escape');
  b.menuFocus=await title(0).evaluate(n=>document.activeElement===n);
  await edit(0);const handles=dialog().getByLabel('Reorder step');
  await handles.last().press('Alt+ArrowUp');
  assert.equal(await label('Step text').nth(1).inputValue(),'Record findings');
  await label('Step text').nth(1).fill('Record results');
  await action('Add step').click();await label('Step text').last().fill('Discard me');
  await action('Remove step').last().press('Enter');
  await close();b.steps.reordered=(await stored(0)).steps.map(s=>s.text);
  assert.equal(b.steps.reordered.length,3);assert.equal(b.steps.reordered[1],'Record results');
  await edit(2);await prop('Change due date').press('Enter');await label('Due date').fill('');
  await action('Task location').press('Enter');await action('Fieldwork').click();await action('Canopy.md').click();await action('Select location').press('Enter');await close();
  const edited=await stored(2);assert.equal(edited.location,note);assert.equal(edited.due,'');
  b.modified={location:edited.location,cleared:edited.due};
  await edit(2);await prop('Add due date').press('Enter');await label('Due date').fill('2026-12-11');await close();
  b.modified.restored=(await stored(2)).due;assert.equal(b.modified.restored,'2026-12-11');
  await checkbox(7).press('Space');await waitTask(7,true);
  const nextId=(await stored(7)).successor,successor=(await state()).tasks.find(t=>t.id===nextId);assert.ok(successor);
  await checkbox(7).press('Space');await waitTask(7,false);await checkbox(7).press('Space');await waitTask(7,true);
  b.repeat={nextDue:successor.due,identical:(await stored(7)).successor===nextId,count:(await state()).tasks.filter(t=>t.title===names[7]).length};
  assert.ok(b.repeat.identical);assert.equal(b.repeat.count,2);
  await checkbox(7).press('Space');await waitTask(7,false);
  await row(1).locator('.task-row-location').press('Enter');await stable();
  b.folder=await page.locator('.folder-crumbs:visible').innerText();assert.match(b.folder,/Fieldwork/);
  await button('Home').click();await row(7).locator('.task-row-location').press('Enter');
  await page.locator('.desk').waitFor();
  const tab=page.locator('.document-tab button[data-path="'+attached+'"]');
  await tab.waitFor();b.attached={path:await tab.getAttribute('data-path'),owner:await page.locator('.desk-rail [data-folder]').first().getAttribute('data-folder')};
  assert.equal(b.attached.owner,project);await shot('attached',page.locator('.desk-rail'),{detailed:true});
}
