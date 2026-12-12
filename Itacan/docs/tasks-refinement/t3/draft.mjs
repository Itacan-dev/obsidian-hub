import assert from 'node:assert/strict';
import {project,attached} from '../standalone/fixture.mjs';

export async function draft(h){
  const {result,page,panel,editor,button,action,label,prop,shot,state,stable,dialog,run}=h;
  const proof=result.behavior,initial=await state();
  const focus=n=>n.evaluate(e=>document.activeElement===e),title=label('Title'),location=action('Task location');
  const unchanged=async()=>assert.deepEqual((await state()).tasks,initial.tasks);
  const closed=async()=>{await editor.waitFor({state:'detached'});await stable();};
  await button('Add task').press('Enter');
  assert.equal(await title.getAttribute('placeholder'),'What needs doing?');
  assert.equal(await location.getAttribute('aria-haspopup'),'dialog');
  assert.equal(await location.getAttribute('aria-description'),'Change task location · Forest survey');
  await location.press('Enter');await action('Select location').press('Enter');
  assert.ok(await focus(location));await shot('root',editor);
  await location.press('Enter');await action('Research / Papers').press('Enter');
  await action('Methods.md').press('Enter');await shot('picker',dialog());
  await action('Select location').press('Enter');
  assert.ok(await focus(location));
  proof.attached=await location.getAttribute('aria-description');
  assert.equal(proof.attached,'Change task location · Forest survey / Research / Papers / Methods.md');
  assert.equal(await location.getAttribute('title'),proof.attached);
  await shot('attached',editor);
  await location.press('Enter');await action('Return to Forest survey').click();
  await page.keyboard.press('Escape');await location.waitFor();assert.ok(await focus(location));
  assert.equal(await location.getAttribute('aria-description'),proof.attached);
  await editor.locator('.task-row-steps > summary').click();
  await label('Step text').fill('Review the north plot');
  await prop('Set importance').press('ArrowDown');
  proof.choices=[];
  for(const [name,key] of [['None','none'],['Should do','should'],['Must do','must']]){
    await action(name).press('Space');
    const selected=editor.locator('.task-importance-choices [aria-pressed=true]');
    assert.equal(await selected.innerText(),name);
    const widths=await editor.locator('.task-importance-choices > button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));
    assert.equal(widths.length,3);assert.ok(Math.max(...widths)-Math.min(...widths)<1);
    proof.choices.push({name,widths});
    const stripe=editor.locator('.task-necessity');
    if(name==='None')assert.equal(await stripe.count(),0);
    else assert.equal(await stripe.getAttribute('data-importance'),name);
    await shot('importance-'+key,editor);
  }
  const values={owner:project,location:attached,title:'Compare field methods',description:'Use the marked gauge.',importance:'Must do',
    start:'2026-12-11',startTime:'09:15',due:'2026-12-12',dueTime:'14:30'};
  await prop('Add description').click();
  await label('Description').fill(values.description);await action('Read task description').press('Enter');
  await shot('description',editor);
  await label('Description').fill('');assert.equal(await action('Read task description').count(),0);
  await shot('description-empty',editor);await label('Description').fill(values.description);
  for(const key of ['Due','Start']){
    await prop('Add '+key.toLowerCase()+' date').press('Enter');
    await label(key+' date').fill(values[key.toLowerCase()]);
    await label(key+' time').fill(values[key.toLowerCase()+'Time']);
  }
  assert.equal(await title.inputValue(),'');await unchanged();await shot('before-title',editor);
  await action('Add task').click();assert.ok(await focus(title));assert.ok(await title.evaluate(e=>e.validity.valueMissing));
  await unchanged();
  await title.fill(values.title);
  await run.app.evaluate(()=>{
    const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
    fs.rename=async function(from,to){
      if(to.endsWith('itacan-work.json')){fs.rename=rename;throw Error('Review write failure');}
      return rename.call(this,from,to);
    };
  });
  await title.press('Enter');await editor.getByText(/Review write failure/).waitFor();
  await unchanged();assert.equal(await title.inputValue(),values.title);
  await shot('retry',editor);
  const twice=async name=>{await action(name).evaluate(n=>{n.click();n.click();});await closed();};
  await twice('Add task');
  const saved=await state();
  assert.equal(saved.tasks.length,initial.tasks.length+1);
  const added=saved.tasks.at(-1),id=added.id;
  for(const [k,v] of Object.entries(values))assert.equal(added[k],v,k);
  assert.equal(added.steps[0].text,'Review the north plot');
  proof.added=added;
  const calendar=page.locator('.calendar-panel:visible');
  const event=k=>calendar.locator('[data-key="'+id+k+'"]');
  const group=k=>panel.locator('[data-task-group="'+k+'"] .task-row[data-id="'+id+'"]');
  const current=async()=>(await state()).tasks.find(t=>t.id===id);
  await group('Future').waitFor({state:'attached'});
  proof.events=[await event('Start').innerText(),await event('Due').innerText()];
  assert.match(proof.events[0],/09:15/);assert.match(proof.events[1],/14:30/);
  await shot('calendar',calendar);
  await event('Start').press('Enter');assert.equal(await title.inputValue(),values.title);
  await prop('Change start date').click();await action('Remove start time').click();
  await prop('Change due date').click();await action('Remove due date').press('Space');
  await prop('Edit description').click();await label('Description').fill('');
  assert.deepEqual(await current(),added);
  await twice('Save');await event('Due').waitFor({state:'detached'});
  proof.edited=await current();assert.deepEqual(proof.edited,{...added,startTime:'',due:'',dueTime:'',description:''});
  assert.doesNotMatch(await event('Start').innerText(),/09:15/);
  await group('Future').waitFor({state:'attached'});
  await event('Start').press('Enter');await prop('Change start date').click();
  await action('Remove start date').press('Enter');await action('Save').press('Enter');await closed();
  await group('Open').waitFor({state:'attached'});await event('Start').waitFor({state:'detached'});
  proof.open=await current();assert.deepEqual(proof.open,{...proof.edited,start:''});
  assert.equal((await state()).tasks.length,saved.tasks.length);
}
