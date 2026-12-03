import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {identity,contrast,paint,clean,keyboardFocus} from './measure.mjs';
export async function run({app,page,theme,btn,db,dlg,size,settle,openLibrary,populated,out}){
  const dest=path.join(out,'after',theme);await fs.mkdir(dest,{recursive:true});
  const report={runtime:await identity(page,app),combinations:[],objects:[],boundaries:[]};
  const baseline=JSON.parse(await fs.readFile(path.join(out,'..','raw','standalone-'+theme,'observations.json'),'utf8'));
  const save=()=>fs.writeFile(path.join(dest,'matrix.json'),JSON.stringify(report));
  await size(1440,900);await openLibrary('Choose a folder',populated);
  const group=page.getByRole('group',{name:'Project status'}),options=group.locator('button'),first=options.nth(0),mid=options.nth(1),last=options.nth(2),root=page.locator('html');
  const accents=['Theme default','Blue','Plum','Amber','Forest'];
  const bounds=node=>node.evaluate(e=>{const b=e.getBoundingClientRect(),g=e.parentElement.getBoundingClientRect();return b.left>=g.left-1&&b.right<=g.right+1;});
  for(const width of [1440,380]){
    await size(width,width===380?650:900);
    for(const density of ['Comfortable','Compact'])for(const textSize of ['Standard','Large','Extra large'])for(const accent of accents){
      await root.evaluate((e,p)=>Object.assign(e.dataset,p),{density,textSize,accent});await settle();
      await clean(page);await keyboardFocus(first);const on=await first.evaluate(paint),off=await mid.evaluate(paint);
      await first.hover();const hover=await first.evaluate(paint);await page.mouse.down();let held;
      try{held=await first.evaluate(paint);await page.mouse.move(1,1);}finally{await page.mouse.up();}
      await keyboardFocus(mid);const inactiveFocus=await mid.evaluate(paint);await mid.hover();const offHover=await mid.evaluate(paint);
      await mid.press('Tab');assert.ok(await bounds(last));await last.press('Shift+Tab');assert.ok(await bounds(mid));await mid.press('Shift+Tab');assert.ok(await bounds(first));
      assert.equal(await first.getAttribute('aria-pressed'),'true');
      const ratios={text:contrast(on.ink,on.bg),hover:contrast(hover.ink,hover.bg),held:contrast(held.ink,held.bg),inactive:contrast(off.ink,off.bg),
        focus:contrast(on.outline,on.bg),focusOverHover:contrast(on.outline,hover.bg),inactiveFocus:contrast(inactiveFocus.outline,off.bg),
        seam:contrast(off.start,off.bg),seamOverHover:contrast(offHover.start,offHover.bg)};
      for(const [k,v] of Object.entries(ratios))assert.ok(v>=(['text','hover','held','inactive'].includes(k)?4.5:3),[theme,accent,k,v].join(' '));
      const prior=baseline.matrix.find(r=>r.width===width&&r.density===density&&r.textSize===textSize&&r.accent===accent);
      assert.deepEqual(on.box,prior.on.box);assert.deepEqual(off.box,prior.off.box);
      assert.ok(on.focus&&hover.hover&&held.held&&inactiveFocus.focus);assert.ok(on.fits&&off.fits);
      report.combinations.push({width,density,textSize,accent,on,off,ratios,activeHoveredFocus:hover.focus});
    }
    await save();
  }
  await size(1440,900);await root.evaluate(e=>Object.assign(e.dataset,{density:'Comfortable',textSize:'Standard'}));
  for(const accent of accents){
    await root.evaluate((e,v)=>e.dataset.accent=v,accent);
    for(const index of [0,1,2]){
      const chosen=options.nth(index);await chosen.click();await clean(page);const row=await Promise.all([first,mid,last].map(n=>n.evaluate(paint)));
      const indicator=await chosen.evaluate(e=>getComputedStyle(e).borderTopColor);
      for(let j=1;j<3;j++){assert.deepEqual([row[j-1].border[1],row[j].border[0]],['0px','1px']);if(index===j||index===j-1)assert.equal(row[j].start,indicator);}
      report.boundaries.push({accent,index,row});
    }
  }
  await keyboardFocus(last);await page.keyboard.down('Space');report.nativeSpaceHeld=await last.evaluate(paint);await page.keyboard.up('Space');assert.equal(await last.getAttribute('aria-pressed'),'true');
  await btn('Edit plan').first().click();await db('Add to plan').click();const pick=dlg().locator('.picker-list button').first();await pick.click();await clean(page);
  for(const accent of accents){
    await root.evaluate((e,v)=>e.dataset.accent=v,accent);const object=await pick.evaluate(paint),children=await pick.locator('small').evaluateAll(nodes=>nodes.map(e=>getComputedStyle(e).color));
    const text=contrast(object.ink,object.bg),stripe=contrast(object.shadow,object.bg),support=children.map(c=>contrast(c,object.bg));
    assert.ok(text>=4.5&&stripe>=3&&support.every(v=>v>=4.5));report.objects.push({accent,text,stripe,support});
  }
  await save();
}
