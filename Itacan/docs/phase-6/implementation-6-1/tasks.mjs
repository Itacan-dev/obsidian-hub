import assert from 'node:assert/strict';

export async function taskChecks({page,btn,settle,command,paints,shot,setting,dlg,results,owner,indirect,id,title,disk}){
  const list=page.locator('.task-list').filter({visible:true});
  const panel=list.locator('..'),row=list.locator('.task-row[data-id="'+id+'"]');
  const steps=row.locator('.task-row-steps');
  const group=name=>list.locator('[data-task-group="'+name+'"]');
  const innerTitle=row.getByRole('button',{name:title,exact:true});
  const record=results.tasks={};
  const initial=await page.locator('html').evaluate(n=>({...n.dataset}));
  const initialViewport=page.viewportSize();
  const theme=async(name,density,textSize)=>{
    await page.locator('html').evaluate((n,values)=>Object.assign(n.dataset,values),{
      theme:name,scheme:name==='Classic Dark'?'dark':'light',density,textSize});
    await paints();
  };
  const resetScroll=()=>list.evaluate(n=>n.scrollTop=0);
  const geometry=()=>list.evaluate(n=>{
    const row=n.querySelector('[data-task-group="In Plan"] .task-row'),title=row.querySelector('.task-heading-text .type-body');
    const range=document.createRange();range.selectNodeContents(title);
    const firstLine=range.getClientRects()[0],date=row.querySelector('.task-row-date').getBoundingClientRect();
    const chk=row.querySelector('.check-target input').getBoundingClientRect();
    const second=n.querySelector('.task-row + .task-row');
    const rowStyle=getComputedStyle(second),work=n.closest('.work-panel'),bounds=n.getBoundingClientRect();
    const rule=work.querySelector('.panel-header-rule');
    const group=n.querySelector('.task-partition + .task-partition');
    let maxLines=0;for(const b of n.querySelectorAll('.task-heading-text .type-body')){
      range.selectNodeContents(b);maxLines=Math.max(maxLines,range.getClientRects().length);
    }
    return {entryWidth:row.getBoundingClientRect().width,listWidth:n.clientWidth,
      dateRight:date.right,rowRight:row.getBoundingClientRect().right,dateLeft:date.left,lineRight:firstLine.right,
      checkCenter:chk.y+chk.height/2,firstLineCenter:firstLine.y+firstLine.height/2,
      dateY:date.top,lineY:firstLine.top,locationY:row.querySelector('.task-row-location').getBoundingClientRect().top,
      rowStroke:rowStyle.borderTopWidth,rowPadding:rowStyle.paddingBlockStart,
      panelRuleHeight:rule.getBoundingClientRect().height,groupStroke:getComputedStyle(group).borderTopWidth,
      panelHeight:work.getBoundingClientRect().height,viewportHeight:bounds.height,
      overflow:n.scrollWidth-n.clientWidth,maxLines};
  });
  try{
    await page.setViewportSize({width:1440,height:1400});
    await theme('Classic Light','Comfortable','Standard');
    assert.equal(await steps.evaluate(n=>n.open),false);
    assert.equal(await row.locator('.task-row-date').innerText(),'Overdue 4 Dec, 15:45');
    assert.deepEqual(await row.locator('.task-route-part').allTextContents(),[indirect,'…','Winter','Readings.md']);
    assert.equal(await row.locator('.task-row-location').getAttribute('title'),indirect+' / Field notes / Wetlands / North marsh / Winter / Readings.md');
    assert.equal(await row.locator('[data-importance]').getAttribute('aria-label'),'Must do');
    assert.equal(await group('In Plan').locator('.task-row').count(),1);
    assert.equal(await list.getByRole('button',{name:'Draft the quiet-season index',includeHidden:true}).count(),0);
    record.partitions=await list.locator('[data-task-group]').evaluateAll(ns=>ns.map(n=>[n.dataset.taskGroup,n.querySelectorAll('.task-row').length]));
    const ids=await list.locator('.task-row').evaluateAll(ns=>ns.map(n=>n.dataset.id));
    assert.equal(new Set(ids).size,ids.length);
    record.firstOrdinary=(await group('Open').locator('.task-heading-text .type-body').allTextContents()).slice(0,3);
    assert.deepEqual(record.firstOrdinary,['Identify the willow specimen','Map the sample sites','Review the calibration log']);
    await setting('Tasks','Group tasks','Due date');
    record.dateGroups=await list.locator('[data-task-group^="Due date/"]').evaluateAll(ns=>ns.map(n=>n.dataset.taskGroup));
    assert.deepEqual(record.dateGroups,['Due date/Today','Due date/Tomorrow','Due date/Later','Due date/No due date']);
    assert.equal(await group('In Plan').locator('.task-row').count(),1);
    await setting('Tasks','Group tasks','No grouping');
    assert.ok(await group('Future').evaluate(n=>!n.open));
    await group('Future').locator(':scope > summary').press('Enter');
    assert.equal(await group('Future').locator('.task-row-date').innerText(),'3 Jan 2027 → 6 Jan 2027');
    await group('Future').locator(':scope > summary').press('Enter');
    await row.locator('.task-description-toggle').press('Enter');
    assert.equal(await row.locator('.task-description').innerText(),'Compare paired gauge readings against the transect reference.');
    await row.locator('.task-description-toggle').press('Space');
    await innerTitle.press('Enter');await dlg().getByRole('heading',{name:'Edit task'}).waitFor();
    await dlg().getByRole('button',{name:'Cancel',exact:true}).press('Enter');
    await steps.locator('summary').press('Enter');
    await steps.getByRole('checkbox',{name:'Check the upstream gauge'}).check();
    await steps.getByText('1 of 2 steps',{exact:true}).waitFor();
    assert.equal(await row.locator('.task-row-title input').isChecked(),false);
    assert.equal((await disk()).tasks.find(t=>t.id===id).steps[0].done,true);
    await resetScroll();
    await shot('tasks-compact-light',panel);
    const compact=await geometry();
    await command('Expand Tasks');
    assert.ok(await steps.evaluate(n=>n.open));
    assert.equal(await steps.getByRole('checkbox',{name:'Check the upstream gauge'}).isChecked(),true);
    await resetScroll();
    const comparisons={};
    for(const name of ['Classic Light','Classic Dark']){
      const key=name.endsWith('Dark')?'dark':'light';
      await theme(name,'Comfortable','Standard');
      const withRule=await geometry();
      assert.equal(withRule.entryWidth,withRule.listWidth);assert.equal(withRule.rowStroke,'1px');
      assert.ok(Math.abs(withRule.rowRight-withRule.dateRight)<1 && withRule.lineRight<withRule.dateLeft);
      assert.ok(withRule.locationY>withRule.lineY && Math.abs(withRule.firstLineCenter-withRule.checkCenter)<5);
      await shot('tasks-expanded-'+key+'-lines',panel);
      await list.evaluate(n=>n.style.setProperty('--task-row-separator-width','0px'));
      const without=await geometry();assert.equal(without.rowStroke,'0px');
      for(const field of ['groupStroke','rowPadding','panelRuleHeight','panelHeight','viewportHeight','entryWidth']) assert.equal(without[field],withRule[field],key+' '+field);
      await shot('tasks-expanded-'+key+'-no-lines',panel);
      await list.evaluate(n=>n.style.removeProperty('--task-row-separator-width'));
      assert.equal((await geometry()).rowStroke,'1px');
      comparisons[key]={withRule,without};
    }
    record.separators=comparisons;record.compact=compact;
    await command('Collapse Tasks');assert.ok(await steps.evaluate(n=>n.open));
    assert.equal(await btn('Expand Tasks').evaluate(b=>b===document.activeElement),true);
    await page.setViewportSize({width:1050,height:850});await theme('Classic Dark','Compact','Extra large');
    const constrained=await geometry();
    assert.ok(constrained.maxLines>=2 && constrained.overflow<=1);
    assert.ok(constrained.lineRight<=constrained.dateLeft+1 && constrained.locationY>constrained.lineY);
    await shot('tasks-constrained-dark',panel);record.constrained=constrained;
    await page.setViewportSize({width:1440,height:1400});await theme('Classic Light','Comfortable','Standard');
    await page.locator('.project-grid button[data-path="'+owner+'"]').click();
    await page.getByRole('heading',{name:indirect,exact:true}).waitFor();
    await row.waitFor();
    const scopedRoute=(await row.locator('.task-route-part').allTextContents()).join(' / ');
    assert.equal(scopedRoute,'Field notes / … / Winter / Readings.md');
    const rootTask=list.locator('.task-row').filter({has:page.getByRole('button',{name:'Map the sample sites',exact:true})});
    assert.equal(await rootTask.locator('.task-row-location').count(),0);
    await btn('The Oath').click();
    await dlg().getByLabel('Workspace',{exact:true}).selectOption(owner);
    await dlg().getByLabel('Fulfilment').selectOption({label:'Until selected tasks are complete'});
    await dlg().getByRole('checkbox',{name:title,exact:true}).check();
    await dlg().getByRole('button',{name:'Take Oath',exact:true}).click();
    await btn('The Oath · active').waitFor();
    await row.getByText('Oath',{exact:true}).waitFor();
    assert.equal(await group('In Plan').locator('.task-row[data-id="'+id+'"]').count(),1);
    await shot('tasks-workspace-plan-oath',panel);
    await row.getByRole('checkbox',{name:'Complete '+title,exact:true}).check();
    await btn('The Oath').waitFor();
    await group('Completed').locator('summary').first().press('Enter');
    const completed=group('Completed').locator('.task-row[data-id="'+id+'"]');
    await completed.getByRole('checkbox',{name:'Reopen '+title,exact:true}).waitFor();
    assert.equal(await completed.locator('.task-row-title button').first().evaluate(n=>getComputedStyle(n).textDecorationLine),'line-through');
    assert.equal(await group('In Plan').locator('.task-row[data-id="'+id+'"]').count(),0);
    await completed.getByRole('checkbox',{name:'Reopen '+title,exact:true}).uncheck();
    await group('In Plan').getByRole('checkbox',{name:'Complete '+title,exact:true}).waitFor();
    const state=await disk();
    assert.equal(state.oathHistory[0].status,'fulfilled');assert.equal(state.tasks.find(t=>t.id===id).done,false);
    record.interactions={step:'1 of 2 steps retained through both mode changes',openingAndDismissingEditor:true,
      descriptionRead:true,fullHomeRoute:indirect+' / Field notes / Wetlands / North marsh / Winter / Readings.md',
      scopedRoute,workspaceRootRouteOmitted:true,taskCompletedAndReopened:true,planAndOathOverlap:'one row, Oath fulfilled, Completed, then In Plan again'};
    await btn('Home').click();await btn('Expand Tasks').waitFor();await settle();
  }finally{
    await list.evaluate(n=>n.style.removeProperty('--task-row-separator-width')).catch(()=>{});
    await page.locator('html').evaluate((n,data)=>Object.assign(n.dataset,data),initial);
    await page.setViewportSize(initialViewport);
  }
}
