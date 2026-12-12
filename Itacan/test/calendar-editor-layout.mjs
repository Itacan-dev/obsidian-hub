import assert from 'node:assert/strict';

// Inspect Blink's actual segmented editors, as in the Task 41D review.
// An input can report zero overflow while the year is clipped inside it.
async function segments(cdp,names) {
  const tree=await cdp.send('DOM.getDocument',{depth:-1,pierce:true});
  const all=node=>[node,...(node.children||[]).flatMap(all),...(node.shadowRoots||[]).flatMap(all)];
  const nodes=all(tree.root);
  async function box(node) {
    return (await cdp.send('DOM.getBoxModel',{nodeId:node.nodeId})).model.border;
  }
  return Promise.all(names.map(async name=>{
    const input=nodes.find(n=>n.localName==='input' && n.attributes.includes(name));
    const part=suffix=>box(all(input).find(n=>n.attributes?.includes('-webkit-datetime-edit'+suffix)));
    const indicator=all(input).find(n=>n.attributes?.includes('-webkit-calendar-picker-indicator'));
    const [frame,area,parts,picker]=await Promise.all([box(input),part(''),part('-fields-wrapper'),box(indicator)]);
    return {name,width:frame[2]-frame[0],y:frame[1],available:area[2]-area[0],needed:parts[2]-parts[0],
      picker:[picker[2]-picker[0],picker[5]-picker[1]]};
  }));
}

function geometry(node) {
  const box=selector=>node.querySelector(selector).getBoundingClientRect();
  const field=node.querySelector('.date-time-control input');
  const body=node.querySelector('.dialog-body');
  return {
    width:node.offsetWidth,height:node.offsetHeight,identity:box('.dialog-identity .icon').width,
    headerLine:box('.dialog-header-rule').width,footerLine:box('footer').width,
    peers:[...node.querySelectorAll('footer > button')].map(b=>b.getBoundingClientRect().width),
    gap:parseFloat(getComputedStyle(body).rowGap),description:node.querySelector('textarea[aria-label=Description]')?.offsetHeight,
    field:field.offsetHeight,pickerGlyph:box('.date-time-control > svg').width,
    removeGlyph:box('.date-time-control button svg').width,removeTarget:box('.date-time-control button').width,
    headerY:box('header').y,footerY:box('footer').y,
    overflow:body.scrollWidth-body.clientWidth,scroll:body.scrollHeight-body.clientHeight
  };
}

