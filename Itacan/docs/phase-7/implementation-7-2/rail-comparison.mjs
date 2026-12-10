import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';

// Playwright drives the real edge. Widths below the open floor are pointer positions.
async function drag(page, edge, widths, sample, finish='release') {
  const box=await edge.boundingBox();
  const start=await sample();
  const x=box.x+box.width/2, y=box.y+Math.min(120,box.height/2);
  await page.mouse.move(x,y);await page.mouse.down();
  const trace=[];
  for(const raw of widths) {
    await page.mouse.move(x+raw-start.width,y);
    trace.push({raw,...await sample()});
  }
  if(finish==='escape') await page.keyboard.press('Escape');
  if(finish==='cancel') await edge.evaluate(node=>{
    node.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,isPrimary:true,bubbles:true}));
  });
  await page.mouse.up();
  return {start,trace,end:await sample()};
}

export async function standaloneRail(page) {
  const edge=page.getByRole('separator',{name:'Workspace rail width'}),toggle=page.locator('.rail-toggle');
  const sample=()=>page.locator('.desk-rail').evaluate(n=>({width:n.offsetWidth,hidden:!n.offsetWidth}));
  const full=(await sample()).width;
  const sweep=await drag(page,edge,[320,170,141,140,159,160,287],sample);
  assert.deepEqual(sweep.trace.map(s=>s.width),[320,170,170,170,170,170,287]);
  for(const method of ['escape','cancel']) {
    const trial=await drag(page,edge,[205],sample,method);
    assert.deepEqual(trial.end,sweep.end,method);
  }
  await edge.focus();await edge.press('Home');
  assert.equal((await sample()).width,0);
  assert.ok(await toggle.evaluate(n=>n===document.activeElement));
  await toggle.press('Enter');assert.equal((await sample()).width,287);
  assert.ok(await toggle.evaluate(n=>n===document.activeElement));
  await edge.press('End');
  assert.equal((await sample()).width,full);
  await edge.press('ArrowLeft');const half=(await sample()).width;
  await edge.press('ArrowLeft');assert.equal((await sample()).width,0);
  await toggle.press('Space');assert.equal((await sample()).width,half);
  await edge.press('ArrowRight');assert.equal((await sample()).width,full);
  await drag(page,edge,[480],sample);
  await page.setViewportSize({width:680,height:740});
  const narrow=(await sample()).width;assert.ok(narrow<480);
  await page.setViewportSize({width:1440,height:900});
  assert.equal((await sample()).width,480);
  await page.setViewportSize({width:680,height:740});
  await drag(page,edge,[440],sample);
  await page.setViewportSize({width:1440,height:900});
  const afterConstrainedDrag=(await sample()).width;assert.equal(afterConstrainedDrag,narrow);
  await edge.dblclick();assert.equal((await sample()).width,full);
  await drag(page,edge,[287],sample);
  return {full,half,sweep,cancelledWidth:287,keyboardFocus:'rail toggle on close and reopen',widePreference:480,constrainedWidth:narrow,afterConstrainedDrag};
}

