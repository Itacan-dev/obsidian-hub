import assert from 'node:assert/strict';
import path from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';

export async function inspectButtons(page,output){
  const button=name=>page.getByRole('button',{name,exact:true});
  await page.setViewportSize({width:1240,height:940});
  await page.getByRole('link',{name:'Components'}).click();
  for(const [label,value] of [['Density','Comfortable'],['Text size','Standard'],['Accent colour','Theme default']]){
    await page.getByLabel(label,{exact:true}).selectOption(value);
  }
  for(const scheme of ['Light','Dark']){
    await page.getByLabel('Theme',{exact:true}).selectOption('Classic '+scheme);
    const specimen=page.locator('#button-specimen');
    if(output){
      const directory=path.join(output,scheme.toLowerCase());await mkdir(directory,{recursive:true});
      const pin=button('Pin note');
      if(await pin.getAttribute('aria-pressed')!=='true')await pin.press('Space');
      await button('Save note').click();await page.mouse.move(0,0);await specimen.screenshot({path:path.join(directory,'lab.png')});
      const states=[];
      for(const [i,name] of ['New folder','Save note','Dismiss','Discard draft','Confirm discard'].entries()){
        const control=specimen.getByRole('button',{name,exact:true});
        await specimen.locator('h2').click();
        async function capture(state){
          const sample=await control.evaluate(e=>{
            const s=getComputedStyle(e);
            let backing=e;while(backing.parentElement&&getComputedStyle(backing).backgroundColor==='rgba(0, 0, 0, 0)')backing=backing.parentElement;
            return {background:getComputedStyle(backing).backgroundColor,color:s.color,outline:s.outlineColor,focus:e.matches(':focus-visible'),held:e.matches(':active'),
              width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height};
          });
          function luminance(rgb){
            return rgb.match(/\d+/g).slice(0,3).reduce((sum,c,j)=>{const v=c/255;
              return sum+[.2126,.7152,.0722][j]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);},0);
          }
          function contrast(rgb){const a=luminance(rgb),b=luminance(sample.background);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);}
          sample.textContrast=contrast(sample.color);assert.ok(sample.textContrast>=4.5,name+' '+state);
          if(state==='focus'){assert.ok(sample.focus);sample.ringContrast=contrast(sample.outline);assert.ok(sample.ringContrast>=3);}
          if(state==='held')assert.ok(sample.held);
          states.push({name,state,...sample});
          await control.screenshot({path:path.join(directory,i+'-'+state+'.png')});
        }
        await page.mouse.move(0,0);await capture('rest');await control.hover();await capture('hover');await page.mouse.down();
        try {await capture('held');} finally {await page.mouse.move(0,0);await page.mouse.up();}
        await control.focus();await control.press('Shift+Tab');await page.keyboard.press('Tab');await capture('focus');
      }
      await writeFile(path.join(directory,'lab-states.json'),JSON.stringify(states,null,2)+'\n');
    }
    await button('Inspect responsive footer').click();
    const modal=page.getByRole('dialog'),slider=modal.getByRole('slider');
    for(const [available,mode] of [[510,'equal'],[275,'intrinsic'],[180,'wrap'],[510,'equal']]){
      await slider.fill(String(available));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const peers=await modal.locator('footer button').evaluateAll(bs=>bs.map(b=>[b.offsetTop,b.getBoundingClientRect().width]));
      assert.equal(new Set(peers.map(b=>b[0])).size>1,mode==='wrap',JSON.stringify(peers));
      assert.equal(new Set(peers.map(b=>b[1])).size===1,mode!=='intrinsic',JSON.stringify(peers));
    }
    await button('Cancel').click();
  }
}
