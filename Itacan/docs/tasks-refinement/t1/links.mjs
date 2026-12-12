import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {attached,attachment,project} from '../standalone/fixture.mjs';

export async function links(h){
  const {page,change,expand,summary,row,stable,stored,result,checkbox,group}=h;
  const first=await stored(0);
  await change('task','save',{...first,expected:first,steps:first.steps.map(s=>({...s,text:'Check the reading'}))});
  await change('plan','start',{newId:randomUUID(),operationId:randomUUID(),items:[0,7].map(i=>({kind:'task',ref:h.id(i)}))});
  await expand(true,'Plan');
  const area=page.locator('.plan-panel:visible'),face=row(0,area);
  await summary(0,area).press('Enter');
  const repeated=face.locator('.task-step-list input').nth(1),parent=face.locator('.task-row-title input');
  const proof=result.behavior;
  proof.focus=[];
  for(const control of [repeated,parent]){
    for(const done of [true,false]){
      await control.press('Space');
      await face.locator('[aria-disabled=true]').first().waitFor({state:'detached'});
      await stable();
      const saved=await stored(0);
      assert.equal(control===parent?saved.done:saved.steps[1].done,done);
      assert.ok(await control.evaluate(n=>document.activeElement===n));
      assert.ok(await face.locator('details').evaluate(n=>n.open));
      proof.focus.push({control:control===parent?'parent':'second matching label',done});
    }
  }
  await expand(false,'Plan');
  await page.locator('.collection-card[data-path="'+project+'"]').click();
  const files=page.locator('.workspace-work > .files').first().locator('.folder-browser');
  await files.locator('.file-tree > [data-folder="'+project+'"]').press('Enter');
  await files.locator('[data-tree-path="'+attachment+'"]').press('Enter');
  const file=files.locator('.file-row[data-path="'+attached+'"]');
  const marker=file.locator('.explorer-plan-marker[data-plan-level="indirect"]');
  await marker.waitFor();
  proof.marker=['indirect'];
  const original=await stored(7);
  for(const done of [true,false]){
    if(!done && !(await row(7).isVisible()))await group('Completed').press('Enter');
    await checkbox(7).press('Space');
    await file.waitFor();
    await marker.waitFor({state:done?'detached':'visible'});
    assert.deepEqual(await stored(7),{...original,done});
    proof.marker.push(done?'absent':'indirect');
  }
}
