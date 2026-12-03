import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

export async function identity(page,app){
  const runtime=await app.evaluate(({app,BrowserWindow})=>({source:app.getAppPath(),exe:process.execPath,profile:app.getPath('userData'),pid:process.pid,electron:process.versions.electron,zoom:BrowserWindow.getAllWindows()[0].webContents.getZoomFactor()}));
  assert.equal(await fs.realpath(runtime.source),await fs.realpath('build/app'));
  assert.equal(page.url(),'itacan://app/index.html');assert.equal(runtime.zoom,1);
  const cdp=await page.context().newCDPSession(page);await cdp.send('Page.enable');
  const {frameTree}=await cdp.send('Page.getResourceTree');const served={};
  for(const name of ['app.js','app.css','index.html']){
    const asset=await cdp.send('Page.getResourceContent',{frameId:frameTree.frame.id,url:'itacan://app/'+name});
    const bytes=Buffer.from(asset.content,asset.base64Encoded?'base64':'utf8');
    assert.ok(bytes.equals(await fs.readFile(path.join(runtime.source,'public',name))));
    served[name]=createHash('sha256').update(bytes).digest('hex');
  }
  await cdp.detach();return {...runtime,served};
}

export function paint(e){
  const s=getComputedStyle(e),r=e.getBoundingClientRect(),g=e.parentElement;
  const text=document.createRange();text.selectNodeContents(e);
  let under=e;while(under.parentElement && getComputedStyle(under).backgroundColor==='rgba(0, 0, 0, 0)')under=under.parentElement;
  const svg=e.querySelector('svg'),icon=svg?.getBoundingClientRect();
  return {name:e.getAttribute('aria-label')||e.textContent.trim(),pressed:e.getAttribute('aria-pressed'),selected:e.getAttribute('aria-selected'),
    disabled:e.disabled,focus:e.matches(':focus-visible'),hover:e.matches(':hover'),held:e.matches(':active'),
    ink:s.color,bg:s.backgroundColor,backing:getComputedStyle(under).backgroundColor,frame:s.borderColor,start:s.borderInlineStartColor,
    shadow:s.boxShadow,outline:s.outline,offset:s.outlineOffset,opacity:s.opacity,box:[r.width,r.height],padding:s.padding,
    border:[s.borderInlineStartWidth,s.borderInlineEndWidth],radius:s.borderRadius,font:s.font,
    label:[text.getBoundingClientRect().width,text.getBoundingClientRect().height],icon:icon?[icon.width,icon.height,getComputedStyle(svg).strokeWidth]:null,
    group:[g.clientWidth,g.scrollWidth,g.scrollLeft],fits:e.scrollWidth<=e.clientWidth+1};
}
export function contrast(a,b){
  const lum=v=>v.match(/[\d.]+/g).slice(0,3).map(Number).map(c=>c/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[0.2126,0.7152,0.0722][i],0);
  const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
export const keyboardFocus=async node=>{await node.focus();await node.press('Tab');await node.page().keyboard.press('Shift+Tab');};
export const clean=async page=>{await page.mouse.move(0,0);await page.evaluate(()=>document.activeElement?.blur());};
