import assert from 'node:assert/strict';

export async function entry(h){
  const {result,page,editor,button,action,label,prop,shot,state,stable,dialog}=h;
  const proof=result.behavior,initial=await state();
  const quick='Review the field kit',body='Bring the marked gauge.',inbox='Review the survey notes';
  await button('Quick Add').click();
  const capture=label('Capture text');
  const closed=async()=>{await editor.waitFor({state:'detached'});await stable();};
  const task=async name=>{
    await action('Create task…').click();assert.equal(await label('Title').inputValue(),name);
    assert.equal(await editor.count(),1);
    assert.equal(await editor.locator('.task-property').count(),4);
    assert.equal(await editor.locator('.date-time-control').count(),4);
  };
  await capture.fill(quick+'\n'+body);await shot('quick-source',dialog());await task(quick);
  await prop('Edit description').click();assert.equal(await label('Description').inputValue(),body);
  await shot('quick-task',editor);await action('Cancel').press('Enter');await closed();
  assert.equal(await capture.inputValue(),quick+'\n'+body);
  assert.deepEqual((await state()).tasks,initial.tasks);
  await task(quick);await prop('Add due date').press('Enter');
  await label('Due date').fill('2026-12-11');await action('Add task').press('Enter');await closed();
  const a=await state();
  proof.quick=a.tasks.at(-1);
  assert.equal(a.quickText,'');assert.equal(proof.quick.title,quick);assert.equal(proof.quick.description,body);
  assert.equal(proof.quick.due,'2026-12-11');assert.equal(proof.quick.dueTime,'');
  await capture.fill(inbox);await action('Send to Inbox').click();
  await dialog().getByText('Sent to Inbox.').waitFor();
  await action('Close dialog').click();await button('Inbox').click();await action(inbox).click();
  await task(inbox);await action('Cancel').press('Enter');await closed();
  const b=await state();assert.equal(b.inbox[0].text,inbox);assert.deepEqual(a.tasks,b.tasks);
  await task(inbox);await prop('Add start date').click();
  await label('Start date').fill('2026-12-10');await label('Start time').fill('15:45');
  await shot('inbox-task',page.locator('dialog[open]').first());
  await action('Add task').press('Enter');await closed();
  const c=await state();proof.inbox=c.tasks.at(-1);
  assert.equal(c.tasks.length,initial.tasks.length+2);assert.equal(c.inbox.length,0);
  assert.equal(proof.inbox.title,inbox);assert.equal(proof.inbox.startTime,'15:45');
  await action('Close').click();
}
