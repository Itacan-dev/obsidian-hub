import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {trial} from './trials.mjs';

export async function createReview({page,app,theme,dest,dlg,db,btn,settle,before}){
  const events=[], adjustments=[];
  const file=name=>path.join(dest,name+'.png');
  const save=async()=>{
    await fs.writeFile(path.join(dest,'review.json'),JSON.stringify({events,adjustments}));
  };
  const picture=async(name,node=page)=>{await settle();await node.screenshot({path:file(name),caret:'hide'});};
  const keyboard=async node=>{await node.focus();await node.press('Tab');await page.keyboard.press('Shift+Tab');assert.ok(await node.evaluate(e=>e.matches(':focus-visible')));};
  async function measure(name,node){
    const value=await node.evaluate(e=>{
      const s=getComputedStyle(e),box=n=>{if(!n)return null;const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
      const target=e.closest('.check-target')||e,ts=getComputedStyle(target);
      return {box:box(e),label:box(e.labels?.[0]),focusBox:box(target),outline:ts.outline,offset:ts.outlineOffset,
        inputOutline:s.outline,accent:s.accentColor,min:s.minHeight,resize:s.resize,padding:s.padding,
        gap:getComputedStyle(e.parentElement).gap,focus:e.matches(':focus-visible'),checked:e.checked,disabled:e.disabled,
        required:e.required,selected:[e.selectionStart,e.selectionEnd],value:e.value,limit:e.maxLength,role:e.type};
    });events.push({name,...value});return value;
  }
  async function adjust(ids,view,pixel){
    if(before)return;
    await settle();
    for(const id of ids)await trial(page,id,view,adjustments,id==='F'?pixel:undefined);
  }
  async function checkbox(node,view){
    const label=node.locator('xpath=ancestor::label[1]');
    const target=before && view==='form'?node:node.locator('..');
    const original=await node.isChecked();
    await node.evaluate(e=>{e.dataset.reviewChanges='0';e.addEventListener('change',()=>e.dataset.reviewChanges=String(+e.dataset.reviewChanges+1));});
    await label.click({position:{x:2,y:2}});assert.notEqual(await node.isChecked(),original);
    await node.press('Space');assert.equal(await node.isChecked(),original);
    assert.equal(await node.getAttribute('data-review-changes'),'2');
    for(const checked of [false,true]){
      if(await node.isChecked()!==checked)await node.press('Space');
      await keyboard(node);
      const m=await measure(view+' keyboard '+checked,node);
      if(!before){assert.equal(m.outline.split(' ').at(-1),'2px');assert.equal(m.offset,'-2px');assert.deepEqual(m.focusBox.slice(2),[24,24]);}
      await picture(view+'-focused-'+checked,target);
      await adjust(['G'],view+' '+checked);
      if(checked){
        await node.evaluate(e=>e.blur());
        await adjust(['F'],view,phase=>picture('accent-'+view+'-'+phase,target));
      }
    }
    if(await node.isChecked()!==original)await node.press('Space');
    if(view==='form')return;
    if(!before)for(const mode of ['none','active']){
      await page.emulateMedia({forcedColors:mode});
      for(const accent of (mode==='active'?['Theme default']:['Theme default','Blue','Forest','Plum','Amber'])){
        await page.locator('html').evaluate((e,v)=>e.dataset.accent=v,accent);
        for(const state of [false,true]){
          if(await node.isChecked()!==state)await node.press('Space');
          await node.evaluate(e=>e.blur());await page.mouse.move(0,0);
          await picture('native-'+mode+'-'+accent+'-'+state,target);
          await keyboard(node);await picture('focus-'+mode+'-'+accent+'-'+state,target);
          await measure('native '+mode+' '+accent+' '+state,node);
        }
      }
    }
    await page.emulateMedia({forcedColors:'none'});
    await page.locator('html').evaluate(e=>e.dataset.accent='Theme default');
    if(await node.isChecked()!==original)await node.press('Space');
  }
  async function seam(view){
    const g=page.locator('.scoped-search'),s=g.locator('select'),i=g.locator('input');
    const expected=before?2:1;
    const state=await g.evaluate(e=>{
      const [a,b]=[e.querySelector('select'),e.querySelector('input')].map(getComputedStyleSafe);
      function getComputedStyleSafe(n){return getComputedStyle(n);}
      const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
      return {edges:[a.borderInlineEndWidth,b.borderInlineStartWidth],corners:[a.borderStartStartRadius,a.borderStartEndRadius,b.borderStartStartRadius,b.borderStartEndRadius],
        boxes:[e,...e.querySelectorAll('select,input')].map(rect),active:document.activeElement?.outerHTML.slice(0,55)};
    });events.push({name:view,...state});
    assert.equal(state.edges.reduce((n,k)=>n+parseFloat(k),0),expected);
    assert.deepEqual(state.corners,before?['6px','6px','6px','6px']:['6px','0px','0px','6px']);
    if(view==='Resting project'||view==='Resource'){
      await i.evaluate(e=>e.blur());await s.evaluate(e=>e.blur());await picture(view+' workspace');await picture(view+' seam',g);
    }
    if(view==='Scope focus 1440'||view==='Project search 1440')await picture(view+' seam',g);
    await adjust(['H'],view);
    if(view==='Project search 380'){
      const option=s.locator('option').last(),original=await option.textContent();
      try{
        await option.evaluate(n=>n.textContent='Aktueller Arbeitsordner – vollständiger Name');await keyboard(s);
        await s.press('Alt+ArrowDown');const open=await s.evaluate(e=>e.matches(':open'));if(open)await s.press('Escape');
        await s.selectOption('workspace');await s.focus();await s.press('End');
        assert.equal(await s.inputValue(),'folder');events.push({name:'Native narrow scope',openOnAltDown:open,selected:await s.locator('option:checked').textContent()});
        await s.selectOption('workspace');
        await keyboard(i);events.push({name:'Translated scope options available at 380px',option:await option.textContent()});
      }finally{await option.evaluate((n,t)=>n.textContent=t,original);}
    }
  }
  async function visit(view){
    const modal=dlg();
    if(view==='Home'){await picture('Home full');await adjust(['A','B','C','H'],view);}
    if(view==='Task editor'){
      await picture('Task full',modal);
      await checkbox(modal.getByLabel('Task complete',{exact:true}),'task');
      await keyboard(modal.getByLabel('Title',{exact:true}));await adjust(['A','B','D','E','F'],view);
    }
    if(view==='Required title'){await picture('Empty task title',modal.getByLabel('Title',{exact:true}));await adjust(['C'],view);}
    if(view==='Task Description'){
      const area=modal.locator('textarea:visible');await measure(view,area);
      if(!before)assert.equal(await area.evaluate(e=>e.offsetHeight),78);
      await picture('Description full',modal);await picture('Description field',area);await adjust(['E'],view);
      const r=await area.boundingBox();await page.mouse.move(r.x+r.width-4,r.y+r.height-4);
      await page.mouse.down();await page.mouse.move(r.x+r.width-4,r.y+r.height+20,{steps:5});await page.mouse.up();
      const enlarged=await area.boundingBox();assert.ok(enlarged.height>r.height);events.push({name:'Native resize',before:r.height,during:enlarged.height});
      await area.evaluate(e=>{e.style.removeProperty('height');e.style.removeProperty('width');});
    }
    if(view==='Task Start date'){
      const date=modal.locator('input[type=date]:visible').first();await keyboard(date);await picture('Start pair full',modal);await adjust(['D','J'],view);
    }
    if(view==='New project'){
      const n=modal.getByRole('textbox',{name:'Name',exact:true});await keyboard(n);const m=await measure(view,n);
      assert.ok(m.required&&m.limit===180);await db('Create').click();assert.ok(await n.evaluate(e=>e.validity.valueMissing));
      await picture('Name empty',n);await n.fill('Canopy field notes');await picture('Name populated',n);await picture('Name modal',modal);
      await adjust(['A','B','C','D','E','H','J'],view);
    }
    if(view==='Settings'){const s=modal.getByLabel('Theme',{exact:true});await keyboard(s);await picture('Theme field',s);await adjust(['A','B','D'],view);}
    if(view==='Shortcut recorder'){const n=modal.locator('input[readonly]').first();await keyboard(n);assert.ok(await n.evaluate(e=>e.readOnly));await measure(view,n);}
    if(['Quick Add','Log progress','Edit plan'].includes(view)){
      await picture(view+' full',modal);await measure(view,modal.locator('textarea').first());await adjust(['E','J'],view);
    }
    if(view==='Constrained task'){await picture('Constrained full');}
    if(view==='Music transport')await adjust(['E','B'],view);
    if(view==='Resource'||view==='Resting project'||view.startsWith('Scope focus ')||view.startsWith('Project search ')||view==='Project suggestions')await seam(view);
    if(view==='Document rail')await adjust(['H'],view);
    if(view==='Document editor')await adjust(['A'],view);
    if(view==='Roadmap milestone'||view==='Roadmap phase'){
      const field=modal.locator('input[type=date]').first();const m=await measure(view,field);
      if(!before)assert.ok(m.box[3]<50&&m.box[3]>=36);
      await picture(view+' full',modal);await picture(view+' date',field);await adjust(['J'],view);
      if(view==='Roadmap milestone')await checkbox(modal.getByRole('checkbox'),'form');
      else{
        await modal.locator('details summary').click();const check=modal.getByRole('checkbox').first();
        await keyboard(check);await measure('Phase assignment keyboard',check);await check.press('Space');await check.press('Space');
      }
    }
    if(view==='The Oath'){const c=modal.getByRole('checkbox').first();await keyboard(c);await measure('Oath task focus',c);await c.press('Space');await c.press('Space');}
    if(view==='Scheduled task availability'){
      const c=modal.getByRole('checkbox').first();assert.ok(await c.isDisabled());await measure(view,c);
      const target=before?c:c.locator('..');await picture('disabled-native',target);
      if(!before){await page.emulateMedia({forcedColors:'active'});await picture('disabled-forced',target);await page.emulateMedia({forcedColors:'none'});}
    }
    if(view==='Rename preset'){
      const n=modal.getByLabel('Name',{exact:true});const m=await measure(view,n);
      assert.deepEqual(m.selected,[0,m.value.length]);assert.equal(m.value,'Input specimen');
    }
    await save();
  }
  async function rename(){
    const n=dlg().getByLabel('Name',{exact:true});await n.fill('  Reviewed specimen  ');await n.press('Enter');
    await btn('Presets').click();await page.getByRole('menuitem',{name:'Reviewed specimen',exact:true}).waitFor();await page.keyboard.press('Escape');
  }
  async function finish(){
    await btn('Home').click();await btn('New project').click();const n=dlg().getByLabel('Name',{exact:true});
    await n.fill('  Phase G test  ');await n.press('Enter');await btn('Phase G test').waitFor();
    await btn('New project').click();await dlg().getByLabel('Name',{exact:true}).fill('Cancelled name');await page.keyboard.press('Escape');
    assert.equal(await btn('Cancelled name').count(),0);
    await btn('Settings').click();await db('Shortcuts').click();
    const recorder=dlg().locator('input[readonly]');await recorder.nth(0).press('Control+Shift+7');await recorder.nth(1).press('Control+Shift+7');
    await db('Save settings').click();const alert=dlg().getByRole('alert');await alert.getByText(/already assigned/).waitFor();
    events.push({name:'Retryable Settings error',message:await alert.textContent()});await adjust(['I'], 'Settings collision');
    await recorder.nth(1).press('Control+Shift+8');await db('Save settings').click();await dlg().waitFor({state:'hidden'});
    await btn('Edit plan').click();
    const tomorrow=new Date('2026-11-29T12:00:00+01:00');
    await app.evaluate((_,ms)=>process.getBuiltinModule('node:test').mock.timers.setTime(ms),tomorrow.getTime());
    await page.clock.setFixedTime(tomorrow);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await dlg().locator('.historical-plan').waitFor();
    await adjust(['J'],'Historical Plan');events.push({name:'Historical Plan',geometry:await dlg().locator('.historical-plan').boundingBox()});
    await db('Done').click();
    await save();
  }
  return {visit,rename,finish};
}
