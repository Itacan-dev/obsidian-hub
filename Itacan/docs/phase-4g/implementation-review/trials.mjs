import assert from 'node:assert/strict';

const rules = {
  A: ['shared.css ordinary field', '.text-input', 'background', 'var(--tint)', 'surface'],
  B: ['shared.css ordinary field', '.text-input', 'border-color', 'var(--ink)', 'frame'],
  C: ['shared.css placeholder', '::placeholder', 'color', 'var(--ink)', 'hint'],
  D: ['shared.css field focus', 'textarea, select):focus-visible', 'outline-color', 'var(--ink)', 'outline'],
  E: ['shared.css .field textarea', '.field textarea', 'min-height', '88px', 'height'],
  F: ['shared.css checkbox', '.check-target > input[type="checkbox"]', 'accent-color', 'var(--accent-indicator)', 'accent'],
  G: ['shared.css bounded focus', '.check-target:has(', 'outline-color', 'var(--ink)', 'outline'],
  H: ['workspace.css scoped search', '.scoped-search > .search-scope', 'border-inline-end-width', 'var(--control-frame-width)', 'end'],
  I: ['shared.css error', '.form-error', 'color', 'var(--ink)', 'ink'],
  J: ['plan.css Roadmap grid', '.daily-plan.roadmap-fields', 'grid-template-rows', 'auto minmax(72px,1fr) auto', 'height']
};

// This function runs inside the actual release renderer. Only the authoritative rule
// is edited. cssText restoration also recovers shorthand and declaration ordering.
export function inspectTrial({spec, id, action, original}) {
  const [,needle,prop,value]=spec;
  const compact=s=>s.replaceAll('"','').replaceAll(' ','');
  const rule=[...document.styleSheets].flatMap(sheet=>[...sheet.cssRules]).find(rule=>{
    if(!rule.selectorText || !compact(rule.selectorText).includes(compact(needle)))return false;
    if(id==='A'||id==='B')return rule.selectorText.includes('.field')&&!!rule.style.background;
    if(id==='I')return rule.selectorText==='.form-error' && !!rule.style.color;
    return true;
  });
  if(!rule)throw Error('Missing production rule '+id+' '+needle);
  if(action==='set'){
    const saved=rule.style.cssText;
    rule.style.setProperty(prop,value);
    if(id==='J')rule.style.setProperty('align-content','normal');
    return {saved,selector:rule.selectorText};
  }
  if(action==='restore'){rule.style.cssText=original;return;}
  const selectors={
    name:'dialog[open] [aria-label=Name],dialog[open] label.field.dialog-body input',
    title:'.task-title .text-input',search:'.dashboard-context input',rail:'.file-tree input[type=search]',
    scope:'.search-scope',group:'.scoped-search',results:'.scoped-search .search-results',
    select:'dialog[open] .field select',date:'dialog[open] input[type=date]',time:'dialog[open] input[type=time]',
    number:'dialog[open] input[type=number]',slider:'dialog[open] input[type=range]',area:'dialog[open] textarea',
    check:'dialog[open] input[type=checkbox]',target:'dialog[open] .check-target',
    label:'dialog[open] .field',button:'dialog[open] footer .primary,#navigation button',
    principal:'.button.primary',destructive:'.button.destructive-entry',panel:'.dashboard-panels .panel',
    support:'.muted',editor:'.cm-content',selected:'[aria-pressed=true]',domain:'.heat-day',
    alert:'.form-error:not(:empty)',notice:'#message',grid:'.daily-plan',footer:'dialog[open] footer',
    body:'dialog[open] .dialog-body',focused:'button:focus-visible',highlight:'.file-row[aria-selected=true]'
  };
  const rect=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(v=>+v.toFixed(2));};
  const data={};
  for(const [role,sel] of Object.entries(selectors)){
    const all=[...document.querySelectorAll(sel)];
    const e=all.find(node=>node.getClientRects().length && node.checkVisibility());
    if(!e)continue;
    const s=getComputedStyle(e), n=k=>parseFloat(s[k])||0;
    data[role]={box:rect(e),height:rect(e)[3],content:[e.clientWidth-n('paddingLeft')-n('paddingRight'),e.clientHeight-n('paddingTop')-n('paddingBottom')],
      min:[s.minWidth,s.minHeight],padding:s.padding,gap:s.gap,parentGap:getComputedStyle(e.parentElement).gap,font:s.font,
      width:s.borderWidth,radius:s.borderRadius,end:s.borderInlineEndWidth,surface:s.backgroundColor,ink:s.color,frame:s.borderTopColor,
      hint:getComputedStyle(e,'::placeholder').color,caret:s.caretColor,outline:s.outline,offset:s.outlineOffset,accent:s.accentColor,
      resize:s.resize,target:e.labels?.[0]&&rect(e.labels[0]),track:s.gridTemplateRows};
  }
  return data;
}

export async function trial(page,id,view,log,pixel) {
  const spec=rules[id];
  const read=()=>page.evaluate(inspectTrial,{id,spec});
  const before=await read();
  if(pixel)await pixel('before');
  const {saved,selector}=await page.evaluate(inspectTrial,{id,spec,action:'set'});
  let during;
  try {during=await read();if(pixel)await pixel('during');}
  finally {await page.evaluate(inspectTrial,{id,spec,action:'restore',original:saved});}
  const after=await read();if(pixel)await pixel('after');
  assert.deepEqual(after,before,id+' restoration in '+view);
  const changed=Object.keys(before).filter(key=>JSON.stringify(before[key])!==JSON.stringify(during[key]));
  if(!['E','H','J'].includes(id)){
    for(const key of Object.keys(before)){
      for(const metric of ['box','content','min','padding','gap','parentGap','font','width','radius','offset','target','resize','track'])
        assert.deepEqual(before[key][metric],during[key][metric],id+' moved '+key+' '+metric);
    }
  }
  // Store the full baseline and the differences. Restored snapshots equal baseline by the assertion above.
  log.push({id,view,owner:spec[0],selector,original:saved,temporary:[spec[2],spec[3]],changed,before,
    during:Object.fromEntries(changed.map(key=>[key,during[key]])),afterEqualsBefore:true});
}
