import assert from 'node:assert/strict';

export async function railGesture(page) {
  const rail=page.locator('.desk-rail'), edge=page.getByRole('separator',{name:'Workspace rail width'});
  const toggle=page.locator('.rail-toggle'),filter=rail.getByRole('searchbox');
  const width=()=>rail.evaluate(n=>n.offsetWidth);
  const focused=control=>control.evaluate(n=>n===document.activeElement);
  const traces=[];
  async function drag(requests,expected,finish='release') {
    const start=await width(),box=await edge.boundingBox();
    const x=box.x+box.width/2,y=box.y+100;
    await page.mouse.move(x,y);await page.mouse.down();
    const samples=[];
    for (const raw of requests) {
      await page.mouse.move(x+raw-start,y);
      samples.push(await width());
      assert.equal(await edge.getAttribute('aria-valuenow'),String(samples.at(-1)));
      assert.ok(await edge.evaluate(n=>n.hasPointerCapture(1)));
    }
    assert.deepEqual(samples,expected);
    if (finish==='escape') await page.keyboard.press('Escape');
    if (finish==='cancel') await edge.dispatchEvent('pointercancel',{pointerId:1,isPrimary:true,bubbles:true});
    if (finish==='lost') await edge.evaluate(n=>n.releasePointerCapture(1));
    if (finish==='lost') await page.mouse.move(x+requests.at(-1)-start+1,y);
    await page.mouse.up();
    assert.equal(await edge.evaluate(n=>n.hasPointerCapture(1)),false);
    const end=await width();
    assert.equal(end,finish==='release' ? expected.at(-1) : start);
    traces.push({start,requests,samples,finish,end});
  }
  const full=await width();
  await drag([320,170,141,140,145,159,153,160,151,141,140,160,287],
    [320,170,170,0,0,0,0,170,170,170,0,170,287]);
  for (const method of ['escape','cancel','lost']) {
    await filter.focus();
    await drag([203,140], [203,0],method);
    assert.ok(await focused(filter));
  }
  await filter.focus();
  await drag([170,140],[170,0]);
  assert.ok(await focused(toggle));
  for (const method of ['escape','cancel']) {
    await drag([159,160,241],[0,170,241],method);
    assert.ok(await focused(toggle));
  }
  await toggle.press('Enter');assert.equal(await width(),287);
  await edge.press('Home');assert.ok(await focused(toggle));
  await drag([159,160,320],[0,170,320]);
  await edge.press('ArrowLeft');const half=await width();assert.equal(half,Math.round(full/2));
  await edge.press('ArrowLeft');assert.equal(await width(),0);assert.ok(await focused(toggle));
  await edge.press('ArrowRight');assert.equal(await width(),half);
  await edge.press('End');assert.equal(await width(),full);
  await drag([140],[0],'escape');
  assert.equal(await page.locator('.desk-grid').evaluate(n=>n.style.getPropertyValue('--rail-width')),'');
  await drag([480],[480]);
  await page.setViewportSize({width:680,height:740});
  const narrow=await width();assert.ok(narrow<480);
  await drag([440],[narrow]);await drag([140],[0]);
  await toggle.press('Space');assert.equal(await width(),narrow);
  await page.setViewportSize({width:1440,height:900});assert.equal(await width(),480);
  const grid=page.locator('.desk-grid');
  await grid.evaluate(n=>{
    n.style.setProperty('--desk-rail-min','185px');
    n.style.setProperty('--desk-rail-collapse','120px');
    n.style.setProperty('--desk-rail-reopen','150px');
  });
  await drag([140,120,149,150,287],[185,0,0,185,287]);
  await grid.evaluate(n=>{
    for(const key of ['min','collapse','reopen'])n.style.removeProperty('--desk-rail-'+key);
  });
  return {full,half,narrow,widePreference:480,traces};
}

export async function collapseByPointer(page) {
  const edge=page.getByRole('separator',{name:'Workspace rail width'});
  const box=await edge.boundingBox(),width=Number(await edge.getAttribute('aria-valuenow'));
  const x=box.x+box.width/2,y=box.y+100;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+140-width,y,{steps:10});await page.mouse.up();
  assert.equal(await edge.getAttribute('aria-valuetext'),'Closed');
}
