import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {identity,paint,contrast,clean,keyboardFocus} from './measure.mjs';
import {adjustments} from './adjustments.mjs';
export async function run({app,page,theme,btn,db,dlg,close,size,settle,openLibrary,populated,stage,out}){
  const after=stage==='after',rec={runtime:await identity(page,app),groups:{},adjustments:{},rows:[]};
  const trial=async(label,nodes)=>{if(after)await adjustments(page,rec.adjustments,label,nodes);};
  const group=async(label,anchor,guards={})=>{
    const host=anchor.locator('..'),children=host.locator('button');await clean(page);
    rec.groups[label]={width:await host.evaluate(e=>e.getBoundingClientRect().width),buttons:[]};
    for(const n of await children.all())rec.groups[label].buttons.push(await n.evaluate(paint));
    if(after){
      const session=await page.context().newCDPSession(page);
      try{
        const {nodes}=await session.send('Accessibility.getFullAXTree');
        const byId=new Map(nodes.map(n=>[n.nodeId,n]));
        const name=await host.getAttribute('aria-label');
        const g=nodes.find(n=>n.role?.value==='group'&&n.name?.value===name&&!n.ignored);
        assert.ok(g,'Missing accessibility group '+name);
        const children=g.childIds.map(id=>byId.get(id)).filter(n=>n.role?.value==='button');
        const values=children.map(n=>({name:n.name.value,pressed:n.properties.find(p=>p.name==='pressed')?.value.value}));
        assert.deepEqual(values,rec.groups[label].buttons.map(b=>({name:b.name,pressed:b.pressed})));
        rec.groups[label].accessibility={group:name,options:values};
      }finally{await session.detach();}
    }
    await trial(label,{choice:anchor,next:children.nth(1),...guards});
  };
  await size(1440,900);await openLibrary('Choose a folder',populated);
  await group('Home',btn('Active (2)'),{newProject:btn('New project')});
  await group('History',btn('Reports').first());await btn('Activity').first().click();await btn('Statistics').first().click();
  await group('Statistics',db('All time'),{scope:dlg().locator('select')});await close();
  await btn('Edit plan').first().click();await db('Add to plan').click();await group('Plan',db('Tasks'),{footer:db('Cancel'),field:dlg().getByRole('searchbox')});await close();await close();
  await page.getByRole('button',{name:/^Inbox( \(|$)/}).first().click();const filter=dlg().locator('.segmented-controls button').first();await group('Inbox',filter,{footer:db('Close')});
  const rows=dlg().locator('.inbox-row');await rows.first().click();await rows.nth(1).click({modifiers:['Control']});await keyboardFocus(rows.nth(1));
  if(after){
    for(const accent of ['Theme default','Blue','Plum','Amber','Forest']){
      await page.locator('html').evaluate((e,a)=>e.dataset.accent=a,accent);
      const r=await rows.first().evaluate(paint),f=await rows.nth(1).evaluate(paint);
      const ratios={stripe:contrast(r.shadow,r.bg),text:contrast(r.ink,r.bg),focus:contrast(f.outline,f.bg)};
      assert.ok(ratios.stripe>=3&&ratios.text>=4.5&&ratios.focus>=3);rec.rows.push({accent,...ratios});
    }
    await page.locator('html').evaluate(e=>e.dataset.accent='Theme default');
  }
  await close();await btn('Canopy survey').click();await page.locator('.files .file-row').filter({hasText:'Observations.md'}).press('Enter');await page.locator('.reading-title').waitFor();
  await clean(page);const read=btn('Read');
  rec.groups.Document={width:await read.locator('..').evaluate(e=>e.getBoundingClientRect().width),buttons:[]};
  for(const name of ['Read','Live Preview','Edit'])rec.groups.Document.buttons.push(await btn(name).evaluate(paint));
  await trial('Separate resting mode',{mode:read,otherMode:btn('Edit'),save:btn('Save'),tab:page.locator('.document-tab [aria-pressed=true]').first()});
  await btn('Home').first().click();assert.equal(await btn('Activity').first().getAttribute('aria-pressed'),'true');rec.historyRestored=true;
  await fs.writeFile(path.join(out,stage,theme,'consumers.json'),JSON.stringify(rec,null,2));
}
