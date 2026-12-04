// Windows smoke check. The ordinary launcher rebuilds from source in its own fresh profile.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';

const out=path.dirname(fileURLToPath(import.meta.url));
const verified=JSON.parse(await fs.readFile(path.join(out,'results.json'),'utf8'));
const root=await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'itacan-header-launcher-')));
const profile=path.join(root,'profile'), library=path.join(root,'Field Library');
const pause=ms=>new Promise(done=>setTimeout(done,ms));
let browser,page;
try{
  await fs.mkdir(profile);await fs.cp('examples/Field Library',library,{recursive:true});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:library}));
  const launch=spawnSync('cmd.exe',['/d','/c','call "Open Itacan.cmd" "--user-data-dir='+profile+'" --enable-automation --remote-debugging-address=127.0.0.1 --remote-debugging-port=0'],
    {cwd:await fs.realpath('.'),windowsHide:true,windowsVerbatimArguments:true,stdio:'ignore',timeout:15000});
  assert.equal(launch.status,0);
  for(let i=0;i<100 && !browser;i++){
    try{
      const port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];
      browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
    }catch{await pause(150);}
  }
  assert.ok(browser,'Launcher did not open the disposable profile');
  const host=await browser.newBrowserCDPSession();
  const {arguments:args}=await host.send('Browser.getBrowserCommandLine');
  assert.ok(args.includes('--itacan-dev'));
  assert.ok(args.includes('--user-data-dir='+profile));
  const context=browser.contexts()[0];
  page=context.pages()[0] || await context.waitForEvent('page');
  await page.getByRole('button',{name:'Forest survey',exact:true}).waitFor();await context.setOffline(true);
  const headers=await page.locator('.panel-header h2').allTextContents();
  assert.deepEqual(headers,['Calendar','Plan','Tasks','Workspaces','Progress']);
  await page.getByRole('button',{name:'Forest survey',exact:true}).click();
  const create=page.getByRole('button',{name:'Create note or folder'});
  await create.press('Enter');assert.ok(await page.getByRole('menuitem',{name:'New note'}).isDisabled());
  await page.keyboard.press('Escape');assert.ok(await create.evaluate(n=>n===document.activeElement));
  const cdp=await context.newCDPSession(page);await cdp.send('Page.enable');
  const {frameTree}=await cdp.send('Page.getResourceTree');const served={};
  for(const name of Object.keys(verified.served)){
    const {content,base64Encoded}=await cdp.send('Page.getResourceContent',{frameId:frameTree.frame.id,url:'itacan://app/'+name});
    served[name]=createHash('sha256').update(Buffer.from(content,base64Encoded?'base64':'utf8')).digest('hex');
  }
  assert.deepEqual(served,verified.served);
  await fs.writeFile(path.join(out,'launcher.json'),JSON.stringify({launcher:'Open Itacan.cmd',source:await fs.realpath('.'),
    freshProfile:true,library:'Bundled Field Library (disposable copy)',home:headers,filesMenu:'root restriction and Escape focus return passed',served},null,2)+'\n');
  console.log('Ordinary Windows launcher served the three verified production assets and opened the working Files menu.');
}finally{
  if(browser){
    const host=await browser.newBrowserCDPSession();
    await Promise.all([page?.getByRole('button',{name:'Close without reporting',exact:true}).click({timeout:5000}).catch(()=>{}),
      host.send('Browser.close').catch(()=>{})]);
    await browser.close();
  }
  await fs.rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
