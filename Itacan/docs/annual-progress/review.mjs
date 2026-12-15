import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {openLibrary} from '../../main/library.cjs';
import {LibraryWork} from '../../main/work.cjs';
import {desktop} from '../phase-7/implementation-7-5/refinement/desktop.mjs';

const stage=process.argv[2];
assert.ok(['before','after'].includes(stage));
const out=import.meta.dirname;
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-annual-'));
const library=path.join(temp,'Field Library'),project='Projects/Forest survey',resource='Resources/Research';
const samples={},previous=stage==='after'?JSON.parse(await fs.readFile(path.join(out,'before.json'))):null;
let run;
try {
  await fs.cp('examples/Field Library',library,{recursive:true});
  const store=new LibraryWork(await openLibrary(library,true));
  const reflections=['Recorded the canopy density','Compared transect photographs','Reviewed the sample register','Updated the field observations'];
  await store.transaction(state=>{
    for(let week=0;week<47;week++){
      const date=new Date(2026,0,9+week*7,12),day=date.toLocaleDateString('sv-SE');
      for(const [i,owner] of [project,resource].entries()){
        if(!state.reports.some(r=>r.day===day&&r.owner===owner))state.reports.push({
          day,owner,score:(week+i)%5,summary:reflections[(week+i)%4],evidence:[],created:date.toISOString(),updated:date.toISOString()
        });
      }
    }
  });
  run=await desktop(temp,library);
  const {page,button,action}=run;
  const panel=page.locator('.progress-panel:visible'),plot=panel.locator('.heatmap'),list=panel.locator('.progress-reports');
  const paints=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  async function toggle(open){
    await button((open?'Expand':'Collapse')+' Progress').press('Enter');
    await panel.locator('[data-period="'+(open?'annual':'monthly')+'"]').waitFor();
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-copy,.panel-motion-slot'));await paints();
  }
  const compact=()=>plot.evaluate(h=>{
    const d=h.querySelector('.heat-days'),c=d.querySelector('button').getBoundingClientRect();
    return {period:h.dataset.period,count:d.querySelectorAll('button').length,rows:getComputedStyle(d).gridTemplateRows,side:c.width,height:c.height,gap:getComputedStyle(d).gap,
      summary:h.closest('.progress-body').querySelector('.progress-summary').textContent};
  });
  const measure=()=>plot.evaluate(h=>{
    const grid=h.querySelector('.heat-days'),days=grid.querySelectorAll('button'),c=days[0].getBoundingClientRect();
    const box=n=>n.getBoundingClientRect(),hr=box(h),gr=box(grid),weekday=box(h.querySelector('.heat-weekdays')),months=box(h.querySelector('.heat-months'));
    const l=h.closest('.progress-body').querySelector('.progress-reports'),lr=box(l);
    return {available:hr.width,side:c.width,rows:getComputedStyle(grid).gridTemplateRows.split(' ').length,columns:Number(h.style.getPropertyValue('--heat-columns')),
      square:[...days].every(n=>box(n).width===c.width&&box(n).height===c.width),rowGap:getComputedStyle(grid).rowGap,columnGap:getComputedStyle(grid).columnGap,
      left:weekday.left-hr.left,right:hr.right-gr.right,monthsAligned:months.left===gr.left,gridHeight:hr.height,listStart:lr.top-hr.top,
      clearance:lr.top-hr.bottom,listHeight:lr.height,listScrollRange:l.scrollHeight-l.clientHeight,horizontalRange:h.scrollWidth-h.clientWidth};
  });
  for(const [scheme,theme,textSize] of [['light','Classic Light','Standard'],['dark','Classic Dark','Extra large']]){
    await button('Settings').click();await action('Appearance').click();
    for(const [label,value] of [['Theme',theme],['Text size',textSize]])await run.dialog().getByLabel(label,{exact:true}).selectOption(value);
    await action('Close dialog').click();await paints();
    for(const [scope,owner] of [['home',null],['project',project],['resource',resource]]){
      if(owner){
        await page.locator('.collection-card[data-path="'+owner+'"]').click();
        await page.locator('.workspace-work .progress-panel').waitFor();
      }else await page.locator('.home .progress-panel').waitFor();
      for(const [kind,width,height] of [['ordinary',1440,940],['wide',2100,1080],['constrained',480,720]]){
        const id=[scope,scheme,kind].join('-');
        await page.setViewportSize({width,height});await paints();
        const monthly=await compact();assert.equal(monthly.period,'monthly');assert.equal(monthly.count,31);
        assert.equal(monthly.side,monthly.height);assert.equal(monthly.rows.split(' ').length,5);
        await toggle(true);await plot.evaluate(h=>h.scrollLeft=0);
        const m=await measure();samples[id]={width,height,theme,textSize,monthly,...m};
        assert.ok(m.square&&m.monthsAligned&&m.rows===7,id);assert.equal(m.rowGap,'1px');assert.equal(m.columnGap,'1px');
        assert.ok(m.listHeight>=100&&m.listScrollRange>0,id+' scrolling list');
        if(stage==='after'){
          assert.equal(m.clearance,16,id);
          if(kind==='constrained'){
            assert.equal(m.side,9);assert.ok(m.horizontalRange>0);assert.equal(m.left,0);
            const end=await plot.evaluate(h=>{h.scrollLeft=h.scrollWidth;return h.querySelector('.heat-days').getBoundingClientRect().right-h.getBoundingClientRect().right;});
            assert.ok(Math.abs(end)<=1,id+' end reachable');await plot.evaluate(h=>h.scrollLeft=0);
          }else{
            assert.equal(m.horizontalRange,0);assert.ok(Math.abs(m.left-m.right)<=1&&Math.abs(m.left+m.right)<=1,id+' full centered width');
            assert.ok(m.side>previous[id].side&&m.listStart>previous[id].listStart,id+' natural growth');
          }
          if(id==='home-light-wide'){
            await plot.evaluate(h=>h.style.setProperty('--annual-square-max','20px'));
            const capped=await measure();assert.equal(capped.side,20);
            assert.ok(capped.left>200&&Math.abs(capped.left-capped.right)<=1);
            assert.ok(Math.abs((m.listStart-capped.listStart)-7*(m.side-20))<0.1);
            await plot.evaluate(h=>h.style.removeProperty('--annual-square-max'));
            assert.deepEqual(await measure(),m);
            samples[id].capTrial={side:capped.side,left:capped.left,right:capped.right,listStart:capped.listStart};
          }
          // Prove both a recorded day and its next week are keyboard-reachable.
          const cell=plot.locator('[data-day="2026-01-09"]');
          await cell.focus();await cell.press('ArrowRight');assert.equal(await page.locator(':focus').getAttribute('data-day'),'2026-01-16');
          await page.keyboard.press('Enter');await run.dialog().waitFor();await page.keyboard.press('Escape');
          await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
          if(owner)assert.deepEqual(await list.locator('.progress-row').evaluateAll(rows=>[...new Set(rows.map(n=>n.dataset.owner))]),[owner]);
          await button('Previous year').press('Enter');await plot.locator('[data-day="2025-01-01"]').waitFor();await button('Next year').press('Enter');
          await plot.locator('[data-day="2026-01-01"]').waitFor();
          await list.evaluate(l=>l.scrollTop=0);await plot.evaluate(h=>h.scrollLeft=0);
          if((scope==='home'&&kind==='ordinary')||(scope==='project'&&kind==='wide')||(scope==='resource'&&kind==='constrained')){
            await page.mouse.move(1,1);await panel.screenshot({path:path.join(out,id+'.png')});
          }
        }
        await list.evaluate(l=>l.scrollTop=142);await plot.evaluate(h=>h.scrollLeft=64);
        const top=await list.evaluate(l=>l.scrollTop),left=await plot.evaluate(h=>h.scrollLeft);
        await toggle(false);assert.deepEqual(await compact(),monthly);
        await toggle(true);assert.equal(await list.evaluate(l=>l.scrollTop),top);assert.equal(await plot.evaluate(h=>h.scrollLeft),left);
        await toggle(false);
      }
      if(owner)await button('Home').click();
    }
  }
  assert.deepEqual(run.errors,[]);
  await fs.writeFile(path.join(out,stage+'.json'),JSON.stringify(samples,null,2)+'\n');
  console.log(stage+' measured '+Object.keys(samples).length+' expanded layouts and compact counterparts');
} finally {
  if(run)await run.stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
