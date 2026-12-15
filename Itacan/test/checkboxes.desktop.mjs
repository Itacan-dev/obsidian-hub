// Run from Itacan after npm run build. A supplied output directory retains review evidence.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';
import {makeFixture,names,note} from '../docs/tasks-refinement/standalone/fixture.mjs';
import {rail,hold} from '../docs/tasks-refinement/t1/before.mjs';
import {pending} from '../docs/tasks-refinement/t1/pending.mjs';
import {hosts} from '../docs/tasks-refinement/t2/hosts.mjs';

const [phase='all',out]=process.argv.slice(2);
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-checks-'));
const dir=path.join(temp,'Library');
const source='# Field checks\n\n- [x] Record the upstream reading\n- [ ] Compare the two water levels before archiving the data\n  - [X] Note the time of collection\n  - [ ] Check the second reading\n\n> - [x] Return the key\n\n1. [ ] Review the log\n';
let run;
const record={phase,checks:[],captures:[]};
async function shot(key,node){
  if(!out)return;
  await node.screenshot({path:path.join(out,key+'.png'),animations:'disabled',scale:'css'});
  record.captures.push(key+'.png');
}
function passed(key){console.log('PASS',key);record.checks.push(key);}
const state=async()=>JSON.parse(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8'));
async function measure(n){
  const box=e=>e.getBoundingClientRect(),size=e=>[box(e).width,box(e).height];
  const target=n.parentElement,face=target.querySelector('.check-face'),tick=face?.querySelector('svg');
  const label=n.closest('.setting-row')?.querySelector('.setting-copy label');
  const rect=box(target);
  const c=face&&getComputedStyle(face);
  return {target:size(target),input:size(n),size:face&&size(face),radius:c?.borderRadius,background:c?.backgroundColor,
    edge:c?.borderTopColor,opacity:getComputedStyle(target).opacity,mark:tick&&size(tick),tick:tick&&getComputedStyle(tick).stroke,
    ring:getComputedStyle(target).outlineWidth,checked:n.checked,
    offset:label&&rect.y+rect.height/2-box(label).y-box(label).height/2};
}
function verifyBox(b,round=false){
  assert.deepEqual(b.target,[24,24]);
  assert.deepEqual(b.input,[24,24]);
  assert.deepEqual(b.size,[16,16]);
  assert.equal(b.radius,round?'50%':'4px');
  assert.equal(b.opacity,'1');
  assert.deepEqual(b.mark,b.checked?[14,14]:[0,0]);
  assert.equal(b.background==='rgba(0, 0, 0, 0)',!b.checked);
}
try{
  if(out)await fs.mkdir(out,{recursive:true});
  const tasks=await makeFixture(dir,'Classic Light');
  await fs.writeFile(path.join(dir,note),source);
  const id=i=>tasks.find(t=>t.title===names[i]).id;
  if(phase==='earlier'){
    const data=await state();
    data.version=1;delete data.scheduledPlans;
    data.oath={id:randomUUID(),owner:'Projects/Forest survey',status:'scheduled',day:'2026-12-10',condition:'manual',
      startsAt:'2026-12-10T18:00:00.000Z',taskIds:[id(4),id(3)],selected:[],rests:[]};
    await fs.writeFile(path.join(dir,'itacan-work.json'),JSON.stringify(data));
  }
  run=['narrator','contrast','display'].includes(phase)
    ?await (await import('./checkbox-windows.mjs')).systemDesktop(temp,dir):await desktop(temp,dir);
  const {app,page,button,action,dialog}=run;
  if(!['narrator','contrast','display'].includes(phase)){
    await page.setViewportSize({width:1440,height:940});
    await page.emulateMedia({reducedMotion:'reduce'});
  }
  const stable=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  };
  const away=()=>page.mouse.move(1,1);
  const panel=page.locator('.work-panel:visible:has(> .task-list)').first();
  const row=(i,scope=panel)=>scope.locator('.task-row[data-id="'+id(i)+'"]');
  const r=row(0);
  const title=r.locator('.task-heading-text button'),parent=r.locator('.task-row-title input');
  const disclose=async row=>{
    const d=row.locator('details.task-row-steps');
    if(!await d.evaluate(n=>n.open))await d.locator('summary').press('Enter');
    await stable();
  };
  const change=async(group,op,args)=>{
    await page.evaluate(async({group,op,args})=>window.itacan[group]((await window.itacan.home()).library.session,op,args),{group,op,args});
    const changed=page.evaluate(()=>new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true})));
    await app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));await changed;await stable();
  };
  const settings=data=>change('settings','save',data);
  const plan=()=>change('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Finish the canopy survey.',items:[0,1,2].map(i=>({kind:'task',ref:id(i)}))});
  const theme=async scheme=>{await settings({theme:'Classic '+scheme});await r.waitFor();};
  const close=async()=>{await page.keyboard.press('Escape');await dialog().waitFor({state:'hidden'});};
  await r.waitFor();await stable();
  if(phase==='earlier'){
    await page.locator('.oath-control').click();
    const boxes=dialog().getByRole('checkbox');
    await boxes.first().waitFor();
    assert.equal(await boxes.count(),2);
    for(const box of await boxes.all()){
      assert.ok(await box.isDisabled());
      verifyBox(await box.evaluate(measure));
    }
    assert.ok(await boxes.first().isChecked());
    await shot('scheduled-oath',dialog());
    await close();
    // Test the two existing Roadmap field constructions without mounting an application route.
    const {build}=await import('esbuild');
    const fixture=await build({stdin:{resolveDir:process.cwd(),contents:`
      import {field,checkTarget} from './renderer/ui/field.js';
      const sample=document.createElement('div'),label=document.createElement('label');
      label.className='field';
      const check=document.createElement('input');check.type='checkbox';
      label.append('Tasks in this phase',checkTarget(check,'span'));
      sample.append(label);field(sample,'Milestone achieved','checkbox');
      sample.id='field-review';document.querySelector('.work-panel').prepend(sample);`},
      bundle:true,format:'iife',write:false});
    await page.evaluate(fixture.outputFiles[0].text);
    for(const box of await page.locator('#field-review input').all()){
      await box.press('Space');assert.ok(await box.isChecked());verifyBox(await box.evaluate(measure));
    }
    assert.equal(await page.locator('#field-review input').count(),2);
    passed('Scheduled earlier Oath disabled on/off and isolated phase and milestone helpers');
  }
  if(['all','fields'].includes(phase)){
    record.fields=[];
    for(const scheme of ['Light','Dark']){
      await theme(scheme);
      await button('Settings').click();await action('Files & Data').click();
      const pref=dialog().locator('.setting-row:has(input[type=checkbox])'),box=pref.locator('input');
      await away();await stable();
      const b=await box.evaluate(measure);
      console.log(scheme,'preference',b);
      verifyBox(b);assert.ok(Math.abs(b.offset)<2);
      await shot(scheme+'-preference',pref);
      const old=await box.isChecked();
      await pref.locator('label[for]').click();
      assert.equal(await box.isChecked(),!old);
      await box.press('Space');assert.equal(await box.isChecked(),old);
      await close();
      await button('Create in Calendar').click();
      await page.getByRole('menuitem',{name:'New event'}).click();
      const day=dialog().getByRole('checkbox',{name:'All day'});
      await dialog().getByLabel('Title',{exact:true}).fill('Observe the northern station');
      const open=await day.evaluate(measure);verifyBox(open);assert.equal(open.checked,false);
      await day.click({position:{x:1,y:1}});assert.ok(await day.isChecked());
      await day.press('Space');assert.ok(!await day.isChecked());await day.press('Space');await away();
      const checked=await day.evaluate(measure);verifyBox(checked);assert.equal(checked.ring,'2px');
      await shot(scheme+'-event',dialog());
      await day.evaluate(n=>n.disabled=true);
      const disabled=await day.evaluate(measure);verifyBox(disabled);
      assert.equal(disabled.background,checked.background);assert.equal(disabled.tick,checked.tick);
      await shot(scheme+'-disabled',dialog().locator('.event-all-day'));
      await day.evaluate(n=>n.disabled=false);
      await action('Cancel').click();await dialog().waitFor({state:'hidden'});
      assert.equal((await state()).events?.length||0,0);
      record.fields.push({scheme,preference:b,open,checked,disabled});
      passed(scheme+' preference label, keyboard, All day edge, disabled paint, cancel');
    }
  }
  const expand=async(open,name='Tasks')=>{await button((open?'Expand ':'Collapse ')+name).press('Enter');await stable();};
  const group=name=>panel.locator('[data-task-group="'+name+'"] > summary');
  const summary=(i,scope)=>row(i,scope).locator('details.task-row-steps > summary');
  const checkbox=i=>row(i).locator('.task-row-title input');
  const stored=async i=>(await state()).tasks.find(t=>t.id===id(i));
  if(phase==='pending'||phase==='hosts'){
    record.behavior={};
    await (phase==='pending'?pending:hosts)({run,page,button,plan,row,id,checkbox,group,summary,state,shot,stable,result:record,
      panel,change,expand,stored});
    passed(phase==='pending'?'T1 cross-surface guards, rejected requests, concurrent completion, reopen and focus':'T2 Home, Project, Resource, rail thresholds, attachment, spacing and expansion');
  }
  if(phase==='tasks'||phase==='all'){
    const saved=(await state()).tasks;
    record.alignments=[];
    function positions(root){
      const box=n=>n.getBoundingClientRect();
      const origin=box(root);
      return [...root.querySelectorAll('.check-target')].map(t=>{
        const label=t.closest('.task-step-list > *')?.querySelector('.task-step-text') || root.querySelector('.task-heading-text > *');
        const range=document.createRange();range.selectNodeContents(label);
        const first=range.getClientRects()[0],s=getComputedStyle(label),b=box(label),f=box(t.querySelector('.check-face'));
        const line=label.tagName==='TEXTAREA'?b.y+parseFloat(s.paddingTop)+parseFloat(s.borderTopWidth)+parseFloat(s.lineHeight)/2:first.y+first.height/2;
        return {axis:f.x+f.width/2-origin.x,text:b.x-origin.x,delta:f.y+f.height/2-line,lines:first?range.getClientRects().length:Math.round(b.height/parseFloat(s.lineHeight))};
      });
    }
    for(const scheme of ['Light','Dark']){
      for(const size of ['Standard','Large','Extra large']){
        await settings({theme:'Classic '+scheme,textSize:size,density:size==='Standard'?'Comfortable':'Compact',
          accent:size==='Standard'?'Theme default':scheme==='Light'?'Blue':'Amber'});
        await r.waitFor();await disclose(r);await panel.locator('.task-list').evaluate(n=>n.scrollTop=0);await away();
        await page.evaluate(()=>document.activeElement.blur());await stable();
        const list=await r.evaluate(positions);
        assert.deepEqual(list.map(i=>[i.axis,i.text]),[[20,40],[40,56],[40,56],[40,56]]);
        assert.ok(list.every(i=>Math.abs(i.delta)<=2),JSON.stringify(list));
        verifyBox(await parent.evaluate(measure));
        for(const box of await r.locator('.task-step-list input').all())verifyBox(await box.evaluate(measure),true);
        const key=scheme+'-'+size.replace(' ','-');
        await shot(key+'-list',panel);
        await title.press('Enter');const editor=dialog();
        const card=editor.locator('.task-preview .task-row');await card.waitFor();await stable();
        const draft=await card.evaluate(positions);
        assert.ok(draft.every(i=>Math.abs(i.delta)<=1),JSON.stringify(draft));
        record.alignments.push({scheme,size,list,draft});
        await shot(key+'-draft',editor.locator('.task-preview'));
        const fields=editor.getByLabel('Step text',{exact:true}),checks=editor.getByLabel('Step complete',{exact:true});
        await fields.nth(1).click();assert.ok(!await checks.nth(1).isChecked());
        await checks.nth(1).press('Space');assert.ok(await checks.nth(1).isChecked());
        assert.match(await checks.nth(1).getAttribute('aria-description'),/Step 2 of 3.*northern/);
        await editor.getByLabel('Reorder step').nth(1).press('Alt+Home');
        assert.match(await checks.first().getAttribute('aria-description'),/Step 1 of 3.*northern/);
        await fields.first().fill('First reading\nSecond reading\nLast reading');
        assert.ok(Math.abs((await card.evaluate(positions))[1].delta)<1);
        await action('Cancel').press('Enter');await editor.waitFor({state:'hidden'});
        assert.deepEqual((await state()).tasks,saved);
      }
    }
    passed('Both themes, all text sizes, first lines, 20px child indent, 8px visible gap, draft naming and Cancel');
    await settings({theme:'Classic Light',textSize:'Standard',density:'Comfortable',accent:'Theme default'});
    await r.waitFor();await disclose(r);await stable();
    const step=r.locator('.task-step-list input').nth(1);
    const settled=async()=>{await page.locator('.task-row[aria-busy]').first().waitFor({state:'detached'});await stable();};
    await r.locator('.task-step-text').nth(1).click();await settled();
    assert.ok((await stored(0)).steps[1].done);assert.ok(!(await stored(0)).done);
    await step.press('Space');await settled();assert.ok(!(await stored(0)).steps[1].done);
    await plan();await r.waitFor();await disclose(r);
    const area=page.locator('.plan-panel:visible'),mirror=row(0,area).locator('.task-row-title input');
    await mirror.waitFor();
    for(const input of [step,parent]){
      const release=await hold({run,page,stable});await input.press('Space');
      try{
        const b=await input.evaluate(measure);verifyBox(b,input===step);
        assert.equal(b.checked,true);assert.equal(b.ring,'2px');
        assert.equal(await input.getAttribute('aria-disabled'),'true');
        assert.equal(await mirror.isChecked(),input===parent);
        if(input===parent)verifyBox(await mirror.evaluate(measure));
        await shot(input===parent?'pending-task':'pending-step',r);
      }finally{await release(true);}
      await settled();assert.ok(!await input.isChecked());await page.locator('#message').click();
    }
    assert.equal(await row(0,area).locator('details.task-row-steps').count(),0);
    await expand(true,'Plan');const live=row(0,area);await disclose(live);
    await shot('expanded-plan',live);
    for(const input of [live.locator('.task-step-list input').nth(1),live.locator('.task-row-title input')]){
      for(const done of [true,false]){
        await input.press('Space');await settled();
        assert.equal(await input.isChecked(),done);
        const t=await stored(0);
        assert.equal((await input.evaluate(n=>!!n.closest('.task-step-list')))?t.steps[1].done:t.done,done);
      }
    }
    await expand(false,'Plan');await title.click();
    const fields=dialog().getByLabel('Step text',{exact:true}),grips=dialog().getByLabel('Reorder step');
    await grips.last().dragTo(grips.first(),{targetPosition:{x:4,y:2}});
    assert.equal(await fields.first().inputValue(),'Record findings');
    await action('Add step').click();await fields.last().fill('End of day\nCheck the notes');
    await dialog().getByLabel('Step complete',{exact:true}).last().press('Space');
    await action('Save').click();await dialog().waitFor({state:'hidden'});
    const after=await stored(0);
    assert.equal(after.steps[0].text,'Record findings');assert.equal(after.steps.at(-1).text,'End of day\nCheck the notes');assert.ok(after.steps.at(-1).done);
    await title.click();await dialog().getByLabel('Remove step').last().click();await action('Save').click();
    await dialog().waitFor({state:'hidden'});assert.equal((await stored(0)).steps.length,3);
    passed('Label, step independence, pending fill and rollback, executing Plan, drag and keyboard reorder, multiline Save, reopen and remove');
  }
  if(phase==='passive'){
    await plan();
    const area=page.locator('.plan-panel:visible').first();
    const done=row(1,area).locator('.task-row-title input');
    await done.press('Space');await page.locator('.plan-panel .task-row[data-id="'+id(1)+'"] .task-row-title input:checked').waitFor();
    await stable();assert.ok((await stored(1)).done);
    const before=(await state()).tasks;
    for(const scheme of ['Light','Dark']){
      await theme(scheme);
      await button('Edit plan').click();
      const entries=dialog().locator('.plan-editor-item > button');
      await entries.first().waitFor();
      for(const [i,status] of ['Open','Completed','Open'].entries()){
        const entry=entries.nth(i);
        assert.ok((await entry.locator('small').first().innerText()).startsWith(status));
        assert.equal(await entry.getAttribute('aria-description'),status);
        assert.equal(await entry.locator('[data-intent=planTask]').count(),1);
        assert.equal(await entry.getByRole('checkbox').count(),0);
      }
      await shot(scheme+'-planner',dialog());await action('Add to Plan').first().click();
      const eligible=dialog().locator('.plan-pick-row:enabled').first();
      await eligible.click();
      assert.equal(await eligible.getAttribute('aria-pressed'),'true');
      assert.match(await eligible.innerText(),/New/);
      assert.match(await dialog().locator('.plan-pick-row:disabled').first().innerText(),/In plan/);
      assert.equal(await action(names[1]).count(),0);
      await shot(scheme+'-picker',dialog());await eligible.press('Space');
      assert.equal(await eligible.getAttribute('aria-pressed'),'false');
      for(let i=0;i<3 && await dialog().count();i++){await page.keyboard.press('Escape');await stable();}
      await button('The Oath').click();
      const picks=dialog().locator('.oath-plan-card .plan-pick-row');
      await picks.first().waitFor();await picks.first().press('Space');
      assert.equal(await picks.first().getAttribute('aria-pressed'),'true');
      assert.match(await picks.first().ariaSnapshot(),/Open/);
      assert.match(await picks.nth(1).ariaSnapshot(),/Completed/);
      record[scheme]={
        selected:await picks.first().ariaSnapshot(),
        ineligible:await picks.nth(1).ariaSnapshot()
      };
      assert.match(record[scheme].selected,/pressed/);
      assert.match(record[scheme].ineligible,/disabled/);
      assert.ok(await picks.nth(1).isDisabled());
      assert.equal(await picks.nth(1).evaluate(n=>getComputedStyle(n).opacity),'1');
      assert.equal(await picks.nth(1).locator('.plan-item-caption > span').evaluate(n=>getComputedStyle(n).opacity),'0.5');
      await shot(scheme+'-oath',dialog());await picks.first().press('Space');
      await close();
    }
    assert.deepEqual((await state()).tasks,before);
    const {build}=await import('esbuild');
    const fixture=await build({stdin:{resolveDir:process.cwd(),contents:`
      import {planItem} from './renderer/plan/plan-card.js';
      const list=document.createElement('div');list.id='snapshot-review';
      for(const done of [false,true,null]){
        const control=document.createElement('button');
        control.append(planItem({tasks:{find:()=>{throw Error('Live task read')}}},
          {kind:'task',ref:'missing',label:'Archived task',missing:true,done},{historical:true,control}));
        list.append(control);
      }
      document.querySelector('.work-panel').prepend(list);`},bundle:true,format:'iife',write:false});
    await page.evaluate(fixture.outputFiles[0].text);
    for(const [i,status] of ['Open','Completed','Completion unknown'].entries()){
      const item=page.locator('#snapshot-review button').nth(i);
      assert.equal(await item.getAttribute('aria-description'),status+' · Source unavailable');
      assert.equal(await item.locator('small').innerText(),status+' · Source unavailable');
    }
    passed('Mixed Planner and Oath, open-only picker, selection and membership without completion, missing historical snapshots');
  }
  if(phase==='markdown'){
    const before=(await state()).tasks;
    await r.locator('.task-row-location').press('Enter');
    const pane=page.locator('.document-pane:visible').first(),marks=pane.locator('.live-task');
    for(const scheme of ['Light','Dark']){
      if(scheme==='Dark')await settings({theme:'Classic Dark'});
      await marks.first().waitFor();await stable();
      const sizes=await marks.evaluateAll(items=>items.map(node=>{
        const face=node.firstElementChild,css=getComputedStyle(face),r=node.getBoundingClientRect();
        return {width:r.width,height:r.height,em:parseFloat(css.fontSize),top:r.top-node.closest('.cm-line').getBoundingClientRect().top,
          fill:css.backgroundColor,radius:css.borderRadius,tick:face.firstElementChild.getBoundingClientRect().width,
          label:node.getAttribute('aria-label'),tab:node.tabIndex};
      }));
      assert.equal(sizes.length,6);assert.equal(await pane.getByRole('checkbox').count(),0);
      for(const [i,item] of sizes.entries()){
        assert.equal(item.label,i%2?'Open':'Completed');assert.equal(item.tab,-1);
        assert.equal(item.radius,'3px');assert.ok(Math.abs(item.em*.92-item.width)<.02);
        assert.equal(item.width,item.height);assert.equal(item.tick,i%2?0:item.width-2);
        assert.equal(item.fill==='rgba(0, 0, 0, 0)',!!(i%2));
      }
      assert.ok(Math.abs(sizes[0].top-sizes[1].top)<.02);
      record[scheme]=sizes;await shot(scheme+'-live',pane);
    }
    await marks.first().click();
    await pane.locator('.cm-line').filter({hasText:'- [x] Record'}).waitFor();
    await shot('revealed',pane);
    for(const mode of ['Read','Edit']){
      await pane.locator('.document-menu').click();
      await page.getByRole('menuitemradio',{name:mode,exact:true}).click();
      await marks.first().waitFor({state:'hidden'});await stable();
      assert.equal(await pane.getByRole('checkbox').count(),0);
      assert.match(await pane.innerText(),/\[x\] Record/);
      await shot(mode.toLowerCase(),pane);
    }
    assert.deepEqual((await state()).tasks,before);assert.equal(await fs.readFile(path.join(dir,note),'utf8'),source);
    passed('Inline x/X, nested, quoted, numbered, equal baselines, source click, literal modes, unchanged bytes and tasks');
  }
  if(phase==='interaction'){
    const saved=(await state()).tasks;
    await title.press('Enter');
    const fields=dialog().getByLabel('Step text',{exact:true}),checks=dialog().getByLabel('Step complete',{exact:true});
    const session=await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await stable();
    assert.ok(await page.evaluate(()=>matchMedia('(any-pointer:coarse)').matches));
    const tap=async n=>{
      const {x,y}=await n.boundingBox();
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+2,y:y+2}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await stable();
    };
    await tap(checks.nth(1));assert.ok(await checks.nth(1).isChecked());
    await tap(dialog().getByLabel('Task complete',{exact:true}));
    assert.ok(await dialog().getByLabel('Task complete',{exact:true}).isChecked());
    await shot('touch',dialog().locator('.task-preview'));
    await session.send('Emulation.setTouchEmulationEnabled',{enabled:false});await session.detach();
    const handle=dialog().getByLabel('Reorder step').first();
    await handle.evaluate(n=>n.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:new DataTransfer()})));
    const dragged=dialog().locator('.task-step.is-dragging');
    await dragged.waitFor();await shot('drag',dialog().locator('.task-preview'));
    record.drag=await dragged.evaluate(row=>{
      const opacity=selector=>getComputedStyle(row.querySelector(selector)).opacity;
      return {row:getComputedStyle(row).opacity,face:opacity('.check-face'),text:opacity('textarea'),handle:opacity('[data-reorder]')};
    });
    await handle.evaluate(n=>n.dispatchEvent(new DragEvent('dragend',{bubbles:true})));
    assert.deepEqual(record.drag,{row:'1',face:'1',text:'0.55',handle:'0.55'});
    passed('Reorder source retains an opaque checked step and the existing surrounding drag cue');
    await fields.last().press('End');await fields.last().press('Enter');await page.keyboard.insertText('Check again');
    assert.equal(await fields.last().inputValue(),'Record findings\nCheck again');
    await action('Cancel').press('Enter');await dialog().waitFor({state:'hidden'});
    assert.deepEqual((await state()).tasks,saved);
    passed('Touch at both target edges, multiline Enter and Cancel');
    const project=page.locator('.collection-card[data-path="Projects/Forest survey"]');
    await project.click();await expand(true,'Files');
    const preview=page.locator('.file-preview-pane').first();
    await preview.waitFor();
    await page.locator('.files .file-list').first().press('Shift+F10');
    await page.getByRole('menuitem',{name:'Hide file preview'}).press('Enter');
    await preview.waitFor({state:'hidden'});
    await button('Settings').click();await action('Files & Data').click();
    const pref=dialog().locator('.setting-row:has(input[type=checkbox])'),box=pref.locator('input');
    const area=dialog().locator('.settings-page');
    record.threshold=[];
    for(const delta of [0,1]){
      await area.evaluate((n,d)=>{
        n.style.inlineSize='calc(25em + '+d+'px)';
        n.style.boxSizing='content-box';n.style.scrollbarGutter='auto';
      },delta);
      await stable();
      const stacked=await pref.evaluate(n=>n.querySelector('.check-target').getBoundingClientRect().top>=n.querySelector('.setting-copy').getBoundingClientRect().bottom);
      assert.equal(stacked,delta===0);record.threshold.push({delta,stacked});
      await shot('settings-'+(delta?'adjacent':'stacked'),pref);
    }
    await area.evaluate(n=>n.removeAttribute('style'));
    assert.ok(await box.isChecked());
    await app.evaluate(()=>{
      const io=process.getBuiltinModule('node:fs/promises'),rename=io.rename;
      io.rename=async function(source,dest){
        if(dest.endsWith('itacan-work.json')){
          io.rename=rename;
          throw Error('Fixture rejected preference write');
        }
        return rename.call(this,source,dest);
      };
    });
    await box.press('Space');await action('Retry').waitFor();
    assert.ok(await box.isChecked());assert.notEqual((await state()).settings.filesPreviewOpen,false);
    await shot('settings-rollback',pref);await action('Retry').press('Enter');
    await action('Retry').waitFor({state:'hidden'});await stable();
    await action('Close dialog').click();await dialog().waitFor({state:'hidden'});
    assert.equal((await state()).settings.filesPreviewOpen,false);
    await button('Settings').click();await action('Files & Data').click();
    assert.ok(!(await box.isChecked()));
    await action('Restore defaults').click();await action('Restore defaults').click();
    await pref.locator('input:checked').waitFor();
    await action('Close dialog').click();await dialog().waitFor({state:'hidden'});await stable();
    assert.ok(await preview.isHidden());
    assert.notEqual((await state()).settings.filesPreviewOpen,false);
    assert.deepEqual(run.errors,[]);
    await run.stop();run=await desktop(temp,dir,'restart');
    await run.button('Settings').click();await run.action('Files & Data').click();
    assert.ok(await run.dialog().getByLabel('Show preview in expanded Files').isChecked());
    await run.action('Close dialog').click();
    await run.page.locator('.collection-card[data-path="Projects/Forest survey"]').click();
    await run.button('Expand Files').press('Enter');await run.page.locator('.file-preview-pane').first().waitFor();
    passed('25em and +1px, failed preference rollback, Retry, restored defaults, independent session override and restart');
  }
  if(['matrix','display','contrast','narrator'].includes(phase)){
    const context={app,page,dialog,shot,record,passed,measure,verifyBox,stable,away,temp,title,action,out};
    await title.press('Enter');await dialog().locator('.task-preview .task-row').waitFor();
    if(phase==='narrator')await (await import('./checkbox-windows.mjs')).reader(context);
    else await (await import('./checkbox-matrix.mjs')).matrix(context);
  }
  assert.ok(record.checks.length);
  assert.deepEqual(run.errors,[]);
  if(out)await fs.writeFile(path.join(out,phase+'.json'),JSON.stringify(record,null,2)+'\n');
}finally{
  await run?.stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
