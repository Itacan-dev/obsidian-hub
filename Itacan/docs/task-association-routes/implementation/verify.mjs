// From Itacan. Check current build, source and screenshot identities, coverage,
// and navigation in the portable offline reader. No application or user profile.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';

const here=import.meta.dirname;
const read=p=>fs.readFile(path.join(here,p));
const json=async name=>JSON.parse(await read('evidence/'+name+'.json'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const {pngs,inputs,views,review}=await json('manifest');
assert.equal(digest(await read('Review.html')),review);
for(const [file,sha] of Object.entries(inputs))assert.equal(digest(await read(file)),sha,file);
for(const {file,sha256} of Object.values(pngs)){
  assert.ok(!file.includes('trial'));assert.equal(digest(await read(file)),sha256,file);
}
const suite=await json('regressions'),perf=await json('performance');
assert.equal(suite.suites.length,28);
assert.ok(suite.suites.every(s=>s.code===0));
assert.equal(suite.suites[0].pass,suite.suites[0].tests);
assert.ok(suite.suites[0].pass>=163);
for(const file of ['app.js','app.css','index.html']){
  const sha=digest(await fs.readFile('build/app/public/'+file));
  assert.equal(sha,suite[file],file);
  if(file!=='index.html')assert.equal(sha,perf[file],file);
}
for(const theme of ['light','dark']){
  const result=await json(theme),after=await json(theme+'-cases'),before=await json('before-'+theme+'-cases');
  const prior=JSON.parse(await read('../evidence/'+theme+'.json'));
  for(const name of ['app.js','app.css']){
    assert.equal(before[name],prior[name]);
    assert.equal(after[name],suite[name]);assert.equal(result[name],suite[name]);
  }
  assert.equal(result.rails.length,12);
  assert.ok(result.rails.every(r=>[170,300].includes(r.width) && r.listWidth>0));
  assert.ok(result.pointerMs>=340 && result.keyboardMs<result.pointerMs);
  assert.equal(new Set(result.rails.map(r=>[r.textSize,r.density,r.width].join('/'))).size,12);
  assert.ok(result.rails.every(r=>!r.overflow && !r.clipped.length));
  assert.ok(Math.abs(result.anchorDelta)<=1);
  assert.match(result.ax.description,/East \/ Plans \/ Drawings \/ Structure/);
  assert.equal(before.different,2);assert.equal(after.different,8);
  assert.deepEqual(after.fit,{extra:0,clipped:0});
  assert.equal(after.rails.length,12);
  assert.ok(after.rails.every(r=>!r.overflow && !r.clipped));
  assert.ok(result.checks.some(c=>c.includes('pending step')));
}
for(const count of [100,1000,10000])for(const kind of ['mixed','common'])for(const mode of ['before','after']){
  const rows=perf.samples.filter(s=>s.kind===kind && s.mode===mode && s.count===count);
  assert.equal(rows.length,3);
  assert.ok(rows.every(s=>s.peerRetained && s.peer.replaced===1 && !s.disclose.replaced));
  assert.ok(rows.every(s=>s.rename.replaced===(mode==='after'?count/10:count)));
}
assert.equal(perf.disposal.length,6);
assert.ok(perf.disposal.every(d=>d.globalListeners.every(n=>n===0)));
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-routes-report-'));
let app;
try{
  const start=path.join(temp,'reader.cjs');
  await fs.writeFile(start,'const {BrowserWindow,app}=require("electron");app.whenReady().then(()=>{global.win=new BrowserWindow({show:false,width:1440,height:940,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,sandbox:true}});global.win.loadFile('+JSON.stringify(path.join(here,'Review.html'))+')})');
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,args:['--user-data-dir='+path.join(temp,'profile'),start],env});
  const page=await app.firstWindow();page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.context().setOffline(true);await page.locator('#plates img').first().waitFor();
  const data=JSON.parse(await page.locator('#data').textContent());
  assert.deepEqual(Object.keys(data).sort(),Object.keys(pngs).sort());
  for(const [id,url] of Object.entries(data))assert.equal(digest(Buffer.from(url.split(',')[1],'base64')),pngs[id].sha256);
  const links=new Set(await page.locator('a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))));
  for(const target of links){
    if(target.startsWith('#'))assert.equal(await page.locator(target).count(),1,target);
    else await fs.access(path.join(here,target.split('#')[0]));
  }
  for(const width of [1440,1024,720,390]){
    await page.setViewportSize({width,height:940});
    await page.evaluate(()=>Promise.all([...document.images].filter(n=>n.src).map(n=>n.decode())));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
    if(process.argv.includes('--preview') && [1440,390].includes(width))
      await page.screenshot({path:path.join(os.tmpdir(),'itacan-implementation-'+width+'.png')});
  }
  await page.setViewportSize({width:1440,height:940});
  for(const theme of ['light','dark']){
    await page.locator('#'+theme).click();
    for(const [i,row] of views.entries()){
      await page.selectOption('#view',{index:i});
      assert.ok(await page.evaluate(async keys=>{
        const imgs=[...document.querySelectorAll('#plates img')];
        await Promise.all(imgs.map(img=>img.decode()));
        return imgs.length===2 && imgs.every((img,i)=>img.src===pics[keys[i]] && img.naturalWidth>0);
      },[theme+'-'+row[1],theme+'-'+row[4]]));
    }
  }
  await page.locator('#next').press('Enter');assert.equal(await page.locator('#view').evaluate(n=>n.selectedIndex),0);
  await page.locator('.frame').first().press('Space');
  await page.locator('dialog[open] img').waitFor();
  await page.keyboard.press('Escape');await page.locator('dialog').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('Passed',Object.keys(inputs).length,'inputs,',Object.keys(data).length,'PNGs,',links.size,'links,',views.length*2,'comparisons, four widths, zoom, keyboard, build and results.');
}finally{
  await app?.close();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:4});
}
