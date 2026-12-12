import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import {project,resource} from '../standalone/fixture.mjs';

export async function session(h){
  const {result,page,editor,button,title,action,label,prop,shot,state,dir,stable,run}=h;
  const proof=result.behavior,initial=await state();
  await button('Add task').press('Enter');
  await label('Title').fill('Review new plots');
  await action('Add task').press('Enter');await editor.waitFor({state:'detached'});
  const root=(await state()).tasks.at(-1);
  assert.equal(root.owner,project);assert.equal(root.location,'');
  await title(6).press('Enter');
  const src=action('Task location');
  assert.match(await src.getAttribute('aria-description'),/Research \/ Papers \/ Methods.md/);
  await src.press('Enter');await action('Return to Research').press('Enter');
  await action('Select location').press('Enter');await shot('resource-root',editor);
  await run.app.evaluate(()=>{
    const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
    globalThis.reviewWrites=0;
    fs.rename=async function(from,to){
      if(to.endsWith('itacan-work.json'))globalThis.reviewWrites++;
      return rename.call(this,from,to);
    };
  });
  await action('Save').evaluate(n=>{n.click();n.click();});
  await editor.waitFor({state:'detached'});await stable();
  proof.writes=await run.app.evaluate(()=>globalThis.reviewWrites);assert.equal(proof.writes,1);
  const saved=await state(),changed=await h.stored(6);
  assert.deepEqual(changed,{...initial.tasks[6],owner:resource,location:''});
  proof.roots=[root,changed].map(({owner,location})=>({owner,location}));
  await title(0).press('Enter');await label('Title').fill('Stale edit');
  await prop('Change due date').press('Enter');await action('Remove due date').click();
  // Change the real main-process session under a still-mounted editor.
  const second=path.join(path.dirname(dir),'Second');
  await fs.mkdir(second);
  await run.app.evaluate(({dialog},next)=>{
    const original=dialog.showOpenDialog;
    dialog.showOpenDialog=async()=>{dialog.showOpenDialog=original;return {canceled:false,filePaths:[next]};};
  },second);
  await page.evaluate(()=>window.itacan.chooseLibrary('open'));
  await action('Save').press('Enter');await editor.getByText(/library changed/i).waitFor();
  proof.guard=await editor.locator('.form-error').innerText();await shot('session',editor);
  assert.equal(await label('Title').inputValue(),'Stale edit');
  assert.deepEqual((await state()).tasks,saved.tasks);
  const next=await page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));
  assert.equal(next.tasks.length,0);
  await action('Cancel').press('Enter');await editor.waitFor({state:'detached'});
}
