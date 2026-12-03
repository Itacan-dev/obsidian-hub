import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {identity,paint,clean} from './measure.mjs';
export async function run({app,page,theme,btn,openLibrary,populated,out}){
  await openLibrary('Choose a folder',populated);
  const rec={runtime:await identity(page,app),views:{}};
  const trial=async(name,nodes,selected)=>{
    await clean(page);
    const sample=async()=>{
      const values={};
      for(const [key,n] of Object.entries(nodes))values[key]={...await n.evaluate(paint),current:await n.getAttribute('aria-current')};
      return values;
    };
    const before=await sample();
    const old=await page.evaluate(()=>{
      const rule=[...document.styleSheets].flatMap(s=>[...s.cssRules]).find(r=>r.selectorText?.includes('inbox-row')&&r.style.boxShadow);
      const old=rule.style.boxShadow;window.__rowTrial=rule;rule.style.boxShadow='inset 2px 0 var(--focus-ring)';return old;
    });
    let during;
    try{during=await sample();}finally{await page.evaluate(value=>{window.__rowTrial.style.boxShadow=value;delete window.__rowTrial;},old);}
    assert.deepEqual(await sample(),before);
    for(const k of Object.keys(before)){
      if(k===selected){assert.notEqual(before[k].shadow,during[k].shadow);assert.deepEqual({...during[k],shadow:before[k].shadow},before[k]);}
      else assert.deepEqual(during[k],before[k]);
    }
    rec.views[name]={before,during,restored:true};
  };
  await btn('Canopy survey').click();const files=page.locator('.files .file-row'),file=files.filter({hasText:'Observations.md'});await file.click();
  const location=page.locator('.file-tree [aria-current=location]').first(),heat=page.locator('.heat-day[data-level="3"]').first();
  await trial('Workspace',{file,location,score:heat},'file');
  await file.press('Enter');await page.locator('.reading-title').waitFor();
  const open=page.locator('.file-tree [aria-current=page]').first(),tab=page.locator('.document-tab [aria-pressed=true]').first();
  await trial('Desk',{open,tab,read:btn('Read')});
  await fs.writeFile(path.join(out,'after',theme,'markers.json'),JSON.stringify(rec,null,2));
}
