import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {build} from 'esbuild';
import {buildLab} from '../../../test/design-lab/build.mjs';
import {paint,keyboardFocus,clean} from './measure.mjs';
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'selection-specimen-')), env={...process.env};
delete env.ELECTRON_RUN_AS_NODE;
let app;
try{
  await buildLab(dir);
  await build({entryPoints:['renderer/ui/choice.js'],globalName:'fixtureChoice',format:'iife',bundle:true,outfile:path.join(dir,'contract.js')});
  app=await _electron.launch({executablePath:electron,env,args:['--force-device-scale-factor=1','--user-data-dir='+path.join(dir,'profile'),path.join(dir,'host.cjs')]});
  const page=await app.firstWindow();await page.context().setOffline(true);await page.setViewportSize({width:1240,height:940});
  await page.getByRole('link',{name:'Components'}).click();const host=page.locator('#selection-specimen'),group=host.getByRole('group'),buttons=group.getByRole('button'),record={};
  for(const scheme of ['Light','Dark']){
    await page.getByLabel('Theme',{exact:true}).selectOption('Classic '+scheme);
    const [a,b,c]=[0,1,2].map(i=>buttons.nth(i));const sample={};
    const snap=async(name,node)=>{sample[name]=await node.evaluate(paint);};
    await a.click();await clean(page);await snap('active',a);await snap('inactive',b);
    await b.hover();await snap('inactiveHover',b);await a.hover();await snap('activeHover',a);
    await page.mouse.down();try{await snap('activeHold',a);await page.mouse.move(0,0);}finally{await page.mouse.up();}
    await keyboardFocus(a);await snap('activeFocus',a);await a.press('Tab');await snap('inactiveFocus',b);await b.press('Space');await clean(page);
    const id=await a.elementHandle(),old=await a.textContent();await host.getByRole('button',{name:'Add sample project'}).click();
    assert.ok(await id.evaluate(e=>e.isConnected)&&await a.textContent()!==old);
    await host.getByLabel('Constrain group width').check();await keyboardFocus(b);await b.press('Tab');await snap('lastFocus',c);
    assert.ok(sample.lastFocus.focus&&sample.lastFocus.group[2]>0);await c.press('Enter');assert.equal(await c.getAttribute('aria-pressed'),'true');
    await host.getByLabel('Constrain group width').uncheck();await b.click();await keyboardFocus(b);
    const disabled=page.getByRole('button',{name:'Restore draft',exact:true});assert.ok(await disabled.isDisabled());
    await host.locator('summary').click();await host.locator('img').evaluate(async e=>{await e.decode();if(!e.naturalWidth)throw Error('Missing production details');});await host.locator('summary').click();
    await keyboardFocus(b);
    const selection=host.locator('..'),commands=page.locator('#button-specimen');
    await selection.scrollIntoViewIfNeeded();
    const [left,right]=await Promise.all([commands.boundingBox(),selection.boundingBox()]);
    const clip={x:Math.floor(left.x),y:Math.floor(Math.min(left.y,right.y)),width:Math.ceil(right.x+right.width-left.x),height:Math.ceil(Math.max(left.height,right.height))};
    await page.screenshot({clip,path:path.join(import.meta.dirname,'after',scheme.toLowerCase(),scheme==='Light'?'17-components.png':'18-components.png')});
    record[scheme]=sample;
  }
  await page.addScriptTag({url:new URL('contract.js',page.url()).href});
  record.setChanges=await page.evaluate(()=>{
    const calls=[],g=fixtureChoice.choiceGroup('Contract fixture',id=>calls.push(id));document.body.append(g.element);
    const opt=(id,label=id,disabled=false)=>({id,label,disabled});
    g.update([opt('a'),opt('b')],'a');const b=g.element.lastChild;b.focus();b.click();
    if(g.element.firstChild.getAttribute('aria-pressed')!=='true')throw Error('Premature selection');
    g.update([opt('b','B (10)'),opt('a'),opt('c','C',true)],'b');
    if(g.element.firstChild!==b||document.activeElement!==b||!g.element.lastChild.disabled)throw Error('Lost identity, focus or disabled flag');
    g.update([opt('d'),opt('b','B (11)')],'d');
    const result={calls,labels:[...g.element.children].map(c=>c.textContent),pressed:[...g.element.children].map(c=>c.getAttribute('aria-pressed')),focus:document.activeElement===b};g.element.remove();return result;
  });
  assert.deepEqual(record.setChanges,{calls:['b'],labels:['d','B (11)'],pressed:['true','false'],focus:true});
  await fs.writeFile(path.join(import.meta.dirname,'verification','components.json'),JSON.stringify(record,null,2));
}finally{await app?.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:8,retryDelay:200});}
