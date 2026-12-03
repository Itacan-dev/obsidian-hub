import assert from 'node:assert/strict';

// Measure the native interaction owner and the drawing separately, including computed hit geometry.
export function readButton(node) {
  const box=e=>{const r=e.getBoundingClientRect();return [r.width,r.height].map(v=>Math.round(v*100)/100);};
  const c=getComputedStyle(node),parent=getComputedStyle(node.parentElement);
  let surface=c.backgroundColor;
  for(let n=node.parentElement;surface==='rgba(0, 0, 0, 0)' && n;n=n.parentElement) surface=getComputedStyle(n).backgroundColor;
  return {label:node.getAttribute('aria-label')||node.textContent.trim(),target:box(node),font:c.font,padding:c.padding,gap:c.gap,
    peerGap:parent.gap,border:[c.borderTopWidth,c.borderTopStyle,c.borderRadius],focusGeometry:[c.outlineStyle,c.outlineWidth,c.outlineOffset],
    icons:[...node.querySelectorAll('svg')].map(e=>[...box(e),getComputedStyle(e.querySelector('path')||e).strokeWidth]),
    paint:{background:c.backgroundColor,surface,color:c.color,edge:c.borderTopColor,outline:c.outlineColor,opacity:c.opacity},
    state:{focus:node.matches(':focus-visible'),hover:node.matches(':hover'),active:node.matches(':active'),disabled:node.matches(':disabled'),pressed:node.getAttribute('aria-pressed')}};
}

export function buttonTrialRunner(page, results) {
  async function snapshot(controls) {
    const values={};
    for(const [name,locator] of Object.entries(controls)) values[name]=await locator.evaluate(readButton);
    return values;
  }
  return async function trial(id,selector,property,value,changed,stable={},width=false) {
    const controls={...changed,...stable};
    const before=await snapshot(controls);
    const original=await page.evaluate(({selector,property,value})=>{
      const rules=[...document.styleSheets].flatMap(sheet=>[...sheet.cssRules]);
      const rule=rules.find(r=>r.selectorText?.split(/,\s*(?![^()]*\))/).includes(selector) && r.style.getPropertyValue(property));
      if(!rule) throw Error('Missing production rule '+selector+' / '+property);
      const old=rule.style.cssText,original=rule.style.getPropertyValue(property);
      window.restoreButtonTrial=()=>{rule.style.cssText=old;};
      rule.style.setProperty(property,value);
      return original;
    },{selector,property,value});
    let during,after;
    try {
      during=await snapshot(controls);
      for(const name of Object.keys(changed)) {
        const a=before[name],b=during[name];
        if(width){
          assert.notEqual(a.target[0],b.target[0],id+' expected width change for '+name);
          assert.deepEqual({...a,target:[0,a.target[1]]},{...b,target:[0,b.target[1]]},id+' paint and dimensions '+name);
        } else {
          assert.notDeepEqual(a.paint,b.paint,id+' expected paint change for '+name);
          assert.deepEqual({...a,paint:null},{...b,paint:null},id+' geometry '+name);
        }
      }
      for(const name of Object.keys(stable)) assert.deepEqual(during[name],before[name],id+' unrelated '+name);
    } finally {
      await page.evaluate(()=>{window.restoreButtonTrial();delete window.restoreButtonTrial;});
      after=await snapshot(controls);
      results.push({id,owner:selector.startsWith('.capture-editor')?'renderer/capture/capture.css':'renderer/ui/shared.css',
        selector,property,original,temporary:value,intended:Object.keys(changed),unrelated:Object.keys(stable),before,during,after,
        restored:JSON.stringify(before)===JSON.stringify(after)});
      assert.deepEqual(after,before,id+' restoration');
    }
  };
}
