// Run from Itacan after npm run build. Only the native folder picker is automated.
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const source=await fs.realpath('.'), build=path.join(source,'build/app');
const root=await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'itacan-4f-launcher-')));
const profile=path.join(root,'profile'), existing=path.join(root,'Existing test library');
await fs.mkdir(profile);await fs.cp('examples/Field Library',existing,{recursive:true});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const digest=b=>createHash('sha256').update(b).digest('hex');
async function inventory(){
  const files={},json=[];
  for(const entry of await fs.readdir(build,{recursive:true,withFileTypes:true})){
    if(!entry.isFile())continue;
    const full=path.join(entry.parentPath,entry.name),rel=path.relative(build,full).replaceAll('\\','/');
    const bytes=await fs.readFile(full);files[rel]=digest(bytes);
    if(rel.endsWith('.json')){
      const text=bytes.toString('utf8');assert.doesNotMatch(text,/^(?:<{7}|={7}|>{7})/m,rel);JSON.parse(text);json.push(rel);
    }
  }
  return {files,json:json.sort()};
}
const initial=await inventory();
const report={branch:git('branch','--show-current'),source,build,
  launcher:path.join(source,'Open Itacan.cmd'),checkedJSON:initial.json,buildFiles:Object.keys(initial.files).length,
  publicFiles:Object.keys(initial.files).filter(p=>p.startsWith('public/')).length,sessions:[]};

const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function start(step){
  const sock=net.createServer();await new Promise(r=>sock.listen(0,'127.0.0.1',r));
  const port=sock.address().port;await new Promise(r=>sock.close(r));
  const endpoint=path.join(profile,'DevToolsActivePort');
  await fs.rm(endpoint,{force:true});
  const result=spawnSync('cmd.exe',['/d','/c','call "Open Itacan.cmd" "--user-data-dir='+profile+'" --remote-debugging-port=0 --inspect=127.0.0.1:'+port+' --force-device-scale-factor=1'],
    {cwd:source,stdio:'ignore',windowsHide:true,windowsVerbatimArguments:true,timeout:15000});
  assert.equal(result.status,0);
  let browser;
  for(let i=0;i<120&&!browser;i++){
    try {const [rendererPort]=(await fs.readFile(endpoint,'utf8')).split(/\r?\n/);browser=await chromium.connectOverCDP('http://127.0.0.1:'+rendererPort);}
    catch{await pause(150);}
  }
  assert.ok(browser,'No endpoint in this test profile');
  const ws=new WebSocket((await (await fetch('http://127.0.0.1:'+port+'/json/list')).json())[0].webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0;
  async function main(expression){
    const seq=++id;
    const reply=new Promise((resolve,reject)=>{
      function message(event){const r=JSON.parse(event.data);if(r.id!==seq)return;
        ws.removeEventListener('message',message);
        if(r.error||r.result.exceptionDetails)reject(Error(JSON.stringify(r)));else resolve(r.result.result.value);
      }
      ws.addEventListener('message',message);
    });
    ws.send(JSON.stringify({id:seq,method:'Runtime.evaluate',params:{expression,returnByValue:true}}));
    return reply;
  }
  const electron="process.getBuiltinModule('node:module').createRequire(process.cwd()+'/main/app.cjs')('electron')";
  try{
    const page=browser.contexts()[0].pages()[0]||await browser.contexts()[0].waitForEvent('page');
    const btn=name=>page.getByRole('button',{name,exact:true});
    const choose=async(label,directory)=>{
      await main(electron+'.dialog.showOpenDialog=async()=>({canceled:false,filePaths:['+JSON.stringify(directory)+']});void 0');
      await btn(label).click();
    };
    if(step==='fresh'){
      await btn('Choose a folder').waitFor();
      await choose('Try Field Library',root);await btn('Field Library').waitFor();
    }else if(step==='choose'){
      await btn('Field Library').waitFor();await choose('Field Library',existing);
    }
    await btn(step==='fresh'?'Field Library':'Existing test library').waitFor();
    await btn('New project').click();
    const modal=page.getByRole('dialog'), peers=modal.locator('footer button');
    const widths=await peers.evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().width));
    assert.equal(widths.length,2);assert.equal(widths[0],widths[1]);await page.keyboard.press('Escape');
    const runtime=await main('({source:'+electron+'.app.getAppPath(),profile:'+electron+'.app.getPath("userData"),executable:process.execPath,pid:process.pid,electron:process.versions.electron})');
    assert.equal(await fs.realpath(runtime.source),source);assert.equal(await fs.realpath(runtime.profile),profile);
    assert.equal(await fs.realpath(runtime.executable),await fs.realpath('node_modules/electron/dist/electron.exe'));
    const prefs=await page.locator('html').evaluate(e=>({...e.dataset}));
    assert.match(prefs.theme,/^Classic (Light|Dark)$/);
    const cdp=await page.context().newCDPSession(page);await cdp.send('Page.enable');
    const {frameTree}=await cdp.send('Page.getResourceTree');const served={};
    for(const name of ['app.js','app.css','index.html']){
      const {content,base64Encoded}=await cdp.send('Page.getResourceContent',{frameId:frameTree.frame.id,url:'itacan://app/'+name});
      served[name]=digest(Buffer.from(content,base64Encoded?'base64':'utf8'));
      assert.equal(served[name],initial.files['public/'+name]);
    }
    assert.deepEqual((await inventory()).files,initial.files,'Launcher and independent production build differ');
    report.sessions.push({step,runtime,prefs,served,library:step==='fresh'?path.join(root,'Field Library'):existing,widths});
  }finally{
    ws.close();
    await (await browser.newBrowserCDPSession()).send('Browser.close').catch(()=>{});await browser.close();
  }
}
for(const step of ['fresh','choose','reopen']){await start(step);await pause(350);}
assert.equal(new Set(report.sessions.map(s=>s.runtime.pid)).size,3);
await fs.writeFile('docs/phase-4f/implementation-review/launcher.json',JSON.stringify(report,null,2)+'\n');
console.log(report.sessions.map(s=>s.step+': '+s.library).join('\n'),report.buildFiles+' identical build files');
