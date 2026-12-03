// Run from Itacan. Optional argument points at the normal shared Itacan checkout.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawnSync, execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const source = path.resolve(process.argv[2] || '.');
const sourceCommit = '5e34df60b0356fd066e7d0d449264a041632ba23';
const git = (...args) => execFileSync('git',['-C',source,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD:Itacan'),git('rev-parse',sourceCommit+':Itacan'));
assert.equal(git('status','--porcelain','--','renderer','main','scripts','contracts','assets','package.json','Open Itacan.cmd'),'');
const dir = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'itacan-4f-launch-')));
const profile = path.join(dir,'profile'), library = path.join(dir,'Library');
await fs.mkdir(profile);
await fs.cp(path.join(source,'examples/Field Library'),library,{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:library}));
const cmd = spawnSync('cmd.exe',['/d','/c','call "Open Itacan.cmd" "--user-data-dir='+profile+'" --remote-debugging-port=0 --force-device-scale-factor=1'],{cwd:source,windowsVerbatimArguments:true,stdio:'ignore',windowsHide:true,timeout:15000});
assert.equal(cmd.status,0,cmd.error?.message);
let port;
for (let i=0;i<150&&!port;i++){
  await new Promise(r=>setTimeout(r,200));
  try {port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];} catch {}
}
assert.ok(port,'No debugger endpoint in the new launcher profile');
const browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
try {
  const page=browser.contexts()[0].pages()[0] || await browser.contexts()[0].waitForEvent('page');
  await page.getByRole('button',{name:'Add task',exact:true}).waitFor();
  assert.equal(page.url(),'itacan://app/index.html');
  const session=await page.context().newCDPSession(page);
  await session.send('Page.enable');
  const tree=await session.send('Page.getResourceTree');
  const digest=b=>createHash('sha256').update(b).digest('hex');
  const files={};
  for(const name of ['app.js','app.css','index.html']){
    const {content,base64Encoded}=await session.send('Page.getResourceContent',{frameId:tree.frameTree.frame.id,url:'itacan://app/'+name});
    const served=digest(Buffer.from(content,base64Encoded?'base64':'utf8'));
    for(const root of [source,process.cwd()])assert.equal(served,digest(await fs.readFile(path.join(root,'build/app/public',name))),name);
    files[name]=served;
  }
  const appearance=await page.getByRole('button',{name:'Add task',exact:true}).evaluate(b=>{
    const css=getComputedStyle(b), svg=b.querySelector('svg'), icon=getComputedStyle(svg);
    return {prefs:{...document.documentElement.dataset},font:css.fontFamily,minHeight:css.minHeight,padding:css.padding,gap:css.gap,border:css.border,radius:css.borderRadius,iconIntent:svg.dataset.intent,icon:icon.width,stroke:icon.strokeWidth};
  });
  assert.match(appearance.prefs.theme,/^Classic /); assert.match(appearance.font,/system-ui/);
  assert.deepEqual([appearance.minHeight,appearance.gap,appearance.radius,appearance.icon,appearance.stroke],['36px','8px','6px','16px','2px']);
  const record={source,sourceCommit:git('rev-parse','HEAD'),tree:git('rev-parse','HEAD:Itacan'),launcher:path.join(source,'Open Itacan.cmd'),profile,library,url:page.url(),userAgent:await page.evaluate(()=>navigator.userAgent),servedSha256:files,appearance};
  await fs.writeFile('docs/phase-4f/launcher.json',JSON.stringify(record,null,2)+'\n');
  console.log(JSON.stringify(record,null,2));
} finally {
  await (await browser.newBrowserCDPSession()).send('Browser.close').catch(()=>{});
  await browser.close();
}
