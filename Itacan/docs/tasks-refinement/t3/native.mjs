import assert from 'node:assert/strict';

export async function native(h){
  const {result,page,editor,action,title,label,prop,shot,state,stable,stored,group}=h;
  const proof=result.behavior,initial=await state();
  await group('Future').press('Enter');await title(5).press('Enter');
  await prop('Change start date').click();
  const date=label('Start date'),time=label('Start time');
  await editor.evaluate(n=>{
    for(const what of ['input','change'])n.addEventListener(what,e=>{
      e.target.dataset.events=(e.target.dataset.events || '')+what+' ';
    });
  });
  const read=node=>node.evaluate(n=>({value:n.value,bad:n.validity.badInput,events:n.dataset.events || '',
    remove:n.parentNode.lastChild.hidden?'hidden':'visible',live:n.closest('.task-form').querySelector('.task-row-date')?.innerText}));
  for(const [key,input] of [['time',time],['date',date]]){
    const steps=proof[key]=[];
    await input.focus();
    await input.press('ArrowLeft');await input.press('ArrowLeft');
    for(let i=0;i<3;i++){
      await input.press('Delete');steps.push(await read(input));
      if(!await input.evaluate(n=>n.validity.badInput))break;
      await input.press('ArrowRight');
    }
    await stable();await shot('keyboard-clear-'+key,editor);
    const last=steps.at(-1);
    assert.ok(!last.bad && !last.value && last.remove==='hidden',JSON.stringify(steps));
    if(key==='time'){
      assert.doesNotMatch(last.live,/08:15/,JSON.stringify(steps));
      assert.equal(await date.inputValue(),'2026-12-12');await time.fill('08:15');
    }else{
      assert.ok(await time.isDisabled(),JSON.stringify(steps));assert.equal(await time.inputValue(),'');
    }
  }
  assert.deepEqual((await state()).tasks,initial.tasks);
  await action('Save').press('Enter');await editor.waitFor({state:'detached'});
  const saved=await stored(5);assert.equal(saved.start,'');assert.equal(saved.startTime,'');
  assert.equal(saved.dueTime,'17:00');proof.saved=saved;
}