export async function presentation(h) {
  const {cdp,page,editor,record,label,shot,button,action,open,preferences,cancel,viewport,settle,result}=h;
  const fields=['Start date','Start time','End date','End time'];
  const date=label(fields[0]),end=label(fields[2]);
  await cdp.send('DOM.enable');
  await preferences();await viewport();await open(record.id);
  const measure=()=>editor.evaluate(geometry);
  const normal=await measure();
  result.normal=normal;
  assert.equal(normal.width,560);assert.equal(normal.identity,44);
  assert.equal(normal.headerLine,normal.footerLine);assert.equal(new Set(normal.peers).size,1);
  assert.deepEqual([normal.field,normal.pickerGlyph,normal.removeGlyph,normal.removeTarget],[36,16,14,24]);
  assert.equal(normal.overflow,0);
  // One reversible trial of independent shared and local adjustment paths.
  await editor.evaluate(n=>{
    n.style.setProperty('--dialog-width','600px');n.style.setProperty('--dialog-identity-icon-size','48px');
    n.style.setProperty('--form-group-gap','12px');
    for(const f of n.querySelectorAll('.date-time-field'))f.style.setProperty('--date-time-height','40px');
    n.querySelector('textarea').rows=5;
  });
  await settle();
  const trial=await measure();result.trial=trial;
  assert.deepEqual([trial.width,trial.identity,trial.gap,trial.field],[600,48,12,40]);
  assert.ok(trial.description>normal.description);
  assert.equal(trial.headerLine-normal.headerLine,40);
  await editor.evaluate(n=>{
    for(const key of ['--dialog-width','--dialog-identity-icon-size','--form-group-gap'])n.style.removeProperty(key);
    for(const f of n.querySelectorAll('.date-time-field'))f.style.removeProperty('--date-time-height');
    n.querySelector('textarea').rows=3;
  });
  await settle();assert.deepEqual(await measure(),normal);
  await cancel();
  const cases=[];
  for(const [text,density] of [['Standard','Comfortable'],['Large','Compact'],['Extra large','Comfortable']]){
    await preferences('Classic Light',text,density);
    await open(record.id);
    for(const filled of [true,false]){
      if(!filled){await date.fill('');await end.fill('');}
      for(const width of [360,380,384,390,396,400,404,420,440,441,460,500,620]){
        await viewport(width,760);
        const metrics=await segments(cdp,fields),size=await measure();
        const stacked=metrics[1].y>metrics[0].y;
        assert.ok(metrics.every(f=>f.available>=f.needed),JSON.stringify({width,text,filled,metrics}));
        for(const f of metrics)assert.deepEqual(f.picker,[24,24]);
        assert.equal(new Set(size.peers).size,1);
        assert.equal(size.overflow,0);assert.equal(metrics[3].y>metrics[2].y,stacked);
        if(width===360)assert.ok(stacked);
        if(width===620)assert.ok(!stacked);
        cases.push({text,density,filled,width,stacked,peers:size.peers,metrics});
        if(width===380 && text==='Standard' && !filled){
          const pair=editor.locator('.date-time-pair').first();
          await pair.evaluate(n=>n.style.setProperty('--date-time-track','10.25em'));
          result.narrowTrial=(await segments(cdp,fields))[0];
          await pair.evaluate(n=>n.style.removeProperty('--date-time-track'));
          assert.deepEqual(await segments(cdp,fields),metrics);
        }
        if(width===400 && text==='Extra large' && filled){
          await shot('constrained');
          const entry=editor.locator('.destructive-entry');
          await entry.evaluate(n=>n.textContent='Delete event');await settle();
          result.longLabelTrial=(await measure()).peers;
          await shot('constrained-label-trial');
          await entry.evaluate(n=>n.textContent='Delete');await settle();
          assert.deepEqual((await measure()).peers,size.peers);
          const long='Estuary observations '.repeat(30);
          await label('Title').fill(long);await label('Location').fill('N'.repeat(540));
          await label('Description').fill((long+'\n').repeat(4));
          await label('Description').press('Control+End');await label('Description').press('End');
          await settle();
          const scrolled=await measure();
          assert.equal(scrolled.headerY,size.headerY);assert.equal(scrolled.footerY,size.footerY);
          assert.equal(scrolled.overflow,0);assert.ok(scrolled.scroll>0);
          assert.ok(await editor.locator('.event-form').evaluate(n=>n.scrollTop>0));
          assert.equal(await label('Title').inputValue(),long);
          assert.equal((await label('Location').inputValue()).length,540);
          result.constrained=scrolled;
        }
      }
    }
    await cancel();await viewport();
  }
  result.segmentCases=cases;
  // Reach the unchanged Task editor from Home through its existing command.
  await preferences();
  await button('Add task').press('Enter');
  const task=page.locator('dialog[open]:has(.task-form)');
  await task.getByLabel('Title',{exact:true}).fill('Check the recorder');
  await action('Add start date').press('Enter');
  const start=task.getByLabel('Start date',{exact:true}),time=task.getByLabel('Start time',{exact:true});
  assert.ok(await time.isDisabled());await start.fill('2026-12-11');await time.fill('06:30');
  await shot('task',task);
  const sample=await task.evaluate(geometry);
  assert.deepEqual([sample.width,sample.identity,sample.field,sample.pickerGlyph,sample.removeGlyph,sample.removeTarget],
    [560,44,36,16,14,24]);
  await viewport(441,760);
  const standard=await segments(cdp,fields.slice(0,2));assert.equal(standard[0].y,standard[1].y);
  await viewport(440,760);
  const narrow=await segments(cdp,fields.slice(0,2));assert.ok(narrow[1].y>narrow[0].y);
  await viewport(441,760);await preferences('Classic Dark','Extra large','Compact');
  const enlarged=await segments(cdp,fields.slice(0,2));assert.ok(enlarged[1].y>enlarged[0].y);
  for(const f of [...standard,...narrow,...enlarged])assert.ok(f.available>=f.needed);
  result.task={sample,standard,narrow,enlarged};
  await action('Remove start date').press('Space');assert.ok(await time.isDisabled());
  assert.equal(await time.inputValue(),'');await action('Cancel').click();
  await viewport();await preferences();
}
