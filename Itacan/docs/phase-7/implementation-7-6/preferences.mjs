import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {project,research} from '../implementation-7-5/fixture.mjs';

const portable={theme:'Classic Dark',accent:'Blue',textSize:'Large',density:'Compact',motion:'Reduced',editorMode:'source',
  saveMode:'manual',readingWidth:'Narrow',projectSort:'Category',homeTaskGrouping:'Workspace',workspaceTaskGrouping:'Due date',filesPreviewOpen:false,musicEnabled:true};
const focus=locator=>locator.evaluate(n=>document.activeElement===n);
async function files(s,owner){
  await s.page.locator('.home .collection-card[data-path="'+owner+'"]').click();await s.button('Expand Files').click();
  await s.button('Collapse Files').waitFor();
  await s.page.waitForFunction(()=>!document.querySelector('[data-panel-moving]'));
  return s.page.locator('.file-preview-pane');
}
export async function preferenceChecks(s){
  const {settings,close,action,field,page,dialog,panel,dir,app,state,button,result}=s;
  await settings();const before=await state();
  await field('Accent colour').focus();
  await field('Accent colour').evaluate(n=>{for(const v of ['Forest','Amber','Blue']){n.value=v;n.dispatchEvent(new Event('change',{bubbles:true}));}});
  await page.waitForFunction(()=>document.documentElement.dataset.accent==='Blue');
  assert.equal((await state()).settings.accent,'Blue');assert.ok(await focus(field('Accent colour')));
  const work=path.join(dir,'itacan-work.json'),held=path.join(dir,'held-for-review.json');
  await fs.rename(work,held);
  try{
    await field('Accent colour').selectOption('Plum');await action('Retry').waitFor();
    assert.equal(await field('Accent colour').inputValue(),'Blue');assert.equal(await page.locator('html').getAttribute('data-accent'),'Blue');
    result.checks.failedWrite=await dialog().locator('.setting-error-message:visible').textContent();
  }finally{await fs.rename(held,work);}
  await action('Retry').click();await page.waitForFunction(()=>document.documentElement.dataset.accent==='Plum');
  assert.equal((await state()).settings.accent,'Plum');
  // Explicit cover draft: invalid numeric input, native validation, retry and cancel.
  await action('Edit covers').click();
  const morning=dialog().getByRole('group',{name:'Morning',exact:true});
  await morning.getByLabel('Vertical position (%)').fill('101');await action('Save covers').click();
  assert.equal(await morning.getByLabel('Vertical position (%)').evaluate(n=>n.validity.rangeOverflow),true);
  await morning.getByLabel('Vertical position (%)').fill('61');await morning.getByLabel('Bundled image').selectOption('research');
  await close('Save covers');assert.equal((await state()).settings.covers.Morning.position,61);
  await action('Edit covers').click();await morning.getByLabel('Vertical position (%)').fill('');await close('Cancel');
  await action('Restore defaults').click();await dialog().getByText(/Your Home covers are kept/).waitFor();await close('Cancel');
  assert.equal((await state()).settings.accent,'Plum');
  await action('Restore defaults').click();await close('Restore defaults');await page.waitForFunction(()=>document.documentElement.dataset.theme==='Classic Light');
  assert.equal((await state()).settings.covers.Morning.position,61);
  for(const [label,value] of [['Theme','Classic Dark'],['Accent colour','Blue'],['Text size','Large'],['Density','Compact'],['Motion','Reduced']])
    await field(label).selectOption(value);
  await action('Editing').click();for(const [name,v] of [['Default document mode','source'],['Saving','manual'],['Reading width','Narrow']])await field(name).selectOption(v);
  await action('Restore defaults').click();await close('Restore defaults');
  await page.waitForFunction(()=>document.documentElement.dataset.readingWidth==='Standard');
  let saved=await state();assert.equal(saved.settings.saveMode,'auto');assert.equal(saved.settings.theme,'Classic Dark');
  for(const [name,v] of [['Default document mode','source'],['Saving','manual'],['Reading width','Narrow']])await field(name).selectOption(v);
  await action('Workspaces').click();await field('Project sorting').selectOption('Alphabetical');
  await action('New category').click();await field('Category name').fill('Unsaved category');await close('Cancel');
  assert.deepEqual((await state()).projectCategories,before.projectCategories);
  await action('New category').click();await field('Category name').fill('Hydrology');await close('Create category');
  await action('Edit Hydrology').click();await field('Category name').fill('Tides');await close('Cancel');assert.ok(await action('Edit Hydrology').isVisible());
  await action('Edit Hydrology').click();await field('Category name').fill('Wetlands');await close('Save category');
  await action('Delete Wetlands').click();await close('Cancel');
  assert.ok(await action('Delete Field studies').isDisabled());
  const categories=(await state()).projectCategories;
  await action('Restore defaults').click();await close('Restore defaults');
  assert.deepEqual((await state()).projectCategories,categories);await field('Project sorting').selectOption('Category');
  await action('Tasks').click();await field('Home task grouping').selectOption('Workspace');await field('Workspace task grouping').selectOption('Due date');
  await action('Restore defaults').click();await close('Restore defaults');
  await page.waitForFunction(()=>document.querySelector('[aria-label="Home task grouping"]').value==='No grouping');
  saved=await state();assert.equal(saved.settings.workspaceTaskGrouping,'No grouping');assert.equal(saved.settings.projectSort,'Category');
  await field('Home task grouping').selectOption('Workspace');await field('Workspace task grouping').selectOption('Due date');
  await action('Files & Data').click();await field('Show preview in expanded Files').uncheck();
  await action('Restore defaults').click();await close('Restore defaults');
  await page.waitForFunction(()=>document.querySelector('[aria-label="Show preview in expanded Files"]').checked);
  await field('Show preview in expanded Files').uncheck();assert.equal((await state()).settings.homeTaskGrouping,'Workspace');
  await action('Shortcuts').click();await action('Manage websites').click();await action('Add website').click();
  const url=dialog().getByLabel('Address',{exact:true}).last();
  await dialog().getByLabel('Name',{exact:true}).last().fill('Tidal charts');await url.fill('invalid');
  await action('Save websites').click();assert.ok(await url.evaluate(n=>n.validity.typeMismatch));
  await url.fill('file:///local');await action('Save websites').click();await dialog().locator('.form-error:not(:empty)').waitFor();
  await url.fill('https://example.invalid/tides');await close('Save websites');
  await app.evaluate(({shell})=>{shell.openExternal=async url=>{globalThis.reviewWebsite=url;};});
  await action('Tidal charts').click();assert.equal(await app.evaluate(()=>globalThis.reviewWebsite),'https://example.invalid/tides');
  await action('Edit bindings').click();await field('Quick Add').press('Control+s');await action('Save bindings').click();
  await dialog().getByText(/already assigned/).waitFor();assert.equal((await state()).settings.shortcuts?.quickAdd,undefined);
  await field('Quick Add').press('Control+Alt+i');await close('Save bindings');
  await action('Restore defaults').click();await close('Restore defaults');
  await panel().getByText('Mod+Shift+Space',{exact:true}).waitFor();assert.equal((await state()).settings.websites.length,2);
  await action('Edit bindings').click();await field('Quick Add').press('Control+Alt+i');await close('Save bindings');
  await action('Device overrides').click();await action('Edit overrides').click();
  await field('Open settings override').press('Control+Alt+i');await action('Save bindings').click();await dialog().getByText(/already assigned/).waitFor();
  await field('Open settings override').press('Control+Alt+j');await close('Save bindings');
  await app.evaluate(({dialog,shell})=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[process.execPath]});shell.openPath=async target=>{globalThis.reviewApp=target;return '';};});
  await action('Choose application').click();
  const appButton=panel().locator('.settings-apps .section-heading .button').first();
  await appButton.click();assert.ok(await app.evaluate(()=>globalThis.reviewApp===process.execPath));
  await panel().getByRole('button',{name:/^Remove /}).click();await close('Cancel');assert.ok(await appButton.isVisible());
  await action('Restore defaults').click();await close('Restore defaults');await panel().getByText('Library · Mod+,',{exact:true}).waitFor();
  assert.ok(await appButton.isVisible());assert.equal((await state()).settings.shortcuts.quickAdd,'Mod+Alt+I');
  await action('Edit overrides').click();await field('Open settings override').press('Control+Alt+j');await close('Save bindings');
  await action('Music').click();await action('Restore defaults').click();await close('Restore defaults');await action('Open music player').waitFor({state:'hidden'});
  await field('Local music player').selectOption('Enabled');await action('Open music player').click();await field('Volume').waitFor();await close('Close');
  await close();await page.keyboard.press('Control+Alt+j');await panel().getByRole('heading',{name:'Appearance',exact:true}).waitFor();await close();
  await page.keyboard.press('Control+Alt+i');await field('Capture text').waitFor();await close();
  const stored=await state();for(const [k,v] of Object.entries(portable))assert.equal(stored.settings[k],v,k);
  assert.equal(stored.settings.shortcuts.settings,'Mod+,');assert.equal(stored.settings.shortcuts.quickAdd,'Mod+Alt+I');
  assert.ok(!JSON.stringify(stored.settings).includes('Mod+Alt+J'));
  const preview=await files(s,project);assert.ok(await preview.isHidden());
  await page.locator('.file-list').press('Shift+F10');await page.getByRole('menuitem',{name:'Show file preview',exact:true}).click();
  await preview.waitFor();
  await settings('Files & Data');await field('Show preview in expanded Files').check();await field('Show preview in expanded Files').uncheck();await close();
  assert.ok(await preview.isVisible());
  await button('Home').click();assert.ok(await (await files(s,research)).isHidden());await button('Home').click();
  result.checks.preferences={portable,rapidAccent:['Forest','Amber','Blue'],rollback:'Blue',retry:'Plum',cover:stored.settings.covers.Morning,
    websites:stored.settings.websites,portableBinding:stored.settings.shortcuts.quickAdd,localOverride:'Mod+Alt+J',categories:categories.map(c=>c.name),
    shortcutsAndSitesTransactional:true,guardedCategoryDelete:true,localLauncher:true,musicPlayer:true,previewOverride:project,
    scopedDefaults:['Appearance','Editing','Workspaces','Tasks','Files & Data','Shortcuts','Device overrides','Music']};
}

export async function reopenChecks(s,fresh){
  const {page,settings,action,close,field,state,result}=s;
  const stored=await state();for(const [k,v] of Object.entries(portable))assert.equal(stored.settings[k],v,k);
  for(const k of ['theme','accent','textSize','density','motion','readingWidth'])assert.equal(await page.locator('html').evaluate((n,k)=>n.dataset[k],k),portable[k]);
  if(!fresh){
    await page.keyboard.press('Control+Alt+j');await action('Editing').click();
    assert.equal(await field('Saving').inputValue(),'manual');assert.equal(await field('Default document mode').inputValue(),'source');await close();
    assert.ok(await (await files(s,project)).isHidden());await s.button('Home').click();
  }else{
    await page.keyboard.press('Control+Alt+j');assert.equal(await page.locator('dialog[open]').count(),0);
    await settings('Device overrides');await s.dialog().getByText('No applications configured.').waitFor();await close();
    await page.keyboard.press('Control+Alt+i');await field('Capture text').waitFor();await close();
  }
  result.checks[fresh?'freshDevice':'restart']={libraryAppearance:true,libraryEditing:true,deviceOverride:!fresh,previewOverrideCleared:!fresh};
}
