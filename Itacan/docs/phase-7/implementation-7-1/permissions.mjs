import assert from 'node:assert/strict';

// Enter from expanded Files on the pledged Project and leave the same surface active.
export async function additionalPermissionChecks({page,btn,project,resource,attached}) {
  const settle=()=>page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
  await btn('Tasks').click();
  await settle();
  await btn('Add task').click();
  const editor=page.getByRole('dialog',{name:'Add task',exact:true});
  await editor.getByRole('button',{name:project,exact:true}).click();
  const picker=page.getByRole('dialog',{name:'Task location',exact:true});
  const choice=picker.getByLabel('Workspace',{exact:true});
  const owners=await choice.locator('option').evaluateAll(options=>options.map(option=>option.value));
  assert.deepEqual(owners,[project]);
  // The Resource's parent cannot be traversed. Its attached child is still actionable from the Project.
  await picker.getByRole('button',{name:'Research / '+attached.split('/').at(-1),exact:true}).press('Enter');
  const physical=attached+'/Reference table.md';
  await picker.getByRole('button',{name:'Reference table.md',exact:true}).press('Enter');
  assert.equal(await choice.inputValue(),project);
  assert.equal(await picker.getByRole('button',{name:resource,exact:true}).count(),0);
  await picker.getByRole('button',{name:'Choose',exact:true}).press('Enter');
  await editor.getByRole('button',{name:physical,exact:true}).press('Enter');
  assert.equal(await choice.inputValue(),project);
  await picker.getByRole('button',{name:'Cancel',exact:true}).press('Enter');
  await editor.getByRole('button',{name:'Cancel',exact:true}).press('Enter');
  await btn('Files').click();
  await settle();
  return {owners,logical:project,physical};
}
