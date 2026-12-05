import assert from 'node:assert/strict';
import {project,resource,local} from './fixture.mjs';

function measure(){
  const q=s=>document.querySelector(s),box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100);};
  const b=q('.folder-browser'),tree=q('.file-tree'),list=q('.folder-contents'),preview=q('.file-preview-pane');
  const label=tree.querySelector('.tree-line [data-folder]');
  const names=[...q('.file-columns').children].map(n=>({label:n.textContent,box:box(n)}));
  return {viewport:[innerWidth,innerHeight],tracks:getComputedStyle(q('.workspace-work')).gridTemplateRows,
    grid:box(q('.workspace-work')),files:box(q('.files')),tree:box(tree),list:box(list),preview:box(preview),layout:b.dataset.layout,
    headingY:[tree.querySelector('[data-folder]'),q('.folder-crumbs'),q('.file-preview-heading')].map(n=>n?box(n)[1]:null),
    sort:names,treeLabelWhiteSpace:getComputedStyle(label).whiteSpace,treeLabelHeight:box(label)[3],
    outerOverflow:q('#view').scrollWidth-q('#view').clientWidth,dividerCount:b.querySelectorAll('[role=separator][tabindex]').length};
}
export async function geometryReview({page,btn,row,tree,shot,workspace,folder,command,settle,paints,useContext,preview,previewText,appearance,results,fixture}){
  const read=()=>page.evaluate(measure);
  const records=results.checks.geometry={};
  for(const [scheme,theme] of [['light','Classic Light'],['dark','Classic Dark']]){
    await homeIfExpanded();
    await appearance(theme);
    await page.setViewportSize({width:1440,height:1360});await workspace(project);await folder(local);
    await row(fixture.note).click();await page.locator('#view').evaluate(n=>n.scrollTop=0);
    const compact=await read();assert.equal(compact.tracks,'376px 460px');
    assert.equal(compact.files[3],compact.grid[3]);assert.equal(compact.dividerCount,0);await shot('project-compact-'+scheme);
    await command('Expand Files');await previewText('upstream gauge is stable');const open=await read();assert.equal(open.layout,'columns');
    assert.deepEqual(await page.locator('.panel-switcher button').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label'))),['Files','Tasks','Progress']);
    assert.ok(Math.max(...open.headingY)-Math.min(...open.headingY)<1.1,'three aligned region headings');
    await shot('project-expanded-'+scheme);
    await useContext(row(fixture.note),'Hide file preview');await preview().waitFor({state:'hidden'});const hidden=await read();
    assert.ok(Math.abs(hidden.tree[2]-open.tree[2])<1.1);assert.ok(hidden.list[2]>open.list[2]);
    await shot('files-preview-hidden-'+scheme);
    await useContext(page.locator('.file-list'),'Show file preview');await previewText('upstream gauge is stable');
    const explorer=page.locator('.folder-browser');
    const tweak=async value=>{await explorer.evaluate((n,value)=>value?n.style.setProperty('--files-tree-share',value):n.style.removeProperty('--files-tree-share'),value);await paints();return read();};
    const adjusted=await tweak('30%'),restored=await tweak('');assert.ok(Math.abs(adjusted.tree[2]-open.tree[2])>2);
    assert.deepEqual(restored.tree,open.tree);assert.equal(restored.files[2],adjusted.files[2]);
    await command('Collapse Files');await workspace(resource);await folder(resource);
    await row(resource+'/Collection guide.md').click();await page.locator('#view').evaluate(n=>n.scrollTop=0);await shot('resource-compact-'+scheme);
    await command('Expand Files');await previewText('Sources for the winter survey');await shot('resource-expanded-'+scheme);
    await command('Progress');await shot('resource-progress-'+scheme);await command('Collapse Progress');
    await appearance(theme,'Extra large','Compact');await page.setViewportSize({width:900,height:900});await workspace(project);await folder(local);
    const compactPair=async()=>page.locator('.workspace-work').evaluate(g=>{const box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round);};
      return {files:box(g.querySelector('.files')),tasks:box(g.querySelector('.work-panel')),progress:box(g.querySelector('.progress-panel')),overflow:g.scrollWidth-g.clientWidth};});
    const mediumCompact=await compactPair();assert.ok(mediumCompact.tasks[0]>mediumCompact.files[0] && mediumCompact.progress[1]>mediumCompact.tasks[1]);
    await page.setViewportSize({width:620,height:840});await workspace(resource);await paints();const narrowCompact=await compactPair();
    assert.ok(narrowCompact.progress[1]>narrowCompact.tasks[1] && narrowCompact.tasks[1]>narrowCompact.files[1]);assert.equal(narrowCompact.overflow,0);
    await page.setViewportSize({width:900,height:900});await workspace(project);await folder(local);
    await row(fixture.note).click();await command('Expand Files');await previewText('upstream gauge is stable');await paints();const mid=await read();
    await page.setViewportSize({width:620,height:840});await settle();const narrow=await read();assert.equal(narrow.outerOverflow,0);
    assert.ok(narrow.layout!=='columns');assert.equal(narrow.sort.length,3);assert.equal(narrow.treeLabelWhiteSpace,'nowrap');
    for(const key of ['name','mtime','ctime']){const c=page.locator('.file-columns [data-key='+key+']');await c.focus();await c.press('Enter');assert.ok(await c.evaluate(n=>n===document.activeElement));}
    // Capture the complete narrow grid without the sticky navigation obscuring its header.
    await page.setViewportSize({width:620,height:1460});await settle();
    await page.locator('.file-list').evaluate(n=>n.scrollTop=0);
    await page.locator('#view').evaluate(n=>n.scrollTop=0);await shot('files-constrained-'+scheme);
    await page.setViewportSize({width:460,height:850});await settle();const stacked=await read();
    assert.equal(stacked.layout,'stacked');assert.equal(stacked.outerOverflow,0);
    assert.ok(stacked.list[1]>stacked.tree[1] && stacked.preview[1]>stacked.list[1]);
    records[scheme]={compact,open,hidden,trialShare:'30%',adjustedTree:adjusted.tree,restoredTree:restored.tree,mediumCompact,narrowCompact,intermediate:mid,narrow,stacked};
    await command('Collapse Files');await page.setViewportSize({width:1440,height:1360});await appearance(theme);
  }
  async function homeIfExpanded(){if(await page.locator('.workspace-work[data-expanded-panel]').count())await btn('Home').click();}
  await appearance('Classic Light');
}

