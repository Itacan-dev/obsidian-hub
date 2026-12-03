import assert from 'node:assert/strict';
import {trial} from './trials.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export async function checkPersistence({theme,page,btn,db,dlg,openLibrary,populated,task}) {
  const extra={focus:[],checkboxPreferences:[],roadmap:[]};
  await openLibrary('Choose a folder',populated);
  await btn('Canopy survey').click();
  const row=page.locator('.task-row').filter({has:btn(task)}).first();
  await row.getByRole('button',{name:task,exact:true}).click();
  await dlg().locator('.task-checklist summary').click();
  await db('Add step').click();
  const saveButton=db('Save');
  await saveButton.focus();await saveButton.press('Tab');await page.keyboard.press('Shift+Tab');
  assert.ok(await saveButton.evaluate(e=>e.matches(':focus-visible')));
  for(const id of ['D','G']){
    await trial(page,id,'Keyboard-focused Save',extra.focus);
    const sample=extra.focus.at(-1);assert.ok(sample.before.focused.outline.includes('solid'));
    assert.ok(!sample.changed.includes('focused'));
  }
  const complete=dlg().getByRole('checkbox',{name:'Task complete',exact:true});
  for(const density of ['Comfortable','Compact']){
    for(const textSize of ['Standard','Large','Extra large']){
      for(const accent of ['Theme default','Blue']){
        await page.locator('html').evaluate((e,prefs)=>Object.assign(e.dataset,prefs),{density,textSize,accent});
        await complete.focus();await complete.press('Tab');await page.keyboard.press('Shift+Tab');
        for(const checked of [false,true]){
          if(await complete.isChecked()!==checked)await complete.press('Space');
          const measured=await complete.evaluate(e=>{
            const target=e.parentElement,css=getComputedStyle(target);
            return {glyph:[e.offsetWidth,e.offsetHeight],target:[target.offsetWidth,target.offsetHeight],
              focus:e.matches(':focus-visible'),outline:css.outline,offset:css.outlineOffset,checked:e.checked};
          });
          assert.deepEqual(measured.glyph,[13,13]);assert.deepEqual(measured.target,[24,24]);
          assert.ok(measured.focus && measured.checked===checked && measured.outline.endsWith('solid 2px') && measured.offset==='-2px');
          extra.checkboxPreferences.push({density,textSize,accent,...measured});
        }
      }
    }
  }
  await complete.press('Space');
  await page.locator('html').evaluate(e=>Object.assign(e.dataset,{density:'Comfortable',textSize:'Standard',accent:'Theme default'}));
  const step='Compare reference reading';
  await dlg().getByLabel('Step text').fill(step);
  await dlg().getByLabel('Step complete').press('Space');
  const note=Array.from({length:22},(_,index)=>'Measured plot '+(index+1)).join('\n');
  await db('Description').click();const area=dlg().getByRole('textbox',{name:'Description'});await area.fill(note);
  await area.press('Control+End');assert.ok(await area.evaluate(e=>e.scrollTop>0));await db('Apply').click();
  await db('Repeat task').click();
  const number=dlg().getByLabel('Repeat interval');await number.fill('2');await number.scrollIntoViewIfNeeded();
  const cdp=await page.context().newCDPSession(page);
  try{
    const {root}=await cdp.send('DOM.getDocument');
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'dialog[open] input[type=number]'});
    const {node}=await cdp.send('DOM.describeNode',{nodeId,depth:-1,pierce:true});
    function spin(n){return n.attributes?.includes('-webkit-inner-spin-button')?n:[...(n.children||[]),...(n.shadowRoots||[])].map(spin).find(Boolean);}
    const {model}=await cdp.send('DOM.getBoxModel',{backendNodeId:spin(node).backendNodeId});
    const [x,y]=model.content;const upX=x+model.width/2,upY=y+model.height/4;
    await page.mouse.move(upX,upY);await number.screenshot({path:fileURLToPath(new URL('after/'+theme+'/number-stepper.png',import.meta.url))});
    await page.mouse.click(upX,upY);assert.equal(await number.inputValue(),'3');
  } finally {await cdp.detach();}
  await page.keyboard.press('Escape');
  await db('Start date').click();const date=dlg().locator('input[type=date]:visible'),time=dlg().locator('input[type=time]:visible');
  assert.ok(await time.isDisabled());await date.fill('2026-11-27');await time.fill('09:45');await db('Apply').click();
  await db('Save').click();
  await dlg().waitFor({state:'hidden'});
  const disk=async()=>JSON.parse(await fs.readFile(path.join(populated,'itacan-work.json'),'utf8'));
  const savedTask=async()=>(await disk()).tasks.find(t=>t.title===task);
  assert.equal((await savedTask()).steps[0].done,true);
  await row.locator('.task-row-steps summary').click();
  const stepBox=row.getByRole('checkbox',{name:step});
  await stepBox.locator('xpath=ancestor::label').click({position:{x:2,y:2}});
  await row.getByText('Steps · 0/1',{exact:true}).waitFor();
  assert.equal((await savedTask()).steps[0].done,false);
  await stepBox.press('Space');await row.getByText('Steps · 1/1',{exact:true}).waitFor();
  const openOrder=()=>page.locator('.task-list > div:not([hidden]) .task-row-title button:visible').allTextContents();
  const original=await openOrder();
  assert.ok(original.includes(task));
  const once=async()=>page.evaluate(()=>{window.reviewCheckboxChanges=0;
    document.addEventListener('change',e=>{if(e.target.type==='checkbox')window.reviewCheckboxChanges++;},true);});
  await once();
  await row.getByRole('checkbox',{name:'Complete '+task}).press('Space');
  const completed=page.locator('.task-list > details').filter({has:page.getByText('Completed (1)',{exact:true})});
  await completed.locator(':scope > summary').click();
  await completed.getByRole('checkbox',{name:'Reopen '+task}).waitFor();
  assert.equal(await page.evaluate(()=>window.reviewCheckboxChanges),1);
  assert.deepEqual(await openOrder(),original.filter(t=>t!==task));
  assert.equal((await savedTask()).done,true);
  await page.reload();await btn('Canopy survey').waitFor();await btn('Canopy survey').click();await btn('Roadmap').waitFor();
  const diskTask=await savedTask();assert.ok(diskTask.done&&diskTask.steps[0].done);
  assert.deepEqual([diskTask.start,diskTask.startTime,diskTask.description],['2026-11-27','09:45',note]);
  if(!await completed.evaluate(e=>e.open))await completed.locator(':scope > summary').click();
  await completed.getByRole('checkbox',{name:'Reopen '+task}).uncheck();
  await row.getByRole('checkbox',{name:'Complete '+task}).waitFor();
  assert.deepEqual(await openOrder(),original);
  await btn('Roadmap').click();
  const titles={milestone:'Meter checked',phase:'Field week'};
  for(const [kind,title] of Object.entries(titles)) {
    await db('Add '+kind).click();await dlg().getByLabel('Name',{exact:true}).fill(title);
    await dlg().getByLabel(kind==='phase'?'Start date':'Milestone date').fill('2026-11-28');
    if(kind==='phase'){
      await dlg().getByLabel('End date').fill('2026-12-01');await dlg().locator('details summary').click();
      await dlg().getByRole('checkbox',{name:task,exact:true}).press('Space');
    }else await dlg().getByRole('checkbox',{name:'Milestone achieved'}).press('Space');
    const viewport=page.viewportSize()||await page.evaluate(()=>({width:innerWidth,height:innerHeight}));
    const originalPrefs=await page.locator('html').evaluate(e=>[e.dataset.textSize,e.dataset.density]);
    for(const narrow of [false,true]){
      if(narrow){
        await page.setViewportSize({width:380,height:650});
        await page.locator('html').evaluate(e=>{e.dataset.textSize='Extra large';e.dataset.density='Compact';});
      }
      await db('Save').scrollIntoViewIfNeeded();
      const bounds=await dlg().evaluate(d=>{
        const body=d.querySelector('.dialog-body'),buttons=[...d.querySelectorAll('footer button')].map(e=>{
          const r=e.getBoundingClientRect();return [e.textContent,r.width,r.bottom];});
        return {buttons,fields:[...body.querySelectorAll('.field input')].map(e=>e.labels[0].textContent),
          dateHeight:body.querySelector('input[type=date]').getBoundingClientRect().height,
          body:[body.clientHeight,body.scrollHeight],viewport:[innerWidth,innerHeight],textSize:document.documentElement.dataset.textSize};
      });
      assert.ok(bounds.buttons.every(b=>b[2]<=bounds.viewport[1] && b[1]>0));
      assert.ok(Math.abs(bounds.buttons[0][1]-bounds.buttons[1][1])<1);
      assert.equal(bounds.fields[0],'Name');extra.roadmap.push({kind,...bounds});
    }
    await page.setViewportSize(viewport);
    await page.locator('html').evaluate((e,[text,density])=>{e.dataset.textSize=text;e.dataset.density=density;},originalPrefs);
    await db('Save').click();await db(title).waitFor();
  }
  const items=(await disk()).roadmaps['Projects/Canopy survey'];
  assert.equal(items.find(i=>i.kind==='milestone').achieved,true);
  assert.deepEqual(items.find(i=>i.kind==='phase').taskIds,[diskTask.id]);
  await db('Done').click();await btn('Home').click();await btn('Literature').click();
  const group=page.locator('.scoped-search'),scope=group.locator('select'),search=group.locator('input');
  await scope.selectOption('workspace');await search.fill('Sampling');
  const option=group.locator('.search-results').getByRole('option').first();await option.waitFor();await search.press('ArrowDown');
  assert.match(await option.innerText(),/Sampling handbook/);
  assert.equal(await option.getAttribute('aria-selected'),'true');
  await search.press('Enter');await page.getByRole('heading',{name:'Sampling handbook',exact:true}).waitFor();
  await fs.writeFile(new URL('after/'+theme+'/workflow.json',import.meta.url),JSON.stringify(extra,null,2)+'\n');
  console.log(theme,'passed step save and row toggle, completion order and reload, Roadmap stored checkboxes and Resource scope/result activation.');
}
