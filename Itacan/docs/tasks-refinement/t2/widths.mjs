import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export async function widths(h){
  const {result,page,panel,row,summary,list,group,expand,viewport,stable,shot,change}=h;
  const proof=result.behavior,collection=list.locator('.task-collection');
  const scroll=async y=>{await list.evaluate((n,y)=>n.scrollTop=y,y);await stable();};
  const trial=async px=>{
    await list.evaluate((n,v)=>n.style.setProperty('--task-expanded-width',v?v+'px':''),px);
    await stable();
  };
  proof.spacing=[];
  // Match T1 visual.mjs, including its offscreen open Completed partition.
  await group('Completed').press('Enter');
  for(const density of ['Comfortable','Compact']){
    await change('settings','save',{density});
    if(!await summary(0).evaluate(n=>n.parentNode.open))await summary(0).click();
    await scroll(0);
    const tag=density.toLowerCase()+'-1px';
    await shot(tag);
    const bytes=folder=>readFile(new URL('../'+folder+'/'+h.scheme+'-'+tag+'.png',import.meta.url));
    const s=await row(0).evaluate(n=>({height:n.getBoundingClientRect().height,padding:getComputedStyle(n).paddingTop,
      rule:getComputedStyle(n.nextElementSibling).borderTopWidth,guide:getComputedStyle(n.querySelector('.task-step-list')).borderLeftWidth}));
    assert.equal(s.padding,density==='Comfortable'?'6px':'4px');assert.equal(s.rule,'1px');assert.equal(s.guide,'1px');
    proof.spacing.push({density,...s,exactT1Png:(await bytes('t1')).equals(await bytes('t2'))});
  }
  await group('Completed').press('Space');
  await change('settings','save',{density:'Comfortable',motion:'System'});
  await page.emulateMedia({reducedMotion:'no-preference'});
  if(!await summary(0).evaluate(n=>n.parentNode.open))await summary(0).click();
  await scroll(0);
  const width=async()=>collection.evaluate((n,id)=>{
    const parent=n.parentNode,box=n.getBoundingClientRect(),channel=parent.getBoundingClientRect();
    const left=box.x-channel.x;
    const r=n.querySelector('[data-id="'+id+'"]'),title=r.querySelector('.type-body'),date=r.querySelector('.task-row-date');
    const range=document.createRange();range.selectNodeContents(title);
    const rects=Array.from(range.getClientRects());
    return {viewport:innerWidth,channel:parent.clientWidth,width:box.width,left,right:parent.clientWidth-left-box.width,
      overflow:parent.scrollWidth-parent.clientWidth,titleLines:rects.length,rowHeight:r.getBoundingClientRect().height,
      titleToDate:date.getBoundingClientRect().left-title.getBoundingClientRect().left,
      lastLineGap:date.getBoundingClientRect().left-rects.at(-1).right};
  },h.id(3));
  const compact=await width();await trial(200);assert.deepEqual(await width(),compact);await trial(null);
  await expand(true);await viewport(1680,960);await scroll(0);
  const reference=await width();proof.alternatives=[];
  for(const px of [720,null,1040]){
    await trial(px);
    const sample=await width();
    assert.equal(sample.width,px || 880);assert.equal(sample.left,sample.right);assert.equal(sample.overflow,0);
    assert.equal(sample.channel,reference.channel);proof.alternatives.push(sample);
    await shot('width-'+sample.width);
  }
  await trial(null);assert.deepEqual(await width(),reference);
  proof.sizes=[];
  for(const [w,textSize] of [[1920,'Standard'],[1280,'Large'],[880,'Extra large']]){
    await viewport(w,950);await change('settings','save',{textSize});await scroll(0);
    const sample=await width();
    assert.equal(sample.width,Math.min(880,sample.channel));assert.equal(sample.overflow,0);
    assert.ok(Math.abs(sample.left-sample.right)<=.1);
    proof.sizes.push({textSize,...sample});await shot('desktop-'+w);
  }
  await viewport();await change('settings','save',{textSize:'Standard'});
  proof.disclosures=[];
  for(const key of ['Future','Completed']){
    const control=group(key);
    const inspect=()=>control.evaluate(n=>({name:n.innerText,open:n.parentNode.open,
      chevrons:[...n.querySelectorAll('svg')].filter(s=>s.getClientRects().length).map(s=>s.dataset.intent),
      width:n.getBoundingClientRect().width,available:n.parentNode.clientWidth,marker:getComputedStyle(n).listStyleType}));
    const closed=await inspect();await control.press(key==='Future'?'Space':'Enter');await stable();
    const open=await inspect();
    assert.deepEqual(closed.chevrons,['discloseClosed']);assert.deepEqual(open.chevrons,['discloseOpen']);
    assert.equal(open.name,key+' (1)');assert.equal(open.marker,'none');assert.equal(open.width,open.available);
    assert.ok(!closed.open && open.open);proof.disclosures.push({closed,open});
  }
  await scroll(9999);await shot('disclosures');
  await expand(false);
  assert.deepEqual(await Promise.all([group('Future'),group('Completed'),summary(0)].map(c=>c.evaluate(n=>n.parentNode.open))),[true,true,true]);
}
