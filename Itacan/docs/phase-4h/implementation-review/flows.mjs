import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {identity, paint, contrast, keyboardFocus, clean} from './measure.mjs';
import {adjustments} from './adjustments.mjs';

export async function run({app,page,theme,btn,db,dlg,close,size,settle,openLibrary,populated,project,stage,out}){
  const dest=path.join(out,stage,theme),after=stage==='after';
  const record={runtime:await identity(page,app),adjustments:{},rows:[]};
  const save=()=>fs.writeFile(path.join(dest,'flows.json'),JSON.stringify(record,null,2));
  const trial=async(label,nodes)=>{if(after){await adjustments(page,record.adjustments,label,nodes);await save();}};
  await size(1440,900);await openLibrary('Choose a folder',populated);
  const group=page.getByRole('button',{name:'Active (2)',exact:true}).locator('..');
  if(after){
    await size(380,650);await page.locator('html').evaluate(e=>Object.assign(e.dataset,{textSize:'Extra large',density:'Compact'}));
    const [first,mid,last]=[0,1,2].map(i=>group.locator('button').nth(i));
    const positions=()=>group.evaluate(g=>({width:g.clientWidth,scroll:g.scrollLeft,permitted:g.scrollWidth-g.clientWidth,
      selected:g.querySelector('[aria-pressed=true]').textContent,page:window.scrollY,regions:[...document.querySelectorAll('.project-grid,.scroll-body')].map(e=>[e.scrollLeft,e.scrollTop])}));
    const narrowPass=async()=>{
      await keyboardFocus(first);await group.evaluate(g=>g.scrollLeft=0);const start=await positions();await mid.focus();const middle=await positions();await mid.press('Tab');const end=await positions();
      assert.equal(end.scroll,end.permitted);assert.equal(start.selected,end.selected);assert.deepEqual(start.regions,end.regions);assert.equal(start.page,end.page);return {start,middle,end};
    };
    record.original=await narrowPass();
    const old=await page.evaluate(()=>{const rule=[...document.styleSheets].flatMap(s=>[...s.cssRules]).find(r=>r.selectorText==='.home-section > header > .segmented-controls');window.__homeRule=rule;const old=rule.style.flex;rule.style.flex='0 1 152px';return old;});
    try{record.trial=await narrowPass();}finally{await page.evaluate(old=>{window.__homeRule.style.flex=old;delete window.__homeRule;},old);}
    record.restored=await narrowPass();assert.deepEqual(record.original,record.restored);
    await page.locator('html').evaluate(e=>Object.assign(e.dataset,{textSize:'Standard',density:'Comfortable'}));await size(1440,900);
    await btn('Log progress').first().click();const principal=db('Save progress'),field=dlg().getByLabel('Reflection for Projects/Canopy survey',{exact:true});
    await keyboardFocus(principal);await trial('Principal Save focus',{principal});
    await keyboardFocus(field);await trial('Native field focus',{field,principal});await close();
    const command=btn('New project');await command.hover();await trial('Ordinary hover',{command});
    await page.mouse.down();try{await trial('Ordinary hold',{command});await page.mouse.move(0,0);}finally{await page.mouse.up();}
    await keyboardFocus(first);await page.keyboard.down('Space');try{await trial('Native Space hold',{choice:first});}finally{await page.keyboard.up('Space');}
    await page.getByRole('button',{name:/^Inbox( \(|$)/}).first().click();const text=dlg().getByRole('button',{name:'Texts (2)',exact:true});await text.click();const handle=await text.elementHandle();
    await db('Delete').click();await db('Remove').click();await dlg().getByRole('button',{name:'Texts (1)',exact:true}).waitFor();record.countUpdate=await handle.evaluate(e=>({label:e.textContent,pressed:e.getAttribute('aria-pressed'),connected:e.isConnected}));assert.deepEqual(record.countUpdate,{label:'Texts (1)',pressed:'true',connected:true});await close();
    await fs.unlink(path.join(populated,project,'Observations.md'));await btn('Edit plan').first().click();await db('Relink').click();
    assert.ok(await db('Tasks').isDisabled()&&await db('Workspaces').isDisabled());assert.equal(await db('Files').getAttribute('aria-pressed'),'true');
    await dlg().getByLabel('Workspace',{exact:true}).selectOption(project);const p1=db('Transect 01.md'),p2=db('Transect 02.md');await p1.click();await p2.click();
    assert.equal(await p1.getAttribute('aria-pressed'),'false');assert.equal(await p2.getAttribute('aria-pressed'),'true');await db('Relink selected').click();await dlg().locator('.plan-entry').getByText('Transect 02.md',{exact:true}).waitFor();record.relink='second replacement committed';await db('Done').click();
  }
  await btn('Canopy survey').click();const files=page.locator('.files .file-row');await files.first().click();
  const search=page.locator('.scoped-search input');await search.fill('Transect 01');const result=page.locator('.search-results [role=option]').first();await result.waitFor();await search.press('ArrowDown');await settle();
  assert.equal(await search.getAttribute('aria-activedescendant'),await result.getAttribute('id'));assert.equal(await search.evaluate(e=>document.activeElement===e),true);
  const strip=await page.locator('.scoped-search').boundingBox(),popup=await page.locator('.search-results').boundingBox();
  const x=Math.floor(Math.min(strip.x,popup.x)),y=Math.floor(Math.min(strip.y,popup.y));
  const width=Math.ceil(Math.max(strip.x+strip.width,popup.x+popup.width))-x,height=Math.ceil(Math.max(strip.y+strip.height,popup.y+popup.height))-y;
  await page.screenshot({path:path.join(dest,'11-search.png'),clip:{x,y,width,height}});
  if(after){
    for(const accent of ['Theme default','Blue','Plum','Amber','Forest']){
      await page.locator('html').evaluate((e,a)=>e.dataset.accent=a,accent);
      const row=await files.first().evaluate(paint),option=await result.evaluate(paint);
      for(const [kind,v] of Object.entries({row,option})){const stripe=contrast(v.shadow,v.backing),text=contrast(v.ink,v.backing);assert.ok(stripe>=3&&text>=4.5,[accent,kind,stripe,text].join(' '));record.rows.push({kind,accent,stripe,text});}
    }
    await search.press('Enter');await page.locator('.reading-title').waitFor();
  }
  await save();
}
