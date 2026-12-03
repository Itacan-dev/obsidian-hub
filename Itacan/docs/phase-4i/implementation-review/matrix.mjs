import assert from 'node:assert/strict';
import {evidence,paint,ratio} from './evidence.mjs';
export async function run(ctx){
  const {page,btn,size,openLibrary,populated}=ctx;
  const {menu,record,save,shot,ax}=await evidence(ctx,'matrix');
  await size(1440,900);await openLibrary('Choose a folder',populated);await btn('Canopy survey').click();
  const sort=btn('Sort by').first(),html=page.locator('html');
  record.matrix=[];
  for(const width of [1440,380]){
    await size(width,width===380?650:900);await sort.press('Enter');
    const checked=menu.getByRole('menuitemradio',{checked:true}),mark=checked.locator('svg');
    assert.equal(await menu.getByRole('menuitemradio').count(),6);
    assert.equal(await menu.locator('svg:visible').count(),1);
    for(const density of ['Comfortable','Compact'])for(const textSize of ['Standard','Large','Extra large'])
      for(const accent of ['Theme default','Blue','Plum','Amber','Forest']){
        await html.evaluate((e,p)=>Object.assign(e.dataset,p),{density,textSize,accent});
        await page.mouse.move(0,0);await page.keyboard.press('End');await page.keyboard.press('Home');
        const rest=await checked.evaluate(paint),graphic=await mark.evaluate(paint);
        assert.ok(rest.focus);
        const first=width===1440 && density==='Comfortable' && textSize==='Standard' && accent==='Theme default';
        if(first){await shot('files-sort-focused');record.ax=await ax();record.metrics=rest;}
        await checked.hover();const hover=await checked.evaluate(paint),hoverIcon=await mark.evaluate(paint);
        assert.ok(hover.hover && hover.focus);
        if(first)await shot('files-sort-hover-focused');
        await page.mouse.down();let held;
        try{
          held=await checked.evaluate(paint);assert.ok(held.held);
          if(first)await shot('files-sort-held');
          await page.mouse.move(1,1);
        } finally {await page.mouse.up();}
        const b=await menu.boundingBox();
        const sample={width,density,textSize,accent,height:rest.box[3],text:ratio(rest.ink,rest.surface),
          hover:ratio(hover.ink,hover.surface),held:ratio(held.ink,held.surface),focus:ratio(rest.outline,rest.surface),
          focusOnHover:ratio(hover.outline,hover.surface),check:ratio(graphic.stroke,rest.surface),
          hoveredCheck:ratio(hoverIcon.stroke,hover.surface),markSize:graphic.box.slice(2),bounds:b};
        assert.ok(Math.min(sample.text,sample.hover,sample.held)>=4.5);
        assert.ok(Math.min(sample.focus,sample.focusOnHover,sample.check,sample.hoveredCheck)>=3);
        assert.deepEqual(sample.markSize,[16,16]);assert.equal(rest.scroll[0],rest.client[0]);
        assert.ok(b.x>=3.9 && b.y>=3.9 && b.x+b.width<=width-3.9 && b.y+b.height<=(width===380?650:900)-3.9);
        record.matrix.push(sample);
      }
    await page.keyboard.press('Escape');await save();
  }
  assert.equal(record.matrix.length,60);
  await page.emulateMedia({forcedColors:'active'});await sort.press('Enter');
  const checked=menu.getByRole('menuitemradio',{checked:true});
  record.forced={surface:await menu.evaluate(paint),row:await checked.evaluate(paint),mark:await checked.locator('svg').evaluate(paint)};
  assert.match(record.forced.row.outline,/solid 2px/);assert.notEqual(record.forced.mark.stroke,record.forced.row.surface);
  await save();
}
