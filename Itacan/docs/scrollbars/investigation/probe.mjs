// Standalone investigation only. Run from Itacan, with the locked development dependencies.
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { _electron } from 'playwright-core'
import electron from 'electron'
const here=import.meta.dirname, out=path.resolve(process.argv[2]||path.join(here,'evidence'))
const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-bar-'))
const log={};let app
try {
  await fs.mkdir(out,{recursive:true})
  const entry=path.join(tmp,'probe.cjs')
  await fs.writeFile(entry,`
    const {app,BrowserWindow}=require('electron')
    app.whenReady().then(()=>{global.win=new BrowserWindow({show:false,focusable:false,skipTaskbar:true,width:940,height:600,webPreferences:{backgroundThrottling:false,offscreen:true}})
    win.loadURL("about:blank")})
  `)
  const env={...process.env}; delete env.ELECTRON_RUN_AS_NODE
  app=await _electron.launch({executablePath:electron,args:['--user-data-dir='+path.join(tmp,'profile'),entry],env})
  const p=await app.firstWindow()
  p.setDefaultTimeout(4000)
  await p.context().setOffline(true)
  log.runtime=await app.evaluate(({nativeTheme,systemPreferences,BrowserWindow})=>({
    os:process.platform,electron:process.versions.electron,chrome:process.versions.chrome,visible:BrowserWindow.getAllWindows()[0].isVisible(),
    highContrast:nativeTheme.shouldUseHighContrastColors,forced:nativeTheme.inForcedColorsMode,
    appleDefaults:typeof systemPreferences.getUserDefault
  }))
  await p.setViewportSize({width:900,height:540})
  await p.setContent(`<!doctype html><style>
    *{box-sizing:border-box}body{margin:0;background:#eee}body::after{content:".";position:absolute;top:390px}
    div{width:160px;height:180px;background:#fff;overflow:auto;position:absolute;top:20px;scrollbar-gutter:stable}
    i{display:block;height:2600px;background:#fafafa}
    #normal{left:10px}#thin{left:190px;scrollbar-width:thin}#none{left:370px;scrollbar-width:none}
    #bar{left:550px}#mixed{left:730px;scrollbar-color:#555 transparent}
    #across{left:550px;top:230px;width:340px;height:110px}
    #across i{width:7000px;height:50px}
    .css::-webkit-scrollbar{width:16px;height:16px;background:transparent}
    .css::-webkit-scrollbar-button{display:none;width:0;height:0}
    .css::-webkit-scrollbar-track,.css::-webkit-scrollbar-corner{background:transparent}
    @property --paint{syntax:"<color>";inherits:true;initial-value:#888}
    .css{--paint:#888;transition:--paint 1s linear}
    .css.fade{--paint:transparent}
    .css::-webkit-scrollbar-thumb{
      min-height:24px;min-width:24px;background:var(--paint);background-clip:padding-box;
      border:solid transparent;border-width:0 6px;border-radius:8px / 2px;
      transition:background-color 1s linear,border-left-width 1s linear}
    .css::-webkit-scrollbar-thumb:horizontal{border-width:6px 0;border-radius:2px / 8px}
    .css::-webkit-scrollbar-thumb:hover{background-color:#555;border-left-width:3px;border-radius:6.5px 9.5px 9.5px 6.5px / 3.5px}
    .css::-webkit-scrollbar-thumb:horizontal:hover{border-width:3px 0 6px;border-radius:3.5px / 6.5px 6.5px 9.5px 9.5px}
    .css::-webkit-scrollbar-thumb:active{background-color:#222}
    .css::-webkit-scrollbar-thumb:vertical:active{border-left-width:3px}
    #across{scrollbar-gutter:auto}
    #unset{left:190px;top:230px}
    #unset::-webkit-scrollbar{background:transparent}
    #unset::-webkit-scrollbar-thumb{background:#777}
    #unset::-webkit-scrollbar-button{display:none}
    #vertical{left:370px;top:230px}
    #vertical::-webkit-scrollbar{width:16px}
    #vertical::-webkit-scrollbar-thumb:vertical{background:#777;border:solid transparent;border-width:0 6px;background-clip:padding-box;border-radius:8px / 2px}
    #tiny{left:10px;top:240px;height:25px}#tiny i{height:400px}
    </style>
    <div id="normal"><i></i></div><div id="thin"><i></i></div><div id="none"><i></i></div>
    <div id="bar" class="css"><i></i></div><div id="mixed" class="css"><i></i></div>
    <div id="across" class="css"><i></i></div><div id="unset"><i></i></div><div id="vertical"><i></i></div><div id="tiny" class="css"><i></i></div>`)
  log.features=await p.evaluate(()=>({
    dpr:devicePixelRatio,scrollend:'onscrollend' in document,
    css:Object.fromEntries(['scrollbar-width:4px','scrollbar-width:thin','scrollbar-color:gray transparent','scrollbar-gutter:stable both-edges','overflow:overlay','selector(::-webkit-scrollbar-thumb:active)','selector(::scrollbar-thumb)','selector(:scrolling)'].map(s=>[s,CSS.supports(s)])),
    media:Object.fromEntries(['forced-colors:active','prefers-reduced-motion:reduce','prefers-contrast:more','prefers-reduced-transparency:reduce','overflow-block:scroll','prefers-scrollbars:always'].map(s=>[s,matchMedia('('+s+')').matches]))
  }))
  const measures=()=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('div')].map(e=>[e.id,[e.offsetWidth-e.clientWidth,e.offsetHeight-e.clientHeight,e.scrollTop,e.scrollLeft]])))
  const delay=t=>new Promise(r=>setTimeout(r,t))
  log.initial=await measures()
  log.rows={}
  async function shot(name,y=32) {
    await delay(50)
    console.log('sampling',name)
    await p.evaluate(()=>document.body.style.color='rgb('+Math.floor(Math.random()*255)+' 0 0)')
    const b=await p.screenshot({clip:{x:0,y:0,width:900,height:360},scale:'css'})
    await fs.writeFile(path.join(out,name+'.png'),b)
    log.rows[name]=await p.evaluate(async([data,y])=>{
      const img=new Image(); img.src='data:image/png;base64,'+data;await img.decode()
      const c=document.createElement('canvas');c.width=900;c.height=360
      const g=c.getContext('2d');g.drawImage(img,0,0)
      const pixel=(x,y)=>g.getImageData(x,y,1,1).data[0]
      return {caps:Array.from({length:4},(_,j)=>Array.from({length:7},(_,i)=>pixel(697+i,j+20))),v:Array.from({length:16},(_,i)=>pixel(694+i,y)),h:Array.from({length:16},(_,i)=>pixel(562,324+i)),
        extent:Array.from({length:180},(_,i)=>pixel(701,i+20)).filter(n=>n<250).length,
        left:bar.clientWidth,top:bar.scrollTop,paint:getComputedStyle(bar).getPropertyValue('--paint')}
    },[b.toString('base64'),y])
  }
  await p.evaluate(()=>{
    window.events=[]
    for(const ev of ['pointerenter','pointerleave','pointerdown','mousedown','pointerup','mouseup','pointercancel','scroll','scrollend'])bar.addEventListener(ev,e=>events.push(e.type))
  })
  await shot('normal')
  await p.mouse.move(695,32);await shot('edge')
  await p.mouse.move(702,32);await delay(1020);await shot('hover')
  await p.mouse.down();await shot('press')
  await p.mouse.move(746,90,{steps:5});await shot('outside',90)
  await p.mouse.move(746,235,{steps:5});await delay(220)
  await shot('beyond',188)
  await p.mouse.up();await delay(160)
  log.drag=await p.evaluate(()=>({events:events.splice(0),top:bar.scrollTop}))
  await p.mouse.move(400,200);await delay(520)
  await p.evaluate(()=>bar.scrollTop=0);await delay(320)
  log.beforeTrack=await p.evaluate(()=>({events:events.splice(0),top:bar.scrollTop}))
  await p.mouse.move(702,132);await delay(100); await p.mouse.down();await delay(65);await p.mouse.up();await delay(450)
  log.track=await p.evaluate(()=>({events:events.splice(0),top:bar.scrollTop}))
  await p.evaluate(()=>bar.scrollTop=0)
  await delay(500);await p.mouse.move(695,32);await p.mouse.down();await p.mouse.move(695,80,{steps:5});await p.mouse.up()
  await delay(260);log.marginDrag=(await measures()).bar
  await p.mouse.move(562,332);await shot('horizontal')
  await p.mouse.move(475,375);await p.evaluate(()=>{bar.scrollTop=0;bar.classList.add('fade')})
  await delay(400);await shot('half');await delay(650);await shot('hidden')
  await p.evaluate(()=>{bar.classList.remove('fade');bar.style.scrollbarWidth='none';normal.style.overflow='overlay';normal.style.scrollbarGutter='auto'})
  log.toggle=await measures()
  await p.evaluate(()=>{bar.style.scrollbarWidth='auto';bar.classList.remove('fade');bar.scrollTop=0;bar.firstChild.style.height='75px';thin.style.scrollbarGutter='stable both-edges'})
  await delay(1100);log.short=await measures();await shot('short')
  await p.evaluate(()=>{bar.firstChild.style.height='2600px';bar.style.scrollbarGutter='stable both-edges'})
  await delay(100);log.both=await measures()
  await p.evaluate(()=>{bar.style.scrollbarGutter='stable';bar.style.zoom=1.25})
  await delay(100);log.fractional=await measures()
  await p.evaluate(()=>bar.style.zoom=1)
  await p.evaluate(()=>{bar.style.scrollbarWidth='auto';bar.classList.remove('fade')})
  await delay(1100)
  await p.emulateMedia({forcedColors:'active',reducedMotion:'reduce'})
  log.emulation=await p.evaluate(()=>[matchMedia('(forced-colors: active)').matches,matchMedia('(prefers-reduced-motion: reduce)').matches])
  await shot('forced')
  await fs.writeFile(path.join(out,'native.json'),JSON.stringify(log,null,2))
  console.log(log.runtime,log.beforeTrack,log.track,log.marginDrag,log.rows.normal,log.rows.edge,log.initial)
} finally {
  await app?.close()
  if(path.dirname(tmp)===await fs.realpath(os.tmpdir()) && path.basename(tmp).startsWith('itacan-bar-')) await fs.rm(tmp,{recursive:true,force:true})
}
