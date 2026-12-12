import assert from 'node:assert/strict';

export async function actions(h){
  const {run,page,row,shot,summary,title,checkbox,panel,label,action,list,stable,stored,result,change,group}=h;
  const r=row(0),info=r.locator('.task-description-toggle'),preview=page.locator('.task-description-preview:popover-open');
  const inline=r.locator('.task-description'),step=r.locator('.task-step-list input').nth(1);
  const proof=result.behavior;
  const hover=async()=>{
    await page.mouse.move(1,1);await stable();await info.hover();await preview.waitFor();
    assert.equal(await inline.isVisible(),false);
    assert.equal(await preview.evaluate(n=>getComputedStyle(n).pointerEvents),'none');
  };
  const hidden=()=>preview.waitFor({state:'detached'});
  const settled=async()=>{
    await r.locator('[aria-disabled=true]').first().waitFor({state:'detached'});await stable();
  };
  const trace=()=>step.evaluate(n=>{
    const target=n.parentElement,glyph=target.querySelector('svg:not([style])');
    const shown=[...target.querySelectorAll('svg')].filter(s=>s.getClientRects().length);
    return {checked:n.checked,disabled:n.disabled,focus:n.matches(':focus-visible'),hover:target.matches(':hover'),
      outline:getComputedStyle(target).outline,opacity:getComputedStyle(target).opacity,icons:shown.map(s=>s.dataset.intent),
      color:getComputedStyle(shown[0] || glyph).color,width:shown[0]?.getBoundingClientRect().width,scale:devicePixelRatio};
  });
  const pointer={pointer:true};
  await page.bringToFront();await page.mouse.click(1,1);
  const titleColor=()=>title(0).evaluate(n=>getComputedStyle(n).color);
  const normal=await titleColor();
  await info.hover();await stable();proof.rowHover=await r.evaluate(n=>getComputedStyle(n).backgroundColor);
  assert.notEqual(proof.rowHover,'rgba(0, 0, 0, 0)');assert.equal(await titleColor(),normal);
  await hover();await shot('preview',panel,pointer);
  proof.preview=await preview.boundingBox();
  await page.mouse.move(1,1);await hidden();
  await hover();await page.keyboard.press('Escape');await hidden();
  await hover();await list.evaluate(n=>n.scrollTop+=24);await hidden();await list.evaluate(n=>n.scrollTop=0);await stable();
  await hover();await info.click();await hidden();assert.ok(await inline.isVisible());
  await page.mouse.move(1,1);await info.press('Space');assert.ok(await inline.isHidden());
  await info.press('Enter');assert.ok(await inline.isVisible());await info.press('Enter');await inline.waitFor({state:'hidden'});
  await hover();await h.change('settings','save',{density:'Compact'});await hidden();
  await change('settings','save',{density:'Comfortable'});
  await hover();await h.button('Settings').click();await hidden();await page.keyboard.press('Escape');await stable();
  const t=await title(0).boundingBox();
  await title(0).click({position:{x:t.width-6,y:t.height/2}});
  assert.equal(await label('Title').inputValue(),(await stored(0)).title);
  await page.keyboard.press('Escape');await stable();
  assert.ok(await title(0).evaluate(n=>document.activeElement===n));
  proof.unusedTrack=t.width-6;
  await summary(0).press('Enter');await page.mouse.move(1,1);await stable();
  proof.open=await trace();
  await step.hover();await stable();proof.hover=await trace();assert.ok(proof.hover.hover);
  await shot('step-hover',r,pointer);
  await page.mouse.move(1,1);
  await step.press('Shift+Tab');await page.keyboard.press('Tab');await stable();
  proof.key=await trace();assert.ok(proof.key.focus);assert.match(proof.key.outline,/2px/);
  await shot('step-key',r);
  const clicks=()=>page.evaluate(()=>window.stepChanges);
  await r.evaluate(n=>{
    window.stepChanges=0;
    document.addEventListener('change',e=>{if(e.target.matches('.task-step-list input'))window.stepChanges++;},true);
  });
  await step.click();await settled();assert.equal(await clicks(),1);
  assert.ok((await stored(0)).steps[1].done);proof.checked=await trace();
  assert.deepEqual(proof.checked.icons,['taskStepDone']);
  assert.match(await summary(0).innerText(),/2 of 3 steps/);
  await r.locator('.task-step-text').nth(1).click();await settled();
  assert.equal(await clicks(),2);assert.equal((await stored(0)).steps[1].done,false);
  proof.singleActivations=await clicks();
  await page.mouse.move(1,1);await step.evaluate(n=>n.disabled=true);
  const disabledLabel=await r.locator('.task-step-text').nth(1).boundingBox();
  await page.mouse.click(disabledLabel.x+5,disabledLabel.y+5);assert.equal(await clicks(),2);
  proof.disabled=await trace();await shot('step-disabled',r);
  await step.evaluate(n=>n.disabled=false);
  await page.emulateMedia({forcedColors:'active'});
  await step.press('Shift+Tab');await page.keyboard.press('Tab');await stable();
  proof.forced=await trace();
  assert.ok(proof.forced.focus && await page.evaluate(()=>matchMedia('(forced-colors: active)').matches));
  await shot('forced',r);await page.emulateMedia({forcedColors:'none'});
  await change('settings','save',{textSize:'Extra large'});
  if(!await summary(0).evaluate(n=>n.parentNode.open))await summary(0).press('Enter');
  const zoom=factor=>run.app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(value),factor);
  await h.viewport(1600,1220);await zoom(1.25);await stable();
  proof.zoom=await trace();
  assert.equal(proof.zoom.width,16);assert.equal(proof.zoom.scale,1.25);
  await list.evaluate(n=>n.scrollTop=0);await shot('zoom',r,pointer);await zoom(1);await h.viewport();
  await group('Future').press('Enter');
  proof.range=await row(5).locator('.task-row-date').getAttribute('aria-label');
  assert.match(proof.range,/08:15.*17:00/);
  await shot('range',row(5));
  const one=await stored(2);
  await change('task','save',{...one,expected:one,steps:[{text:'Log one observation'}]});
  await summary(2).press('Enter');assert.equal(await summary(2).innerText(),'0 of 1 step');
  assert.equal(await row(2).locator('.task-step-list input').count(),1);
  proof.oneStep=await summary(2).innerText();
  await checkbox(2).press('Space');await panel.locator('[data-task-group="Completed"] .task-row[data-id="'+one.id+'"]').waitFor({state:'attached'});
  await stable();
  assert.ok((await stored(2)).done);
}
