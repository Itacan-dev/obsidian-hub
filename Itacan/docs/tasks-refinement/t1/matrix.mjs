import assert from 'node:assert/strict';
import {rail} from './before.mjs';

function measure(panel){
  const list=panel.querySelector('.task-list');
  const box=n=>n?.getBoundingClientRect();
  const intersects=(a,b)=>a && b && Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.1 && Math.min(a.right,b.right)>Math.max(a.left,b.left)+.1;
  const rows=[...list.querySelectorAll('.task-row')].filter(n=>n.getClientRects().length);
  let minTitle=Infinity,minStep=Infinity,overlap=0,overflow=0,covered=0;
  const cases=rows.map(n=>{
    const find=s=>n.querySelector(s),rect=s=>box(find(s));
    const title=rect('.task-row-title .type-body'),check=rect('.task-row-title .check-target'),date=rect('.task-row-date'),info=rect('.task-description-toggle');
    minTitle=Math.min(minTitle,title.width);
    const controls=[title,check,date,info,rect('.task-row-location'),rect('summary')].filter(Boolean);
    for(const child of n.querySelectorAll('.task-step-text')){
      if(!child.getClientRects().length)continue;
      minStep=Math.min(minStep,box(child).width);
      controls.push(box(child),box(child.previousElementSibling));
    }
    for(const [i,a] of controls.entries()){
      if(controls.slice(i+1).some(b=>intersects(a,b)))overlap++;
      if(a.left<box(n).left-.1 || a.right>box(n).right+.1)covered++;
    }
    for(const el of [n,find('.task-row-title .type-body'),find('.task-row-date'),...n.querySelectorAll('.task-step-text')]){
      if(el)overflow=Math.max(overflow,el.scrollWidth-el.clientWidth);
    }
    return {title:title.width,lines:title.height,dateUnder:date && date.top>=title.bottom-.1,infoUnder:info && info.top>=title.bottom-.1};
  });
  return {listWidth:list.clientWidth,listOverflow:list.scrollWidth-list.clientWidth,minTitle,minStep,overlap,overflow,covered,rows:rows.length,anchor:cases[0]};
}

export async function matrix(h){
  const {result,page,panel,row,stable,change,group,summary,shot,viewport}=h;
  const area=page.locator('.desk-rail');
  await row(0).locator('.task-row-location').press('Enter');await area.waitFor();await row(0).waitFor();
  result.matrix=[];
  for(const density of ['Comfortable','Compact']){
    for(const textSize of ['Standard','Large','Extra large']){
      await change('settings','save',{density,textSize});
      await row(0).waitFor();
      for(const element of [summary(0),group('Future'),group('Completed')]){
        if(!await element.evaluate(n=>n.parentNode.open))await element.press('Enter');
      }
      for(const width of [170,204,282,408,564]){
        await rail(h,width);
        assert.deepEqual(await page.locator('html').evaluate(n=>[n.dataset.density,n.dataset.textSize]),[density,textSize]);
        const sample=await panel.evaluate(measure);
        result.matrix.push({density,textSize,width,...sample});
        if(sample.overlap || sample.overflow || sample.listOverflow || sample.covered || sample.minTitle<60)console.log(width,textSize,sample);
        if(density==='Comfortable' && (textSize==='Standard' || textSize==='Extra large' && width===170)){
          const key=textSize==='Standard'?'desk-'+width:'desk-xl-'+width;
          await row(0).evaluate(n=>n.scrollIntoView({block:'start'}));await shot(key,panel);
          if([170,282,408].includes(width) && textSize==='Standard'){
            await row(3).evaluate(n=>n.scrollIntoView({block:'start'}));await shot(key+'-long',panel);
            await row(5).evaluate(n=>n.scrollIntoView({block:'start'}));await shot(key+'-range',panel);
          }
        }
      }
    }
  }
  await rail(h,170);await viewport(620,710);await row(0).waitFor();
  result.compactWindow=await panel.evaluate(measure);
  const route=row(3).locator('.task-row-location');
  await route.press('Shift+Tab');await page.keyboard.press('Tab');await stable();
  assert.ok(await route.evaluate(n=>n.matches(':focus-visible')));
  result.focusedRoute=await route.evaluate(n=>({full:n.title,text:getComputedStyle(n,'::after').content,width:n.clientWidth,overflow:n.scrollWidth-n.clientWidth}));
  assert.ok(result.focusedRoute.text.includes('Archived comparison') && result.focusedRoute.overflow===0);
  await shot('desk-route',panel);
  await viewport();await row(0).locator('.task-description-toggle').press('Enter');
  assert.ok(await row(0).locator('.task-description').isVisible());
  for(const s of [...result.matrix,result.compactWindow]){
    assert.ok(s.rows>=8 && s.minTitle>=60 && s.minStep>=40 && !s.overlap && !s.covered && s.overflow<=1 && !s.listOverflow,JSON.stringify(s));
  }
}
