import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {localInstants} from '../../../contracts/plan-time.cjs';
import {samplePdf} from '../../../test/sample-pdf.mjs';
import {project,attachment,names} from '../standalone/fixture.mjs';

export async function plan(h){
  const {dir,page,button,action,dialog,panel,id,row,title,summary,prop,label,shot,stable,change,expand,state,stored,result}=h;
  const proof=result.behavior,area=page.locator('.plan-panel:visible');
  const current=row(0,area),parent=current.locator('.task-row-title input'),step=current.locator('.task-step-list input').nth(1);
  const close=()=>page.locator('dialog[open]').waitFor({state:'hidden'});
  const settled=async()=>{
    await page.locator('.task-row[aria-busy=true]').first().waitFor({state:'detached'});
    await stable();
  };
  const advance=async time=>{
    await page.clock.setFixedTime(new Date(time));
    await h.run.app.evaluate(({powerMonitor},value)=>{globalThis.reviewTime=value;powerMonitor.emit('resume');},time);
  };
  const stripe=scope=>scope.locator('.task-necessity').evaluateAll(nodes=>nodes.map(n=>({
    level:n.dataset.importance,fill:getComputedStyle(n).backgroundColor,width:n.getBoundingClientRect().width
  })));
  const initial=(await state()).tasks;
  const must=await stripe(row(0)),should=await stripe(row(1));
  assert.equal(must[0].level,'Must do');assert.equal(should[0].level,'Should do');
  await button('Add task').press('Enter');await label('Title').fill('Review archive');
  await prop('Set importance').press('Enter');await action('Should do').press('Space');
  assert.deepEqual(await stripe(dialog()),should);
  await action('Cancel').press('Enter');await close();

  const file=attachment+'/Sampling methods.pdf';
  await writeFile(join(dir,file),samplePdf(),{flag:'wx'});
  const task=i=>({kind:'task',ref:id(i)});
  const items=[task(0),{kind:'file',ref:file},{kind:'workspace',ref:project},task(1)];
  await change('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Finish the canopy survey.',items});
  await current.waitFor();
  const active=(await state()).plan;
  assert.deepEqual(active.entries.map(({kind,ref})=>({kind,ref})),items);
  proof.entries=active.entries;
  const list=area.locator('.plan-execution-items');
  async function measure(){
    const sample=await list.evaluate(n=>{
      const css=getComputedStyle(n),edge=getComputedStyle(n,'::before');
      const border=parseFloat(css.borderInlineStartWidth);
      const tasks=Array.from(n.querySelectorAll('.task-row'),row=>({
        padding:getComputedStyle(row).paddingBlockStart,separator:getComputedStyle(row).borderBlockStartWidth,
        origin:row.querySelector('.task-row-title .type-body').getBoundingClientRect().left-row.getBoundingClientRect().left
      }));
      return {indicator:border || parseFloat(edge.width),colour:border?css.borderInlineStartColor:edge.backgroundColor,
        height:n.getBoundingClientRect().height,items:n.children.length,inset:css.paddingInlineStart,tasks};
    });
    assert.equal(sample.indicator,must[0].width);
    assert.equal(sample.items,4);assert.equal(sample.tasks.length,2);
    assert.ok(sample.tasks.every(t=>t.separator==='0px'));
    assert.equal(await list.locator('.task-necessity:visible,.task-relevance:visible').count(),0);
    return sample;
  }
  proof.compact=await measure();
  assert.equal(await list.locator('.task-row-steps,.task-row-date,.task-description-toggle').count(),0);
  assert.match(await current.locator('.task-row-location').getAttribute('title'),/Canopy.md/);
  await shot('plan-compact',area);
  await expand(true,'Plan');
  proof.expanded=await measure();
  const info=current.locator('.task-description-toggle');
  await info.hover();await current.locator('.task-description-preview:popover-open').waitFor();
  await info.click();
  await current.locator('.task-description-preview').waitFor({state:'detached'});
  await summary(0,area).press('Enter');
  const open=async()=>{
    assert.ok(await current.locator('.task-description').isVisible());
    assert.ok(await current.locator('.task-row-steps').evaluate(n=>n.open));
    assert.match(await current.locator('.task-row-date').innerText(),/Overdue/);
  };
  await open();proof.disclosed=await measure();
  assert.ok(proof.disclosed.height>proof.expanded.height);
  await shot('plan-expanded',area);await shot('plan-task',current);

  // The actual executing card writes and reopens both kinds of completion.
  proof.execution=[];
  for(const [kind,input] of [['step',step],['task',parent]]){
    for(const done of [true,false]){
      await input.press('Space');await settled();
      const saved=await stored(0);
      assert.equal(kind==='task'?saved.done:saved.steps[1].done,done);
      assert.equal(await input.isChecked(),done);
      assert.equal(await current.locator('.task-necessity:visible').count(),0);
      assert.equal(await current.locator('.task-relevance:visible').count(),0);
      proof.execution.push({kind,done,events:(await state()).activity.filter(e=>e.taskId===id(0) && e.action===kind).length});
    }
  }
  await open();await expand(false,'Plan');await expand(true,'Plan');await open();await expand(false,'Plan');
  assert.ok(!await row(0).locator('.task-row-steps').evaluate(n=>n.open));
  assert.deepEqual((await state()).tasks,initial);
  await title(0,area).press('Enter');await label('Title').waitFor();
  assert.deepEqual(await stripe(dialog()),must);
  await prop('Change importance').press('Enter');await shot('edit-planned',dialog());
  await action('Should do').press('Space');assert.deepEqual(await stripe(dialog()),should);
  await action('Cancel').press('Enter');await close();

  await button('Planner').click();await action('Add to Plan').waitFor();
  assert.equal(await dialog().locator('.task-row,input[type=checkbox],.task-necessity').count(),0);
  await shot('planner',dialog());
  await action(names[0]).press('Enter');assert.equal(await label('Title').inputValue(),names[0]);
  await action('Cancel').press('Enter');await action('Add to Plan').press('Enter');
  await action(names[3]).waitFor();
  const cdp=await page.context().newCDPSession(page);
  const {nodes}=await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  proof.candidates=[];
  for(const [i,expected] of [[0,must],[1,should],[2,[]],[3,should],[6,must],[7,should]]){
    const option=action(names[i]);
    assert.deepEqual(await stripe(option),expected);
    assert.equal(await option.isDisabled(),i<2);
    assert.equal(await option.locator('input,button,summary,[tabindex="0"],.task-row-date,.task-description-toggle,.task-row-steps').count(),0);
    const caption=option.locator('.task-row-title .type-body'),route=option.locator('.task-row-location');
    assert.equal(await caption.textContent(),names[i]);
    const full=await route.getAttribute('title');
    assert.ok(full);
    if(i===7)assert.match(full,/Forest survey.*Research.*Methods\.md/);
    const size=node=>node.evaluate(n=>getComputedStyle(n).fontSize);
    const description=nodes.find(node=>node.role?.value==='button' && node.name?.value===names[i])?.description?.value;
    assert.ok(description?.includes(full) && (!expected.length || description.includes(expected[0].level)),JSON.stringify({i,description,full}));
    proof.candidates.push({i,full,description,importance:expected,titleSize:await size(caption),locationSize:await size(route)});
  }
  await action(names[3]).press('Space');
  assert.equal(await action(names[3]).getAttribute('aria-pressed'),'true');
  await shot('add-to-plan',dialog());
  await action(names[6]).focus();await h.page.keyboard.press('ArrowDown');
  assert.ok(await action(names[7]).evaluate(n=>n===document.activeElement));
  await shot('add-to-plan-attached',dialog());
  await action('Add selected (1)').press('Enter');
  await action('Remove '+names[3]).waitFor();
  await dialog().locator('.planner-body').waitFor();
  assert.equal((await state()).plan.entries.at(-1).ref,id(3));
  assert.deepEqual((await state()).tasks,initial);
  await action('Remove '+names[3]).press('Enter');await action('Remove '+names[3]).waitFor({state:'detached'});
  await action('Close dialog').press('Enter');await close();await stable();
  assert.deepEqual((await state()).plan.entries,active.entries);

  await button('The Oath').click();
  const pledge=dialog().locator('[data-entry="'+active.entries[0].id+'"]');
  await pledge.press('Space');assert.equal(await pledge.getAttribute('aria-pressed'),'true');
  assert.equal(await dialog().locator('.task-row,.plan-task-state input,.task-necessity').count(),0);
  await action('Custom').press('Enter');await label('Custom minutes').fill('1');
  await shot('oath-select',dialog());
  await action('Review your Oath').click();await action('Take the Oath').click();
  proof.permissions=[];
  for(const fulfilled of [false,true]){
    await row(0).locator('.task-relevance').waitFor();await current.locator('.task-relevance').waitFor();
    assert.equal(await row(0).locator('.task-relevance').innerText(),'Oath');
    assert.equal(await current.locator('.task-relevance').innerText(),'Oath');
    const oath=(await state()).oath;
    assert.equal(oath.status,'active');assert.equal(!!oath.fulfilledAt,fulfilled);
    assert.deepEqual(oath.taskIds,[id(0)]);
    if(!fulfilled){
      await shot('oath-group',panel);await shot('oath-compact',area);
      await expand(true,'Plan');
      assert.equal(await current.locator('.task-relevance').innerText(),'Oath');
      assert.equal(await current.locator('.task-necessity:visible').count(),0);
      await shot('oath-expanded',area);await expand(false,'Plan');
    }
    await title(0).press('Enter');await label('Title').waitFor();
    assert.equal(await action('Delete task').count(),0);
    await action('Cancel').press('Enter');await close();
    const denied=await page.evaluate(async ref=>{
      const session=(await window.itacan.home()).library.session;
      const errors=[];
      for(const [op,data] of [['delete',{id:ref}],['save',{title:'Out of scope',owner:'Resources/Knowledge'}]]){
        try{await window.itacan.task(session,op,data);}catch(e){errors.push(e.message);}
      }
      return errors;
    },id(0));
    assert.equal(denied.length,2);assert.ok(denied.every(message=>/Oath/.test(message)));
    assert.deepEqual((await state()).tasks,initial);
    proof.permissions.push({fulfilled,status:oath.status,denied});
    if(!fulfilled){
      await advance(Date.parse(oath.endsAt)+1000);
      await button('The Oath · Fulfilled').waitFor();
    }
  }
  await button('The Oath · Fulfilled').click();await action('End Oath').click();
  await action('End Oath').waitFor({state:'detached'});await action('Done').click();await close();

  // Both passive cards occupy the selected date. Change live work after finishing.
  const day=active.day,localTime='15:00',timeZone=active.timeZone;
  const [assignedAt]=localInstants(day,localTime,timeZone);
  const appointment=randomUUID();
  await change('plan','schedule',{operationId:randomUUID(),newId:appointment,assignedAt,timeZone,day,localTime,
    note:'Afternoon field notes',items:[task(6),task(7)]});
  const live=(await state()).plan;
  await change('plan','finish',{operationId:randomUUID(),planId:live.id,expectedRevision:live.revision});
  const snapshot=(await state()).history[0];
  assert.equal(snapshot.entries[0].done,false);
  await title(0).press('Enter');
  const revised='Review revised canopy readings';
  await label('Title').fill(revised);await label('Task complete').press('Space');
  await action('Save').press('Enter');await close();await stable();
  const revisedTask=await stored(0);
  assert.equal(revisedTask.title,revised);assert.equal(revisedTask.done,true);
  await expand(true,'Plan');
  const card=key=>area.locator('.plan-card[data-plan-key="'+key+'"]');
  const historical=card(snapshot.occurrenceId),scheduled=card(appointment);
  for(const node of [historical,scheduled]){
    await node.waitFor();
    assert.equal(await node.locator('.task-row,input[type=checkbox],.task-necessity').count(),0);
  }
  const first=historical.locator('.plan-item-caption').first();
  assert.equal(await first.locator('span').first().textContent(),names[0]);
  assert.match(await first.locator('small').innerText(),/^Open/);
  assert.equal(await scheduled.locator('.plan-task-state').count(),2);
  proof.passive={captured:await first.innerText(),current:revisedTask.title,done:revisedTask.done,
    scheduled:await scheduled.locator('.plan-item-caption').allInnerTexts()};
  await shot('plan-history-scheduled',area);
  await expand(false,'Plan');
  await advance(Date.parse(assignedAt)+1000);
  await row(6,area).waitFor();
  const final=await state();
  assert.deepEqual(final.history[0],snapshot);
  assert.equal(final.plan.id,appointment);
  assert.equal(final.scheduledPlans.length,0);
  assert.deepEqual(final.plan.entries.map(e=>e.ref),[id(6),id(7)]);
  proof.activated={id:final.plan.id,assignedAt,entries:final.plan.entries};
}
