import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {realpath} from 'node:fs/promises';
import path from 'node:path';

// Pointer events go through Chromium's real hit testing and pointer capture.
// The tests read the portable work file independently of the visible DOM.
export async function dragChecks({page,app,btn,command,paints,shot,results,disk,library}){
  const grid=page.locator('.project-grid'),selector=':scope > .collection-card';
  const order=()=>grid.locator(selector).evaluateAll(cards=>cards.map(c=>c.dataset.path));
  const copy=()=>page.locator('.project-drag-proxy');
  const activeEffects=()=>grid.evaluate(n=>n.getAnimations({subtree:true})
    .filter(e=>e.id.startsWith('project-')).map(e=>[e.id,e.effect.getTiming().duration]));
  const drag={};results.drag=drag;
  await page.setViewportSize({width:1440,height:1400});
  await grid.scrollIntoViewIfNeeded();
  const project=grid.locator(selector).first(),resource=page.locator('.resource-grid .collection-card').first();
  const hoverStyle=loc=>loc.locator('.card-face').evaluate(n=>{
    const s=getComputedStyle(n),m=new DOMMatrixReadOnly(s.transform==='none'?'matrix(1,0,0,1,0,0)':s.transform);
    return {scale:m.a,y:m.f,transition:s.transitionDuration};
  });
  await project.hover();await delay(170);const projectHover=await hoverStyle(project);
  await resource.hover();await delay(170);const resourceHover=await hoverStyle(resource);
  assert.ok(Math.abs(projectHover.scale-1.015)<.001);assert.equal(resourceHover.y,-2);
  await page.emulateMedia({reducedMotion:'reduce'});await paints();const quietResource=await hoverStyle(resource);
  await project.hover();const quietProject=await hoverStyle(project);
  assert.equal(quietResource.y,0);assert.equal(quietProject.scale,1);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.mouse.move(0,0);
  drag.hover={projectHover,resourceHover,quietProject,quietResource};
  async function centers(from,to){
    return grid.evaluate((n,[a,b])=>{
      const nodes=[...n.querySelectorAll(':scope > button')],r=n.getBoundingClientRect();
      const rect=el=>{const box=el.getBoundingClientRect();return {x:box.x+box.width/2,y:box.y+box.height/2,path:el.dataset.path};};
      const first=rect(nodes[a]),last=rect(nodes[b]);
      n.scrollBy({left:(first.x+last.x)/2-r.x-r.width/2,top:(first.y+last.y)/2-r.y-r.height/2,behavior:'instant'});
      return {first:rect(nodes[a]),last:rect(nodes[b]),scroll:[n.scrollLeft,n.scrollTop]};
    },[from,to]);
  }
  async function begin(from,to){
    await grid.scrollIntoViewIfNeeded();
    const {first,last,scroll}=await centers(from,to);
    // A pickup to the left of the center exposes pointer-based midpoint errors.
    const offset=-23;
    await page.mouse.move(first.x+offset,first.y);await page.mouse.down();
    await page.mouse.move(first.x+offset+9,first.y);
    assert.equal(await copy().count(),1);
    assert.ok(await copy().evaluate(n=>n.inert && n.getAttribute('aria-hidden')==='true'));
    const box=await copy().boundingBox();assert.ok(Math.abs(box.x+box.width/2-first.x-9)<1);
    const cross=async delta=>{
      const dx=last.x-first.x,dy=last.y-first.y;
      const x=last.x+offset+(Math.abs(dx)<1?0:Math.sign(dx)*delta);
      const y=last.y+(Math.abs(dy)<1?0:Math.sign(dy)*delta);
      await page.mouse.move(x,y);
    };
    return {first,last,cross,scroll};
  }
  async function diskAt(revision){
    for(let i=0;i<80;i++){const value=await disk();if(value.revision>=revision)return value;await delay(15);}
    assert.fail('Timed out waiting for portable work revision '+revision);
  }
  let base=await order();
  const a=base.indexOf(await grid.locator('[data-plan-tier="2"]').first().getAttribute('data-path')),b=a+1;
  let saved=await disk();
  const trial=await begin(a,b);
  await trial.cross(-2);assert.deepEqual(await order(),base);
  await trial.cross(2);let live=await order();
  assert.equal(live[b],base[a]);assert.equal((await disk()).revision,saved.revision);
  const moving=await activeEffects();assert.ok(moving.some(([name,ms])=>name==='project-neighbor' && ms===180));
  await trial.cross(3);assert.deepEqual(await order(),live);
  await trial.cross(-2);assert.deepEqual(await order(),base);
  await trial.cross(4);await shot('project-drag',page.locator('.home-section.panel'));
  await page.keyboard.press('Escape');await page.mouse.up();
  assert.deepEqual(await order(),base);assert.equal(await copy().count(),0);
  assert.equal((await disk()).revision,saved.revision);
  drag.threshold={offsetFromCardCenter:-23,centers:[trial.first,trial.last],scroll:trial.scroll,
    minus2:'Original order',plus2:'Swapped before release',plus3:'Stable',reverseMinus2:'Original order',escape:'Restored without write',neighbor: moving};

  const noop=await begin(a,b);await noop.cross(-2);await page.mouse.up();
  assert.deepEqual(await order(),base);assert.equal((await disk()).revision,saved.revision);
  drag.noop='Released before the crossed center, zero writes';
  await delay(165);
  const edge=await begin(a,b),viewport=await grid.boundingBox();
  await page.mouse.move(viewport.x+viewport.width-3,edge.first.y);
  await page.waitForFunction(left=>document.querySelector('.project-grid').scrollLeft>left+150,edge.scroll[0]);
  const scrolled=await grid.evaluate(n=>n.scrollLeft);
  assert.notDeepEqual(await order(),base);
  await page.setViewportSize({width:1420,height:1400});await copy().waitFor({state:'detached'});
  await page.mouse.up();assert.deepEqual(await order(),base);
  assert.deepEqual(await activeEffects(),[]);assert.equal((await disk()).revision,saved.revision);
  drag.edge={start:edge.scroll[0],held:scrolled,resizeCancelled:true,remainingEffects:0};
  await page.setViewportSize({width:1440,height:1400});await paints();

  // Fail just the atomic rename of this disposable library's work file, once.
  // The actual command, serialization, collision checks and IPC error path run.
  const workFile=await realpath(path.join(library,'itacan-work.json'));
  await app.evaluate((_,target)=>{
    const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
    fs.rename=async function(from,to){
      if(to!==target)return rename.call(this,from,to);
      fs.rename=rename;throw Error('Project order write failed for this fixture.');
    };
  },workFile);
  const failure=await begin(a,b);await failure.cross(6);await page.mouse.up();
  const error=page.locator('#message').filter({hasText:'Project order write failed for this fixture.'});
  await error.waitFor();assert.deepEqual(await order(),base);assert.equal((await disk()).revision,saved.revision);
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.path),base[a]);
  assert.equal(await copy().count(),0);assert.deepEqual(await activeEffects(),[]);
  await error.click();
  const accepted=await begin(a,b);await accepted.cross(8);await page.mouse.up();
  const release=await activeEffects();assert.ok(release.some(([name,ms])=>name==='project-release' && ms===150));
  const written=await diskAt(saved.revision+1);assert.equal(written.revision,saved.revision+1);
  const updated=await order();assert.equal(updated[b],base[a]);
  const expected=[...saved.projectOrder.Active];
  const first=expected.indexOf(base[a]),second=expected.indexOf(base[b]);
  [expected[first],expected[second]]=[expected[second],expected[first]];
  assert.deepEqual(written.projectOrder.Active,expected);
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.path),base[a]);
  drag.accepted={writes:written.revision-saved.revision,saved:written.projectOrder.Active,
    focus:base[a],hiddenIdRetained:expected.includes('Projects/Previously unavailable'),release};
  drag.failure={point:'Atomic replacement of disposable itacan-work.json',failedWrites:0,rolledBack:true,focus:base[a],retryWrites:written.revision-saved.revision};
  // Changing the active sort tier is prohibited even at a genuine center crossing.
  await delay(165);
  const invalid=await begin(a,a-1);await invalid.cross(3);
  assert.equal(await grid.locator('.invalid-drop').count(),1);await page.mouse.up();await delay(165);
  assert.deepEqual(await order(),updated);assert.equal((await disk()).revision,written.revision);
  drag.protectedTier='Invalid destination restored without write';

  await command('Expand Workspaces');
  base=await order();
  const cols=await grid.locator(selector).evaluateAll(nodes=>{
    const y=nodes[0].getBoundingClientRect().y;
    return nodes.filter(n=>Math.abs(n.getBoundingClientRect().y-y)<1).length;
  });
  assert.equal(cols,4);
  const end=cols*3-1;
  const wrap=await begin(end,end+1);await wrap.cross(2);
  assert.ok(wrap.last.y>wrap.first.y && wrap.last.x<wrap.first.x);
  assert.equal((await order())[end+1],base[end]);await page.keyboard.press('Escape');await page.mouse.up();
  assert.deepEqual(await order(),base);
  drag.wrapped={columns:cols,from:wrap.first,to:wrap.last,scroll:wrap.scroll,cancelled:true};
  await command('Collapse Workspaces');await btn('Hide Resources').press('Enter');
  base=await order();
  const twoRows=await begin(6,7);assert.ok(Math.abs(twoRows.last.x-twoRows.first.x)<1 && twoRows.last.y>twoRows.first.y);
  await twoRows.cross(2);assert.equal((await order())[7],base[6]);
  await page.emulateMedia({reducedMotion:'reduce'});await paints();
  assert.deepEqual(await activeEffects(),[]);
  await twoRows.cross(-2);assert.deepEqual(await order(),base);
  await twoRows.cross(3);assert.equal((await order())[7],base[6]);
  assert.deepEqual(await activeEffects(),[]);
  await page.mouse.up();await diskAt(written.revision+1);assert.deepEqual(await activeEffects(),[]);
  drag.hiddenResources={from:twoRows.first,to:twoRows.last,scroll:twoRows.scroll,liveReduced:true,
    neighborAndReleaseEffects:[],savedOnce:(await disk()).revision===written.revision+1};
  assert.ok(drag.hiddenResources.savedOnce);
  await page.emulateMedia({reducedMotion:'no-preference'});await btn('Show Resources').press('Enter');
  const beforeKeyboard=await disk(),prior=await order();
  const control=grid.locator(selector).nth(7);
  await control.press('Alt+ArrowLeft');const keyboard=await diskAt(beforeKeyboard.revision+1);
  assert.equal(keyboard.revision,beforeKeyboard.revision+1);assert.equal((await order())[6],prior[7]);
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.path),prior[7]);
  drag.keyboard={command:'Alt+ArrowLeft',focus:prior[7],writes:keyboard.revision-beforeKeyboard.revision};
  await grid.evaluate(n=>n.scrollLeft=0);await page.mouse.move(0,0);
}
