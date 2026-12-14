// From Itacan. Review only the retained evidence. Never start a reader or switch a system theme here.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import electron from 'electron';
import {_electron} from 'playwright-core';

const base=import.meta.dirname;
const read=async name=>JSON.parse(await fs.readFile(path.join(base,name+'.json'),'utf8'));
const records=await Promise.all(['tasks/tasks','tasks/pending','tasks/hosts','fields/fields','fields/earlier',
  'passive/passive','markdown/markdown','interaction/interaction','matrix/matrix','windows/contrast','windows/narrator','windows/display']
  .map(async name=>{
    const report=await read(name);
    assert.ok(report.checks.length,name);
    for(const file of report.captures){
      const image=await fs.readFile(path.join(base,path.dirname(name),file));
      assert.equal(image.readUInt32BE(0),0x89504e47);
    }
    return report;
  }));
const {matrix,contrast,narrator,display}=Object.fromEntries(records.map(r=>[r.phase,r]));
assert.equal(matrix.appearances.length,60);
assert.equal(matrix.pairs.length,10);
assert.ok(matrix.appearances.every(a=>a.boundary>=3 && a.mark>=4.5));
assert.ok(contrast.native.highContrast && contrast.native.media);
assert.equal(contrast.disabled.background,contrast.palette.Highlight);
assert.equal(contrast.pending.tick,contrast.palette.HighlightText);
assert.equal(narrator.narrator.beforeSpace.state,'Off');
assert.equal(narrator.narrator.afterSpace.state,'On');
assert.deepEqual(display.zoom.map(z=>z.factor),[1,1.25,1.5,2]);
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-checkbox-review-'));
const start=path.join(temp,'review.cjs');
const file=path.join(base,'Review.html');
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
let app;
try{
  await fs.writeFile(start,`const {app,BrowserWindow}=require('electron');
    app.whenReady().then(()=>{
      global.win=new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,sandbox:true}});
      global.win.loadFile(${JSON.stringify(file)});
    });`);
  app=await _electron.launch({executablePath:electron,args:['--user-data-dir='+path.join(temp,'profile'),start],env});
  const page=await app.firstWindow();await page.context().setOffline(true);page.setDefaultTimeout(5000);
  const links=new Set(),views=await page.locator('#topic option').count();
  assert.ok(views>=11);
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:940});
    for(const theme of ['Light','Dark']){
      await page.selectOption('#topic','0');await page.selectOption('#theme',theme);
      for(let i=0;i<views;i++){
        await page.selectOption('#topic',String(i));
        const count=await page.locator('figure img').evaluateAll(async images=>{
          await Promise.all(images.map(n=>n.decode()));
          return images.length;
        });
        assert.ok(count>=2);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        for(const target of await page.locator('a').evaluateAll(all=>all.map(a=>a.getAttribute('href'))))links.add(target);
      }
    }
  }
  await page.locator('#next').evaluate(n=>n.click());assert.equal(await page.inputValue('#topic'),'0');
  await page.locator('#back').evaluate(n=>n.click());assert.equal(await page.inputValue('#topic'),String(views-1));
  for(const link of links){
    assert.ok(!link.includes('://'));await fs.access(path.resolve(base,decodeURIComponent(link)));
  }
  if(process.argv[2]){
    await page.setViewportSize({width:1280,height:940});await page.selectOption('#topic','0');
    await page.selectOption('#theme','Light');await page.locator('img').evaluateAll(all=>Promise.all(all.map(n=>n.decode())));
    await page.screenshot({path:process.argv[2]});
  }
  console.log('Verified',records.length,'reports,',views,'views at two widths and both theme choices,',links.size,'local links.');
}finally{
  await app?.close();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