export async function motionReview({page,btn,shot,workspace,folder,row,command,settle,paints,fixture,results,useContext}){
  await workspace(project);await folder(local);await row(fixture.note).click();
  const grid=page.locator('.workspace-work');
  const trace=async name=>page.evaluate(async name=>{
    const grid=document.querySelector('.workspace-work'),files=grid.querySelector('.files');
    const tree=files.querySelector('.file-tree'),list=files.querySelector('.file-list');
    const selected=()=>Array.from(list.querySelectorAll('[aria-selected=true]'),n=>n.dataset.path);
    const snapshot=()=>({ms:Math.round(performance.now()-start),active:grid.dataset.expandedPanel||null,moving:'panelMoving' in grid.dataset,
      sameNodes:tree===files.querySelector('.file-tree')&&list===files.querySelector('.file-list'),selected:selected(),offset:list.scrollTop,
      effects:grid.getAnimations({subtree:true}).map(a=>{const t=a.effect.getTiming();return {id:a.id||a.animationName,ms:t.duration,delay:t.delay,ease:t.easing};}),
      shell:[document.querySelector('.dashboard-heading'),document.querySelector('.dashboard-context'),document.querySelector('#capture-bar')].map(n=>[n.offsetTop,n.offsetHeight,n.offsetWidth]),
      transform:getComputedStyle(files).transform});
    const control=grid.querySelector('[aria-label="'+name+'"]');
    const start=performance.now();control.click();const frames=[snapshot()];
    do{await new Promise(r=>requestAnimationFrame(r));frames.push(snapshot());}while('panelMoving' in grid.dataset && performance.now()-start<1800);
    return frames;
  },name);
  await page.locator('.file-list').evaluate(n=>n.scrollTop=62);
  const open=await trace('Expand Files');const close=await trace('Collapse Files');
  for(const frames of [open,close]){
    assert.ok(frames.every(x=>x.sameNodes));assert.ok(frames.every(x=>JSON.stringify(x.selected)===JSON.stringify(frames[0].selected)));
    assert.ok(frames.every(x=>JSON.stringify(x.shell)===JSON.stringify(frames[0].shell)));
    assert.ok(frames.flatMap(x=>x.effects).some(e=>e.id==='panel-frame'&&e.ms===220));assert.equal(frames.at(-1).moving,false);
    for(const f of frames){if(f.transform.startsWith('matrix('))assert.deepEqual(f.transform.slice(7,-1).split(',').map(Number).slice(0,4),[1,0,0,1]);}
  }
  assert.ok(open.flatMap(f=>f.effects).some(e=>e.id==='files-preview-in'&&e.ms===110));
  assert.ok(close.flatMap(f=>f.effects).some(e=>e.id==='files-preview-out'&&e.ms===110));
  assert.equal(open[0].offset,close.at(-1).offset);
  assert.ok(await btn('Expand Files').evaluate(n=>n===document.activeElement));
  await command('Expand Files');await useContext(page.locator('.file-list'),'Hide file preview');
  const hiddenClose=await trace('Collapse Files');assert.ok(!hiddenClose.flatMap(x=>x.effects).some(e=>e.id==='files-preview-out'));
  await command('Expand Files');await useContext(page.locator('.file-list'),'Show file preview');await command('Collapse Files');
  await page.evaluate(async()=>{
    const grid=document.querySelector('.workspace-work');
    grid.querySelector('[aria-label="Expand Files"]').click();
    for(const a of grid.getAnimations({subtree:true})){a.pause();a.currentTime=85;}
    await new Promise(resolve=>requestAnimationFrame(resolve));
    grid.querySelector('[aria-label="Collapse Files"]').click();
    for(const a of grid.getAnimations({subtree:true})){a.pause();a.currentTime=50;}
  });
  assert.equal(await grid.getAttribute('data-panel-moving'),'');await shot('files-interrupted',grid);
  await page.evaluate(()=>document.querySelector('.workspace-work').getAnimations({subtree:true}).forEach(a=>a.play()));await settle();
  await page.evaluate(()=>{const g=document.querySelector('.workspace-work');g.querySelector('[aria-label="Expand Files"]').click();const s=g.querySelector('.panel-switcher');s.querySelector('[aria-label=Tasks]').click();
    s.querySelector('[aria-label=Tasks]').click();s.querySelector('[aria-label=Progress]').click();});
  await settle();assert.equal(await grid.getAttribute('data-expanded-panel'),'Progress');
  await command('Collapse Progress');await btn('Expand Files').evaluate(n=>n.click());await page.setViewportSize({width:1150,height:890});await settle();
  assert.equal(await grid.getAttribute('data-expanded-panel'),'Files');await command('Collapse Files');
  await btn('Expand Files').evaluate(n=>{n.click();for(const a of document.querySelector('.workspace-work').getAnimations({subtree:true})){a.pause();a.currentTime=55;}});
  await page.emulateMedia({reducedMotion:'reduce'});await settle();assert.equal(await grid.getAttribute('data-expanded-panel'),'Files');
  const reduced=await trace('Collapse Files');assert.ok(!reduced[0].moving && !reduced[0].effects.length);
  await page.emulateMedia({reducedMotion:'no-preference'});await btn('Expand Files').evaluate(n=>{n.click();document.querySelector('#routes button').click();});
  await page.locator('.home').waitFor();assert.equal(await page.locator('.panel-motion-copy,.panel-motion-slot').count(),0);
  results.checks.motion={expand:open,collapse:close,hiddenCollapse:hiddenClose,reduced,other:['paused 85 ms then reversed and captured at 50 ms','rapid switch and repeated request','resize settled','navigation disposed','live media reduction during transition']};
  await page.setViewportSize({width:1440,height:1360});
}
