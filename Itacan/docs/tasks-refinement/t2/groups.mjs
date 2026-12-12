import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {project,resource,attached,note} from '../standalone/fixture.mjs';

export async function groups(h){
  const {result,id,panel,row,checkbox,title,summary,group,plan,change,expand,stable,shot,list,state}=h;
  const proof=result.behavior,initial=(await state()).tasks;
  const ids=async()=>panel.locator('[data-task-group]').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>
    [n.dataset.taskGroup,Array.from(n.querySelectorAll('.task-row'),r=>r.dataset.id)])));
  const reset=async()=>{await list.evaluate(n=>n.scrollTop=0);await stable();};
  const route=i=>row(i).locator('.task-row-location');
  const date=i=>row(i).locator('.task-row-date');
  const segments=i=>route(i).locator('.task-route-part').allTextContents();
  const groupMode=homeTaskGrouping=>change('settings','save',{homeTaskGrouping});
  const byIndex=indices=>indices.map(id);
  const ordinary=byIndex([0,1,2,9,3,7,6,8]);
  const fixed={Future:[id(5)],Completed:[id(4)]};
  proof.initial=await ids();
  assert.deepEqual(proof.initial,{Open:ordinary,...fixed});
  const dates=async()=>Promise.all([0,1,2,3,5,4].map(async i=>[await date(i).textContent(),await date(i).getAttribute('aria-label')]));
  proof.before=await dates();
  await expand(true);await groupMode('Workspace');await reset();
  proof.workspace=await ids();
  assert.deepEqual(proof.workspace,{['Workspace/'+project]:byIndex([0,1,2,3,7,8]),['Workspace/'+resource]:byIndex([9,6]),...fixed});
  assert.deepEqual(await segments(0),['Fieldwork','Canopy.md']);
  assert.deepEqual(await segments(7),['Research','Papers','Methods.md']);
  assert.deepEqual(await segments(6),['Papers','Methods.md']);
  assert.equal(await route(2).count(),0);
  assert.equal(await title(2).getAttribute('aria-description'),'Forest survey');
  proof.attached=await route(7).getAttribute('aria-description');
  assert.match(proof.attached,/Forest survey.*Research.*Papers.*Methods/);
  assert.deepEqual(await dates(),proof.before);
  await shot('workspace');
  await groupMode('Due date');await reset();
  proof.due=await ids();
  assert.deepEqual(proof.due,{'Due date/Overdue':[id(0)],'Due date/Today':[id(1)],'Due date/Tomorrow':[id(2)],
    'Due date/Later':byIndex([9,3,7]),'Due date/No due date':byIndex([6,8]),...fixed});
  proof.grouped=await dates();
  assert.deepEqual(proof.grouped.map(a=>a[1]),proof.before.map(a=>a[1]));
  assert.deepEqual(proof.grouped.slice(0,4).map(a=>a[0]),['9 Dec','10 Dec, 16:30','11 Dec','15 Dec']);
  assert.deepEqual(proof.grouped.slice(4),proof.before.slice(4));
  assert.deepEqual(await segments(0),['Forest survey','Fieldwork','Canopy.md']);
  await shot('due');
  // Arm the real renderer timer close to 16:30, then cross the boundary
  // without a work notification, changing an input or writing the task.
  await h.page.clock.setFixedTime(new Date('2026-12-10T16:29:58'));
  await change('settings','save',{density:'Compact'});
  const due=await date(1).textContent();
  assert.equal((await ids())['Due date/Today'][0],id(1));
  await h.page.clock.setFixedTime(new Date('2026-12-10T16:30:01'));
  await row(1).locator('.is-overdue').waitFor();
  proof.timer={before:due,after:await date(1).textContent(),accessible:await date(1).getAttribute('aria-label')};
  assert.deepEqual((await ids())['Due date/Overdue'],byIndex([0,1]));
  assert.equal(due,proof.timer.after);assert.match(proof.timer.accessible,/overdue.*16:30/);
  await h.page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
  await change('settings','save',{density:'Comfortable'});
  assert.deepEqual(await ids(),proof.due);
  await plan();await reset();
  proof.entered=await ids();
  assert.deepEqual(proof.entered['In Plan'],byIndex([0,1,2]));
  assert.deepEqual((await dates()).slice(0,3),proof.before.slice(0,3));
  assert.deepEqual((await state()).tasks,initial);
  const planned=panel.locator('[data-task-group="In Plan"]');
  const measure=()=>planned.evaluate(n=>{
    const rows=n.lastElementChild,css=getComputedStyle(rows,'::after'),r=rows.getBoundingClientRect();
    const relative=selector=>rows.querySelector(selector).getBoundingClientRect().left-r.left;
    return {heading:getComputedStyle(n.firstChild).color,accent:css.backgroundColor,width:parseFloat(css.width),
      radius:css.borderTopLeftRadius,start:parseFloat(css.left),height:parseFloat(css.height),extent:r.height,
      title:relative('.task-row-title .type-body'),control:relative('.check-target'),guide:relative('.task-step-list'),
      rows:Array.from(rows.children,t=>[getComputedStyle(t).paddingTop,getComputedStyle(t).borderTopWidth]),
      bars:rows.querySelectorAll('.task-necessity').length};
  });
  proof.folded=await measure();await shot('in-plan');
  await summary(0).press('Enter');await row(0).locator('.task-description-toggle').press('Space');
  await reset();proof.disclosed=await measure();await shot('in-plan-open');
  for(const sample of [proof.folded,proof.disclosed]){
    assert.deepEqual([sample.start,sample.width,sample.radius,sample.title,sample.control,sample.bars],[0,3,'2px',40,8,0]);
    assert.ok(Math.abs(sample.height-sample.extent)<.1);
    assert.deepEqual(sample.rows,[['6px','0px'],['6px','1px'],['6px','1px']]);
  }
  assert.equal(proof.disclosed.guide,19.5);
  assert.ok(proof.disclosed.height>proof.folded.height);
  assert.equal(await planned.locator('.task-relevance').count(),0);
  const trial=async enabled=>{
    await h.page.evaluate(on=>{
      const s=document.documentElement.style;
      s.setProperty('--task-indicator-width',on?'5px':'');
      s.setProperty('--task-indicator-radius',on?'1px':'');
    },enabled);
    await stable();
    const sample=await measure();
    const peer=await row(3).locator('.task-necessity').evaluate(n=>n.getBoundingClientRect().width);
    const plan=await h.page.locator('.plan-panel .plan-card-items').first().evaluate(n=>parseFloat(getComputedStyle(n).borderLeftWidth));
    assert.deepEqual([sample.width,peer,plan,sample.title],[enabled?5:3,enabled?5:3,enabled?5:3,40]);
    return {...sample,peer,plan};
  };
  await expand(false);
  proof.override=await trial(true);await shot('in-plan-trial');
  proof.restored=await trial(false);
  assert.ok(await row(0).locator('.task-row-steps').evaluate(n=>n.open));
  const live=(await state()).plan;
  await change('plan','remove',{planId:live.id,id:live.entries[0].id,expectedRevision:live.revision,operationId:randomUUID()});
  proof.left=await ids();
  assert.deepEqual(proof.left['In Plan'],byIndex([1,2]));
  assert.deepEqual(proof.left['Due date/Overdue'],[id(0)]);
  assert.equal(await row(0).locator('.task-necessity').getAttribute('data-importance'),'Must do');
  assert.equal(await date(0).textContent(),'9 Dec');
  assert.deepEqual((await state()).tasks,initial);
  await expand(true);await reset();await shot('left-plan');
  await groupMode('Workspace');
  // Completing the only two Resource rows removes the remaining Workspace heading.
  for(const i of [9,6]){
    await checkbox(i).press('Space');
    await panel.locator('[data-task-group="Completed"] .task-row[data-id="'+id(i)+'"]').waitFor({state:'attached'});
    await stable();
  }
  proof.regrouped=await ids();
  assert.deepEqual(proof.regrouped.Open,byIndex([0,3,7,8]));
  assert.deepEqual(await segments(8),['Forest survey']);
  assert.deepEqual(await segments(7),['Forest survey','Research','Papers','Methods.md']);
  assert.ok(await group('Completed').evaluate(n=>!n.parentNode.open && document.activeElement===n));
  await group('Completed').press('Enter');await checkbox(6).press('Space');
  await panel.locator('[data-task-group="Workspace/'+resource+'"]').waitFor();await stable();
  assert.equal(await route(8).count(),0);
  assert.deepEqual(await segments(7),['Research','Papers','Methods.md']);
  proof.regroupedBack=await ids();
  proof.navigation=[];
  for(const [i,path] of [[7,attached],[0,note]]){
    const visible=await segments(i);
    assert.ok(!visible.includes('Forest survey'));
    await route(i).press('Enter');
    await h.page.locator('.desk .document-tab button[data-path="'+path+'"]').waitFor();
    const context=await h.page.locator('.desk-rail [data-folder]').first().getAttribute('data-folder');
    assert.equal(context,project);
    proof.navigation.push({visible,path,context});
    await h.button('Home').click();await row(i).waitFor();await stable();
  }
}
