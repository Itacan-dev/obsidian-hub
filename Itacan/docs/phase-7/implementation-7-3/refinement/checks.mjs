import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

export async function presentations(name,{page,theme,edit,dialog,label,db,prop,face,src,shot,focus,stored,local,results}){
  const key=name.endsWith('Dark')?'dark-':'light-';
  await theme(name);await edit();
  const before=await stored(),step=label('Step text').last();
  await step.fill('Compare the upstream and downstream readings and record the gauge height at each sampling station.');
  await db('Add step').focus();
  const rect=await step.boundingBox();
  const paint=()=>step.evaluate(e=>[getComputedStyle(e).borderTopColor,getComputedStyle(e).backgroundColor]);
  assert.deepEqual(await paint(),['rgba(0, 0, 0, 0)','rgba(0, 0, 0, 0)']);
  await step.focus();assert.deepEqual(await step.boundingBox(),rect);assert.notEqual((await paint())[0],'rgba(0, 0, 0, 0)');
  assert.ok(rect.height>(await label('Step text').first().boundingBox()).height);
  await shot(key+'steps');
  await face().locator('summary').click();await prop('Change importance').press('Enter');
  assert.ok(await focus(db('Should do')));
  const widths=[];
  for(const option of ['None','Must do','Should do']){
    const button=db(option);await button.press('Space');assert.equal(await button.getAttribute('aria-pressed'),'true');
    widths.push((await button.boundingBox()).width);
    const stripe=face().locator('.task-necessity');
    if(option==='None')assert.equal(await stripe.count(),0);
    else {
      assert.equal(await stripe.getAttribute('aria-label'),option);
      assert.equal(await button.locator('.task-importance-mark').evaluate(e=>getComputedStyle(e).color),
        await stripe.evaluate(e=>getComputedStyle(e).color));
    }
  }
  assert.ok(Math.max(...widths)-Math.min(...widths)<1);await shot(key+'importance');
  await src().press('Enter');await db('Return to River transects').press('Enter');await db('Research / Field records').waitFor();
  assert.ok(await db('Research / Field records').locator('[data-intent=discloseClosed]').isVisible());
  assert.equal(await label('Filter').getAttribute('placeholder'),'Filter destinations…');
  await shot(key+'destination');await db('Cancel').press('Enter');await db('Cancel').press('Enter');
  await theme(name,'Extra large');await page.setViewportSize({width:480,height:620});await edit();
  await src().press('Enter');await db('Return to River transects').press('Enter');
  await dialog().locator('.picker-list [data-path="'+local+'"]').press('Enter');await db('Station 29.md').waitFor();
  await shot(key+'constrained-destination');
  const footer=await dialog().locator('footer').boundingBox();
  await dialog().locator('.picker-list button').first().press('End');
  assert.ok(await focus(dialog().locator('.picker-list button').last()));assert.deepEqual(await dialog().locator('footer').boundingBox(),footer);
  await db('Cancel').press('Enter');
  await label('Title').fill('Compare gauge readings across the upstream, central and downstream transects before the next field survey');
  for(const text of ['Check the reference table','Inspect the northern gauge','Record the upstream reading','Cross-check the water line','Photograph the bank','Compare the downstream reading','Log the final observation']){
    await db('Add step').click();await label('Step text').last().fill(text);
  }
  await prop('Change due date').press('Enter');assert.ok(await focus(label('Due date')));
  const body=dialog().locator('.task-form'),header=await dialog().locator('header').boundingBox(),edge=await dialog().locator('footer').boundingBox();
  const scroll=()=>body.evaluate(e=>e.scrollTop);
  assert.ok(await scroll()>0);
  await label('Due date').evaluate(e=>e.scrollIntoView({block:'end',container:'nearest'}));
  await shot(key+'constrained-property');
  await label('Step text').first().focus();await shot(key+'constrained-steps');
  await label('Title').focus();assert.deepEqual(await dialog().locator('header').boundingBox(),header);
  assert.deepEqual(await dialog().locator('footer').boundingBox(),edge);
  assert.ok(await body.evaluate(e=>e.scrollHeight>e.clientHeight && [...e.querySelectorAll('.task-preview,.task-properties')].every(n=>n.scrollHeight<=n.clientHeight+1)));
  await db('Cancel').press('Enter');assert.deepEqual((await stored()).tasks,before.tasks);assert.deepEqual((await stored()).activity,before.activity);
  await page.setViewportSize({width:1200,height:850});results.checks[key+'importanceWidths']=widths;
}

export async function collisions({page,library,project,results}){
  const name='Quick Add — 2026-12-05 10-00',dir=path.join(library,project);
  await fs.writeFile(path.join(dir,name+'.md'),'Original');
  await page.evaluate(async({folder,name})=>{
    const {library}=await window.itacan.home();
    await Promise.all(['One','Two'].map(text=>window.itacan.fileText(library.session,{folder,name,text,quick:true})));
  },{folder:project,name});
  const read=n=>fs.readFile(path.join(dir,n+'.md'),'utf8');
  assert.deepEqual((await Promise.all([read(name+' 2'),read(name+' 3')])).sort(),['One','Two']);
  const dialog=()=>page.locator('dialog[open]').last();
  const click=(label,area=dialog())=>area.getByRole('button',{name:label,exact:true}).click();
  await click('Quick Add',page);await dialog().getByLabel('Capture text').fill('Explicit note');
  await click('Send to Inbox');await click('Close dialog');await click('Inbox',page);await click('Create note…');
  await dialog().locator('.destination-workspace').press('ArrowDown');
  await page.getByRole('menuitemradio',{name:'River transects · Project',exact:true}).press('Enter');
  const field=dialog().getByLabel('Name',{exact:true});
  await field.fill(name);await click('Create note');await dialog().getByText(/already has that name/).waitFor();
  assert.equal(await field.inputValue(),name);assert.equal(await read(name),'Original');
  await field.fill('Field summary');await click('Create note');await dialog().getByText('No captures to show.').waitFor();
  assert.equal(await read('Field summary'),'Explicit note');await click('Close');
  results.checks.collisions={competingGeneratedSuffixes:[2,3],explicitCollisionRejected:true,originalPreserved:true,explicitRetrySucceeded:true};
}
