import assert from 'node:assert/strict';
import {project,note} from '../standalone/fixture.mjs';

export async function steps(h){
  const {result,page,panel,row,editor,action,title,label,shot,stable,summary,expand,plan,state,stored,button}=h;
  const proof=result.behavior,initial=await state(),old=await stored(0);
  const fields=label('Step text'),checks=label('Step complete'),grips=label('Reorder step'),remove=label('Remove step');
  const focus=n=>n.evaluate(e=>document.activeElement===e);
  const texts=()=>fields.evaluateAll(nodes=>nodes.map(n=>n.value));
  const read=()=>editor.locator('.task-step').evaluateAll(rows=>rows.map(r=>{
    const box=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height];};
    const check=r.querySelector('input'),glyph=r.querySelector('.check-target svg'+(check.checked?':last-child':':first-of-type'));
    return {check:box(check),glyph:[glyph.dataset.intent,...box(glyph)],text:box(r.querySelector('textarea')),
      controls:[...r.querySelectorAll('button')].map(n=>Number(getComputedStyle(n).opacity))};
  }));
  const shown=async expected=>{
    await stable();const rows=await read();
    assert.deepEqual(rows.map(r=>r.controls),expected.map(o=>[o,o]));
    for(const r of rows){
      assert.deepEqual(r.glyph.slice(-2),[16,16]);assert.deepEqual(r.check.slice(-2),[24,24]);
    }
    const positions=rows.map(({check,text})=>[check,text]);
    if(proof.rest)assert.deepEqual(positions,proof.rest);
    return positions;
  };
  await title(0).press('Enter');await editor.waitFor();
  await page.mouse.move(1,1);
  proof.rest=await shown([0,0,0]);
  proof.steps=await read();await shot('edit',editor);
  await fields.nth(1).hover();proof.hover=await shown([0,1,0]);
  await shot('step-hover',editor,{pointer:true});
  await page.mouse.move(1,1);await grips.nth(1).focus();await page.keyboard.press('Tab');
  assert.ok(await focus(checks.nth(1)));proof.keyboard=await shown([0,1,0]);
  await shot('step-key',editor);
  await label('Title').focus();
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await stable();
  proof.touch=await page.evaluate(()=>[matchMedia('(hover:hover)').matches,matchMedia('(any-pointer:coarse)').matches]);
  assert.ok(!proof.touch[0] || proof.touch[1]);await shown([1,1,1]);await shot('step-touch',editor);
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:false});await cdp.detach();
  await fields.nth(1).click();assert.ok(!await checks.nth(1).isChecked());
  await checks.nth(1).press('Space');assert.ok(await checks.nth(1).isChecked());
  await checks.nth(1).press('Space');
  await grips.last().dragTo(grips.first(),{targetPosition:{x:4,y:2}});
  const original=old.steps.map(s=>s.text);
  assert.deepEqual(await texts(),[original[2],original[0],original[1]]);
  proof.pointer=await texts();await shot('step-drag',editor);
  await grips.first().press('Alt+ArrowDown');
  assert.ok(await focus(grips.nth(1)));
  assert.deepEqual(await texts(),[original[0],original[2],original[1]]);
  await grips.last().press('Alt+Home');
  proof.keyboardOrder=await texts();assert.deepEqual(proof.keyboardOrder,[original[1],original[0],original[2]]);
  await remove.nth(1).press('Enter');assert.ok(await focus(fields.nth(1)));
  assert.deepEqual(await texts(),[original[1],original[2]]);await shot('step-remove',editor);
  await action('Add step').press('Enter');assert.ok(await focus(fields.last()));
  await fields.last().fill('Observe the canopy');
  await fields.last().press('End');await fields.last().press('Enter');
  await page.keyboard.insertText('Record the results');
  const multiline='Observe the canopy\nRecord the results';
  assert.equal(await fields.last().inputValue(),multiline);
  assert.ok(!await checks.last().isChecked());
  await checks.last().press('Space');
  await action('Add step').click();await remove.last().click();assert.ok(await focus(action('Add step')));
  await grips.last().press('Alt+Home');
  assert.equal(await fields.first().inputValue(),multiline);
  await fields.first().focus();await shot('step-new',editor);
  assert.deepEqual((await state()).tasks,initial.tasks);
  await action('Save').press('Enter');await editor.waitFor({state:'detached'});await stable();
  const saved=await stored(0);assert.equal(saved.id,old.id);
  assert.deepEqual(saved.steps.slice(1),[old.steps[1],old.steps[2]]);
  assert.ok(saved.steps[0].done && !old.steps.some(s=>s.id===saved.steps[0].id));
  assert.equal(saved.steps[0].text,multiline);
  proof.identities={before:old.steps,after:saved.steps};
  assert.ok(await focus(title(0)));
  const verify=async(area,name)=>{
    const task=row(0,area),steps=task.locator('.task-row-steps');
    if(!await steps.evaluate(n=>n.open))await summary(0,area).press('Enter');
    const text=task.locator('.task-step-text').first();
    assert.equal(await text.textContent(),multiline);
    const measure=await text.evaluate(n=>{
      const s=getComputedStyle(n),r=document.createRange();r.selectNodeContents(n);
      const ys=[...new Set([...r.getClientRects()].filter(b=>b.width>0).map(b=>b.y))];
      return {whiteSpace:s.whiteSpace,decoration:s.textDecorationLine,lines:ys.length,width:n.clientWidth,lineHeight:s.lineHeight};
    });
    assert.equal(measure.whiteSpace,'pre-wrap');assert.equal(measure.decoration,'line-through');
    assert.ok(measure.lines>=2);
    assert.equal(await task.locator('textarea,[data-reorder],[aria-label="Remove step"]').count(),0);
    proof[name]=measure;await shot(name,task);
  };
  await verify(panel,'read-home');
  await row(0).locator('.task-row-location').press('Enter');
  await page.locator('.desk .document-tab button[data-path="'+note+'"]').waitFor();await row(0).waitFor();
  assert.equal(await page.locator('.desk-rail [data-folder]').first().getAttribute('data-folder'),project);
  await h.viewport(1440,1400);await verify(panel,'read-desk');await h.viewport();
  await title(0).press('Enter');assert.equal(await fields.first().inputValue(),multiline);
  await action('Cancel').press('Enter');await button('Home').click();await row(0).waitFor();
  await plan();
  const area=page.locator('.plan-panel:visible');
  assert.equal(await row(0,area).locator('.task-row-steps,.task-necessity').count(),0);
  await expand(true,'Plan');await verify(area,'read-plan');
  await title(0,area).press('Enter');assert.equal(await fields.first().inputValue(),multiline);
  assert.equal(await editor.locator('.task-necessity').getAttribute('data-importance'),'Must do');
  await shot('edit-in-plan',editor);await h.prop('Change importance').press('Enter');
  await action('Should do').press('Space');
  assert.equal(await editor.locator('.task-necessity').getAttribute('data-importance'),'Should do');
  await action('Cancel').click();await expand(false,'Plan');
  assert.deepEqual(await stored(0),saved);
}
