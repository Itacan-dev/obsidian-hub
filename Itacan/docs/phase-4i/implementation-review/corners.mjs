import assert from 'node:assert/strict';
import {evidence} from './evidence.mjs';
export async function run(ctx){
  const {page,btn,size,openLibrary,populated}=ctx;
  const {menu,record,save}=await evidence(ctx,'pointer');
  await size(1440,900);await openLibrary('Choose a folder',populated);await btn('Canopy survey').click();
  const file=page.locator('.files .file-row').filter({hasText:'Observations.md'});
  const original=await file.getAttribute('style');
  const log=await file.evaluateHandle(e=>{
    const log=[];
    e.addEventListener('contextmenu',ev=>log.push({trusted:ev.isTrusted,x:ev.clientX,y:ev.clientY,button:ev.button,type:ev.pointerType}));
    return log;
  });
  const [width,height]=await page.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.clientHeight]);
  try{
    for(const [x,y] of [[0,0],[width-1,0],[0,height-1],[width-1,height-1]]){
      // Place the real target under the device coordinate without changing the registered event.
      await file.evaluate((e,[x,y])=>Object.assign(e.style,{position:'fixed',left:Math.max(0,x-80)+'px',top:Math.max(0,y-30)+'px',width:'100px',height:'40px',zIndex:'10000',borderRadius:'0'}),[x,y]);
      assert.ok(await file.evaluate((e,[x,y])=>e.contains(document.elementFromPoint(x,y)),[x,y]),'Actual pointer target at '+x+','+y);
      await page.mouse.click(x,y,{button:'right'});await menu.waitFor();
      const bounds=await menu.boundingBox(),event=await log.evaluate(events=>events.at(-1));
      assert.deepEqual(event,{trusted:true,x,y,button:2,type:'mouse'});
      assert.ok(bounds.x>=3.9 && bounds.x+bounds.width<=1436.1 && bounds.y>=3.9 && bounds.y+bounds.height<=896.1);
      if(!x)assert.equal(bounds.x,4);if(!y)assert.equal(bounds.y,4);
      record.events.push({event,bounds});await page.keyboard.press('Escape');
    }
  }finally{await file.evaluate((e,s)=>{if(s===null)e.removeAttribute('style');else e.setAttribute('style',s);},original);}
  assert.equal(await file.getAttribute('style'),original);record.restored=true;await save();
}
