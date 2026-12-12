import assert from 'node:assert/strict';
import {project} from '../standalone/fixture.mjs';

export async function motion(h){
  const {result,page,panel,summary,list,group,button,expand,stable,change}=h;
  const proof=result.behavior;
  const top=()=>list.evaluate(n=>n.scrollTop);
  const scroll=async y=>{await list.evaluate((n,y)=>n.scrollTop=y,y);await stable();};
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Add real tasks below the initial rows to give both presentations scroll travel.
  await page.evaluate(async owner=>{
    const token=(await window.itacan.home()).library.session;
    for(let i=1;i<=16;i++)await window.itacan.task(token,'save',{owner,title:'Check specimen '+i});
  },project);
  await change('settings','save',{motion:'System'});
  for(const ctl of [summary(0),group('Future'),group('Completed')])await ctl.press('Enter');
  await stable();
  const disclosure=async()=>Promise.all([group('Future'),group('Completed'),summary(0)].map(c=>c.evaluate(n=>n.parentNode.open)));
  assert.deepEqual(await disclosure(),[true,true,true]);
  await scroll(208);
  const anchor=()=>list.evaluate(n=>{
    const origin=n.getBoundingClientRect().top;
    const row=[...n.querySelectorAll('.task-row')].find(t=>t.getBoundingClientRect().bottom>origin);
    return {id:row.dataset.id,offset:row.getBoundingClientRect().top-origin};
  });
  const a=await anchor();await expand(true);const b=await anchor();
  assert.equal(a.id,b.id);assert.ok(Math.abs(a.offset-b.offset)<=1);
  assert.ok(await panel.locator('.panel-switcher [aria-current=true]').evaluate(n=>document.activeElement===n));
  await scroll(385);assert.equal(await top(),385);
  await page.keyboard.press('Escape');await stable();
  const focus=()=>button('Expand Tasks').evaluate(n=>n===document.activeElement);
  assert.ok(await focus());assert.equal(await top(),208);
  await expand(true);assert.equal(await top(),385);await expand(false);assert.equal(await top(),208);
  proof.motion={compact:208,expanded:385,a,b,focus:true,reverse:[]};
  for(const t of [50,165]){
    const evidence=await button('Expand Tasks').evaluate((n,t)=>{
      n.click();
      const effects=document.getAnimations().filter(a=>a.id.startsWith('panel-'));
      for(const effect of effects){effect.pause();effect.currentTime=t;}
      return {at:t,timings:effects.map(a=>[a.id,a.effect.getTiming().duration]),copies:document.querySelectorAll('.panel-motion-copy').length};
    },t);
    assert.ok(evidence.copies>0 && evidence.timings.some(([id,ms])=>id==='panel-frame'&&ms===220));
    await button('Collapse Tasks').press('Enter');
    await stable();assert.equal(await page.locator('.panel-motion-copy,.panel-motion-slot').count(),0);
    assert.deepEqual(await disclosure(),[true,true,true]);assert.equal(await top(),208);assert.ok(await focus());
    proof.motion.reverse.push(evidence);
  }
  await page.emulateMedia({reducedMotion:'reduce'});await stable();
  const instant=await button('Expand Tasks').evaluate(n=>{n.click();return !document.querySelector('[data-panel-moving],.panel-motion-copy');});
  assert.ok(instant);await stable();assert.equal(await top(),385);assert.deepEqual(await disclosure(),[true,true,true]);
  await expand(false);assert.equal(await top(),208);assert.ok(await focus());proof.motion.reducedImmediate=instant;
}
