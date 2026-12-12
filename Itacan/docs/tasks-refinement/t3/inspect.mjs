import assert from 'node:assert/strict';

// Check actual rendered Blink segments. Input.scrollWidth alone misses clipped years.
export async function inspect(h){
  const {result,page,editor,button,action,label,prop,shot,stable,viewport,change}=h;
  const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');
  const date=label('Start date'),time=label('Start time');
  async function measure(){
    const tree=await cdp.send('DOM.getDocument',{depth:-1,pierce:true});
    const all=n=>[n,...(n.children||[]).flatMap(all),...(n.shadowRoots||[]).flatMap(all)];
    const doc=all(tree.root),read=async node=>(await cdp.send('DOM.getBoxModel',{nodeId:node.nodeId})).model.border;
    return Promise.all(['Start date','Start time'].map(async name=>{
      const field=doc.find(n=>n.localName==='input'&&n.attributes.includes(name));
      const part=key=>read(all(field).find(n=>n.attributes?.includes('-webkit-datetime-edit'+key)));
      const [input,viewport,segments]=await Promise.all([read(field),part(''),part('-fields-wrapper')]);
      return {name,width:input[2]-input[0],y:input[1],available:viewport[2]-viewport[0],needed:segments[2]-segments[0]};
    }));
  }
  result.behavior.cases=[];
  for(const [textSize,density] of [['Standard','Comfortable'],['Large','Compact'],['Extra large','Comfortable']]){
    await change('settings','save',{textSize,density});
    await button('Add task').press('Enter');await prop('Add start date').press('Enter');
    for(const filled of [false,true]){
      if(filled){await date.fill('2026-12-25');await time.fill('23:59');}
      for(const width of [440,441,460,480,500,532,620]){
        await viewport(width,760);
        const metrics=await measure();
        result.behavior.cases.push({textSize,density,filled,width,metrics});
        assert.ok(metrics.every(f=>f.available>=f.needed),JSON.stringify({textSize,filled,width,metrics}));
        if(width===440 || (width===441 && textSize==='Extra large'))assert.ok(metrics[1].y>metrics[0].y);
        if(width===620 || (width===441 && textSize==='Standard'))assert.equal(metrics[1].y,metrics[0].y);
        if(textSize==='Extra large' && width===441){
          const pair=editor.locator('.task-dates:visible');
          await pair.evaluate(n=>n.style.gridTemplateColumns='repeat(2,minmax(0,1fr))');
          await stable();
          const name=filled?'filled':'empty';
          result.behavior[name]=await measure();
          await shot('inspect-'+(filled?'base':'empty'),editor);
          await pair.evaluate(n=>n.style.removeProperty('grid-template-columns'));
          await stable();assert.deepEqual(await measure(),metrics);
          await shot('inspect-'+(filled?'tight':'rem'),editor);
        }
      }
    }
    await action('Cancel').click();await viewport();
  }
  await cdp.detach();
}
