import assert from 'node:assert/strict';
import {project,attachment,attached} from '../standalone/fixture.mjs';

export async function location(h){
  const {result,page,editor,action,title,label,shot,stored,change,viewport,stable}=h;
  const proof=result.behavior,src=action('Task location');
  await viewport(440,670);await title(3).press('Enter');await stable();
  proof.long=await src.getAttribute('aria-description');
  assert.match(proof.long,/Forest survey.*Northern station.*Seasonal measurements.*Archived comparison/);
  const target=src.locator(':scope > .task-route-part');
  assert.match(await target.innerText(),/Archived comparison/);
  await src.hover();assert.equal(await target.evaluate(n=>getComputedStyle(n).textDecorationLine),'underline');
  await shot('route-hover',editor,{pointer:true});
  await page.mouse.move(1,1);await label('Title').press('Tab');await stable();
  assert.ok(await src.evaluate(n=>n.matches(':focus-visible')));
  assert.equal(await src.getAttribute('data-route'),proof.long.split(' · ')[1]);
  assert.ok(await src.evaluate(n=>n.scrollWidth===n.clientWidth));
  await shot('route-key',editor);
  await action('Cancel').press('Enter');await viewport();
  const physical=await stored(6);
  await change('workspace','detach',{project,folder:attachment});
  const old=await stored(7);assert.equal(old.owner,project);assert.equal(old.missingLocation,attached);
  await title(7).press('Enter');
  proof.missing=await src.getAttribute('aria-description');
  assert.match(proof.missing,/Location unavailable.*Forest survey.*Research.*Methods.md/);
  await shot('missing',editor);
  await src.press('Enter');await action('Select location').press('Enter');
  assert.equal(await src.getAttribute('data-route'),'Forest survey');
  await action('Cancel').click();await editor.waitFor({state:'detached'});
  assert.deepEqual(await stored(7),old);
  await title(7).press('Enter');await src.press('Enter');await action('Select location').press('Enter');
  await action('Save').click();await editor.waitFor({state:'detached'});
  const repaired=await stored(7);
  assert.equal(repaired.location,'');assert.equal(repaired.owner,project);assert.ok(!repaired.missingLocation);
  assert.deepEqual(await stored(6),physical);
  proof.repaired={owner:repaired.owner,location:repaired.location,unchangedResource:physical.location};
}
