import assert from 'node:assert/strict';

function metrics(n){
  const read=s=>n.querySelector(s),box=el=>el.getBoundingClientRect(),rect=s=>box(read(s));
  const bounds=box(n),at=s=>rect(s).left-bounds.left;
  const centre=r=>r.left+r.width/2-bounds.left;
  const check=rect('.task-row-title input'),label=rect('.task-row-title .check-target');
  const step=read('.task-step-list .check-target');
  const font=s=>getComputedStyle(read(s)).fontSize;
  const guide=read('.task-step-list'),border=parseFloat(getComputedStyle(guide).borderLeftWidth);
  const icons=[...n.querySelectorAll('.task-step-list .icon')].filter(el=>el.getClientRects().length);
  const stripe=read('.task-necessity'),title=read('.task-heading-text button');
  const glyph=selector=>[...n.querySelectorAll(selector)].find(el=>el.getClientRects().length);
  const count=read('summary');
  return {
    height:bounds.height,target:[label.width,label.height],visible:[check.width,check.height],
    appearance:getComputedStyle(read('.task-row-title input')).appearance,
    inset:at('.task-row-title .check-target'),title:at('.task-heading-text button'),axis:centre(check),
    firstBand:check.top+check.height/2-rect('.task-heading-text').top,
    titleWidth:box(title).width,weight:getComputedStyle(title).fontWeight,
    fonts:['.task-heading-text button','.task-row-location','.task-row-date','summary','.task-step-text'].map(font),
    indicator:[box(stripe).width,box(stripe).height,getComputedStyle(stripe).borderRadius,getComputedStyle(stripe).backgroundColor],
    overdue:getComputedStyle(read('.is-overdue')).color,info:rect('.task-description-toggle').width,
    dateGap:rect('.task-description-toggle').left-rect('.task-row-date').right,
    trailing:bounds.right-rect('.task-description-toggle').right,
    disclosure:[box(count).width,box(count).height],marker:getComputedStyle(count).listStyleType,
    chevron:centre(box(glyph('summary svg'))),guide:box(guide).left-bounds.left+border/2,guideWidth:border,
    stepTarget:[box(step).width,box(step).height],stepInset:box(step).left-bounds.left,stepText:at('.task-step-text'),
    glyphs:icons.map(el=>[el.dataset.intent,box(el).width,box(el).height,el.getAttribute('aria-hidden')]),
    separator:getComputedStyle(n.nextElementSibling).borderTopWidth,
    group:getComputedStyle(n.closest('.task-partition').nextElementSibling).borderTopWidth,
    padding:getComputedStyle(n).paddingTop
  };
}

async function nativePixels(h){
  const area=await h.target(0).boundingBox();
  return h.run.app.evaluate(async({BrowserWindow},area)=>{
    const capture=await BrowserWindow.getAllWindows()[0].webContents.capturePage({x:Math.round(area.x),y:Math.round(area.y),width:24,height:24});
    const pixels=capture.toBitmap(),xs=[],ys=[];
    for(let i=0;i<24*24;i++){
      if([0,1,2].some(c=>Math.abs(pixels[i*4+c]-pixels[c])>20)){
        xs.push(i%24);ys.push(Math.floor(i/24));
      }
    }
    return [xs,ys].map(a=>Math.max(...a)-Math.min(...a)+1);
  },area);
}

