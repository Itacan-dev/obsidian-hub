import assert from 'node:assert/strict';
import path from 'node:path';

const target='.segmented-controls:has(> [data-status]) > button';
export const modeCSS=[
    target+':not(:last-child){border-inline-end-width:0;padding-inline-end:calc(var(--s3) + var(--control-frame-width))}',
    target+'[aria-pressed=true]{background:var(--accent-fill);color:var(--on-accent);border-color:var(--accent-indicator)}',
    target+'[aria-pressed=true]:is(:hover,:active):enabled{background:var(--accent-hover);color:var(--on-accent)}',
    target+'[aria-pressed=true]:focus-visible{outline-color:var(--on-accent)}'
  ].join('\n');

export async function trial({page,report,active,future,group,dest,size,settle}){
  const root=page.locator('html'), prefs=await root.evaluate(e=>({...e.dataset}));
  const read=node=>node.evaluate(e=>{
    const s=getComputedStyle(e),g=e.parentElement,r=e.getBoundingClientRect();
    const parent=getComputedStyle(g.closest('.panel')||document.body);
    return {text:e.textContent,pressed:e.getAttribute('aria-pressed'),focus:e.matches(':focus-visible'),hover:e.matches(':hover'),held:e.matches(':active'),
      ink:s.color,bg:s.backgroundColor,frame:s.borderColor,panel:parent.backgroundColor,outline:s.outline,offset:s.outlineOffset,
      box:[r.width,r.height],padding:s.padding,border:s.borderWidth,radius:s.borderRadius,font:s.font,group:[g.clientWidth,g.scrollWidth,g.scrollLeft],
      textFits:e.scrollWidth<=e.clientWidth,visible:e.getBoundingClientRect().right<=g.getBoundingClientRect().right+1};
  });
  const clean=async()=>{await page.mouse.move(0,0);await page.evaluate(()=>document.activeElement?.blur());};
  const keyboard=async n=>{await n.focus();await n.press('Tab');await page.keyboard.press('Shift+Tab');};
  async function states(stage){
    for(const [choice,node] of [['selected',active],['inactive',future]]){
      const sample=async state=>report.states.push({stage,choice,state,...await read(node)});
      await clean();await sample('rest');await node.hover();await sample('hover');
      await page.mouse.down();try{await sample('held');await page.mouse.move(1,1);}finally{await page.mouse.up();}
      await keyboard(node);await sample('keyboard');assert.ok(await node.evaluate(e=>e.matches(':focus-visible')));
    }
    await clean();
  }
  await states('production');
  const normal=await read(active);
  const style=await page.addStyleTag({content:modeCSS});
  try{
    await states('exploratory');await keyboard(active);await group.screenshot({path:path.join(dest,'candidate-focused.png')});await clean();
    for(const width of [1440,380]){
      await size(width,width===380?650:900);
      for(const density of ['Comfortable','Compact'])for(const textSize of ['Standard','Large','Extra large'])
        for(const accent of ['Theme default','Blue','Plum','Amber','Forest']){
          await root.evaluate((e,p)=>Object.assign(e.dataset,p),{density,textSize,accent});await settle();
          await keyboard(active);const on=await read(active);
          await future.focus();const off=await read(future);
          await active.hover();const hover=await read(active);await page.mouse.move(0,0);
          const roles=await root.evaluate(e=>Object.fromEntries(['panel','accent-fill','on-accent','accent-hover','accent-indicator','focus-ring','tint','accent-text'].map(k=>[k,getComputedStyle(e).getPropertyValue('--'+k).trim()])));
          report.matrix.push({width,density,textSize,accent,on,off,hover,roles});
        }
    }
  }finally{await style.evaluate(e=>e.remove());await root.evaluate((e,p)=>Object.assign(e.dataset,p),prefs);await size(1440,900);await clean();await settle();}
  assert.deepEqual(await read(active),normal);report.restored=true;
}