export async function prototypeRail(page,shot) {
  const dir='../.obsidian/plugins/hub-project-menu';
  const [source,css]=await Promise.all([fs.readFile(dir+'/lib/ui/note-rail.js','utf8'),fs.readFile(dir+'/styles.css','utf8')]);
  const start=css.indexOf('.hub-rail-overlay {'), end=css.indexOf('.hub-project-rail-pane[data-hub-rail-state="half"] :is',start);
  assert.ok(start>=0 && end>start);
  // Only icon, tooltip and theme bindings are adapted. Execute Hub's own sizing,
  // event handlers, capture, cancellation and keyboard logic against the mounted desk.
  await page.evaluate('(function(){const module={exports:{}};const require=name=>({' +
    '"./color-system":{ownColorRoot:()=>()=>{}},' +
    '"obsidian":{setIcon:(b,i)=>{b.textContent=i==="panel-left-open"?"›":"‹";}},'+
    '"./tooltips":{setHubTooltip:(b,t)=>{b.title=t;b.setAttribute("aria-label",t);}}})[name];\n'+source+
    '\nwindow.reviewMountRail=module.exports.mountNoteRail;})()');
  const style=await page.addStyleTag({content:css.slice(start,end)+'\n'+[
    '.desk-grid.rail-trial {--hub-project-rail-width:var(--full-rail);grid-template-columns:var(--trial-width) 5px minmax(0,1fr);}',
    '.rail-trial > .desk-rail {grid-area:1 / 1;overflow:hidden;}',
    '.rail-trial > .panes {grid-area:1 / 3;}',
    '.rail-trial > :is(.divider,.rail-toggle) {display:none;}',
    '.rail-trial:has([data-hub-rail-state="closed"]) {grid-template-columns:0 0 minmax(0,1fr);}',
    '.rail-trial:has([data-hub-rail-state="closed"]) .tabs {padding-inline-start:32px;}',
    '.rail-trial [data-hub-rail-state="closed"] {visibility:hidden;padding:0;}',
    '.hub-rail-controls button {background:var(--button);color:var(--ink);border:1px solid var(--line);border-radius:var(--control-radius);}'
  ].join('\n')});
  await page.evaluate(()=>{
    const rail=document.querySelector('.desk-rail'),grid=rail.parentElement,width=rail.offsetWidth;
    grid.classList.add('rail-trial');
    window.reviewRailCommits=[];
    window.reviewRail=window.reviewMountRail(rail,'full',()=>{
      grid.style.setProperty('--trial-width',rail.style.getPropertyValue('--hub-rail-custom-width'));
    },{width,onCommit:state=>window.reviewRailCommits.push(state)});
  });
  const edge=page.getByRole('separator',{name:'Folder bar width'}),toggle=page.locator('.hub-rail-toggle');
  const sample=()=>page.evaluate(()=>{
    const snapshot=window.reviewRail.getSnapshot();
    return {width:document.querySelector('.desk-rail').offsetWidth,hidden:snapshot.state==='closed',preferred:snapshot.width};
  });
  try {
    const sweep=await drag(page,edge,[240,170,141,140,150,159,160,235,287],sample);
    assert.deepEqual(sweep.trace.map(s=>s.width),[240,170,170,0,0,0,170,235,287]);
    await toggle.click();assert.equal((await sample()).width,0);
    await toggle.press('Enter');assert.equal((await sample()).width,287);
    const cancel=await drag(page,edge,[219],sample,'cancel');
    assert.equal(cancel.end.width,219);
    const escape=await drag(page,edge,[247],sample,'escape');
    assert.equal(escape.end.width,247);
    await drag(page,edge,[480],sample);
    await page.setViewportSize({width:680,height:740});
    await page.waitForFunction(()=>Number(document.querySelector('.hub-rail-resizer').getAttribute('aria-valuemax'))<480);
    const narrow=await sample();
    assert.ok(narrow.width<480);assert.equal(narrow.preferred,480);
    await drag(page,edge,[440],sample);assert.equal((await sample()).preferred,480);
    await page.setViewportSize({width:1440,height:900});
    await page.waitForFunction(()=>document.querySelector('.desk-rail').offsetWidth===480);
    await edge.press('Home');assert.equal((await sample()).width,0);
    const keyboardFocusClosed=await edge.evaluate(n=>n===document.activeElement);assert.ok(keyboardFocusClosed);
    await edge.press('ArrowRight');const half=(await sample()).width;assert.ok(half>170);
    await edge.press('End');const full=(await sample()).width;assert.ok(full>half);
    await page.getByRole('searchbox',{name:'Search workspace files'}).focus();
    const retreat=await drag(page,edge,[290,170,140],sample);
    assert.equal(retreat.end.width,0);assert.equal(retreat.end.preferred,170);
    await shot('rail-trial-closed');
    const focusAfterDragClose=await page.evaluate(()=>document.activeElement.getAttribute('aria-label') || document.activeElement.tagName);
    const closed=await edge.getAttribute('aria-valuetext');assert.equal(closed,'Closed');
    // Hub keeps an exposed edge at zero. Start another gesture from the closed desk.
    const reopen=await drag(page,edge,[100,159,160,271],sample);
    assert.deepEqual(reopen.trace.map(s=>s.width),[0,0,170,271]);
    await shot('rail-trial-reopened');
    return {sourceSha256:createHash('sha256').update(source).digest('hex'),sweep,cancel,escape,narrow,afterConstrainedDrag:480,half,full,retreat,reopen,
      keyboardFocusClosed,focusAfterDragClose,commits:await page.evaluate(()=>window.reviewRailCommits)};
  } finally {
    await page.evaluate(()=>{
      window.reviewRail.destroy();delete window.reviewRail;delete window.reviewMountRail;delete window.reviewRailCommits;
      const grid=document.querySelector('.desk-grid');grid.classList.remove('rail-trial');grid.style.removeProperty('--trial-width');
    });
    await style.evaluate(node=>node.remove());
    assert.equal(await page.locator('.hub-rail-overlay').count(),0);
    assert.equal(await page.locator('.desk-rail').evaluate(n=>n.offsetWidth),287);
  }
}