export async function visual(h){
  const {panel,row,page,summary,shot,stable,change,group,result,checkbox}=h;
  const r=row(0),b=result.behavior;
  const measure=()=>r.evaluate(metrics);
  const style=async values=>{
    await panel.evaluate((n,values)=>{
      for(const [k,v] of Object.entries(values))n.style.setProperty('--'+k,v);
    },values);await stable();
  };
  await page.mouse.click(1,1);
  const first=await checkbox(0).boundingBox();
  await summary(0).press('Enter');await page.mouse.click(1,1);await stable();
  b.reference=await measure();
  const a=b.reference;
  assert.deepEqual(await checkbox(0).boundingBox(),first);
  assert.deepEqual([a.inset,a.axis,a.title,a.firstBand,a.info,a.trailing,a.dateGap],[8,20,40,12,24,0,8]);
  assert.deepEqual([a.stepInset,a.stepText,a.guide,a.chevron,a.disclosure[1],a.marker],[28,60,20,20,28,'none']);
  assert.deepEqual(a.visible,[16,16]);assert.deepEqual(a.stepTarget,[24,24]);
  assert.deepEqual(a.fonts,['14px','12px','12px','12px','13px']);
  assert.deepEqual(a.glyphs,[['taskStepDone',16,16,'true'],['taskStepOpen',16,16,'true'],['taskStepOpen',16,16,'true']]);
  assert.deepEqual(a.indicator.slice(0,3),[3,32,'2px']);
  assert.equal(await row(1).locator('.task-description-toggle').count(),0);
  assert.equal(await row(2).locator('.task-necessity,summary').count(),0);
  assert.equal(await h.title(2).evaluate(n=>n.getBoundingClientRect().left-n.closest('.task-row').getBoundingClientRect().left),a.title);
  b.nativePaint=await nativePixels(h);
  assert.deepEqual(b.nativePaint,[16,16]);
  await shot('anatomy',r);await shot('indicators',panel);
  await style({'task-indicator-should':'var(--priority-should)','task-indicator-must':'var(--priority-must)'});
  b.previous=await measure();assert.equal(b.previous.overdue,a.overdue);
  await shot('previous',panel);
  await style({'task-indicator-should':'','task-indicator-must':''});
  const trial={'task-check-size':'18px','task-step-size':'14px','task-indicator-height':'25px',
    'task-indicator-width':'5px','task-indicator-radius':'0px','task-step-indent':'24px','task-step-gap':'6px',
    'task-guide-width':'2px','task-guide-color':'var(--control-line)','task-disclosure-height':'32px',
    'task-row-column-gap':'10px','task-row-inset':'10px','task-description-gap':'4px'};
  await style(trial);b.trial=await measure();
  assert.deepEqual([b.trial.visible[0],b.trial.glyphs[0][1],b.trial.stepText,b.trial.title,b.trial.guide,b.trial.chevron,b.trial.indicator[1]],[18,14,64,44,22,22,25]);
  assert.deepEqual(b.trial.target,a.target);assert.deepEqual(b.trial.stepTarget,a.target);
  await shot('adjust',r);
  await style(Object.fromEntries(Object.keys(trial).map(k=>[k,''])));
  await style({'task-target':'28px'});b.targetTrial=await measure();
  assert.deepEqual([b.targetTrial.axis,b.targetTrial.guide,b.targetTrial.chevron,b.targetTrial.title,b.targetTrial.visible[0],b.targetTrial.glyphs[0][1]],[22,22,22,44,16,16]);
  await style({'task-target':''});b.restored=await measure();assert.deepEqual(b.restored,a);
  await group('Completed').press('Enter');
  const completed=row(4);
  await completed.scrollIntoViewIfNeeded();
  b.completed=await completed.evaluate(n=>({
    importance:n.querySelector('.task-necessity').dataset.importance,date:n.querySelector('.task-row-date').innerText,
    title:getComputedStyle(n.querySelector('.task-heading-text button')).textDecorationLine,route:n.querySelector('.task-row-location').title
  }));
  assert.equal(b.completed.title,'line-through');assert.doesNotMatch(b.completed.date,/Overdue/);
  await shot('completed',completed);
  b.spacing=[];
  for(const [density,padding] of [['Comfortable','6px'],['Compact','4px']]){
    await change('settings','save',{density});await r.waitFor();
    if(!await summary(0).evaluate(n=>n.parentNode.open))await summary(0).press('Enter');
    await h.list.evaluate(n=>n.scrollTop=0);await stable();
    const before=await measure();
    for(const width of ['0px','1px']){
      await style({'task-row-separator-width':width,'list-row-padding':padding});
      const m=await measure();
      assert.equal(m.separator,width);assert.equal(m.padding,padding);assert.equal(m.group,before.group);
      const rules=await panel.evaluate(p=>[...p.querySelectorAll('.task-row,.task-step-list > label')].map(n=>[
        n.matches('.task-row + .task-row'),getComputedStyle(n).borderTopWidth]));
      for(const [sibling,size] of rules)assert.equal(size,sibling?width:'0px');
      b.spacing.push({density,production:before.padding,trial:padding,width,group:m.group,checked:rules.length});
      await shot(density.toLowerCase()+'-'+width,panel);
    }
    await style({'list-row-padding':'','task-row-separator-width':''});
    assert.deepEqual(await measure(),before);
  }
  console.log('native pixels',b.nativePaint,'step',a.stepText,'disclosure',a.disclosure);
}
