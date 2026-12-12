import assert from 'node:assert/strict';

export async function fields(h){
  const {result,page,editor,button,action,label,prop,shot,stable,viewport,change}=h;
  const proof=result.behavior;
  const date=label('Start date'),time=label('Start time');
  const pair=editor.locator('.task-dates:visible');
  const size=()=>pair.evaluate(n=>Array.from(n.querySelectorAll('input'),input=>{
    const rect=node=>node.getBoundingClientRect();
    const a=rect(input),b=rect(input.nextSibling),c=rect(input.parentNode.lastChild),s=getComputedStyle(input);
    return {type:input.type,width:a.width,height:a.height,y:a.y,space:a.width-2*(parseFloat(s.paddingLeft)+parseFloat(s.borderLeftWidth)),
      icon:[b.width,b.left-a.left],remove:[c.width,c.height,a.right-c.right,rect(input.parentNode.lastChild.firstChild).width],font:s.fontSize,
      overflow:[input.scrollWidth-input.clientWidth,n.scrollWidth-n.clientWidth,input.closest('.task-form').scrollWidth-input.closest('.task-form').clientWidth]};
  }));
  await button('Add task').press('Enter');
  await shot('add',editor);
  await prop('Add start date').press('ArrowDown');await shot('empty-start',editor);
  assert.ok(await time.isDisabled());assert.equal(await pair.locator('button:visible').count(),0);
  await date.fill('2026-12-15');await shot('date-only',editor);
  assert.ok(await time.isEnabled());assert.equal(await pair.locator('button:visible').count(),1);
  await time.fill('16:30');await shot('start',editor);
  proof.metrics=await size();
  const marks=await pair.locator('svg').evaluateAll(nodes=>nodes.map(n=>[n.dataset.intent,n.classList[1],n.getAttribute('aria-hidden')]));
  assert.deepEqual(marks.map(m=>m[0]),['datePicker','removeFieldValue','timePicker','removeFieldValue']);
  assert.ok(marks.every(m=>m[2]==='true'));proof.icons=marks;
  const x=action('Remove start time');
  const paint=()=>x.evaluate(n=>{const s=getComputedStyle(n);return [s.color,s.backgroundColor,s.outline,s.opacity];});
  // Isolate the reusable field state from the pair, which normally clears a disabled clock.
  await time.evaluate(n=>{n.disabled=true;n.dispatchEvent(new Event('change'));});
  assert.ok(await x.isDisabled());proof.disabled=await paint();
  await time.evaluate(n=>{n.disabled=false;n.dispatchEvent(new Event('change'));});
  assert.ok(await x.isEnabled());
  proof.rest=await paint();await x.hover();proof.hover=await paint();assert.notEqual(proof.hover[1],proof.rest[1]);
  await shot('remove-hover',editor,{pointer:true});
  await page.mouse.move(1,1);await x.press('Shift+Tab');await page.keyboard.press('Tab');await stable();
  assert.ok(await x.evaluate(n=>n.matches(':focus-visible')));
  proof.focus=await paint();assert.match(proof.focus[2],/2px/);await shot('remove-key',editor);
  const adjust=async on=>{
    await pair.evaluate((pair,on)=>{
      for(const field of pair.children)for(const [key,value] of Object.entries({
        'date-time-height':44,'date-time-inset':6,'date-time-gap':8,'date-time-target':28,
        'icon-command-size':18,'icon-compact-command-size':16
      }))field.style.setProperty('--'+key,on?value+'px':'');
    },on);await stable();
  };
  await adjust(true);proof.trial=await size();
  for(const sample of proof.trial){
    assert.deepEqual([sample.height,sample.icon,...sample.remove],[44,[18,12],28,28,7,16]);
  }
  await shot('trial-fields',editor);
  await adjust(false);assert.deepEqual(await size(),proof.metrics);
  proof.activation=[];
  for(const node of [date,time]){
    for(const mode of ['icon','keyboard']){
      if(mode==='icon'){
        const {x,y,width,height}=await node.locator('..').locator(':scope > .icon').boundingBox();
        await page.mouse.click(x+width/2,y+height/2);
      }else{
        await node.focus();await page.keyboard.press('Alt+ArrowDown');
      }
      await stable();
      const open=await node.evaluate(n=>n.matches(':open'));
      const before=await node.inputValue();
      assert.ok(open);
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!document.querySelector('input:open'));await stable();
      assert.equal(await node.inputValue(),before);assert.ok(await node.isVisible());
      proof.activation.push({type:await node.getAttribute('type'),mode,open,escape:true});
    }
  }
  await action('Cancel').click();
  proof.sizes=[];
  for(const [textSize,density] of [['Standard','Comfortable'],['Large','Compact'],['Extra large','Comfortable']]){
    await change('settings','save',{textSize,density});
    await button('Add task').press('Enter');await prop('Add start date').press('Enter');
    await date.fill('2026-12-25');await time.fill('23:59');
    for(const w of [700,441,440]){
      await viewport(w,740);
      const values=await size();proof.sizes.push({textSize,density,w,values});
      assert.equal(values[0].y===values[1].y,w===700 || w===441 && textSize==='Standard');
      assert.ok(values.every(f=>f.overflow.every(v=>v===0)));
      if(w===441 || textSize==='Extra large')await shot('pair-'+textSize.split(' ')[0]+'-'+w,editor);
    }
    await action('Cancel').click();await viewport();
  }
}
