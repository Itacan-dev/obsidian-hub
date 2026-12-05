import assert from 'node:assert/strict';
import {installProbe} from '../../phase-5/implementation-5-4/probe.mjs';

const near=(a,b,label)=>assert.ok(Math.abs(a-b)<0.6,label+' ('+a+', '+b+')');
function geometry(){
  const q=(s,r=document)=>r.querySelector(s),box=e=>e.getBoundingClientRect();
  const grid=q('.dashboard-panels'),projects=q('.project-grid'),resources=q('.resource-grid');
  const data={tracks:getComputedStyle(grid).gridTemplateRows.split(' ').map(parseFloat),height:box(grid).height};
  if(!projects)return data;
  const tiles=[...projects.querySelectorAll('button[data-path]')];
  const r=n=>Math.round(n*100)/100;
  const face=tiles[0]?.firstElementChild,art=face?.querySelector('img'),bounds=face&&box(face);
  if(bounds){
    const text=box(q('.card-title',face)),photo=box(art),title=q('.card-title',face);
    data.project={width:r(bounds.width),height:r(bounds.height),art:r(photo.width),clip:getComputedStyle(art).clipPath,
      crop:getComputedStyle(art).objectPosition,textLeft:r(text.left-bounds.left),textOverlap:r(text.right-photo.left),lineHeight:parseFloat(getComputedStyle(title).lineHeight),
      visibleTextHeight:r(text.height),title:title.textContent,category:q('.project-category',face).textContent,accessibleName:tiles[0].getAttribute('aria-label')};
    data.columns=tiles.filter(e=>Math.abs(box(e).top-box(tiles[0]).top)<1).length;
  }
  data.resource=[...resources.children].map(c=>{
    const f=box(q('.card-face',c)),a=box(q('img',c)),t=box(q('.card-title',c));
    return {name:c.getAttribute('aria-label'),side:r(a.width),height:r(a.height),cardHeight:r(f.height),crop:getComputedStyle(q('img',c)).objectPosition,
      insets:[a.left-f.left,a.top-f.top,f.bottom-a.bottom].map(r),fits:t.left>=a.right-.5 && t.right<=f.right+.5,
      centerError:r((t.left+t.right-a.right-f.right)/2),wrap:getComputedStyle(q('.card-title',c)).whiteSpace};
  });
  return data;
}
function verifyResource(g){
  assert.deepEqual(g.resource.map(r=>r.name),['Knowledge','Research','Explorations','Inspiration']);
  for(const c of g.resource){
    near(c.height,c.side,c.name+' square');assert.ok(c.side>=47.98 && c.fits);
    for(const v of c.insets)near(v,(c.cardHeight-c.side)/2,c.name+' inset');
    assert.ok(Math.abs(c.centerError)<1.1 && c.wrap==='nowrap',c.name+' centered whole name');
  }
}
export async function cardChecks({page,btn,command,settle,paints,shot,results,direct,indirect,dlg}){
  const grid=page.locator('.home .dashboard-panels'),projects=grid.locator('.project-grid'),resources=grid.locator('.resource-grid');
  const sample=()=>page.evaluate(geometry);
  async function css(selector,values){
    await page.locator(selector).evaluate((n,v)=>{for(const [k,value] of Object.entries(v))if(value===null)n.style.removeProperty(k);else n.style.setProperty(k,value);},values);
    await paints();
  }
  async function scheme(name){
    await btn('Settings').click();await dlg().getByLabel('Theme',{exact:true}).selectOption(name);
    await dlg().getByRole('button',{name:'Save settings',exact:true}).click();
    await dlg().waitFor({state:'hidden'});await paints();
  }
  await page.evaluate(()=>document.fonts.ready);await page.mouse.move(0,0);
  const base=await sample();verifyResource(base);
  assert.equal(base.project.accessibleName,direct);assert.equal(base.project.category,'No category');
  assert.ok(base.project.visibleTextHeight>2*base.project.lineHeight && base.project.textOverlap<=1);
  const tiers=await projects.locator('button').evaluateAll(ns=>ns.map(n=>[n.dataset.path,n.dataset.planTier]));
  assert.deepEqual(tiers.slice(0,2),[['Projects/'+direct,'0'],['Projects/'+indirect,'1']]);assert.ok(tiers.slice(2).every(t=>t[1]==='2'));
  assert.equal(await projects.locator('.card-plan-marker').count(),2);
  await shot('home-light');
  const projectCard=projects.locator('button').first(),resourceCard=resources.locator('button').first();
  const faceState=t=>t.locator('.card-face').evaluate(n=>{const s=getComputedStyle(n);return {transform:s.transform,shadow:s.boxShadow,transition:s.transitionDuration};});
  await projectCard.hover();
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.project-card:hover .card-face')).transform.startsWith('matrix(1.015,'));
  const projectHover=await faceState(projectCard);
  assert.ok(projectHover.transition.includes('0.14s'));
  await shot('project-hover',page.locator('.home-section.panel'));
  await resourceCard.hover();
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.resource-card:hover .card-face')).transform==='matrix(1, 0, 0, 1, 0, -2)');
  const resourceHover=await faceState(resourceCard);
  await page.emulateMedia({reducedMotion:'reduce'});await paints();
  const reducedResource=await faceState(resourceCard);assert.equal(reducedResource.transform,'none');
  await projectCard.hover();await paints();
  const reducedProject=await faceState(projectCard);assert.equal(reducedProject.transform,'none');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.mouse.move(0,0);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.project-card .card-face')).transform==='none');
  const panel='.home-section.panel',root='html';
  await css(panel,{'--project-art-coverage':'64%','--project-diagonal-cut':'45%','--project-art-crop':'30% 65%','--project-text-inset':'21px','--resource-art-crop':'25% 35%'});
  const art=await sample();verifyResource(art);
  assert.ok(art.project.art>base.project.art+10 && art.project.textOverlap<=1);
  assert.ok(art.project.clip.includes('45%') && art.project.crop==='30% 65%' && art.resource[0].crop==='25% 35%');
  near(art.project.textLeft-base.project.textLeft,5,'Text inset');
  await css(panel,{'--project-art-coverage':null,'--project-diagonal-cut':null,'--project-art-crop':null,'--project-text-inset':null,'--resource-art-crop':null});
  await css(root,{'--resource-art-preferred':'72px'});const smaller=await sample();verifyResource(smaller);
  assert.ok(smaller.resource[0].side<base.resource[0].side);assert.deepEqual(smaller.tracks,base.tracks);
  await css(root,{'--resource-art-preferred':null});
  await css(root,{'--project-card-growth':'10px','--resource-card-height':'126px'});
  const adjusted=await sample();verifyResource(adjusted);
  assert.deepEqual(adjusted.tracks,base.tracks.map(v=>v+28));
  near(adjusted.project.height-base.project.height,10,'Project card growth');
  await command('Hide Resources');const hidden=await sample();assert.deepEqual(hidden.tracks,adjusted.tracks);
  const paired=await projects.locator('button').evaluateAll(ns=>ns.slice(0,3).map(n=>[n.offsetLeft,n.offsetTop]));
  assert.equal(paired[0][0],paired[1][0]);assert.ok(paired[1][1]>paired[0][1] && paired[2][0]>paired[0][0]);
  await command('Show Resources');
  const perRoute={};
  for(const name of [direct,'Research']){
    const opener=name==='Research'?resources.getByRole('button',{name,exact:true}):projects.getByRole('button',{name,exact:true});
    await opener.click();await page.locator('.workspace .files').waitFor();
    if(name==='Research')await page.getByRole('option').filter({hasText:'Original reference.md'}).waitFor();
    perRoute[name]=(await sample()).tracks;assert.deepEqual(perRoute[name],adjusted.tracks);
    await command('Home');
  }
  await css(root,{'--project-card-growth':null,'--resource-card-height':null});assert.deepEqual(await sample(),base);
  await grid.getByText('Other folders in Resources',{exact:true}).click();await btn('Resources/Research').click();
  await page.getByRole('option').filter({hasText:'Other reference.md'}).waitFor();await command('Home');
  await page.evaluate(installProbe);
  const motion={};
  for(const [name,opening] of [['Expand Workspaces',true],['Collapse Workspaces',false]]){
    const states=await page.evaluate(n=>{
      window.phase54.press(n);
      return [0,55,165,216].map(ms=>{const frame=window.phase54.seek(ms);return {ms,cards:window.phase54.cards(),duration:frame.animations.find(a=>a.id==='panel-frame').ms};});
    },name);
    assert.ok(states.every(f=>f.cards[0].visible>0 && f.cards[1].visible===4 && f.duration===220));
    await page.evaluate(()=>window.phase54.seek(55));await shot(opening?'grid-opening-055':'grid-return-055',grid);
    await page.evaluate(()=>window.phase54.resume());await settle();await paints();
    const dest=await page.evaluate(()=>window.phase54.cards());
    near(dest[1].strip[1],states.at(-1).cards[1].strip[1],'Settled Resource top');
    motion[name]={states,destination:dest};
    if(opening){const g=await sample();assert.equal(g.columns,4);verifyResource(g);await shot('workspaces-expanded-light',grid);}
  }
  await scheme('Classic Dark');await command('Expand Workspaces');await shot('workspaces-expanded-dark',grid);
  await command('Collapse Workspaces');
  await page.setViewportSize({width:700,height:780});
  await page.evaluate(()=>Object.assign(document.documentElement.dataset,{density:'Compact',textSize:'Extra large'}));
  await command('Expand Workspaces');const narrow=await sample();verifyResource(narrow);
  assert.ok(narrow.columns<4 && narrow.project.textOverlap<=1);await shot('workspaces-narrow-dark',grid);
  await command('Collapse Workspaces');
  await page.getByRole('button',{name:/^Future \(1\)/}).click();await command('Expand Workspaces');
  assert.equal(await projects.locator('button').count(),1);await shot('workspaces-sparse-dark',grid);await command('Collapse Workspaces');
  await page.getByRole('button',{name:/^Shelved \(0\)/}).click();await command('Expand Workspaces');
  await grid.getByText('No shelved projects.',{exact:true}).waitFor();await command('Collapse Workspaces');
  await page.getByRole('button',{name:/^Active \(/}).click();
  await page.setViewportSize({width:1440,height:1400});await scheme('Classic Light');
  await page.locator('#view').evaluate(n=>n.scrollTop=0);await paints();
  results.cards={base,art,smaller,adjusted,hiddenTracks:hidden.tracks,paired,perRoute,narrow,tiers,motion,hover:{projectHover,resourceHover,reducedProject,reducedResource},
    paths:{fixed:'Resources/Literature/Original reference.md',extra:'Resources/Research/Other reference.md'}};
  console.log('Verified card artwork, labels, cases, shell calibration and moving frames.');
}
