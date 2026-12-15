import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {project,resource,note,attached,attachment} from '../standalone/fixture.mjs';
import {rail} from '../t1/before.mjs';

function measure(panel){
  const list=panel.querySelector('.task-list'),collection=list.querySelector('.task-collection');
  const {density,textSize}=document.documentElement.dataset;
  const groups=[...collection.querySelectorAll(':scope > [data-task-group]')];
  const px=(node,prop)=>parseFloat(getComputedStyle(node)[prop]);
  const rows=[...collection.querySelectorAll('.task-group-rows > .task-row')].filter(n=>n.getClientRects().length);
  const gap=new Set(),violations=[];
  let pairs=0;
  for(const [index,group] of groups.entries()){
    if(px(group,'borderTopWidth')!==(index?1:0) || px(group,'borderBottomWidth'))violations.push('group border');
  }
  for(const row of rows){
    const sibling=row.previousElementSibling?.matches('.task-row');
    const start=px(row,'borderTopWidth');
    if(sibling)pairs++;
    if(start!==(sibling?1:0) || px(row,'borderBottomWidth'))violations.push('sibling or terminal border');
    if(Math.abs(row.getBoundingClientRect().width-row.parentNode.getBoundingClientRect().width)>.5)violations.push('partial width');
    gap.add(px(row,'paddingTop'));gap.add(px(row,'paddingBottom'));
    for(const step of row.querySelectorAll('.task-step-list > label')){
      if(px(step,'borderTopWidth') || px(step,'borderBottomWidth'))violations.push('step border');
    }
  }
  return {density,textSize,presentation:collection.dataset.presentation,width:collection.clientWidth,
    channel:list.clientWidth,overflow:list.scrollWidth-list.clientWidth,padding:[...gap],pairs,violations,
    groups:groups.map(g=>[g.dataset.taskGroup,...Array.from(g.querySelectorAll('.task-row'),n=>n.dataset.id)])};
}

function fit(anchor){
  const rect=s=>anchor.querySelector(s).getBoundingClientRect();
  const title=rect('.task-row-title .type-body'),date=rect('.task-row-date'),info=rect('.task-description-toggle');
  const controls=[title,date,info,rect('.task-row-title .check-target')];
  const overlap=controls.some((a,i)=>controls.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.1 &&
    Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.1));
  const rem=parseFloat(getComputedStyle(document.documentElement).fontSize);
  const content=anchor.clientWidth-parseFloat(getComputedStyle(anchor).paddingLeft);
  return {rem,content,title:title.width,titleUnder:title.top>=info.bottom-.1,dateUnder:date.top>=title.bottom-.1,overlap};
}

