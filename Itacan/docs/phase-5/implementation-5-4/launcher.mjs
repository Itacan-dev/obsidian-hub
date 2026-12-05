// Verify the ordinary Windows source launcher against the separately built release renderer.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright-core';

// A later panel review can compare its own results and retain its launcher receipt there.
const out=process.argv[2]?path.resolve(process.argv[2]):path.dirname(fileURLToPath(import.meta.url));
const verified=JSON.parse(await fs.readFile(path.join(out,'results.json'),'utf8'));
const root=await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'itacan-panels-launcher-')));
const profile=path.join(root,'profile'),library=path.join(root,'Field Library');
const source=await fs.realpath('.');
let browser,host,page;
try {
  await fs.mkdir(profile);
  await fs.cp('examples/Field Library',library,{recursive:true});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:library}));
  const command='call "Open Itacan.cmd" "--user-data-dir='+profile+'" --enable-automation --remote-debugging-address=127.0.0.1 --remote-debugging-port=0';
  const launch=spawnSync('cmd.exe',['/d','/c',command],{cwd:source,windowsHide:true,windowsVerbatimArguments:true,stdio:'ignore',timeout:15000});
  assert.equal(launch.status,0);
  for(let i=0;i<100 && !browser;i++){
    try {
      const port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];
      browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
    } catch {await delay(150);}
  }
  assert.ok(browser,'Source launcher did not open its designated profile');
  host=await browser.newBrowserCDPSession();
  const {arguments:args}=await host.send('Browser.getBrowserCommandLine');
  assert.ok(args.includes('--itacan-dev') && args.includes('--user-data-dir='+profile));
  const context=browser.contexts()[0];
  page=context.pages()[0] || await context.waitForEvent('page');
  await page.getByRole('button',{name:'Forest survey',exact:true}).waitFor();
  await context.setOffline(true);
  const button=name=>page.getByRole('button',{name,exact:true});
  const grid=page.locator('.home-panels');
  const settle=()=>page.waitForFunction(()=>!document.querySelector('.home-panels[data-panel-moving],.panel-motion-slot,.panel-motion-copy'));
  await button('Expand Workspaces').press('Enter');
  await button('Collapse Workspaces').waitFor();
  await settle();
  const strip=grid.getByRole('navigation',{name:'Expanded panels'});
  const sequence=['Expand Workspaces with Enter'];
  const destinations=await strip.getByRole('button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
  if(await strip.getByRole('button',{name:'Progress',exact:true}).count()){
    await page.keyboard.press('ArrowRight');
    assert.ok(await strip.getByRole('button',{name:'Progress',exact:true}).evaluate(b=>b===document.activeElement));
    await page.keyboard.press('Space');await grid.locator('.progress-panel[data-expanded] .heatmap[data-period="annual"]').waitFor();
    sequence.push('ArrowRight to Progress','Select annual Progress with Space');
  }
  await page.keyboard.press('ArrowRight');
  if(await strip.getByRole('button',{name:'Plan',exact:true}).count()){
    assert.ok(await strip.getByRole('button',{name:'Plan',exact:true}).evaluate(b=>b===document.activeElement));
    await page.keyboard.press('Space');await grid.locator('.plan-panel[data-expanded] .plan-columns').waitFor();
    sequence.push('ArrowRight to Plan','Select three-column Plan with Space');
    assert.deepEqual(destinations,['Plan','Tasks','Workspaces','Progress']);
    await settle();await page.emulateMedia({reducedMotion:'no-preference'});
    const reversed=await grid.evaluate(async grid=>{
      const toggle=grid.querySelector('.plan-panel .panel-actions [aria-label="Collapse Plan"]');
      toggle.click();await new Promise(requestAnimationFrame);
      const moving=grid.hasAttribute('data-panel-moving');
      if(toggle.getAttribute('aria-label')==='Expand Plan')toggle.click();
      return moving && grid.dataset.expandedPanel==='Plan';
    });
    assert.ok(reversed);await settle();
    await button('Collapse Plan').press('Enter');await settle();
    assert.ok(await button('Expand Plan').evaluate(n=>n===document.activeElement));
    await button('Expand Plan').press('Enter');await settle();
    sequence.push('Reverse a running Plan collapse','Collapse Plan to its focused compact control','Expand Plan with Enter');
    await page.keyboard.press('ArrowRight');
  }
  assert.ok(await strip.getByRole('button',{name:'Tasks',exact:true}).evaluate(b=>b===document.activeElement));
  await page.keyboard.press('Space');
  await button('Collapse Tasks').waitFor();
  await button('Collapse Tasks').press('Enter');
  await button('Expand Tasks').waitFor();
  await settle();
  assert.ok(await button('Expand Tasks').evaluate(b=>b===document.activeElement));
  const client=await context.newCDPSession(page);
  await client.send('Page.enable');
  const {frameTree}=await client.send('Page.getResourceTree'),served={};
  for(const name of Object.keys(verified.served)){
    const {content,base64Encoded}=await client.send('Page.getResourceContent',{frameId:frameTree.frame.id,url:'itacan://app/'+name});
    served[name]=createHash('sha256').update(Buffer.from(content,base64Encoded?'base64':'utf8')).digest('hex');
  }
  assert.deepEqual(served,verified.served);
  await fs.writeFile(path.join(out,'launcher.json'),JSON.stringify({launcher:'Open Itacan.cmd',source,
    freshProfile:true,library:'Bundled Field Library (disposable copy)',destinations,sequence:[...sequence,'ArrowRight to Tasks','Select Tasks with Space','Collapse Tasks with Enter'],focus:'Expand Tasks',served},null,2)+'\n');
  console.log('The ordinary Windows launcher expanded Workspaces, switched to Tasks and restored the compact focus and served the verified HTML, CSS and JavaScript.');
} finally {
  if(browser){
    if(host)await Promise.all([page?.getByRole('button',{name:'Close without reporting',exact:true}).click({timeout:3000}).catch(()=>{}),
      host.send('Browser.close').catch(()=>{})]);
    await browser.close();
  }
  await fs.rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
