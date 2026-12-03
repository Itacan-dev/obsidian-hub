import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';

export async function evidence({app,page,out,theme},scenario){
  const dir=path.join(out,'standalone-'+theme);
  await fs.mkdir(dir,{recursive:true});
  const record={runtime:await identity(page,app),events:[],captures:{}};
  const save=()=>fs.writeFile(path.join(dir,scenario+'.json'),JSON.stringify(record,null,2)+'\n');
  const menu=page.locator('.action-menu:popover-open');
  async function shot(name,node=menu){
    const box=await node.boundingBox();
    assert.ok(box);
    record.captures[name]={box,...await page.evaluate(()=>({viewport:[innerWidth,innerHeight],scale:devicePixelRatio,...document.documentElement.dataset}))};
    await page.screenshot({path:path.join(dir,name+'.png'),clip:box});
  }
  async function ax(){
    const c=await page.context().newCDPSession(page);
    try {
      const {nodes}=await c.send('Accessibility.getFullAXTree');
      return nodes.filter(n=>!n.ignored && (/^menu/.test(n.role?.value)||n.properties?.some(p=>['expanded','focused'].includes(p.name)&&p.value.value===true))).map(n=>({
        role:n.role.value,name:n.name?.value,props:Object.fromEntries((n.properties||[]).filter(p=>['focused','disabled','hasPopup','checked','expanded'].includes(p.name)).map(p=>[p.name,p.value.value]))}));
    } finally {await c.detach();}
  }
  async function event(label){
    record.events.push({label,open:await menu.count(),mounted:await page.locator('.action-menu').count(),focus:await page.evaluate(()=>{
      const e=document.activeElement;return [e.tagName,e.getAttribute('aria-label')||e.textContent.trim().slice(0,60)];})});
    await save();
  }
  return {dir,record,save,menu,shot,ax,event};
}

export function paint(e){
  const s=getComputedStyle(e),b=e.getBoundingClientRect();
  let bg=e;
  while(bg.parentElement && getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)') bg=bg.parentElement;
  return {box:[b.x,b.y,b.width,b.height],client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight,e.scrollTop],
    ink:s.color,surface:getComputedStyle(bg).backgroundColor,border:s.borderTop,radius:s.borderRadius,shadow:s.boxShadow,
    padding:s.padding,gap:s.gap,font:s.font,outline:s.outline,offset:s.outlineOffset,stroke:s.stroke,
    focus:e.matches(':focus-visible'),hover:e.matches(':hover'),held:e.matches(':active')};
}

export function ratio(a,b){
  const lum=v=>v.match(/[\d.]+/g).slice(0,3).map(Number).map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
    .reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
  const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
