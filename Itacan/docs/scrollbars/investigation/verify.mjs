// Run from Itacan. Isolated offline viewer check, geometry comparisons and source index.
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {_electron} from 'playwright-core'
import electron from 'electron'
const base=import.meta.dirname,out=path.resolve(process.argv[2]||path.join(base,'evidence'))
const json=async name=>JSON.parse(await fs.readFile(path.join(base,'evidence',name+'.json'),'utf8'))
const save=(name,data)=>fs.writeFile(path.join(out,name+'.json'),JSON.stringify(data,null,2))
await fs.mkdir(out,{recursive:true})
const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-review-'))
const log={errors:[],viewer:[],geometry:[],links:0}
let app
try {
 const entry=path.join(tmp,'verify.cjs')
 await fs.writeFile(entry,`const {app,BrowserWindow}=require('electron')
 app.whenReady().then(()=>{global.win=new BrowserWindow({show:false,focusable:false,skipTaskbar:true,width:1600,height:1200,webPreferences:{backgroundThrottling:false,offscreen:true}});win.loadURL('about:blank')})`)
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE
 app=await _electron.launch({executablePath:electron,args:['--user-data-dir='+path.join(tmp,'profile'),entry],env})
 const p=await app.firstWindow();p.setDefaultTimeout(5800)
 p.on('pageerror',e=>{log.errors.push(e.message);console.error(e.stack)})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1440,height:1050})
 await p.goto(pathToFileURL(path.join(base,'Review.html')).href)
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const choice=async (g,v)=>p.locator('#'+g+' [data-value="'+v+'"]').click()
 for(const width of [1440,1024,760,390]){
  await p.setViewportSize({width,height:1050})
  const size=await p.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth])
  assert.equal(...size)
  log.viewer.push(size)
 }
 await p.setViewportSize({width:1440,height:1050})
 await p.mouse.move(10,8)
 const snap=async name=>{
   await wait(210)
   const png=await p.screenshot({scale:'css'})
   if(process.argv.includes('--preview'))await fs.writeFile(path.join(out,name+'.png'),png)
   return p.evaluate(async bytes=>{
     const image=new Image();image.src='data:image/png;base64,'+bytes;await image.decode()
     const c=document.createElement('canvas');c.width=image.width;c.height=image.height
     const g=c.getContext('2d');g.drawImage(image,0,0)
     const e=document.querySelector('#tasks'),b=e.getBoundingClientRect()
     const x=Math.round(b.right)-16,y=Math.round(b.y)+18
     const row=Array.from({length:16},(_,i)=>g.getImageData(x+i,y,1,1).data[0])
     return {row,width:row.filter(v=>v!==row[15]).length,owner:e.className,start:b.x,end:b.right,ink:getComputedStyle(e).getPropertyValue('--sample-ink')}
   },png.toString('base64'))
 }
 const pos=async id=>p.locator('#'+id).boundingBox()
 const box=await pos('tasks'),x=box.x+box.width-8,y=box.y+18
 log.rest=await snap('viewer')
 await p.mouse.move(x-100,y+36);log.shown=await snap('visible')
 await p.mouse.move(x,y);log.hover=await snap('over')
 await p.mouse.down();log.held=await snap('grab')
 await p.mouse.move(x+18,y+165,{steps:5});await p.mouse.up()
 const top=id=>p.locator('#'+id).evaluate(e=>e.scrollTop)
 log.drag=await top('tasks')
 assert(log.drag>0)
 assert.deepEqual([log.rest.width,log.shown.width,log.hover.width,log.held.width],[0,4,7,7])
 assert(log.held.row[7]<log.hover.row[7])
 await p.mouse.move(12,10)
 await wait(950)
 assert(!await p.locator('.moving').count())
 await p.locator('#agenda').focus();await p.keyboard.press('PageDown');await wait(400)
 log.key=await top('agenda');assert(log.key>0)
 const inner=await pos('inner');await p.mouse.move(inner.x+21,inner.y+15)
 assert(await p.locator('#inner.inside').count());assert(!await p.locator('#nest.inside').count())
 await p.mouse.wheel(0,66);await wait(240);log.inner=await top('inner');assert(log.inner>0)
 const wide=await pos('wide');await p.mouse.move(wide.x+18,wide.y+wide.height-8);await p.mouse.down()
 await p.mouse.move(wide.x+139,wide.y+wide.height-8,{steps:6});await p.mouse.up()
 log.horizontal=await p.locator('#wide').evaluate(e=>e.scrollLeft);assert(log.horizontal>0)
 await p.locator('#sparse').click()
 const short=await p.locator('.panels .scroll').evaluateAll(es=>es.map(e=>e.scrollHeight-e.clientHeight))
 assert(short.every(n=>n===0))
 await p.locator('#sparse').click()
 await p.locator('#place').selectOption('inside');log.innerFrame=await pos('tasks')
 await p.locator('#place').selectOption('edge')
 for(const tone of ['dark','light']){
   await choice('theme',tone)
   for(const state of ['rest','shown','hover','held','native','live'])await choice('modes',state)
   for(const v of await p.locator('#capture option').evaluateAll(es=>es.map(e=>e.value))){
     await p.locator('#capture').selectOption(v)
     await p.locator('img').evaluate(i=>i.decode())
     log.captures=(log.captures||0)+1
   }
 }
 await p.emulateMedia({reducedMotion:'reduce'})
 assert.equal(await p.locator('#agenda').evaluate(e=>getComputedStyle(e).transitionDuration),'0s')
 await p.emulateMedia({forcedColors:'active'})
 await p.locator('#warning').waitFor({state:'visible'})
 assert.equal(await p.locator('#tasks').evaluate(e=>e.offsetWidth-e.clientWidth),15)
 await p.emulateMedia({forcedColors:'none',reducedMotion:'no-preference'})
 const themes=await fs.readFile('renderer/ui/themes.css','utf8')
 await p.locator('#warning').waitFor({state:'hidden'})
 for(const summary of await p.locator('details > summary').all()){
   await summary.click()
   assert(await summary.evaluate(el=>el.parentElement.open))
 }
 assert.equal(await p.locator('details[open]').count(),3)
 await p.goto('about:blank')
 await p.setContent('<style>'+themes+'</style><body></body>')
 log.contrast=await p.evaluate(()=>{
   const root=document.documentElement,c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
   const role=name=>getComputedStyle(root).getPropertyValue('--'+name).trim()
   const rgb=color=>{c.fillStyle=color;c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data].slice(0,3)}
   const lum=v=>v.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)
   const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
   const rows=[]
   for(const theme of ['Classic Light','Classic Dark'])for(const accent of ['Theme default','Forest','Blue','Plum','Amber']){
     Object.assign(root.dataset,{theme,accent,scheme:theme.endsWith('Dark')?'dark':'light'})
     const faces=[rgb(role('control-line')),rgb(role('muted')),rgb('color-mix(in srgb,'+role('ink')+','+role('muted')+')')]
     const pairs={}
     for(const key of ['paper','panel','card','field','button','floating','menu','tint'])pairs[key]=faces.map(f=>ratio(lum(f),lum(rgb(role(key)))))
     rows.push({theme,accent,faces,pairs})
   }
   return rows
 })
 assert(log.contrast.every(x=>Math.min(...Object.values(x.pairs).flat())>=3))
 const home=await json('home')
 for(const s of home.samples.filter(s=>s.trial==='current')){
   const trials=home.samples.filter(t=>t.width===s.width&&t.theme===s.theme&&['edge','pay','match'].includes(t.trial))
   for(const t of trials){
     for(const k of ['head','columns','view'])assert.deepEqual(s[k],t[k])
     for(const a of ['agenda','plan','tasks'])for(const k of ['panel','child','footer','end','top','x','y'])assert.deepEqual(s[a][k],t[a][k])
   }
   log.geometry.push([s.width,s.theme,trials.length])
 }
 const native=await json('native')
 assert(native.drag.top>0&&native.track.top>0&&native.marginDrag[2]>0&&native.rows.beyond.v.includes(34))
 assert.equal(native.rows.normal.extent,24)
 assert(!home.errors.length&&!log.errors.length)
 console.log(log.contrast.filter(x=>x.accent==='Theme default').map(v=>[v.faces,v.pairs.panel,Math.min(...Object.values(v.pairs).flat())]))
 const sources=[]
 for(const file of (await fs.readdir('renderer',{recursive:true})).sort()){
   if(!/\.(css|js|html|mjs)$/.test(file))continue
   const bytes=await fs.readFile(path.join('renderer',file))
   const hits=bytes.toString().split(/\r?\n/).flatMap((line,i)=>/overflow|scroll|gutter|overscroll|textarea|popover|<dialog/i.test(line)?[[i+1,line.trim()]]:[])
   sources.push({file:file.replaceAll('\\','/'),sha256:createHash('sha256').update(bytes).digest('hex'),hits})
 }
 await save('sources',sources)
 log.files=sources.length
 for(const file of await fs.readdir(base)){
   if(!file.endsWith('.md')&&!file.endsWith('.html'))continue
   const data=await fs.readFile(path.join(base,file),'utf8')
   const re=file.endsWith('.md')?/\]\(([^)]+)\)/g:/(?:href|src)="([^"]+)"/g
   for(const [,link] of data.matchAll(re)){
     if(/^(?:https?:|#)/.test(link))continue
     const [local,frag]=link.split('#')
     const target=path.resolve(base,decodeURIComponent(local))
     if(target!==path.join(out,'verification.json'))await fs.access(target)
     if(/^L\d+$/.test(frag||''))assert((await fs.readFile(target,'utf8')).split('\n').length>=Number(frag.slice(1)),link)
     log.links++
   }
 }
 await save('verification',log)
 console.log('passed',log.captures,log.geometry,log.links,log.files,log.contrast.filter(x=>x.accent==='Theme default').map(v=>[v.faces,v.pairs.panel,Math.min(...Object.values(v.pairs).flat())]))
}finally{
 await app?.close()
 if(path.dirname(tmp)===await fs.realpath(os.tmpdir()) && path.basename(tmp).startsWith('itacan-review-'))await fs.rm(tmp,{recursive:true,force:true})
}
