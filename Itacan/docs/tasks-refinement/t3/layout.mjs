import assert from 'node:assert/strict';

export async function layout(h){
  const {result,page,editor,button,title,action,label,prop,shot,state,stable,viewport,change,dialog}=h;
  const proof=result.behavior,initial=await state();
  const focus=n=>n.evaluate(e=>document.activeElement===e),input=label('Title'),step=label('Step text');
  const metrics=()=>editor.evaluate(d=>{
    const rect=n=>n.getBoundingClientRect();
    const card=d.querySelector('.task-preview'),s=getComputedStyle(card);
    const props=[...d.querySelectorAll('.task-property > button')],c=getComputedStyle(props[0]);
    const e=d.querySelector('.task-edit-title'),t=getComputedStyle(e);
    const row=e.closest('.task-row'),grip=d.querySelector('[data-reorder]');
    return {window:[rect(d).width,rect(d).height],icon:rect(d.querySelector('.dialog-identity svg')).width,
      card:[s.borderLeftWidth,s.borderRadius,s.paddingBlockStart,s.paddingInlineStart,rect(card).height],
      command:[c.fontSize,c.fontWeight,rect(props[0].querySelector('svg')).width],
      commands:props.map(n=>[n.innerText,rect(n).height,rect(n).left]),
      title:{x:rect(e).x-rect(row).x+parseFloat(t.paddingLeft)+parseFloat(t.borderLeftWidth),font:t.fontSize,weight:t.fontWeight,
        height:rect(e).height,line:t.lineHeight,frame:t.borderColor,background:t.backgroundColor},
      step:grip && [rect(grip).width,getComputedStyle(grip.parentNode).columnGap,rect(d.querySelector('.task-step-text')).x-rect(row).x],
      footer:[...d.querySelectorAll('footer button')].map(b=>[rect(b).width,rect(b).height])};
  });
  const ordinary=await title(0).evaluate(e=>{
    const t=getComputedStyle(e),range=document.createRange();range.selectNodeContents(e);
    return {x:range.getBoundingClientRect().x-e.closest('.task-row').getBoundingClientRect().x,font:t.fontSize,weight:t.fontWeight};
  });
  await button('Add task').press('Enter');await stable();
  proof.empty=await metrics();
  assert.equal(proof.empty.window[0],560);assert.equal(proof.empty.icon,44);
  assert.deepEqual(proof.empty.card.slice(0,4),['1px','8px','8px','12px']);
  assert.deepEqual(proof.empty.commands.map(c=>c[1]),[32,32,32,32]);
  assert.deepEqual(proof.empty.command,['13px','600',16]);
  const form=editor.locator('.task-form');
  const height=value=>form.evaluate((e,v)=>e.style.setProperty('--task-property-min',v),value);
  await height('36px');await stable();proof.previous=await metrics();
  assert.equal(proof.previous.window[1]-proof.empty.window[1],16);
  assert.deepEqual(proof.previous.footer,proof.empty.footer);
  await shot('trial-36',editor);
  await height('');await stable();assert.deepEqual(await metrics(),proof.empty);
  await action('Cancel').click();await title(0).press('Enter');await stable();
  proof.ordinary=ordinary;proof.focus=await metrics();
  await input.evaluate(n=>n.setSelectionRange(8,14));
  await page.keyboard.press('Tab');await stable();proof.rest=await metrics();await shot('rest',editor);
  assert.deepEqual([proof.rest.title.x,proof.rest.title.font,proof.rest.title.weight],[ordinary.x,ordinary.font,ordinary.weight]);
  assert.equal(proof.focus.title.x,proof.rest.title.x);assert.notEqual(proof.focus.title.frame,proof.rest.title.frame);
  await input.focus();assert.deepEqual(await input.evaluate(n=>[n.selectionStart,n.selectionEnd]),[8,14]);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.imeSetComposition',{text:'forest',selectionStart:6,selectionEnd:6});
  await cdp.send('Input.insertText',{text:'forest'});await cdp.detach();
  assert.equal(await input.inputValue(),'Compare forest readings');
  await input.press('End');await page.keyboard.insertText(' across the northern and southern stations before the last autumn visit');
  proof.wrapped=await metrics();assert.ok(proof.wrapped.title.height>proof.focus.title.height);
  assert.equal(await input.evaluate(n=>n.selectionStart), (await input.inputValue()).length);
  await shot('title',editor);
  const local=await page.addStyleTag({content:'.task-form {--task-card-inset:20px;--task-property-gap:16px;} .task-preview .task-edit-title{--title-inset:8px} .task-step{gap:8px}'});
  await stable();proof.trial=await metrics();
  assert.equal(proof.trial.card[3],'20px');assert.equal(proof.trial.step[1],'8px');
  assert.equal(proof.trial.title.x,ordinary.x);await shot('trial-card',editor);
  await local.evaluate(n=>n.remove());await stable();assert.deepEqual(await metrics(),proof.wrapped);
  await action('Delete task').press('Enter');await action('Delete').waitFor();
  await shot('confirm',dialog());await page.keyboard.press('Escape');await action('Save').waitFor();
  assert.ok(await focus(action('Delete task')));assert.match(await input.inputValue(),/forest/);
  await page.keyboard.press('Escape');await editor.waitFor({state:'detached'});
  assert.deepEqual((await state()).tasks,initial.tasks);

  await change('settings','save',{textSize:'Extra large',density:'Compact'});
  await viewport(440,580);await title(0).press('Enter');
  for(let i=1;i<=9;i++){
    await action('Add step').press('Enter');assert.ok(await focus(step.last()));
    await step.last().fill('Visit plot '+i+' and record soil moisture below the canopy.');
  }
  await prop('Change due date').press('ArrowDown');await label('Due time').fill('12:45');
  const read=async n=>{
    await stable();
    const info=await form.evaluate(e=>{
      const d=e.closest('dialog'),r=n=>n.getBoundingClientRect();
      const bounds=n=>[r(n).top,r(n).bottom];
      return {head:bounds(d.querySelector('header')),footer:bounds(d.querySelector('footer')),body:bounds(e),
        top:e.scrollTop,height:e.scrollHeight,overflow:e.scrollWidth-e.clientWidth,
        extraScrollers:[...e.querySelectorAll('*')].filter(n=>n.scrollHeight>n.clientHeight && /auto|scroll/.test(getComputedStyle(n).overflowY)).map(n=>n.className),
        focus:bounds(document.activeElement)};
    });
    assert.ok(await focus(n));assert.equal(info.overflow,0);assert.deepEqual(info.extraScrollers,[]);
    assert.ok(info.focus[0]>=info.body[0]-1 && info.focus[1]<=info.body[1]+1,JSON.stringify(info));
    return info;
  };
  proof.lower=await read(label('Due time'));await shot('long-dates',editor);
  await input.focus();proof.top=await read(input);await shot('long-top',editor);
  await step.nth(6).focus();proof.middle=await read(step.nth(6));await shot('long-middle',editor);
  assert.ok(proof.top.top<proof.middle.top && proof.middle.top<proof.lower.top);
  for(const item of [proof.middle,proof.lower]){
    assert.deepEqual(item.head,proof.top.head);assert.deepEqual(item.footer,proof.top.footer);
  }
  proof.large=await metrics();assert.equal(new Set(proof.large.footer.map(b=>b[0])).size,1);
  await step.nth(2).fill('');await editor.locator('summary').press('Enter');
  await action('Save').press('Enter');await step.nth(2).waitFor();
  proof.invalid=await read(step.nth(2));await shot('long-invalid',editor);
  await action('Cancel').press('Enter');await editor.waitFor({state:'detached'});
  assert.deepEqual((await state()).tasks,initial.tasks);
}
