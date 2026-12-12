// Drive the real document menu. Keep the archived desktop prefix line numbers stable.
import assert from 'node:assert/strict';

export async function selectMode(page,name,area=page) {
  await area.locator('.document-menu').click();
  const options=page.getByRole('menuitemradio');
  assert.deepEqual(await options.allTextContents(),['Read','Live Preview','Edit']);
  assert.equal(await page.locator('[role=menuitemradio][aria-checked=true]').count(),1);
  await page.getByRole('menuitemradio',{name,exact:true}).click();
  await area.locator(name==='Read'?'.prose:visible':name==='Live Preview'?'.source.is-live:visible':'.source:not(.is-live):visible').waitFor();
}

export async function contextualSave(page,area=page) {
  await area.locator('.document-menu').click();
  await page.getByRole('menuitem',{name:'Save',exact:true}).click();
}

export async function waitSaved(area) {
  const clean=area.locator('.save-status[data-state=saved]').first();
  await clean.waitFor({state:'attached'});
  assert.equal(await clean.textContent(),'');
  assert.ok(await clean.isHidden());
}
