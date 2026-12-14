// From Itacan. A hidden Electron window checks the local review, links and stored evidence.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
const here=import.meta.dirname;
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-checkbox-viewer-'));
const start=path.join(temp,'review-test.cjs');
const file=path.join(here,'Review.html');
await fs.writeFile(start,'const {BrowserWindow,app}=require("electron");app.whenReady().then(()=>{global.win=new BrowserWindow({show:false,width:1440,height:940,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,sandbox:true}});global.win.loadFile('+JSON.stringify(file)+')})');
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
const app=await _electron.launch({executablePath:electron,args:['--user-data-dir='+path.join(temp,'profile'),start],env});
try{
  const page=await app.firstWindow();
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().setOffline(true);await page.setViewportSize({width:1440,height:940});
  await page.locator('figure img').first().waitFor();
  await page.screenshot({path:path.join(temp,'wide.png')});
  const digest=b=>createHash('sha256').update(b).digest('hex');
  const raw=JSON.parse(await page.locator('#content').textContent());
  for(const [name,url] of Object.entries(raw.shots)){
    const bytes=Buffer.from(url.split(',')[1],'base64');
    assert.equal(digest(bytes),digest(await fs.readFile(path.join(here,name+'.png'))));
    assert.ok(bytes.readUInt32BE(16)>80 && bytes.readUInt32BE(20)>40);
  }
  const sources=JSON.parse(await fs.readFile(path.join(here,'sources.json')));
  for(const [name,f] of Object.entries(sources))assert.equal(digest(await fs.readFile(name)),f.hash,name);
  for(const href of await page.locator('a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')))){
    if(href.startsWith('#'))assert.equal(await page.locator(href).count(),1);
    else await fs.access(path.resolve(here,decodeURIComponent(href.split('#')[0])));
  }
  assert.equal(await page.locator('#decisions h2').count(),8);
  const n=await page.locator('#scene option').count();
  for(const theme of ['light','dark']){
    await page.locator('[data-theme='+theme+']').click();
    for(let i=0;i<n;i++){
      await page.selectOption('#scene',{index:i});
      await page.locator('figure img').evaluateAll(nodes=>Promise.all(nodes.map(n=>n.decode())));
      assert.ok(await page.locator('figure').count()>=2);
    }
    for(let i=0;i<5;i++){
      await page.selectOption('#accent',{index:i});
      assert.ok((await page.locator('#result').textContent()).includes(raw.colors[(theme==='light'?0:5)+i].on));
    }
  }
  await page.selectOption('#scene',{index:0});
  await page.locator('figure button').first().click();await page.locator('#enlarge').click();
  assert.ok(await page.locator('#zoom img').evaluate(n=>n.width===2*n.naturalWidth));
  await page.keyboard.press('Escape');
  await page.locator('#custom').evaluate(n=>{n.value='#ffffff';n.dispatchEvent(new Event('input'))});
  assert.match(await page.locator('#result').textContent(),/21.00:1/);
  const input=page.locator('#demo input').first();
  await input.press('Space');assert.ok(!await input.isChecked());
  await page.locator('#scheme').selectOption('dark');await page.locator('#accent').selectOption('Amber');
  await page.locator('#play').evaluate(n=>n.scrollIntoView());
  await page.screenshot({path:path.join(temp,'demo.png')});
  for(const width of [1440,1024,720,390]){
    await page.setViewportSize({width,height:900});
    for(let i=0;i<n;i++){
      await page.selectOption('#scene',{index:i});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width+' scene '+i);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',n*2,'comparison views,',Object.keys(raw.shots).length,'PNG hashes,',Object.keys(sources).length,'source hashes, links, zoom, interaction, custom colour and viewport checks');
  console.log(temp);
}finally{await app.close();}
