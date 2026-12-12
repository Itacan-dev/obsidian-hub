import assert from 'node:assert/strict';
import {project,resource,note,attached,names} from '../standalone/fixture.mjs';

export async function hosts(h) {
  const {page,button,action,dialog,panel,row,id,title,summary,prop,label,stable,shot,expand,plan,state,result}=h;
  const proof=result.behavior;
  proof.hosts={};
  const source=i=>row(i).locator('.task-row-location');
  const draft=()=>dialog().locator('.task-preview .task-row');
  const cancel=async()=>{
    await action('Cancel').press('Enter');
    await page.locator('dialog[open]').waitFor({state:'hidden'});
    await stable();
  };
  const initial=(await state()).tasks;
  async function checkFace(key,face){
    const sample=await face.evaluate(n=>{
      const rect=selector=>n.querySelector(selector).getBoundingClientRect();
      const bounds=n.getBoundingClientRect();
      const box=rect('.task-row-title input[type=checkbox]'),target=rect('.task-row-title .check-target');
      const heading=rect('.task-row-title .type-body');
      return {width:bounds.width,checkbox:[box.width,box.height],target:[target.width,target.height],
        inset:target.left-bounds.left,titleOffset:heading.left-bounds.left,titleWidth:heading.width,
        importance:n.querySelector('.task-necessity')?.dataset.importance,
        route:n.querySelector('.task-row-location')?.title,
        steps:n.querySelector('.task-row-steps')?.open,description:n.querySelector('.task-description-toggle')?.ariaExpanded,
        extraWidth:n.scrollWidth-n.clientWidth};
    });
    assert.deepEqual(sample.checkbox,[16,16],key);
    assert.deepEqual(sample.target,[24,24],key);
    assert.ok(sample.extraWidth<=1 && sample.titleWidth>60,key);
    proof.hosts[key]=sample;
    return sample;
  }
  async function disclosed(i,area,description){
    assert.ok(await row(i,area).locator('.task-row-steps').evaluate(n=>n.open));
    if(description)assert.ok(await row(i,area).locator('.task-description').isVisible());
  }

  for(const [key,path,i] of [['home',null,0],['project',project,0],['resource',resource,6]]){
    if(path){
      await page.locator('.collection-card[data-path="'+path+'"]').click();
      await page.locator('.workspace-work').waitFor();
    }
    await row(i).waitFor();
    await summary(i).press('Enter');
    if(!path)await row(i).locator('.task-description-toggle').press('Enter');
    await disclosed(i,panel,!path);
    const order=()=>panel.locator('.task-row').evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
    const compact=await order();
    const prefix='host-'+key;
    await checkFace(prefix,row(i));await shot(prefix,panel);
    await expand(true);
    await disclosed(i,panel,!path);
    assert.deepEqual(await order(),compact);
    await checkFace(prefix+'-expanded',row(i));await shot(prefix+'-expanded',panel);
    await expand(false);
    await disclosed(i,panel,!path);
    assert.deepEqual(await order(),compact);
    if(path){
      await button('Home').click();
      await page.locator('.home').waitFor();await row(0).waitFor();
    }
  }

  proof.routes=[];
  for(const [i,path] of [[0,note],[7,attached]]){
    await source(i).focus();
    const full=await source(i).getAttribute('title');
    assert.match(full,/Forest survey/);
    if(i===7)assert.match(full,/Research/);
    assert.ok(full.includes(path.split('/').at(-1)));
    await source(i).press('Enter');
    await page.locator('.desk .document-tab button[data-path="'+path+'"]').waitFor();
    const owner=await page.locator('.desk-rail [data-folder]').first().getAttribute('data-folder');
    assert.equal(owner,project);
    proof.routes.push({path,full,owner});
    await button('Home').click();await page.locator('.home').waitFor();await row(0).waitFor();
  }

  await button('Add task').press('Enter');
  await label('Title').fill('Compare morning and afternoon readings');
  await draft().locator('summary').press('Enter');
  await label('Step text').fill('Record the morning temperature');
  await label('Step complete').press('Space');
  await prop('Set importance').press('Enter');await action('Should do').press('Space');
  assert.match(await draft().locator('summary').innerText(),/1 of 1 step/);
  await checkFace('add-draft',draft());await shot('add-draft',dialog());
  await cancel();assert.deepEqual((await state()).tasks,initial);

  await title(0).press('Enter');await label('Title').waitFor();
  await checkFace('edit',draft());
  await prop('Change importance').press('Enter');
  proof.choices={};
  for(const [value,key] of [['Must do','edit-must'],['Should do','edit-should']]){
    if(value==='Should do')await action(value).press('Space');
    await shot(key,dialog());
    const marks=await dialog().locator('.task-importance-mark').evaluateAll(nodes=>nodes.map(mark=>{
      const button=mark.closest('button');
      const fill=getComputedStyle(mark).backgroundColor,background=getComputedStyle(button).backgroundColor;
      const luminance=color=>{
        const values=color.match(/\d+(?:\.\d+)?/g).slice(0,3).map(v=>{
          const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
        });
        return .2126*values[0]+.7152*values[1]+.0722*values[2];
      };
      const shadow=getComputedStyle(mark).boxShadow;
      const adjacent=shadow.match(/rgba?\([^)]+\)/)?.[0] || background;
      const contrast=against=>{
        const a=luminance(fill),b=luminance(against);
        return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2);
      };
      return {value:mark.dataset.importance,selected:button.ariaPressed==='true',fill,background,shadow,
        adjacent,contrast:contrast(adjacent),contrastWithoutSurround:contrast(background)};
    }));
    assert.equal(marks.length,2);
    assert.ok(marks.every(m=>m.contrast>=3));
    const selected=marks.find(m=>m.selected);
    assert.equal(selected.value,value);
    assert.equal(selected.fill,await draft().locator('.task-necessity').evaluate(n=>getComputedStyle(n).backgroundColor));
    proof.choices[value]=marks;
  }
  const text=label('Step text').nth(1),check=label('Step complete').nth(1);
  assert.equal(await check.isChecked(),false);
  await text.click();await text.fill('Record the temperature\nCompare the previous week');
  assert.equal(await check.isChecked(),false);
  await check.press('Space');await label('Task complete').press('Space');
  assert.equal(await check.isChecked(),true);
  assert.equal(await label('Task complete').isChecked(),true);
  assert.deepEqual((await state()).tasks,initial);
  await cancel();assert.deepEqual((await state()).tasks,initial);
  proof.cancelledDrafts=['Add','Edit'];

  await plan();
  const area=page.locator('.plan-panel:visible');
  await row(0,area).waitFor();
  const active=(await state()).plan;
  assert.deepEqual(active.entries.map(entry=>entry.ref),[id(0),id(1),id(2)]);
  const compact=await checkFace('plan',row(0,area));
  assert.equal(compact.importance,'Must do');
  assert.equal(await row(0,area).locator('.task-row-steps,.task-row-date,.task-description-toggle').count(),0);
  await shot('plan',area);
  await expand(true,'Plan');
  await summary(0,area).press('Enter');
  await row(0,area).locator('.task-description-toggle').press('Enter');
  await disclosed(0,area,true);
  await row(0,area).locator('.task-row-date').waitFor();
  await checkFace('plan-expanded',row(0,area));
  await shot('plan-expanded',area);await shot('plan-task',row(0,area));
  await expand(false,'Plan');await expand(true,'Plan');
  await disclosed(0,area,true);await expand(false,'Plan');
  assert.equal(await row(0).locator('.task-row-steps').evaluate(n=>n.open),false);
  await button('Planner').click();await action('Add to Plan').waitFor();
  assert.equal(await dialog().locator('.task-row,input[type=checkbox]').count(),0);
  await action('Add to Plan').press('Enter');
  await action(names[3]).press('Space');
  assert.equal(await action(names[3]).getAttribute('aria-pressed'),'true');
  assert.ok(await action(names[0]).isDisabled());
  assert.equal(await dialog().locator('.task-row,input[type=checkbox]').count(),0);
  await action('Cancel').press('Enter');await action('Add to Plan').waitFor();
  await action('Close dialog').press('Enter');await stable();
  assert.deepEqual((await state()).plan.entries,active.entries);
  assert.deepEqual((await state()).tasks,initial);
  proof.plan={executingExpandedDisclosureRestored:true,compactOmissions:true,passivePickerCancelled:true};

  await button('The Oath').click();
  const pledge=dialog().locator('[data-entry="'+active.entries[0].id+'"]');
  await pledge.press('Space');
  assert.equal(await dialog().locator('.task-row,.plan-task-state input').count(),0);
  await action('Custom').press('Enter');await label('Custom minutes').fill('1');
  await action('Review your Oath').click();await action('Take the Oath').click();
  await row(0).locator('.task-relevance').waitFor();
  proof.oath=[];
  for(const fulfilled of [false,true]){
    const current=(await state()).oath;
    assert.equal(current.status,'active');
    assert.equal(!!current.fulfilledAt,fulfilled);
    assert.deepEqual(current.taskIds,[id(0)]);
    await title(0).press('Enter');await label('Title').waitFor();
    assert.equal(await action('Delete task').count(),0);await cancel();
    const denied=await page.evaluate(async ref=>{
      const session=(await window.itacan.home()).library.session;
      const errors=[];
      for(const [op,data] of [['delete',{id:ref}],['save',{title:'Out of scope',owner:'Resources/Knowledge'}]]){
        try{await window.itacan.task(session,op,data);}catch(e){errors.push(e.message);}
      }
      return errors;
    },id(0));
    assert.equal(denied.length,2);
    assert.ok(denied.every(message=>/Oath/.test(message)));
    assert.deepEqual((await state()).tasks,initial);
    proof.oath.push({fulfilled,status:current.status,denied});
    if(!fulfilled){
      const time=Date.parse(current.endsAt)+1000;
      await page.clock.setFixedTime(new Date(time));
      await h.run.app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},time);
      await button('The Oath · Fulfilled').waitFor();
    }
  }
}
