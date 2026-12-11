import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright-core';

const root=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-lucide-launcher-'));
const profile=path.join(root,'profile'),dir=path.join(root,'library');
const hash=data=>createHash('sha256').update(data).digest('hex');
const publicDir='build/app/public',verified={};
for(const name of ['app.js','app.css','index.html',...(await fs.readdir(publicDir+'/chunks')).map(n=>'chunks/'+n)]){
  verified[name]=hash(await fs.readFile(path.join(publicDir,name)));
}
const license=await fs.readFile('node_modules/lucide/LICENSE','utf8');
assert.ok((await fs.readFile('build/app/THIRD-PARTY-NOTICES.txt','utf8')).includes(license));
let browser,host;
try{
  await fs.cp('examples/Field Library',dir,{recursive:true});await fs.mkdir(profile);
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}));
  const cmd='call "Open Itacan.cmd" "--user-data-dir='+profile+'" --enable-automation --remote-debugging-address=127.0.0.1 --remote-debugging-port=0';
  assert.equal(spawnSync('cmd.exe',['/d','/c',cmd],{windowsHide:true,windowsVerbatimArguments:true,stdio:'ignore',timeout:15000}).status,0);
  for(let i=0;i<120&&!browser;i++){
    try{
      const port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];
      browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
    }catch{await delay(150);}
  }
  assert.ok(browser);host=await browser.newBrowserCDPSession();
  const {arguments:args}=await host.send('Browser.getBrowserCommandLine');
  assert.ok(args.includes('--itacan-dev') && args.includes('--user-data-dir='+profile));
  const context=browser.contexts()[0],page=context.pages()[0]||await context.waitForEvent('page');
  const ready=page.getByRole('button',{name:'Forest survey',exact:true});await ready.waitFor();
  const external=[];page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await context.setOffline(true);await page.reload();await ready.waitFor();
  assert.ok(await page.locator('[data-intent=panelCalendar]').first().isVisible());
  const client=await context.newCDPSession(page);await client.send('Page.enable');
  const {frameTree}=await client.send('Page.getResourceTree'),served={};
  for(const name of ['index.html','app.js','app.css',...frameTree.resources.map(r=>r.url.replace('itacan://app/','')).filter(n=>n.startsWith('chunks/')&&n.endsWith('.js'))]){
    const {content,base64Encoded}=await client.send('Page.getResourceContent',{frameId:frameTree.frame.id,url:'itacan://app/'+name});
    served[name]=hash(Buffer.from(content,base64Encoded?'base64':'utf8'));assert.equal(served[name],verified[name],name);
  }
  for(const [name,sum] of Object.entries(verified))assert.equal(hash(await fs.readFile(path.join(publicDir,name))),sum,name);
  assert.deepEqual(external,[]);
  await fs.writeFile(new URL('launcher.json',import.meta.url),JSON.stringify({launcher:'Open Itacan.cmd',freshProfile:true,offlineHome:true,externalRequests:external,licenseIncluded:true,served,matchingBuildFiles:Object.keys(verified).length},null,2)+'\n');
}finally{
  if(browser){if(host)await host.send('Browser.close').catch(()=>{});await browser.close();}
  await fs.rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
