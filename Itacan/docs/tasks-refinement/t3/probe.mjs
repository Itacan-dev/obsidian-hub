import assert from 'node:assert/strict';

export async function probe(h){
  const {page,result,button,editor,prop,label,shot,stable}=h;
  await button('Add task').press('Enter');
  await shot('prior-36',editor);
  result.behavior.reference=await editor.locator('.task-property > button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
  await prop('Add start date').press('Enter');
  const date=label('Start date'),time=label('Start time');
  await date.fill('2026-12-15');await time.fill('16:30');
  await shot('prior-pair',editor);
  const css=await page.addStyleTag({content:'.task-dates.test input{position:relative;padding-inline:34px}.task-dates.test input::-webkit-calendar-picker-indicator{position:absolute;inset-inline-start:4px;padding:0;margin:0;width:24px;height:24px;opacity:0;cursor:pointer}'});
  const read=node=>node.evaluate(n=>({open:n.matches(':open'),focus:n===document.activeElement,value:n.value}));
  result.behavior.cases=[];
  for(const [name,node] of [['date',date],['time',time]]){
    const sample={name,support:await node.evaluate(n=>[typeof n.showPicker,CSS.supports('selector(:open)'),CSS.supports('selector(::-webkit-calendar-picker-indicator)')])};
    for(const trial of ['base','leading','native','showPicker']){
      await editor.locator('.task-dates:visible').evaluate((n,trial)=>n.classList.toggle('test',trial!=='base'),trial);
      await node.focus();
      if(trial==='native')await page.keyboard.press('Alt+ArrowDown');
      else if(trial==='showPicker')await node.evaluate(n=>n.showPicker());
      else {
        const {x,y,width,height}=await node.boundingBox();
        await page.mouse.click(x+(trial==='base'?width-20:16),y+height/2);
      }
      await stable();sample[trial]=await read(node);
      if(sample[trial].open){
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>!document.querySelector('input:open'));await stable();
        assert.ok(await editor.isVisible() && await node.isVisible());
      }
    }
    result.behavior.cases.push(sample);
  }
  console.log(result.behavior.cases);
  await css.evaluate(n=>n.remove());
}
