import assert from 'node:assert/strict';

export async function rail(h,width){
  const divider=h.page.getByRole('separator',{name:'Workspace rail width'});
  const area=h.page.locator('.desk-rail');
  const d=await divider.boundingBox(),w=(await area.boundingBox()).width;
  const x=d.x+d.width/2,y=d.y+d.height/2;
  await h.page.mouse.move(x,y);await h.page.mouse.down();await h.page.mouse.move(x+width-w,y,{steps:6});await h.page.mouse.up();await h.stable();
  assert.equal((await area.boundingBox()).width,width);
}

export async function hold(h){
  await h.run.app.evaluate(()=>{
    const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
    fs.rename=async function(from,to){
      if(to.endsWith('itacan-work.json')){
        fs.rename=rename;
        const fail=await new Promise(resolve=>globalThis.release=resolve);
        if(fail)throw Error('T1 rejected completion');
      }
      return rename.call(this,from,to);
    };
  });
  return async fail=>{
    await h.run.app.evaluate(async(_,fail)=>{
      for(let n=0;!globalThis.release && n<100;n++)await new Promise(r=>setTimeout(r,20));
      globalThis.release(fail);delete globalThis.release;
    },fail);
    if(fail)await h.page.locator('#message').getByText(/T1 rejected completion/).or(h.page.locator('#message', {hasText:'T1 rejected completion'})).first().waitFor();
    await h.stable();
  };
}
export async function before(h){
  const {row,summary,shot,checkbox,stable,page,result,button,stored}=h;
  await row(0).locator('.task-row-location').press('Enter');await page.locator('.desk').waitFor();
  await row(0).waitFor();await rail(h,170);
  const a=await h.title(0).boundingBox(),b=await row(0).locator('.task-row-date').boundingBox(),c=await row(0).locator('.task-description-toggle').boundingBox();
  result.before={title:a.width,overlap:c.x+c.width-b.x};
  await shot('before-170');await button('Home').click();await row(0).waitFor();await summary(0).press('Enter');
  const step=row(0).locator('.task-step-list input').nth(1);
  result.probes=[];
  for(const [kind,input] of [['task',checkbox(0)],['step',step]]){
    const release=await hold(h);
    await input.press('Space');const first=await input.isChecked();
    await input.press('Space');const second=await input.isChecked();
    await release(true);
    await page.waitForTimeout(300);
    const task=await stored(0);
    result.probes.push({kind,first,second,restored:await input.isChecked(),disk:kind==='task'?task.done:task.steps[1].done});
    await page.locator('#message').click();await stable();
  }
  console.log(result.before,result.probes);
}
