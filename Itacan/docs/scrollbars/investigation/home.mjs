// Isolated analogue of docs/compact-plan-investigation/trial.mjs, without renderer hooks.
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {randomUUID as uid} from 'node:crypto'
import {build} from 'esbuild'
import { _electron } from 'playwright-core'
import electron from 'electron'
import {openLibrary} from '../../../main/library.cjs'
import {LibraryWork} from '../../../main/work.cjs'
const out=path.resolve(process.argv[2]||path.join(import.meta.dirname,'evidence'))
const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-home-bars-'))
const profile=path.join(tmp,'profile'),dir=path.join(tmp,'Library'),pub=path.join(tmp,'public')
let app
const log={samples:[],errors:[]}
try {
  for(const p of [out,profile,dir,pub])await fs.mkdir(p,{recursive:true})
  for(const name of ['main','contracts'])await fs.cp(name,path.join(tmp,name),{recursive:true})
  await fs.cp('assets',path.join(pub,'assets'),{recursive:true})
  await fs.copyFile('renderer/index.html',path.join(pub,'index.html'))
  await build({entryPoints:['renderer/app.js'],outdir:pub,bundle:true,format:'esm',splitting:true,
    chunkNames:'chunks/[name]-[hash]',assetNames:'fonts/[name]-[hash]',loader:{'.woff2':'file','.woff':'file','.ttf':'file'},
    external:['/assets/*'],minify:true,legalComments:'eof'})
  const base=+new Date(2026,11,15,9)
  const lib=await openLibrary(dir,true),store=new LibraryWork(lib,undefined,{now:()=>base})
  const owner=await lib.create('Projects','Field notes','folder')
  const location=await lib.create(owner,'Winter survey','note','Morning route')
  const items=[]
  for(const title of ['Confirm the meeting point','Check the route along the river','Reserve the reading room','Call the survey team','Review the December map','Send the visit schedule','Collect the archive prints','Check the map references','Prepare notes for the afternoon visit','Sort the field photographs','Label the samples','Return the keys','Update the reading list','Review the field notes','Record travel expenses']) {
    const s=await store.command('task','save',{title,owner,location,due:'2026-12-15',dueTime:String(10+Math.floor(items.length/2)).padStart(2,'0')+':'+(items.length%2?'30':'00')})
    items.push({kind:'task',ref:s.tasks.find(t=>t.title===title).id})
  }
  await store.command('plan','start',{newId:uid(),operationId:uid(),note:'Morning fieldwork',items:items.slice(0,11)})
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}))
  const entry=path.join(tmp,'entry.cjs')
  await fs.writeFile(entry,[
    "const {app}=require('electron');app.setAppPath(__dirname);",
    "app.on('browser-window-created',(_,win)=>{win.show=win.focus=win.setFullScreen=()=>{};win.setOpacity(0);win.setSkipTaskbar(true);win.setFocusable(false);win.webContents.setBackgroundThrottling(false)});",
    "const RealDate=Date;globalThis.reviewTime="+base+";globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]))}static now(){return globalThis.reviewTime}};",
    "require('./main/app.cjs');"].join('\n'))
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-GB','--user-data-dir='+profile,entry]})
  const p=await app.firstWindow();p.setDefaultTimeout(7500)
  p.on('pageerror',e=>log.errors.push(e.message))
  await p.context().setOffline(true);await p.emulateMedia({reducedMotion:'reduce'})
  await p.clock.setFixedTime(new Date(base))
  await p.setViewportSize({width:1440,height:1040})
  await p.locator('.plan-compact-list.has-overflow').waitFor()
  log.runtime=await app.evaluate(({BrowserWindow})=>[process.versions.electron,process.versions.chrome,...BrowserWindow.getAllWindows().map(w=>({visible:w.isVisible(),focused:w.isFocused(),focusable:w.isFocusable(),opacity:w.getOpacity()}))])
  const group=':is(.task-list,.event-agenda-list,.plan-compact-list)'
  await p.addStyleTag({content:`
    [data-trial="none"] ${group}{scrollbar-width:none}
    [data-trial="all-none"] :is(#view,.task-list,.event-agenda-list,.plan-compact-list){scrollbar-width:none}
    :root{--lane:16px}
    [data-trial="match"]{--lane:15px}
    [data-trial="pay"] :is(.task-list,.event-agenda-list){margin-right:-1px}
    [data-trial="pay"] .plan-compact-list.has-overflow{margin-inline:-1px}
    [data-trial="edge"] :is(.task-list,.event-agenda-list){margin-right:-14px;padding-right:13px}
    [data-trial="edge"] .plan-panel-body:has(.plan-compact-list.has-overflow){margin-inline:-14px}
    [data-trial="edge"] .plan-compact-list.has-overflow{padding-inline:13px}
    :is([data-trial=match],[data-trial=raw],[data-trial=pay],[data-trial=edge]) ${group}::-webkit-scrollbar{width:var(--lane);background:transparent}
    :is([data-trial=match],[data-trial=raw],[data-trial=pay],[data-trial=edge]) ${group}::-webkit-scrollbar-button{display:none}
    :is([data-trial=match],[data-trial=raw],[data-trial=pay],[data-trial=edge]) ${group}::-webkit-scrollbar-thumb{min-height:24px;
      background-color:var(--trial-paint,var(--control-line));background-clip:padding-box;border:solid transparent;
      border-width:0 6px 0 calc(var(--lane) - 6px - var(--face,4px));border-radius:var(--caps,8px / 2px)}
    :is([data-state-trial=held],[data-state-trial=hover]){--caps:6.5px 9.5px 9.5px 6.5px / 3.5px}
    [data-state-trial=rest]{--trial-paint:transparent}
    [data-state-trial=hover]{--trial-paint:var(--muted);--face:7px}
    [data-state-trial=held]{--trial-paint:color-mix(in srgb,var(--muted),var(--ink));--face:7px}
  `})
  const wait=()=>p.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<4;i++)await new Promise(r=>requestAnimationFrame(r))})
  for(const [width,theme,textSize,density] of [[1440,'Classic Light','Standard','Comfortable'],[1440,'Classic Dark','Standard','Comfortable'],[1070,'Classic Light','Extra large','Compact'],[752,'Classic Dark','Large','Comfortable'],[664,'Classic Light','Extra large','Compact']]){
    await p.setViewportSize({width,height:1040})
    await p.evaluate(data=>Object.assign(document.documentElement.dataset,data),{theme,scheme:theme.endsWith('Dark')?'dark':'light',textSize,density})
    for(const trial of ['current','match','raw','pay','edge','none','all-none']){
      for(const state of ['edge','pay'].includes(trial)?['visible','rest','hover','held']:['visible']){
        await p.evaluate(data=>Object.assign(document.documentElement.dataset,data),{trial,stateTrial:state})
        await wait()
        const sample=await p.evaluate(()=>{
          const q=s=>document.querySelector(s),box=e=>e.getBoundingClientRect()
          const rect=e=>e?[box(e).x,box(e).y,box(e).width,box(e).height]:null
          const one=(s,child)=>{
            const e=q(s),panel=e.closest('.panel'),item=e.querySelector(child)
            return {panel:rect(panel),list:rect(e),child:rect(item),end:item?box(panel).right-box(item).right:null,
              hit:document.elementsFromPoint(box(e).right-8,box(e).y+32).slice(0,3).map(n=>n.className),
              gutter:e.offsetWidth-e.clientWidth,inner:box(panel).right-box(e).right-1,style:getComputedStyle(e).scrollbarGutter,
              x:e.scrollWidth-e.clientWidth,y:e.scrollHeight-e.clientHeight,top:e.scrollTop,footer:rect(panel.querySelector('.plan-footer'))}
          }
          return {view:[q('#view').clientWidth,q('#view').scrollTop,q('#view').scrollWidth-q('#view').clientWidth],
            columns:getComputedStyle(q('.home-panels')).gridTemplateColumns,agenda:one('.event-agenda-list','.agenda-entry'),
            plan:one('.plan-compact-list','.plan-card-items'),tasks:one('.task-list','.task-row-date'),head:rect(q('.task-list').closest('.panel').querySelector('.panel-actions'))}
        })
        log.samples.push({width,theme,textSize,density,trial,state,...sample})
        if(width===1440 && ['current','pay','edge'].includes(trial) ){
          const [x,y,w,h]=sample.agenda.panel
          const [u,v,a,b]=sample.tasks.panel
          await p.screenshot({path:path.join(out,'home-'+theme.split(' ')[1].toLowerCase()+'-'+trial+(state==='visible'?'':'-'+state)+'.png'),clip:{x:Math.floor(x)-3,y:Math.floor(y)-3,width:Math.ceil(u+a-x)+6,height:Math.ceil(h)+6},scale:'css'})
        }
      }
    }
    console.log(width,theme)
  }
  console.log(log.runtime,log.errors,log.samples[0])
  log.dynamic=[]
  await p.setViewportSize({width:1440,height:1040})
  await p.evaluate(()=>Object.assign(document.documentElement.dataset,{theme:'Classic Light',scheme:'light',textSize:'Standard',density:'Comfortable',stateTrial:'visible',trial:'edge'}))
  await wait()
  const capture=async (change)=>{
    await wait()
    log.dynamic.push(await p.evaluate(change=>{
      const list=document.querySelector('.plan-compact-list'),card=list.firstElementChild,box=e=>e.getBoundingClientRect()
      return {change,overflow:list.classList.contains('has-overflow'),client:list.clientWidth,gutter:list.offsetWidth-list.clientWidth,
        card:box(card).width,range:list.scrollHeight-list.clientHeight,tab:list.tabIndex,top:list.scrollTop}
    },change))
  }
  await p.evaluate(()=>{window.entries=[...document.querySelectorAll('.plan-card-items > li')];document.querySelector('.plan-compact-list').scrollTop=101})
  await capture('scrolled');await p.evaluate(()=>document.documentElement.dataset.stateTrial='held');await capture('held')
  await p.evaluate(()=>window.entries.slice(2).forEach(n=>n.remove()));await capture('two rows')
  await p.evaluate(()=>document.querySelector('.plan-card-items').append(...window.entries.slice(2)));await capture('restored')
  console.log(log.dynamic)
  await fs.writeFile(path.join(out,'home.json'),JSON.stringify(log,null,2))
} finally {
  await app?.close()
  if(path.dirname(tmp)===await fs.realpath(os.tmpdir()) && path.basename(tmp).startsWith('itacan-home-bars-'))await fs.rm(tmp,{recursive:true,force:true})
}
