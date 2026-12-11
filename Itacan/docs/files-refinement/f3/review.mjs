import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {iconNames} from '../../../renderer/ui/icon-names.mjs';
import {fixture,project,resource,attached,second,deep,planned,taskFile,paper,other,attachedTask,now} from './fixture.mjs';

const section=process.argv[2] || 'visual',out=import.meta.dirname;
assert.ok(['visual','changes','returns','handoff'].includes(section));
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-f3-'));
const dir=path.join(temp,'Field library'),result={section};
let run;
try{
  const taskIds=await fixture(dir);
  run=await desktop(temp,dir);
  const {page,button}=run, panel=page.locator('.workspace-work > .files').first(),browser=panel.locator('.folder-browser');
  const tree=p=>browser.locator('[data-tree-path="'+p+'"]'),rail=p=>page.locator('.desk-rail [data-tree-path="'+p+'"]');
  const row=p=>browser.locator('.file-row[data-path="'+p+'"]');
  const heading=p=>browser.locator('.file-tree > [data-folder="'+p+'"]');
  const menu=name=>page.getByRole('menuitem',{name,exact:true});
  const marker=(n,level)=>n.locator('.explorer-plan-marker[data-plan-level="'+level+'"]');
  async function level(control,expected) {
    await control.waitFor();
    if(expected){
      await marker(control,expected).waitFor();
      const description=await control.getAttribute('aria-description');
      assert.ok(description.includes(expected==='direct'?'Explicitly included in the active Plan':'Contains work included in the active Plan'));
      assert.equal(await marker(control,expected).getAttribute('aria-hidden'),'true');
    }else await control.locator('.explorer-plan-marker').waitFor({state:'detached'});
  }
  const paint=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  async function settled(){await page.waitForFunction(()=>!document.querySelector('#application').inert && !document.querySelector('[data-panel-moving],.panel-motion-slot'));await paint();}
  async function home(){if(!await page.locator('.home').count())await button('Home').click();await page.locator('.home').waitFor();}
  async function workspace(owner){
    await home();await page.locator('.collection-card[data-path="'+owner+'"]').click();await heading(owner).press('Enter');
    await browser.locator('.folder-crumbs').getByText('Contents',{exact:true}).waitFor();await settled();
  }
  async function visit(owner,relative){
    let dest=owner;
    for(const name of relative.split('/')){
      dest+='/'+name;await row(dest).press('Enter');
      await browser.locator('.folder-crumbs').getByRole('button',{name,exact:true}).waitFor();
      await settled();
    }
    return dest;
  }
  async function doorway(p){await tree(p).press('Enter');await row(p+'/Reference notes.md').waitFor();await settled();}
  async function expand(open){await button((open?'Expand':'Collapse')+' Files').press('Enter');await settled();}
  async function appearance(theme,density='Comfortable',text='Standard'){
    await button('Settings').click();await run.action('Appearance').click();
    for(const [label,value] of [['Theme',theme],['Density',density],['Text size',text]])await run.dialog().getByLabel(label,{exact:true}).selectOption(value);
    await run.action('Close dialog').click();await settled();
  }
  const state=()=>page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));
  async function wake(time){
    if(time)await page.clock.setFixedTime(new Date(time));
    const change=page.evaluate(()=>new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true})));
    await run.app.evaluate(({powerMonitor},value)=>{if(value)globalThis.reviewTime=value;powerMonitor.emit('resume');},time);
    await change;await settled();
  }
  async function operation(group,action,data){
    const committed=await page.evaluate(async({group,action,data})=>{
      const api=window.itacan;return api[group]((await api.home()).library.session,action,data);
    },{group,action,data});
    await wake();return committed;
  }
  const selected=()=>browser.locator('.file-row[aria-selected=true]').evaluateAll(nodes=>nodes.map(n=>n.dataset.path));
  async function back(expected){
    await button('Workspace').press('Enter');await browser.waitFor();await settled();
    assert.deepEqual(await selected(),expected?[expected]:[]);
    assert.ok(await button('Workspace').evaluate(n=>n===document.activeElement));
    assert.equal(await panel.getAttribute('data-expanded'),null);
  }
  async function open(path,owner){
    await row(path).press('Enter');
    await page.locator('.selected-pane .tabs [aria-pressed=true][data-path="'+path+'"]').waitFor();
    await page.locator('.rail-heading [data-folder="'+owner+'"]').waitFor();await settled();
  }
  const screens={};
  async function calibration(scheme){
    const values=await browser.evaluate((b,{planned,taskFile})=>{
      const option=p=>b.querySelector('.file-row[data-path="'+p+'"]');
      const direct=option(planned),indirect=option(taskFile);
      const clear=option(planned.slice(0,planned.lastIndexOf('/')+1)+'Canopy.jpg');
      const vars=['--files-plan-icon-size','--files-plan-dot-size','--files-plan-gap','--files-plan-end-inset'];
      const get=()=>{
        const m=direct.querySelector('.explorer-plan-marker'),dot=indirect.querySelector('.explorer-plan-marker');
        const css=getComputedStyle(m),last=direct.lastElementChild.getBoundingClientRect();
        const date=document.createRange();date.selectNodeContents(direct.lastElementChild.firstChild);
        return {icon:m.firstElementChild.getBoundingClientRect().width,dot:dot.getBoundingClientRect().width,
          gap:parseFloat(css.marginInlineStart),endInset:last.right-m.getBoundingClientRect().right,
          dateClear:m.getBoundingClientRect().left-date.getBoundingClientRect().right,
          clearRowWidth:clear.getBoundingClientRect().width,clearMarkers:clear.querySelectorAll('.explorer-plan-marker').length,
          rowHeights:[direct,indirect,clear].map(n=>n.getBoundingClientRect().height),
          dateWidths:[...direct.querySelectorAll('small')].map(n=>n.getBoundingClientRect().width),
          treeRow:b.querySelector('[data-root]').getBoundingClientRect().height,treeWidth:b.firstElementChild.getBoundingClientRect().width};
      };
      const reference=get();
      try{
        vars.forEach((v,i)=>b.style.setProperty(v,['20px','9px','8px','4px'][i]));
        return {reference,trial:get()};
      }finally{for(const v of vars)b.style.removeProperty(v);}
    },{planned,taskFile});
    const {reference:a,trial:b}=values;
    assert.deepEqual([a.icon,a.dot,a.gap,a.endInset],[16,7,4,0]);assert.deepEqual([b.icon,b.dot,b.gap,b.endInset],[20,9,8,4]);
    assert.equal(a.clearMarkers,0);assert.ok(a.rowHeights.every(n=>n===a.rowHeights[2]));
    assert.equal(a.treeRow,32);assert.equal(b.treeRow,a.treeRow);assert.equal(a.treeWidth,b.treeWidth);
    assert.ok(a.dateClear>=a.gap-0.1);assert.deepEqual(a.dateWidths,b.dateWidths);
    assert.equal(await marker(row(planned),'direct').evaluate(n=>n.firstElementChild.getBoundingClientRect().width),a.icon);
    const cdp=await page.context().newCDPSession(page);
    try{
      const {nodes}=await cdp.send('Accessibility.getFullAXTree');
      values.accessibility=Object.fromEntries([planned,taskFile].map(p=>{
        const ax=nodes.find(n=>n.role?.value==='option' && n.name?.value===p.split('/').at(-1));
        assert.ok(ax?.description?.value.includes(p) && ax.description.value.includes('active Plan'));
        return [ax.name.value,{role:ax.role.value,description:ax.description.value}];
      }));
    }finally{await cdp.detach();}
    (result.calibration ||= {})[scheme]=values;
  }
  async function shot(key,target=panel){
    await paint();await target.screenshot({path:path.join(out,key+'.png')});
    screens[key]=await target.evaluate(n=>{
      const box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(x=>Math.round(x*100)/100);};
      const b=n.querySelector('.folder-browser');
      const markers=[...n.querySelectorAll('.explorer-plan-marker')].map(m=>{
        const row=m.closest('[role=treeitem],.file-row,[data-folder]'),object=m.firstElementChild,css=getComputedStyle(m);
        return {path:row.dataset.treePath || row.dataset.path || row.dataset.folder,level:m.dataset.planLevel,row:box(row),marker:box(m),
          glyph:object?.dataset.intent || 'dot',color:object?css.color:getComputedStyle(m,'::before').backgroundColor,description:row.getAttribute('aria-description')};
      });
      return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,layout:b?.dataset.layout,
        width:b?.getBoundingClientRect().width,panes:b && [...b.children].filter(x=>!x.hidden).map(x=>box(x)[2]),markers,
        outerOverflow:document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth};
    });
    assert.equal(screens[key].outerOverflow,0);
    return screens[key];
  }
  const {electron,served}=await identity(page,run.app);
  Object.assign(result,{electron,served,planGlyph:iconNames.panelPlan});
  const h={run,page,button,panel,browser,dir,taskIds,tree,rail,row,heading,menu,marker,level,paint,settled,home,workspace,visit,doorway,expand,
    appearance,state,wake,operation,selected,back,open,shot,result};
  if(section==='visual'){
    for(const [scheme,theme] of [['light','Classic Light'],['dark','Classic Dark']]){
      await page.setViewportSize({width:1440,height:1440});await appearance(theme);
      await home();
      const card=page.locator('.collection-card[data-path="'+project+'"]');
      assert.equal(await card.getAttribute('data-plan-tier'),'0');
      assert.equal(await page.locator('.collection-card[data-path="'+resource+'"]').getAttribute('data-plan-tier'),'1');
      const cardDrawing=await card.locator('[data-intent=panelPlan]').innerHTML();
      for(const [kind,owner] of [['project',project],['resource',resource]]){
        await workspace(owner);await level(heading(owner),kind==='project'?'direct':'indirect');
        if(kind==='project'){
          assert.equal(await heading(project).locator('[data-intent=panelPlan]').innerHTML(),cardDrawing);
          await visit(project,deep);await level(row(planned),'direct');await level(row(taskFile),'indirect');
          await level(row(project+'/'+deep+'/Canopy.jpg'),null);await calibration(scheme);await row(planned).click();
          const field=tree(project+'/Fieldwork');await field.hover();await marker(field,'indirect').waitFor();
          assert.ok(await field.locator('[data-reorder]').isVisible());
          await shot(scheme+'-hover-reorder');await page.mouse.move(1,1);
        }else{
          await row(attached).press('Enter');await level(row(paper),'direct');await level(row(attachedTask),'indirect');
        }
        const compact=await shot(scheme+'-'+kind+'-compact');
        assert.ok(Math.abs(compact.panes[0]-compact.width/3)<0.1);
        await expand(true);const full=await shot(scheme+'-'+kind+'-expanded');
        assert.ok(Math.abs(full.panes[0]-full.width*.25)<.1 && Math.abs(full.panes[2]-full.width*.32)<.1);
        if(kind==='project'){
          await row(planned).press('Shift+F10');await page.keyboard.press('Escape');
          assert.ok(await row(planned).evaluate(n=>n.matches(':focus-visible') && n.innerText.includes('.md')));
          await shot(scheme+'-focused-file');await doorway(attached);
          await level(row(paper),'direct');await level(row(attachedTask),'indirect');await level(tree(second),null);
          await row(attachedTask).click();await shot(scheme+'-attachment');
          await open(attachedTask,project);
          if(await rail(attached).getAttribute('aria-expanded')!=='true')await rail(attached).press('ArrowRight');
          await level(rail(paper),'direct');await level(rail(attachedTask),'indirect');
          await rail(attachedTask).focus();await shot(scheme+'-desk',page.locator('.desk'));
          await back(attachedTask);await level(row(attachedTask),'indirect');await shot(scheme+'-returned');
        }else await expand(false);
      }
      await workspace(project);await visit(project,deep);await expand(true);
      await appearance(theme,'Compact','Extra large');await page.setViewportSize({width:460,height:1400});await settled();
      await level(row(planned),'direct');await row(planned).click();
      await row(planned).press('Shift+F10');await page.keyboard.press('Escape');
      const constrained=await shot(scheme+'-constrained');assert.equal(constrained.layout,'stacked');
      await row(taskFile).press('Shift+F10');await page.keyboard.press('Escape');
      const table=browser.locator('.file-table');
      const overflow=await table.evaluate(n=>{n.scrollLeft=n.scrollWidth;return n.scrollLeft;});
      assert.ok(overflow>0);await shot(scheme+'-constrained-markers');
      const visible=await marker(row(taskFile),'indirect').evaluate(n=>{
        const b=n.closest('.file-table').getBoundingClientRect(),r=n.getBoundingClientRect();
        return r.left>=b.left && r.right<=b.right;
      });
      assert.ok(visible);(result.tableOverflow ||= {})[scheme]=overflow;
      await expand(false);
    }
    result.screens=screens;
  }else{
    const checks=await import('./interactions.mjs');await checks[section](h);
  }
  assert.deepEqual(run.errors,[]);result.pageErrors=run.errors;
  await fs.writeFile(path.join(out,section+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log('Passed F3 '+section);
}finally{
  try{await run?.stop();}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
}