export async function hosts(h){
  const {page,panel,button,expand,row,summary,checkbox,id,state,stored,change,shot,stable,group}=h;
  const proof=h.result.behavior,initial=(await state()).tasks;
  const open=async path=>{
    await page.locator('.collection-card[data-path="'+path+'"]').click();
    await page.locator('.workspace-work').waitFor();await stable();
  };
  const home=async()=>{await button('Home').click();await page.locator('.home').waitFor();await row(0).waitFor();};
  const inspect=async()=>{
    const s=await panel.evaluate(measure);
    assert.deepEqual(s.violations,[]);
    assert.deepEqual(s.padding,[s.density==='Compact'?4:6]);
    assert.ok(s.pairs>0 && !s.overflow,JSON.stringify(s));
    if(s.presentation==='compact')assert.equal(s.width,s.channel);
    return s;
  };
  proof.hosts={};
  for(const [key,path,i] of [['home',null,0],['project',project,0],['resource',resource,6]]){
    if(path)await open(path);
    await row(i).waitFor();await summary(i).press('Enter');
    if(!path)await row(i).locator('.task-description-toggle').press('Enter');
    const capture=async name=>{
      assert.ok(await row(i).locator('.task-row-steps').evaluate(n=>n.open));
      if(!path)assert.ok(await row(i).locator('.task-description').isVisible());
      const sample=await inspect();
      proof.hosts[name]=sample;await shot('host-'+name,panel);
      return sample;
    };
    const compact=await capture(key);
    await expand(true);
    const expanded=await capture(key+'-expanded');
    assert.deepEqual(expanded.groups,compact.groups);
    assert.ok(expanded.width<expanded.channel);
    await expand(false);
    assert.deepEqual((await inspect()).groups,compact.groups);
    if(path)await home();
    else{
      await change('settings','save',{density:'Compact'});
      if(!await summary(0).evaluate(n=>n.parentNode.open))await summary(0).press('Enter');
      if(!await row(0).locator('.task-description').isVisible())await row(0).locator('.task-description-toggle').press('Enter');
      const dense=await capture('home-compact');
      assert.deepEqual(dense.groups,compact.groups);
      assert.equal(dense.density,'Compact');
    }
  }
  await change('settings','save',{density:'Comfortable'});
  assert.deepEqual((await state()).tasks,initial);
  await change('plan','start',{newId:randomUUID(),operationId:randomUUID(),items:[0,7].map(i=>({kind:'task',ref:id(i)}))});
  const active=(await state()).plan;

  proof.routes=[];proof.desk=[];
  for(const [i,path] of [[0,note],[7,attached]]){
    const route=row(i).locator('.task-row-location'),full=await route.getAttribute('aria-description');
    assert.equal(await route.getAttribute('title'),null);
    assert.ok(full.includes('Forest survey') && full.includes(path.split('/').at(-1)));
    if(i===7)assert.ok(full.includes('Research'));
    await route.press('Enter');
    await page.locator('.desk .document-tab button[data-path="'+path+'"]').waitFor();
    const owner=await page.locator('.desk-rail [data-folder]').first().getAttribute('data-folder');
    assert.equal(owner,project);
    proof.routes.push({path,full,owner});
    if(i===0){
      for(const [textSize,density] of [['Standard','Comfortable'],['Large','Compact'],['Extra large','Comfortable']]){
        await change('settings','save',{density,textSize});await row(0).waitFor();
        if(!await summary(0).evaluate(n=>n.parentNode.open))await summary(0).press('Enter');
        await rail(h,170);
        const {rem,content}=await row(0).evaluate(fit);
        const threshold=n=>Math.ceil(n*rem+170-content);
        for(const width of [170,threshold(10)-1,threshold(10),threshold(20)-1,threshold(20),564]){
          if(width!==170)await rail(h,width);
          const sample=await inspect(),a=await row(0).evaluate(fit);
          assert.deepEqual([sample.textSize,sample.density],[textSize,density]);
          assert.ok(!a.overlap && a.title>=60,JSON.stringify(a));
          assert.equal(a.titleUnder,a.content<10*rem);
          assert.equal(a.dateUnder,a.content<20*rem);
          proof.desk.push({width,textSize,density,padding:sample.padding,pairs:sample.pairs,overflow:sample.overflow,...a});
          if(textSize==='Standard' && [170,564].includes(width) || textSize==='Extra large' && width===170){
            await panel.locator('.task-list').evaluate(n=>n.scrollTop=0);
            await shot('host-desk-'+width+(textSize==='Standard'?'':'-xl'),panel);
          }
        }
      }
      await change('settings','save',{density:'Comfortable',textSize:'Standard'});
    }
    await home();
  }

  await open(project);
  const files=page.locator('.workspace-work > .files').first().locator('.folder-browser');
  await files.locator('.file-tree > [data-folder="'+project+'"]').press('Enter');
  await files.locator('[data-tree-path="'+attachment+'"]').press('Enter');
  const file=files.locator('.file-row[data-path="'+attached+'"]');
  const marker=file.locator('.explorer-plan-marker[data-plan-level="indirect"]');
  await marker.waitFor();await shot('host-files',files);
  proof.relevance=['indirect'];
  const original=await stored(7);
  for(const done of [true,false]){
    if(!done && !(await row(7).isVisible()))await group('Completed').press('Enter');
    await checkbox(7).press('Space');
    await marker.waitFor({state:done?'detached':'visible'});await file.waitFor();await stable();
    assert.deepEqual(await stored(7),{...original,done});
    assert.deepEqual((await state()).plan,active);
    proof.relevance.push(done?'absent':'indirect');
  }
  assert.deepEqual((await state()).tasks,initial);
}
