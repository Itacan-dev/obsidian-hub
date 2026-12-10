import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {identity} from '../../../phase-4h/implementation-review/measure.mjs';
import {makeReports,project,historical} from '../fixture.mjs';
import {desktop} from './desktop.mjs';

const out=path.dirname(fileURLToPath(import.meta.url)),temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-report-final-'));
const dir=path.join(temp,'Field library'),result={themes:{}};
let session;
try {
  await makeReports(dir);
  session=await desktop(temp,dir);
  const {app,page,button,action,dialog}=session;
  const {served,electron}=await identity(page,app);Object.assign(result,{served,electron});
  const read=async()=>JSON.parse(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8')).reports.find(r=>r.day===historical && r.owner===project);
  const original=await read();
  const cell=page.locator('.heat-day[data-day="'+historical+'"]');
  const card=()=>dialog().locator('[data-owner="'+project+'"]'),note=()=>card().getByRole('textbox');
  async function editor(){await cell.press('Enter');await action('Edit progress').click();
    if(!await card().evaluate(n=>n.open))await card().locator('summary').first().press('Enter');}
  for(const [key,theme] of [['light','Classic Light'],['dark','Classic Dark']]){
    await button('Settings').click();
    await dialog().getByLabel('Theme',{exact:true}).selectOption(theme);
    const save=action('Save settings');await (await save.count()?save:action('Close dialog')).click();
    await cell.press('Enter');
    const date=dialog().locator('.report-date');
    assert.equal(await date.textContent(),'9 December 2026');
    const measure=()=>date.evaluate(n=>({size:getComputedStyle(n).fontSize,weight:getComputedStyle(n).fontWeight,
      rightGap:Math.round(n.parentNode.getBoundingClientRect().right-n.getBoundingClientRect().right)}));
    const baseline=await measure();
    await dialog().evaluate(n=>n.style.setProperty('--report-date-font','700 21px/1.2 sans-serif'));
    assert.equal((await measure()).size,'21px');await dialog().evaluate(n=>n.style.removeProperty('--report-date-font'));
    assert.deepEqual(await measure(),baseline);
    await page.mouse.move(1,1);await page.screenshot({path:path.join(out,key+'-viewer.png')});
    await action('Edit progress').click();
    if(!await card().evaluate(n=>n.open))await card().locator('summary').first().press('Enter');
    assert.ok(await note().isEditable());
    await note().fill('The water level prevented a second reading.');
    for(const n of [0,1,2,3,4]){
      const rating=button(String(n),card());
      if(await rating.getAttribute('aria-pressed')!=='true')await rating.press('Space');
      await rating.press('Space');assert.equal(await rating.getAttribute('aria-pressed'),'false');
      assert.equal(await note().inputValue(),'The water level prevented a second reading.');
    }
    await button('0',card()).press('Space');assert.ok(await note().isEditable());
    await page.screenshot({path:path.join(out,key+'-zero.png')});
    assert.deepEqual(await read(),original);await action('Cancel').click();assert.deepEqual(await read(),original);
    result.themes[theme]=baseline;
  }
  await editor();await note().fill('Updated reflection at zero.');await action('Save progress').click();await page.locator('dialog[open]').waitFor({state:'hidden'});
  let saved=await read();assert.equal(saved.score,0);assert.equal(saved.summary,'Updated reflection at zero.');assert.deepEqual(saved.evidence,original.evidence);
  await editor();await button('0',card()).click();await action('Save progress').click();await page.locator('dialog[open]').waitFor({state:'hidden'});
  saved=await read();assert.equal(saved.score,null);assert.equal(saved.summary,'Updated reflection at zero.');
  await editor();await note().fill('');await action('Save progress').click();await page.locator('dialog[open]').waitFor({state:'hidden'});assert.equal(await read(),undefined);
  await button('Create progress report').click();await action('Choose report date').click();await dialog().getByLabel('Report date').fill(historical);
  await action('Use date').click();await dialog().locator('time[datetime="'+historical+'"]').waitFor();await action('Cancel').click();
  assert.deepEqual(session.errors,[]);
  Object.assign(result,{ratingsToggled:[0,1,2,3,4],draftAndCancel:true,storedZero:true,storedUnratedReflection:true,explicitDeletion:true,historicalEvidenceUnchanged:true,dateChooser:true,rendererErrors:session.errors});
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2)+'\n');
  console.log('Report refinement passed in both themes.');
} finally {if(session)await session.stop();await fs.rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:180});}
