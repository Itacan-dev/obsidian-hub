// From Itacan after build. Same renderer component, two sets of source inputs.
// Temporary in-memory work snapshots isolate presentation from disk, IPC and validation.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {build} from 'esbuild';
import {beforeDriver,beforePlugin} from '../docs/task-association-routes/implementation/baseline.mjs';

const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-routes-bench-'));
const out=process.argv[2],sizes=process.argv[3]?[Number(process.argv[3])]:[100,1000,10000];
const file=f=>path.join(tmp,f);
const report={system:[process.platform,process.arch,os.cpus()[0].model],samples:[]};
for(const name of ['app.js','app.css'])report[name]=createHash('sha256').update(await fs.readFile('build/app/public/'+name)).digest('hex');
let app;
try{
  await beforeDriver(tmp);
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  await fs.writeFile(file('runner.cjs'),[
    'const {app,BrowserWindow}=require("electron");let win;',
    'app.whenReady().then(()=>{win=new BrowserWindow({width:1100,height:800,show:false,webPreferences:{backgroundThrottling:false}});',
    'win.loadURL("about:blank");});'
  ].join('\n'));
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+file('profile'),file('runner.cjs')]});
  report.electron=await app.evaluate(()=>process.versions.electron);
  const page=await app.firstWindow();
  await page.context().setOffline(true);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const mode of ['before','after']){
    const prior=mode==='before';
    await build({bundle:true,format:'iife',outfile:file(mode+'.js'),plugins:prior?[await beforePlugin()]:[],
      stdin:{resolveDir:process.cwd(),contents:[
        "import {taskPanel} from './renderer/tasks/tasks.js';window.mount=taskPanel;",
        prior?"import {taskRoute} from './renderer/tasks/task-presentation.js';window.select=tasks=>tasks.map(t=>taskRoute(t));":
          "import {panelTaskRoutes} from './renderer/tasks/association.js';window.select=tasks=>panelTaskRoutes([{tasks,key:'Open'}],null,new Map());"
      ].join('\n')}});
    const css=pathToFileURL(prior?file('prior/public/app.css'):path.resolve('build/app/public/app.css'));
    await fs.writeFile(file(mode+'.html'),'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="'+css+'"><style>'+
      '.work-panel{width:446px;height:376px}</style><body><script src="'+mode+'.js"></script>');
  }
  for(const count of sizes)for(const kind of ['mixed','common'])for(let sample=1;sample<=3;sample++){
    for(const mode of ['before','after']){
      await page.goto(pathToFileURL(file(mode+'.html')).href);
      const data=await page.evaluate(measure,{count,kind,mode});
      assert.deepEqual(errors,[]);
      if(mode==='after'){
        assert.equal(data.peer.replaced,1);assert.equal(data.disclose.replaced,0);
        assert.equal(data.rename.replaced,count/10);assert.ok(data.peerRetained);
      }
      report.samples.push({count,kind,mode,sample,...data});
      console.log(mode,kind,count,sample,...['select','mount','peer','disclose','rename'].map(k=>k+' '+(data[k].total??data[k])));
      if(out)await fs.writeFile(out,JSON.stringify(report,null,2)+'\n');
    }
  }
  // Use one renderer document for a series of mount/dispose cycles. Count
  // after collection, outside timing, so the profile also covers teardown.
  await page.goto(pathToFileURL(file('after.html')).href);
  const cdp=await page.context().newCDPSession(page);
  // Hold a single real MediaQueryList for the lifetime probe only. Its
  // change listener must be removed even when the object stays reachable.
  await page.evaluate(()=>{
    const query='(any-pointer: coarse)',match=window.matchMedia.bind(window);
    window.coarse=match(query);
    window.matchMedia=q=>q===query?window.coarse:match(q);
  });
  report.disposal=[];
  for(let i=0;i<6;i++){
    await page.evaluate(measure,{count:100,kind:'mixed',mode:'after'});
    // Let the browser finish the removal layout and deliver queued native events.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(document.body.offsetHeight)))));
    await page.waitForTimeout(150);
    await cdp.send('HeapProfiler.collectGarbage');
    const {result}=await cdp.send('Runtime.evaluate',{includeCommandLineAPI:true,returnByValue:true,
      expression:'[window,document,window.coarse].map(t=>Object.values(getEventListeners(t)).flat().length)'});
    assert.deepEqual(result.value,[0,0,0]);
    report.disposal.push({...await cdp.send('Memory.getDOMCounters'),globalListeners:result.value});
    assert.equal(await page.locator('.task-row,.task-location-preview').count(),0);
  }
  await cdp.detach();
  assert.deepEqual(errors,[]);
  if(out)await fs.writeFile(out,JSON.stringify(report,null,2)+'\n');
  console.log('After disposal',report.disposal);
}finally{
  await app?.close();
  await fs.rm(tmp,{recursive:true,force:true,maxRetries:4});
}

async function measure({count,kind,mode}){
  const n=()=>performance.now(),ms=v=>Math.round(v*10)/10;
  const owner='Projects/Forest survey';
  let tasks=Array.from({length:count},(_,i)=>{
    const rel=i===0?'East/First.md':kind==='common'?'Site '+i+'/Survey/Log.md':
      i%4===0?'North/Repeated.md':'Fieldwork/Note '+i+'.md';
    return {id:String(i),title:'Compare the field observations '+i,owner,location:owner+'/'+rel,
      start:i>=count*.8?'2099-12-24':'',steps:[],done:false};
  });
  const ctx={library:{session:'test',resources:[]},settings:{taskGrouping:()=>false},
    tasks:{list:()=>tasks,find:id=>tasks[Number(id)]},plans:{current:()=>null},oaths:{current:()=>null},
    workspaces:{status:()=>'Active'},allowsTask:()=>true,allowsPath:()=>true};
  await document.fonts.ready;
  const result={};
  window.select(tasks);
  const start=n();window.select(tasks);result.select=ms(n()-start);
  let panel,rows=[];
  async function time(name,fn){
    const t=n(),queued=new Promise(r=>setTimeout(()=>r(ms(n()-t)),0));
    fn();
    const run=n();
    void panel.list.scrollHeight;
    const end=n();
    result[name]={script:ms(run-t),layout:ms(end-run),total:ms(end-t),queued:await queued,
      replaced:rows.filter(r=>!r.isConnected).length};
    rows=[...panel.list.querySelectorAll('.task-row')];
  }
  await time('mount',()=>{panel=window.mount(ctx);document.body.append(panel.root)});
  await document.fonts.ready;
  const control=rows[0].querySelector('.task-row-location');
  const index=Math.floor(count/2);
  tasks=tasks.map((t,i)=>i===index?{...t,location:owner+'/West/First.md'}:{...t});
  await time('peer',()=>panel.refresh(String(index)));
  result.peerRetained=control.isConnected;
  if(mode==='after' && !control.textContent.includes('East'))throw Error('Missing qualification');
  const section=panel.list.querySelector('[data-task-group=Future]');
  await time('disclose',()=>{
    section.open=true;
    // Deliver the native handler in this sample. Its later redundant toggle is inert.
    section.dispatchEvent(new Event('toggle'));
  });
  tasks=tasks.map((t,i)=>i<count/10?{...t,location:owner+'/Renamed/'+i+'.md'}:{...t});
  await time('rename',()=>panel.refresh());
  panel.dispose();panel.root.remove();
  return result;
}
