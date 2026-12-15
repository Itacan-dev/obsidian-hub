// From Itacan: node docs/compact-plan-investigation/trial.mjs
// One disposable bundle. No production build output is read, written or swapped.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomUUID as uid} from 'node:crypto';
import {build} from 'esbuild';
import {_electron} from 'playwright-core';
import {openLibrary} from '../../main/library.cjs';
import {LibraryWork} from '../../main/work.cjs';
import {localInstants} from '../../contracts/plan-time.cjs';
import {measure} from './measure.mjs';
import {exercise} from './scenarios.mjs';
const here=import.meta.dirname,output=path.join(here,'evidence');
const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-compact-review-'));
const profile=path.join(tmp,'profile'),dir=path.join(tmp,'Library'),pub=path.join(tmp,'public');
const log={checks:{},shots:{},errors:[]};
const zone=Intl.DateTimeFormat().resolvedOptions().timeZone,day='2026-12-15',tomorrow='2026-12-16';
const instant=(time,date=day)=>Date.parse(localInstants(date,time,zone)[0]);
const base=instant('09:00');
let app,page;
try {
  for(const p of [output,profile,dir,pub])await fs.mkdir(p,{recursive:true});
  for(const name of ['main','contracts'])await fs.cp(name,path.join(tmp,name),{recursive:true});
  await fs.cp('assets',path.join(pub,'assets'),{recursive:true});
  await fs.copyFile('renderer/index.html',path.join(pub,'index.html'));
  const overlay=await fs.readFile(path.join(here,'overlay.js'),'utf8');
  await build({entryPoints:['renderer/app.js'],outdir:pub,bundle:true,format:'esm',splitting:true,
    chunkNames:'chunks/[name]-[hash]',assetNames:'fonts/[name]-[hash]',loader:{'.woff2':'file','.woff':'file','.ttf':'file'},
    external:['/assets/*'],minify:true,legalComments:'eof',plugins:[{name:'disposable-trial',setup(b){
      b.onLoad({filter:/[\\/]plan[\\/]plan\.js$/},async({path:file})=>{
        let source=(await fs.readFile(file,'utf8')).replaceAll('\r\n','\n');
        assert(source.includes('refresh();return {root,header'));
        source=source.replace('footer.hidden=!footer.childElementCount;', 'footer.hidden=!footer.childElementCount; sample({ctx,root,compact,compactList,footer,create,compactRecord}); planner.hidden=!!window.tryLook || !ctx.plans.dated();')
          .replace('planner.hidden=!ctx.plans.dated();','planner.hidden=(!expanded && !!window.tryLook) || !ctx.plans.dated();')
          .replace('expanded=value;', 'expanded=value; planner.hidden=(!expanded && !!window.tryLook) || !ctx.plans.dated();')
          .replace('refresh();return {root,header','window.lab={ctx,refresh,root}; refresh();return {root,header');
        return {contents:source+'\n'+overlay,loader:'js'};
      });
    }}]});
  const lib=await openLibrary(dir,true),store=new LibraryWork(lib,undefined,{now:()=>base});
  const project=await lib.create('Projects','Household','folder');
  const flat=await lib.create(project,'Flat','folder');
  const repairs=await lib.create(flat,'Repairs','note','Shelf measurements.');
  const keys=await lib.create(flat,'Key labels','note','Front door and storage.');
  const errands=await lib.create(project,'Errands','note','Library and shop.');
  const research='Resources/Research';
  const archive=await lib.create(research,'City archive','folder');
  const slip=await lib.create(archive,'Request slip B17','note','Maps.');
  const tasks=[];
  for(const [title,location,owner=project] of [['Measure the loose shelf',repairs],['Book the map table',slip,research],['Return the library books',errands],['Collect the spare keys',keys],['Confirm the delivery window',errands],['Write down the length of the longest shelf and compare it with the wall measurements before ordering brackets',repairs],['Sort the receipts',errands],['Return the borrowed level',repairs],['Check the archive opening hours',slip,research],['Photograph the corner bracket',repairs],['Request the floor plan',slip,research],['Pick up the parcel',errands]]){
    const s=await store.command('task','save',{title,owner,location,...(!tasks.length?{importance:'Must do',description:'Use the metal tape',steps:[{text:'Check width'}]}:{})});
    tasks.push({kind:'task',ref:s.tasks.find(t=>t.title===title).id});
  }
  const mixed=[tasks[0],{kind:'workspace',ref:project},{kind:'note',ref:keys},tasks[1]];
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}));
  await fs.writeFile(path.join(tmp,'entry.cjs'),[
    "const {app}=require('electron');app.setAppPath(__dirname);",
    "app.on('browser-window-created',(_,win)=>{win.show=win.focus=win.setFullScreen=()=>{};win.setFocusable(false);win.webContents.setBackgroundThrottling(false)});",
    "const RealDate=Date;globalThis.reviewTime="+base+";globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]))}static now(){return globalThis.reviewTime}};",
    "require('./main/app.cjs');"].join('\n'));
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:createRequire(import.meta.url)('electron'),env,
    args:['--lang=en-GB','--user-data-dir='+profile,path.join(tmp,'entry.cjs')]});
  page=await app.firstWindow();page.setDefaultTimeout(5200);
  page.on('pageerror',e=>log.errors.push(e.message));
  await page.context().setOffline(true);await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.setFixedTime(new Date(base));
  const size=async(width=1440,height=980)=>page.setViewportSize({width,height});
  await size();
  const panel=page.locator('.plan-panel'),list=panel.locator('.plan-compact-list');
  const btn=(name,root=page)=>root.getByRole('button',{name,exact:true});
  const dlg=()=>page.locator('dialog[open]').last();
  await panel.waitFor();
  await page.addStyleTag({path:path.join(here,'trial.css')});
  const disk=async()=>JSON.parse(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8'));
  const stable=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  };
  const refresh=async()=>{await page.evaluate(()=>window.lab.ctx.reloadWork());await stable()};
  const advance=async(time,date=day)=>{
    const at=instant(time,date);
    await page.clock.setFixedTime(new Date(at));
    await app.evaluate(({powerMonitor},t)=>{globalThis.reviewTime=t;powerMonitor.emit('resume')},at);
    await stable();
  };
  const op=async(action,data)=>{await page.evaluate(([action,data])=>window.lab.ctx.plans[action](data),[action,{operationId:uid(),...data}]);await stable()};
  const schedule=async(time,note,date=day,items=[])=>op('schedule',{newId:uid(),localTime:time,assignedAt:new Date(instant(time,date)).toISOString(),timeZone:zone,day:date,note,items});
  const target=p=>({planId:p.id,expectedRevision:p.revision});
  const look=async(value=true)=>{await page.evaluate(v=>{window.tryLook=v;window.lab.refresh()},value);await stable()};
  const appearance=async(theme='Classic Dark',density='Comfortable',textSize='Standard')=>{
    await page.evaluate(async data=>{const {ctx}=window.lab;const state=await window.itacan.settings(ctx.library.session,'save',data);ctx.install(state,'settings')},{theme,density,textSize});
    await stable();
  };
  const snapshot=async(name,scope=panel)=>{
    await page.mouse.move(1,1);await stable();
    const settings={path:path.join(output,name+'.png'),scale:'css',animations:'disabled'};
    if(scope===page)await page.screenshot({...settings,fullPage:true});else await scope.screenshot(settings);
    if(scope===panel)log.shots[name]=await panel.evaluate(measure);
    console.log('captured',name);
  };
  const pair=async(name,home=false)=>{
    for(const trial of [false,true]){
      await look(trial);
      await list.evaluate(n=>{document.activeElement.blur();n.scrollTop=0});
      const key=name+(trial?'-trial':'-current');
      await snapshot(key);
      if(home)await snapshot(key+'-home',page);
    }
  };
  const check=(name,value)=>{log.checks[name]=value;console.log(name,JSON.stringify(value).slice(0,320))};
  check('environment',{node:process.version,zone,...await app.evaluate(({BrowserWindow})=>({electron:process.versions.electron,visible:BrowserWindow.getAllWindows()[0].isVisible()})),...await page.evaluate(()=>({language:navigator.language,devicePixelRatio,zoneRenderer:Intl.DateTimeFormat().resolvedOptions().timeZone}))});
  assert.equal(log.checks.environment.visible,false);
  await refresh();await appearance();
  await exercise({app,page,panel,list,btn,dlg,stable,advance,refresh,op,schedule,target,look,appearance,snapshot,pair,check,log,disk,size,tasks,mixed,tomorrow,keys,dir,research,measure});
  assert.deepEqual(log.errors,[]);
  log.passed=true;
}catch(e){
  console.error(e);
  if(page)console.error(await page.evaluate(()=>[document.body.innerText.slice(-800),document.querySelector('dialog[open]')?.innerText]).catch(()=>null));
  process.exitCode=1;
}finally{
  await fs.writeFile(path.join(output,'observations.json'),JSON.stringify(log,null,2)+'\n');
  if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});
  if(path.dirname(tmp)===await fs.realpath(os.tmpdir()) && path.basename(tmp).startsWith('itacan-compact-review-'))
    await fs.rm(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
