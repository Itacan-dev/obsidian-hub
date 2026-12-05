import assert from 'node:assert/strict';

function measure(){
  const q=selector=>document.querySelector(selector);
  const titles=[...q('.resource-grid').querySelectorAll('.card-title')];
  const strip=q('.resource-grid');
  const rect=n=>n.getBoundingClientRect();
  const n=value=>Math.round(value*100)/100;
  const projects=q('.project-grid'),card=projects.querySelector('.collection-card'),title=card.querySelector('.card-title');
  const face=rect(card.firstElementChild),art=rect(card.querySelector('img')),titleBox=rect(title);
  const resources=titles.map(label=>{
    const tile=label.closest('button'),frame=rect(tile.firstElementChild),img=rect(tile.querySelector('img')),text=rect(label);
    return {name:label.textContent,side:n(img.width),height:n(img.height),insets:[img.left-frame.left,img.top-frame.top,frame.bottom-img.bottom].map(n),
      labelWidth:n(text.width),whole:text.right<=frame.right+.3 && text.left>=img.right-.3};
  });
  return {resources,stripWidth:strip.clientWidth,scrollWidth:strip.scrollWidth,tracks:getComputedStyle(q('.dashboard-panels')).gridTemplateRows,
    sectionRule:getComputedStyle(strip.closest('section')).borderTopWidth,
    project:{name:title.textContent,width:n(face.width),artWidth:n(art.width),titleWidth:n(titleBox.width),
      visibleHeight:n(titleBox.height),fullHeight:title.scrollHeight,clip:getComputedStyle(card.querySelector('img')).clipPath}};
}
function check(g){
  assert.deepEqual(g.resources.map(r=>r.name),['Knowledge','Research','Explorations','Inspiration']);
  const side=g.resources[0].side;
  for(const entry of g.resources){
    assert.ok(entry.side===side && entry.height===side && entry.side>=47.98,JSON.stringify(entry));
    assert.ok(Math.max(...entry.insets)-Math.min(...entry.insets)<.12 && entry.whole,JSON.stringify(entry));
  }
  assert.equal(g.sectionRule,'1px');
}
export async function geometryChecks({page,btn,dlg,shot,paints,command,theme,results}){
  const grid=page.locator('.home .dashboard-panels'),panel=page.locator('.home-section.panel');
  const sample=async()=>{await paints();const result=await page.evaluate(measure);check(result);return result;};
  const unit=(name,value)=>panel.evaluate((n,[k,v])=>v?n.style.setProperty(k,v):n.style.removeProperty(k),[name,value]);
  await page.mouse.move(0,0);await page.locator('#view').evaluate(n=>n.scrollTop=0);
  const base=await sample();
  assert.ok(base.resources[0].side>48 && base.resources[0].side<90);
  await shot('project-coverage-current',panel);
  await unit('--project-art-coverage','40%');
  const reduced=await sample();assert.ok(reduced.project.titleWidth>base.project.titleWidth+20 && reduced.project.artWidth<base.project.artWidth);
  assert.equal(reduced.tracks,base.tracks);assert.equal(base.project.clip,reduced.project.clip);
  await shot('project-coverage-reduced',panel);await unit('--project-art-coverage',null);
  await unit('--resource-art-preferred','54px');const smaller=await sample();
  assert.equal(smaller.resources[0].side,54);assert.equal(smaller.tracks,base.tracks);
  await unit('--resource-art-preferred','32px');assert.equal((await sample()).resources[0].side,48);
  await unit('--resource-art-preferred',null);
  assert.deepEqual(await sample(),base);
  const cases={};
  for(const scheme of ['Classic Light','Classic Dark']){
    const key=scheme.endsWith('Dark')?'dark':'light';
    await theme(scheme);await page.locator('#view').evaluate(n=>n.scrollTop=0);
    await shot('home-'+key);
    await command('Expand Workspaces');const expanded=await sample();assert.equal(expanded.resources[0].side,90);
    await shot('workspaces-'+key,grid);
    await command('Collapse Workspaces');await command('Expand Tasks');
    const readStrokes=()=>page.locator('.task-list:visible').evaluate(list=>{
      const css=node=>getComputedStyle(node).borderBlockStartWidth;
      return {row:css(list.querySelector('.task-row + .task-row')),group:css(list.querySelector('.task-partition + .task-partition')),
        panel:css(list.closest('.work-panel').querySelector('.panel-header-rule'))};
    });
    const defaults=await readStrokes();assert.deepEqual(defaults,{row:'0px',group:'1px',panel:'1px'});
    await shot('tasks-'+key,grid);
    await page.locator('.task-list:visible').evaluate(n=>n.style.setProperty('--task-row-separator-width','2px'));
    assert.deepEqual(await readStrokes(),{...defaults,row:'2px'});
    await page.locator('.task-list:visible').evaluate(n=>n.style.removeProperty('--task-row-separator-width'));
    assert.deepEqual(await readStrokes(),defaults);await command('Collapse Tasks');
    await btn('Settings').click();
    for(const section of ['Workspaces','Tasks']){
      await dlg().getByRole('button',{name:section,exact:true}).click();
      await shot('settings-'+section.toLowerCase()+'-'+key,dlg());
    }
    await dlg().getByRole('button',{name:'Cancel',exact:true}).click();
    await btn('New project').click();await dlg().getByLabel('Project name',{exact:true}).fill('Coastal habitats');
    await dlg().getByLabel('Category',{exact:true}).selectOption({label:'Field science'});
    await shot('create-project-'+key,dlg());
    await dlg().getByRole('button',{name:'New category',exact:true}).click();
    await dlg().getByLabel('Category name',{exact:true}).fill('Field methods');await shot('category-editor-'+key,dlg());
    for(let i=0;i<2;i++)await dlg().getByRole('button',{name:'Cancel',exact:true}).click();
    cases[key]={expanded,strokes:defaults};
  }
  await page.setViewportSize({width:700,height:820});
  await page.locator('html').evaluate(n=>Object.assign(n.dataset,{textSize:'Extra large',density:'Compact'}));
  await command('Expand Workspaces');const narrow=await sample();
  assert.equal(narrow.resources[0].side,48);assert.ok(narrow.scrollWidth>narrow.stripWidth);
  const strip=page.locator('.resource-grid');await strip.evaluate(n=>n.scrollLeft=n.scrollWidth);
  await paints();await shot('constrained-last-resource',grid);
  assert.ok(await strip.evaluate(n=>n.lastElementChild.getBoundingClientRect().right<=n.getBoundingClientRect().right+1));
  await command('Collapse Workspaces');await page.setViewportSize({width:1440,height:1400});await theme('Classic Light');
  results.geometry={base,reduced,smaller,narrow,cases};
  console.log('Verified common Resource squares, insets, horizontal scrolling, independent artwork, panel and group boundaries.');
}
