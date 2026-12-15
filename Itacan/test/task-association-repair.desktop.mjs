// From Itacan after building. Exercise committed records and the existing commands
// on the still-mounted screen, including two records rewritten by one rename.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fixture} from '../docs/task-association-routes/evidence/fixture.mjs';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';

for(const theme of ['Classic Light','Classic Dark']){
  const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-routes-repair-'));
  const library=path.join(tmp,'Library');
  let run;
  try{
    const tasks=await fixture(library,theme);
    run=await desktop(tmp,library);
    const {page,button,action,dialog}=run;
    console.log(theme);
    await page.emulateMedia({reducedMotion:'reduce'});
    const panel=page.locator('.work-panel:visible:has(> .task-list)').first();
    const row=i=>panel.locator('.task-row[data-id="'+tasks[i].id+'"]');
    const route=i=>row(i).locator('.task-row-location');
    const full=i=>route(i).getAttribute('aria-description');
    const file=name=>page.getByRole('option').filter({has:page.getByText(name,{exact:true})});
    const menu=name=>page.getByRole('menuitem',{name,exact:true});
    const home=async()=>{await button('Home').click();await page.locator('.project-grid').waitFor();await row(0).waitFor();};
    const source=async i=>JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8')).tasks.find(t=>t.id===tasks[i].id);
    await route(0).press('Enter');
    await page.locator('[data-folder="Projects/Forest survey/Fieldwork"]').first().click();
    await file('Canopy.md').click({button:'right'});await menu('Rename').click();
    const field=page.getByRole('textbox',{name:'Item name'});
    await field.fill('Needles.md');await field.press('Enter');await file('Needles.md').waitFor();
    const renamed='Projects/Forest survey/Fieldwork/Needles.md';
    for(const i of [1,2]){
      assert.equal((await source(i)).location,renamed);
      assert.match(await full(i),/Fieldwork \/ Needles\.md/);
      assert.match(await route(i).innerText(),/Needles\.md/);
    }
    await route(2).press('Enter');
    await page.locator('.desk .document-tab button[data-path="'+renamed+'"]').waitFor();
    console.log('PASS rename updates two records, labels, descriptions and active command');
    await home();
    await page.locator('button[data-path="Projects/Forest survey"]').first().click({button:'right'});
    await menu('Detach Resources/Research/Papers').click();
    const relink=button('Relink',row(4));await relink.waitFor();
    assert.equal((await source(4)).missingLocation,tasks[4].location);
    assert.match(await full(4),/Location unavailable/);
    assert.match(await route(4).innerText(),/Location unavailable/);
    assert.equal(await route(4).evaluate(n=>n.getAttribute('role')),'note');
    assert.equal(await route(8).evaluate(n=>n.tagName),'BUTTON');
    assert.equal((await source(8)).location,tasks[8].location);
    await relink.press('Enter');await action('Fieldwork').click();
    await action('Needles.md').click();await action('Select location').click();
    await relink.waitFor({state:'detached'});
    assert.equal((await source(4)).location,renamed);
    assert.match(await full(4),/Needles\.md/);
    await route(4).press('Enter');
    await page.locator('.desk .document-tab button[data-path="'+renamed+'"]').waitFor();
    await home();await route(8).press('Enter');
    await page.locator('.desk .document-tab button[data-path="'+tasks[8].location+'"]').waitFor();
    assert.equal(await page.locator('.desk-rail [data-folder]').first().getAttribute('data-folder'),'Resources/Research');
    console.log('PASS detach exposes Relink immediately, repair navigates, Resource source still opens');
    await home();
    await page.locator('button[data-path="Projects/Forest survey"]').first().click({button:'right'});
    await menu('Attach Resource folder').click();
    await dialog().getByLabel('Resource',{exact:true}).selectOption('Research');
    await action('Papers').click();await action('Attach folder').click();
    await dialog().waitFor({state:'hidden'});
    await route(0).press('Enter');await page.locator('[data-folder="Projects/Forest survey"]').first().waitFor();await row(8).waitFor();
    const still=await route(0).elementHandle();
    await row(3).locator('.task-heading-text button').press('Shift+F10');
    await menu('Delete').click();await action('Delete').click();await row(3).waitFor({state:'detached'});
    const labels=()=>route(0).locator('.task-route-part').allTextContents();
    assert.deepEqual(await labels(),['Structure']);
    await button('Add task',panel).click();await dialog().getByLabel('Title',{exact:true}).fill('Restore the west route');
    await action('Task location').click();
    await action('Return to Forest survey').click();
    for(const name of ['West','Plans','Drawings','Structure','Select location','Add task'])await action(name).click();
    await button('Restore the west route',panel).waitFor();
    assert.deepEqual(await labels(),['East','…','Structure']);
    assert.ok(await still.evaluate(n=>n.isConnected));
    console.log('PASS reattach, delete and create update surviving control in place');
    await page.locator('[data-folder="Projects/Forest survey/Fieldwork"]').first().click();
    await file('Needles.md').click({button:'right'});await menu('Move').click();
    for(const name of ['Forest survey','North','Choose'])await action(name).click();
    await file('Needles.md').waitFor({state:'detached'});
    const moved='Projects/Forest survey/North/Needles.md';
    for(const i of [1,2,4]){
      assert.equal((await source(i)).location,moved);
      assert.match(await full(i),/North \/ Needles\.md/);
    }
    assert.ok(await still.evaluate(n=>n.isConnected));
    await route(1).press('Enter');await page.locator('.desk .document-tab button[data-path="'+moved+'"]').waitFor();
    console.log('PASS move updates three live records and opens correct note');
    await home();await route(0).press('Enter');
    await page.locator('[data-folder="Projects/Forest survey"]').first().waitFor();
    await page.locator('[data-folder="Projects/Forest survey/North"]').first().click();
    await file('Needles.md').click({button:'right'});await menu('Delete').click();
    await action('Cancel').click();assert.match(await full(1),/North \/ Needles\.md/);
    await file('Needles.md').click({button:'right'});await menu('Delete').click();await action('Delete').click();
    await file('Needles.md').waitFor({state:'detached'});
    for(const i of [1,2,4]){
      await button('Relink',row(i)).waitFor();
      assert.equal((await source(i)).missingLocation,moved);
      assert.equal(await route(i).innerText(),'Location unavailable');
    }
    await home();
    await page.locator('button[data-path="Projects/River transects"]').first().click({button:'right'});
    await menu('Move to Shelved').click();await row(5).waitFor({state:'detached'});
    assert.equal(await row(10).count(),0);
    console.log('PASS cancel leaves bindings, trash exposes repair, status removes hidden and visible peers');
    assert.deepEqual(run.errors,[]);
  }finally{
    await run?.stop();
    await fs.rm(tmp,{recursive:true,force:true,maxRetries:4});
  }
}
