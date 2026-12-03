import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

// Exercise the loaded CSS declarations themselves, including the Compact override.
function probe({property,value}) {
  const root=document.documentElement;
  const rules=[...document.styleSheets].flatMap(sheet=>[...sheet.cssRules]);
  const rule=rules.filter(r=>r.style?.getPropertyValue(property) && root.matches(r.selectorText)).at(-1);
  const original=rule.style.getPropertyValue(property),priority=rule.style.getPropertyPriority(property);
  const box=e=>e.getBoundingClientRect();
  const bounds=e=>{const r=box(e);return [r.x,r.y,r.width,r.height];};
  function snapshot(){
    const headers=[...document.querySelectorAll('.dashboard-panels .panel > header:first-child,.rail-panels .work-panel > header')].map(h=>{
      const p=h.parentElement;
      return {name:h.querySelector('h2').textContent,left:box(h).left-box(p).left-p.clientLeft,
        right:box(p).right-box(h).right-parseFloat(getComputedStyle(p).borderRightWidth)};
    });
    const rows={};
    for(const selector of ['.task-row','.progress-row','.file-row','.plan-list li','.inbox-row']){
      const row=[...document.querySelectorAll(selector)].find(e=>e.checkVisibility());
      if(!row)continue;
      const css=getComputedStyle(row);
      rows[selector]={block:[parseFloat(css.paddingTop),parseFloat(css.paddingBottom)],height:box(row).height};
    }
    const command=document.querySelector('.dashboard .app-bar #routes button,.desk-rail #routes button');
    const field=document.querySelector('.dashboard-context input,.desk-rail input[type=search],.desk-rail input.text-input');
    const title=document.querySelector('.dashboard-heading h1,.reading-title');
    const task=[...document.querySelectorAll('.task-row .type-body')].find(e=>e.textContent.includes('western sampling station'));
    let lines;
    if(task){
      const text=task.firstChild,range=document.createRange();range.selectNodeContents(task);
      const fragments=[...range.getClientRects()],first=fragments[0],check=box(task.closest('.task-row').querySelector('input'));
      const intact=[...text.textContent.matchAll(/\S+/g)].every(word=>{
        range.setStart(text,word.index);range.setEnd(text,word.index+word[0].length);return range.getClientRects().length===1;
      });
      lines={count:fragments.length,first:[first.top,first.bottom],checkbox:[check.top,check.bottom],
        beside:check.right<=first.left && check.top<first.bottom && check.bottom>first.top,intact,fits:task.scrollWidth<=task.clientWidth+1};
    }
    const grid=document.querySelector('.dashboard-panels,.rail-panels'),outer=document.querySelector('#view');
    const scroll=[...document.querySelectorAll('.task-list,.progress-history,.file-list,.calendar-agenda')].filter(e=>e.clientHeight && e.scrollHeight>e.clientHeight+1).map(e=>{
      const initial=e.scrollTop,outerY=outer.scrollTop;e.scrollTop=initial?0:30;
      const result={owner:e.className,local:e.scrollTop!==initial && outer.scrollTop===outerY};e.scrollTop=initial;return result;
    });
    return {headers,rows,lines,scroll,controls:command && [getComputedStyle(command).padding,box(command).width,box(command).height],
      fieldPadding:field && getComputedStyle(field).padding,fonts:[title,task].filter(Boolean).map(e=>getComputedStyle(e).font),
      panelGap:getComputedStyle(grid).gap,allocation:[...document.querySelectorAll('.dashboard-panels,.desk-rail,.pane')].map(bounds)};
  }
  const before=snapshot();let during;
  try {rule.style.setProperty(property,value);during=snapshot();}
  finally{rule.style.setProperty(property,original,priority);}
  return {owner:rule.selectorText,property,original,value,before,during,after:snapshot()};
}

export async function verifyAdjustments({page,out,btn,settle,size}){
  await mkdir(out,{recursive:true});
  await size(1440,1000);
  const results=[];
  for(const view of ['Home','Resource','Project','Desk']){
    if(view==='Resource')await btn('Literature').click();
    if(view==='Project'){await btn('Home').click();await btn('Canopy survey').click();}
    if(view==='Desk'){
      await page.getByRole('option').filter({hasText:'Observations.md'}).dblclick();
      await page.locator('.reading-title').waitFor();
    }
    for(const density of ['Comfortable','Compact']){
      await page.locator('html').evaluate((e,d)=>Object.assign(e.dataset,{density:d,textSize:'Extra large'}),density);
      await settle();
      for(const [property,value] of [['--panel-inset','20px'],['--list-row-padding','13px']]){
        const record=await page.evaluate(probe,{property,value});
        const {before,during,after}=record;
        assert.deepEqual(after,before,view+' restored '+property);
        for(const key of ['controls','fieldPadding','fonts','panelGap','allocation'])assert.deepEqual(before[key],during[key],view+' '+key);
        assert.ok(before.fieldPadding,view+' mounted input');
        if(property==='--list-row-padding'){
          for(const [selector,row] of Object.entries(during.rows)){
            assert.ok(row.height>before.rows[selector].height,view+' rendered row growth '+selector);
          }
        }
        for(const [phase,s] of Object.entries({before,during})){
          const inset=view==='Desk'?12:phase==='during' && property==='--panel-inset'?20:14;
          assert.equal(s.headers.length,view==='Desk'?1:view==='Home'?5:3);
          for(const h of s.headers)assert.deepEqual([h.left,h.right],[inset,inset],view+' '+h.name);
          assert.ok(s.rows['.task-row'] && (view==='Desk' || s.rows['.progress-row']));
          for(const row of Object.values(s.rows)){
            const expected=phase==='during' && property==='--list-row-padding'?13:density==='Compact'?4:8;
            assert.deepEqual(row.block,[expected,expected]);
          }
          assert.ok(s.lines?.count>1 && s.lines.beside && s.lines.intact && s.lines.fits,view+' multiline');
          assert.ok(s.scroll.every(entry=>entry.local));
          if(view!=='Desk')assert.ok(s.scroll.some(entry=>entry.owner.includes('progress-history')));
          if(view!=='Resource')assert.ok(s.scroll.some(entry=>entry.owner.includes('task-list')));
        }
        results.push({view,density,...record});
      }
      if(view==='Home'){
        await btn('Inbox').click();
        await page.locator('.inbox-row').first().waitFor();
        const record=await page.evaluate(probe,{property:'--list-row-padding',value:'13px'});
        const before=record.before.rows['.inbox-row'],during=record.during.rows['.inbox-row'];
        assert.deepEqual(before.block,density==='Comfortable'?[8,8]:[4,4]);
        assert.deepEqual(during.block,[13,13]);assert.ok(during.height>before.height);
        assert.deepEqual(record.after,record.before);
        results.push({view:'Inbox',density,...record});
        await page.keyboard.press('Escape');
      }
      if(view==='Desk' && density==='Comfortable'){
        const button=page.locator('.task-row .type-body').filter({hasText:'western sampling station'});
        await button.scrollIntoViewIfNeeded();
        await page.mouse.move(0,0);await settle();
        await page.screenshot({path:path.join(out,'desk-multiline.png'),caret:'hide'});
      }
    }
  }
  await writeFile(path.join(out,'adjustments.json'),JSON.stringify(results,null,2)+'\n');
  console.log(results.length+' source-rule edits and restorations passed.');
}
