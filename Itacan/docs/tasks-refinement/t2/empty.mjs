import assert from 'node:assert/strict';

export async function empty(h){
  const {group,id,row,checkbox,panel,change,stable,state,shot}=h;
  const completed=group('Completed'),message=panel.locator('.empty');
  const check=async open=>{
    assert.equal(await completed.innerText(),'Completed (1)');
    assert.equal(await completed.evaluate(n=>n.parentNode.open),open);
    assert.ok(await message.isHidden());
    assert.equal(await completed.locator('.icon:visible').getAttribute('data-intent'),open?'discloseOpen':'discloseClosed');
  };
  await check(false);await shot('completed-only');
  await completed.press('Enter');await check(true);
  await checkbox(4).press('Space');
  await panel.locator('[data-task-group="Open"] .task-row').waitFor();
  await stable();assert.equal(await completed.count(),0);
  // An intentional open survives removal of the section while the panel stays mounted.
  await checkbox(4).press('Space');await completed.waitFor();await stable();await check(true);
  await completed.press('Space');await check(false);
  await change('task','complete',{id:id(4),done:false});await row(4).waitFor();
  await checkbox(4).press('Space');await completed.waitFor();await stable();await check(false);
  assert.ok(await completed.evaluate(n=>document.activeElement===n));
  await change('task','delete',{id:id(4)});
  assert.equal((await state()).tasks.length,0);
  assert.equal(await panel.locator('.task-partition').count(),0);
  assert.equal(await message.innerText(),'No tasks to do.');
  await shot('empty');
  h.result.behavior={explicitOpenRemembered:true,closedRemainedClosed:true,focusOnCount:true,empty:await message.innerText()};
}
