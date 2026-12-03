import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {buildLab} from '../../../test/design-lab/build.mjs';
const out=path.dirname(fileURLToPath(import.meta.url));
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-menu-lab-'));
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
let app;
try{
  await buildLab(dir);app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+path.join(dir,'profile'),path.join(dir,'host.cjs')]});
  const page=await app.firstWindow();await page.context().setOffline(true);page.setDefaultTimeout(6000);
  const menu=page.getByRole('menu'),btn=name=>page.getByRole('button',{name,exact:true});
  await page.getByRole('link',{name:'Components'}).click();const report=[];
  for(const scheme of ['Light','Dark']){
    await page.setViewportSize({width:1240,height:940});
    await page.getByLabel('Theme',{exact:true}).selectOption('Classic '+scheme);
    const choose=btn('Choose destination');
    await choose.evaluate(e=>e.scrollIntoView({block:'center'}));await choose.press('Enter');
    const specimen=choose.locator('xpath=ancestor::section[1]'),a=await specimen.boundingBox(),b=await menu.boundingBox();
    const x=Math.floor(Math.min(a.x,b.x)),y=Math.floor(Math.min(a.y,b.y));
    await page.screenshot({path:path.join(out,'lab-'+scheme.toLowerCase()+'.png'),clip:{x,y,width:Math.ceil(Math.max(a.x+a.width,b.x+b.width)-x),height:Math.ceil(Math.max(a.y+a.height,b.y+b.height)-y)}});
    assert.ok(await menu.getByRole('menuitem',{name:'Archived'}).isDisabled());
    await page.keyboard.press('End');await page.keyboard.press('ArrowRight');await menu.getByText('Northern transect reference observations').waitFor();
    await page.keyboard.press('ArrowLeft');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Project folders');
    await page.keyboard.press('Tab');assert.ok(await btn('Field notebook').evaluate(e=>e===document.activeElement));
    await page.setViewportSize({width:380,height:420});await btn('Field notebook').press('Shift+F10');await menu.waitFor();
    await page.keyboard.press('End');assert.ok(await menu.evaluate(e=>e.scrollTop>0 && e.contains(document.activeElement)));
    await page.keyboard.press('Home');await page.setViewportSize({width:400,height:440});await menu.waitFor();await page.keyboard.press('Escape');
    await btn('Sort notebooks').press('Enter');await menu.getByRole('menuitemradio',{name:'Modified'}).press('Space');
    await btn('Sort notebooks').press('Enter');assert.equal(await menu.getByRole('menuitemradio',{name:'Modified'}).getAttribute('aria-checked'),'true');
    await page.keyboard.press('Escape');report.push({scheme,entry:await choose.getAttribute('aria-expanded'),title:await btn('Sort notebooks').getAttribute('title')});
  }
  await fs.writeFile(path.join(out,'verification','lab-specimen.json'),JSON.stringify(report,null,2));
}finally{await app?.close();await fs.rm(dir,{recursive:true,force:true});}
