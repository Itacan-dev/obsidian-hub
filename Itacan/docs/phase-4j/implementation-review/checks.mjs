import assert from 'node:assert/strict';

export async function settlement(page) {
  const cases=[];
  const root=page.locator('html'), stored=await root.getAttribute('data-motion');
  await root.evaluate(e=>e.dataset.motion='System');
  try {
    for(const [kind,time] of [['transition-delay',25],['transition-active',160],['animation-active',145],['animation-repeat',335]]) {
      await page.emulateMedia({reducedMotion:'no-preference'});
      const before=await page.evaluate(async({kind,time})=>{
        const target=document.createElement('button');target.textContent='Disposable control';
        document.body.append(target);
        const sheet=document.styleSheets[0];
        const index=sheet.insertRule('@keyframes motionReview {from {transform:translateX(12px)} to {transform:none}}',sheet.cssRules.length);
        const transition=kind.startsWith('transition');
        Object.assign(target.style,{opacity:'.5',transition:'opacity 200ms linear 70ms'});
        getComputedStyle(target).opacity;
        target.style.opacity='1';
        if(!transition)target.style.animation='motionReview 180ms linear 90ms 3';
        const effect=target.getAnimations().find(a=>transition?a.transitionProperty==='opacity':a.animationName==='motionReview');
        effect.pause();await effect.ready;effect.currentTime=time;
        const read=()=>({opacity:getComputedStyle(target).opacity,transform:getComputedStyle(target).transform,
          count:target.getAnimations().length,ms:performance.now()});
        window.motionReview={target,index,sheet,read};
        return read();
      },{kind,time});
      await page.emulateMedia({reducedMotion:'reduce'});
      const settled=await page.evaluate(()=>window.motionReview.read());
      assert.equal(settled.opacity,'1');assert.equal(settled.transform,'none');assert.equal(settled.count,0);
      // The one-shot trigger belongs to the disposable owner and ends at settlement.
      await page.evaluate(()=>window.motionReview.target.style.removeProperty('animation'));
      await page.emulateMedia({reducedMotion:'no-preference'});
      const returned=await page.evaluate(()=>window.motionReview.read());
      assert.equal(returned.count,0);
      cases.push({kind,time,before,settled,returned});
      await page.evaluate(()=>{const {target,index,sheet}=window.motionReview;target.remove();sheet.deleteRule(index);delete window.motionReview;});
    }
  }finally{await root.evaluate((e,value)=>e.dataset.motion=value,stored);}
  return cases;
}

export async function controls(page,btn,dlg) {
  const group=page.getByRole('group',{name:'Project status'}).first();
  const actual=await group.count()?group:page.locator('.mode-choices').first();
  const style=await actual.getAttribute('style');
  const scrolled=await actual.evaluate(e=>e.scrollLeft);
  try{
    await actual.evaluate(e=>e.style.maxWidth='96px');
    const first=actual.locator('button').first(),last=actual.locator('button').last();
    await first.focus();await first.press('Tab');await last.focus();
    assert.ok(await actual.evaluate(e=>e.scrollLeft>0));
    await last.press('Space');assert.equal(await last.getAttribute('aria-pressed'),'true');
    await first.click();
  }finally{await actual.evaluate((e,{style,scrolled})=>{if(style===null)e.removeAttribute('style');else e.setAttribute('style',style);e.scrollLeft=scrolled;},{style,scrolled});}
  await btn('Canopy survey').click();
  await btn('Calibrate the light meter').first().click();
  const check=dlg().getByRole('checkbox',{name:'Task complete',exact:true});
  const initial=await check.isChecked();await check.press('Space');assert.notEqual(await check.isChecked(),initial);
  await check.press('Space');assert.equal(await check.isChecked(),initial);
  await page.keyboard.press('Escape');await btn('Home').first().click();
}
export async function divider(page,control){
  const read=()=>page.locator('.desk-rail').evaluate(e=>e.offsetWidth);
  const initial=await read(),b=await control.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-32,y,{steps:4});
  const tracking=await read();await page.mouse.up();assert.equal(tracking,initial-32);assert.equal(await read(),tracking);
  await control.press('End');const restored=await read();assert.equal(restored,initial);
  return {initial,tracking,accepted:tracking,restored};
}

export async function countCommands(app){
  await app.evaluate(({app})=>{
    const require=process.getBuiltinModule('node:module').createRequire(app.getAppPath()+'/package.json');
    const proto=require('./main/work.cjs').LibraryWork.prototype, original=proto.command;
    globalThis.motionCommands=[];
    proto.command=function(group,action,...args){
      if(group==='layout'||group==='workspace')globalThis.motionCommands.push(group+'/'+action);
      return original.call(this,group,action,...args);
    };
  });
}
export const counts=app=>app.evaluate(()=>globalThis.motionCommands.slice());
export const resetCounts=app=>app.evaluate(()=>{globalThis.motionCommands.length=0;});

export async function scope(page) {
  return page.evaluate(()=>{
    const root=document.documentElement;
    const button=document.querySelector('.rail-toggle'), svg=button.querySelector('svg');
    const previous=document.activeElement;
    button.focus({preventScroll:true});
    const shape=()=>{const css=getComputedStyle(button);return {
      box:button.getBoundingClientRect().toJSON(),icon:svg.getBoundingClientRect().toJSON(),
      font:css.font,ink:css.color,focus:document.activeElement===button,
      expanded:button.ariaExpanded,scroll:document.querySelector('#view').scrollTop
    };};
    const sheet=document.styleSheets[0],start=sheet.cssRules.length, before=shape();
    const editor=document.body.appendChild(document.createElement('div'));
    editor.className='cm-editor';const caret=editor.appendChild(document.createElement('div'));
    try {
      sheet.insertRule('@keyframes scopeTrial {from{outline-offset:0}to{outline-offset:1px}}',start);
      sheet.insertRule(':root,:root::before,.rail-toggle,.rail-toggle::after,.cm-editor > div {animation:scopeTrial 180ms linear 90ms 3;transition:opacity 200ms linear 70ms}',start+1);
      const read=(el,pseudo)=>{const s=getComputedStyle(el,pseudo);return [s.animationName,s.transitionDuration,s.transitionDelay];};
      const measurements=[read(root),read(root,'::before'),read(button),read(button,'::after'),read(caret)];
      const during=shape();
      if(measurements.slice(0,4).some(v=>v.join()!=='none,0s,0s')||measurements[4][0]!=='scopeTrial')throw Error(JSON.stringify(measurements));
      sheet.deleteRule(start+1);sheet.deleteRule(start);
      const restored=shape();
      if([during,restored].some(sh=>JSON.stringify(sh)!==JSON.stringify(before)))throw Error('Control invariants changed');
      return {measurements,before,during,restored};
    } finally {
      while(sheet.cssRules.length>start)sheet.deleteRule(start);
      editor.remove();previous.focus({preventScroll:true});
    }
  });
}
