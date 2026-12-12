import assert from 'node:assert/strict';
import {hold} from './before.mjs';

export async function pending(h){
  const {page,plan,row,id,checkbox,group,summary,state,shot,stable,result}=h;
  await plan();
  const panel=page.locator('.plan-panel:visible');
  const parent=checkbox(0),mirror=row(0,panel).locator('.task-row-title input');
  const step=row(0).locator('.task-step-list input').nth(1);
  const details=row(0).locator('.task-row-steps');
  const mark=row(0).locator('.task-description-toggle');
  const focused=control=>control.evaluate(n=>n===document.activeElement);
  const checked=()=>Promise.all([parent,mirror,step].map(n=>n.isChecked()));
  const log=result.behavior;
  const task=(s,i)=>s.tasks.find(t=>t.id===id(i));
  const events=(s,i,action)=>s.activity.filter(e=>e.taskId===id(i) && e.action===action &&
    (action!=='step' || e.stepId===task(s,i).steps[1].id));
  const settled=async()=>{
    await page.locator('.task-row[aria-busy=true]').first().waitFor({state:'detached'});
    await stable();
    assert.ok(await details.evaluate(n=>n.open));
    assert.equal(await mark.getAttribute('aria-expanded'),'true');
  };
  await mirror.waitFor();
  await summary(0).press('Enter');
  await mark.press('Enter');
  const initial=await state();
  assert.deepEqual(await checked(),[false,false,false]);

  // Keep the initiating element focused while replaying conflicting activations.
  for(const [kind,input,expected] of [['task',parent,[true,true,false]],['step',step,[false,false,true]]]){
    const release=await hold(h);
    await input.press('Space');
    assert.deepEqual(await checked(),expected);
    for(const area of [row(0),row(0,panel)]){
      assert.equal(await area.getAttribute('aria-busy'),'true');
      assert.equal(await area.locator('input[type=checkbox]:not([aria-disabled=true])').count(),0);
    }
    await page.keyboard.press('Space');
    for(const other of [mirror,kind==='task'?step:parent])await other.evaluate(n=>n.click());
    const repeated=await checked();
    assert.deepEqual(repeated,expected);
    assert.ok(await checkbox(1).isEnabled());
    if(kind==='step')await shot('pending-step',row(0));
    await release(true);
    await settled();
    const after=await state();
    assert.deepEqual(after.tasks,initial.tasks);
    assert.deepEqual(after.activity,initial.activity);
    assert.deepEqual(await checked(),[false,false,false]);
    assert.ok(await focused(input));
    log[kind+'Failure']={requested:expected,afterConflicts:repeated,rollback:await checked(),focusRestored:true,disclosuresOpen:true,diskAndEventsUnchanged:true};
    await page.locator('#message').click();
  }

  // A second identity may request completion while the first write is blocked.
  const release=await hold(h);
  await step.press('Space');
  await page.keyboard.press('Space');
  await checkbox(1).press('Space');
  assert.ok(await step.isChecked() && await checkbox(1).isChecked());
  const waiting=await state();
  assert.deepEqual(waiting.tasks,initial.tasks);
  await release(false);
  await settled();
  const concurrent=await state();
  assert.ok(task(concurrent,0).steps[1].done && task(concurrent,1).done);
  assert.equal(events(concurrent,0,'step').length,1);
  assert.equal(events(concurrent,1,'task').length,1);
  assert.ok(await focused(group('Completed')));
  log.concurrent={step:events(concurrent,0,'step'),otherTask:events(concurrent,1,'task'),focus:'Completed'};

  await step.press('Space');await settled();
  assert.ok(await focused(step));
  assert.equal(await step.isChecked(),false);
  const commit=await hold(h);
  await parent.press('Space');
  await mirror.evaluate(n=>n.click());
  assert.deepEqual(await checked(),[true,true,false]);
  await commit(false);await settled();
  assert.ok(await focused(group('Completed')));
  assert.deepEqual(await checked(),[true,true,false]);
  await group('Completed').press('Enter');
  await parent.press('Space');await settled();
  assert.ok(await focused(parent));
  assert.deepEqual(await checked(),[false,false,false]);
  const final=await state();
  assert.deepEqual(task(final,0),task(initial,0));
  assert.deepEqual(final.plan,initial.plan);
  for(const kind of ['task','step'])assert.deepEqual(events(final,0,kind).map(e=>e.reopened),[true]);
  log.reopened={task:events(final,0,'task'),step:events(final,0,'step'),samePlan:true,focusRestored:true,disclosuresOpen:true};
}
