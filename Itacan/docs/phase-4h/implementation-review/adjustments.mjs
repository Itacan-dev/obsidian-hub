import assert from 'node:assert/strict';
import {paint} from './measure.mjs';

// Edit the CSSStyleRule in the loaded production stylesheet. Each pass restores its entire declaration.
const changes=[
  ['A','renderer/ui/shared.css','.mode-choices','--choice-fill','var(--accent-hover)'],
  ['B','renderer/ui/shared.css','.mode-choices','--choice-ink','color-mix(in srgb,var(--on-accent) 99%,var(--accent-fill))'],
  ['C','renderer/ui/shared.css','.mode-choices','--choice-hover','var(--accent-fill)'],
  ['D','renderer/ui/shared.css','.mode-choices','--choice-held','var(--accent-fill)'],
  ['E','renderer/ui/shared.css','.mode-choices','--choice-focus','color-mix(in srgb,var(--on-accent) 94%,var(--accent-fill))'],
  ['F','renderer/ui/shared.css','inbox-row','box-shadow','inset 2px 0 var(--focus-ring)'],
  ['G','renderer/plan/plan.css','plan-picker','box-shadow','inset 0 0 0 2px var(--accent-indicator)'],
  ['H','renderer/ui/shared.css','+ .button','border-inline-start-width','2px'],
  ['I','renderer/home/home.css','.home-section > header > .segmented-controls','flex','0 1 152px']
];
export async function adjustments(page,report,scene,nodes){
  const before={};
  for(const [key,node] of Object.entries(nodes))before[key]=await node.evaluate(paint);
  const runs=[];
  for(const [id,owner,selector,property,value] of changes){
    // Changing the hit target under a held pointer would test two independent variables at once.
    if(['H','I'].includes(id) && /hover|held|hold/i.test(scene))continue;
    const original=await page.evaluate(({selector,property,value})=>{
      const rules=Array.from(document.styleSheets).flatMap(sheet=>Array.from(sheet.cssRules)).filter(r=>r.selectorText?.includes(selector)&&r.style.getPropertyValue(property));
      if(rules.length!==1)throw Error('Ambiguous production mapping '+selector+' '+property+' ('+rules.length+')');
      const rule=rules[0], css=rule.style.cssText, old=rule.style.getPropertyValue(property);
      window.__restoreChoiceTrial=()=>{rule.style.cssText=css;delete window.__restoreChoiceTrial;};
      rule.style.setProperty(property,value);return {selector:rule.selectorText,old};
    },{selector,property,value});
    const differences={};
    try{
      for(const [key,node] of Object.entries(nodes)){
        const current=await node.evaluate(paint),prior=before[key];
        const diff=Object.fromEntries(Object.entries(current).filter(([k,v])=>JSON.stringify(prior[k])!==JSON.stringify(v)));
        if(Object.keys(diff).length)differences[key]=diff;
        if(!['H','I'].includes(id))for(const k of ['box','border','padding','radius','label','font','icon','group'])assert.deepEqual(current[k],prior[k],scene+'/'+id+'/'+key+'/'+k);
        for(const k of ['name','pressed','selected','disabled','focus','held'])assert.equal(current[k],prior[k],scene+'/'+id+'/'+key+'/'+k);
        const guard=!['choice','next','third','file','result','inbox','pick','mode','support'].some(prefix=>key.startsWith(prefix));
        if(guard && !['H','I'].includes(id))assert.deepEqual(current,prior,scene+'/'+id+'/'+key);
      }
    }finally{await page.evaluate(()=>window.__restoreChoiceTrial());}
    if(['H','I'].includes(id))await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    for(const [key,node] of Object.entries(nodes))assert.deepEqual(await node.evaluate(paint),before[key],scene+'/'+id+' restore '+key);
    runs.push({id,owner,...original,property,value,differences,restored:true});
  }
  report[scene]={before,runs};
}
