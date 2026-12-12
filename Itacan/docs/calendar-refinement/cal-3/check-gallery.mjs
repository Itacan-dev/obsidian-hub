import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import electron from 'electron';
import {_electron} from 'playwright-core';

const base=path.resolve(process.argv[2] || 'docs/calendar-refinement/cal-3');
const data=JSON.parse(await fs.readFile(path.join(base,'renderer.json'),'utf8'));
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-cal3-gallery-'));
let app;
try {
  const script=path.join(temp,'gallery-check.cjs');
  await fs.copyFile(path.join(base,'gallery.html'),path.join(temp,'gallery.html'));
  await fs.writeFile(script,`const {app,BrowserWindow}=require('electron');
    app.whenReady().then(()=>{global.win=new BrowserWindow({show:false,width:1440,height:940});
      win.loadFile(require('node:path').join(__dirname,'gallery.html'));});`);
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,args:['--user-data-dir='+path.join(temp,'isolated'),script],env});
  const page=await app.firstWindow();await page.context().setOffline(true);await page.reload();
  const records=await page.locator('figure button').evaluateAll(async buttons=>Promise.all(buttons.map(async b=>{
    const img=b.querySelector('img');await img.decode();
    return {file:b.dataset.file,width:img.naturalWidth,height:img.naturalHeight,src:img.getAttribute('src')};
  })));
  assert.equal(records.length,data.captures.length);assert.equal(new Set(records.map(r=>r.file)).size,records.length);
  for(const image of records){
    assert.ok(image.src.startsWith('data:image/png;base64,'));
    const bytes=Buffer.from(image.src.split(',')[1],'base64'),meta=data.captures.find(item=>item.file===image.file);
    assert.deepEqual([image.width,image.height,createHash('sha256').update(bytes).digest('hex')],[meta.width,meta.height,meta.sha256]);
  }
  await page.locator('figure button').first().click();await page.locator('dialog[open]').waitFor();
  await page.keyboard.press('ArrowRight');assert.equal(await page.locator('dialog a').getAttribute('download'),'dark.png');
  await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('dialog a').getAttribute('download'),'light.png');
  await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'detached'});
  console.log('Offline standalone gallery passed. All '+records.length+' PNG hashes, dimensions, file names, enlargement, keyboard navigation and Escape matched.');
}finally{
  await app?.close();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
