// Run from Itacan after node scripts/build.mjs. Optional --evidence saves captures.
// Reuse the investigation's 15-task, active Plan fixture for direct comparison.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {randomUUID as uid} from 'node:crypto'
import { _electron } from 'playwright-core'
import electron from 'electron'
import {openLibrary} from '../main/library.cjs'
import {LibraryWork} from '../main/work.cjs'
const evidence=process.argv.includes('--evidence')
const out=path.resolve('docs/scrollbars/implementation')
const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-home-bars-'))
const profile=path.join(tmp,'profile'),dir=path.join(tmp,'Library')
let app
const log={samples:[],errors:[]}
try {
  for(const p of [profile,dir,...(evidence?[out]:[])])await fs.mkdir(p,{recursive:true})
  const base=+new Date(2026,11,15,9)
  const lib=await openLibrary(dir,true),store=new LibraryWork(lib,undefined,{now:()=>base})
  const owner=await lib.create('Projects','Field notes','folder')
  const location=await lib.create(owner,'Winter survey','note','Morning route')
  for(let i=0;i<10;i++)await store.command('inbox','add',{text:'Field observation '+i})
  for(let i=0;i<12;i++)await lib.create(owner,'Visit '+i,'folder')
  const items=[]
  for(const title of ['Confirm the meeting point','Check the route along the river','Reserve the reading room','Call the survey team','Review the December map','Send the visit schedule','Collect the archive prints','Check the map references','Prepare notes for the afternoon visit','Sort the field photographs','Label the samples','Return the keys','Update the reading list','Review the field notes','Record travel expenses']) {
    const s=await store.command('task','save',{title,owner,location,due:'2026-12-15',dueTime:String(10+Math.floor(items.length/2)).padStart(2,'0')+':'+(items.length%2?'30':'00')})
    items.push({kind:'task',ref:s.tasks.find(t=>t.title===title).id})
  }
  await store.command('plan','start',{newId:uid(),operationId:uid(),note:'Morning fieldwork',items:items.slice(0,11)})
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}))
  const entry=path.join(tmp,'entry.cjs')
  await fs.writeFile(entry,[
    "const {app}=require('electron');app.setAppPath(process.env.ITACAN_BUILD);",
    "app.on('browser-window-created',(_,win)=>{win.show=win.focus=win.setFullScreen=()=>{};win.setOpacity(0);win.setIgnoreMouseEvents(true);win.setSkipTaskbar(true);win.setFocusable(false);win.webContents.setBackgroundThrottling(false)});",
    "const RealDate=Date;globalThis.reviewTime="+base+";globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]))}static now(){return globalThis.reviewTime}};",
    "require(process.env.ITACAN_BUILD+'/main/app.cjs');"].join('\n'))
  const env={...process.env,ITACAN_BUILD:path.resolve('build/app')};delete env.ELECTRON_RUN_AS_NODE
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-GB','--user-data-dir='+profile,entry]})
  const p=await app.firstWindow();p.setDefaultTimeout(7500)
  p.on('pageerror',e=>log.errors.push(e.message))
  await p.context().setOffline(true);await p.emulateMedia({reducedMotion:'reduce'})
  await p.clock.setFixedTime(new Date(base))
  await p.setViewportSize({width:1440,height:1040})
  await p.locator('.plan-compact-list.has-overflow').waitFor()
  log.runtime=await app.evaluate(({BrowserWindow})=>[process.versions.electron,process.versions.chrome,...BrowserWindow.getAllWindows().map(w=>({visible:w.isVisible(),focused:w.isFocused(),focusable:w.isFocusable(),opacity:w.getOpacity()}))])
  const wait=ms=>p.waitForTimeout(ms)
  const settle=()=>p.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r))})
  const policy=async value=>{
    await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.send('scrollbar-policy',value),value)
    await p.waitForFunction(mode=>(document.documentElement.dataset.scrollbars||'native')===mode,value)
    await settle()
  }
  await settle()
  const state=()=>p.evaluate(()=>[document.documentElement.dataset.scrollbars,getComputedStyle(document.documentElement).getPropertyValue('--scrollbar-extra'),[...document.querySelectorAll('.scroll-visible')].map(e=>e.className)])
  log.initial=await state()
  console.log('Initial policy',log.initial,log.runtime,log.errors)
  if(log.initial[0]!=='auto')await policy('auto')
  const box=s=>p.locator(s).first().boundingBox()
  const tasks='.task-list',plan='.plan-compact-list'
  const move=async s=>{const b=await box(s);await p.mouse.move(b.x+52,b.y+80)}
  const widths=await box(tasks)
  const x=widths.x+widths.width-8,y=widths.y+18
  async function shot(name,dy=0){
    await settle();await wait(200)
    const a=await box('.calendar-panel'),t=await box('.task-list')
    const clip={x:Math.floor(a.x)-3,y:Math.floor(a.y)-3,width:Math.floor(t.x+t.width-a.x)+8,height:Math.round(a.height)+6}
    const data=await p.screenshot({clip,scale:'css'})
    if(evidence)await fs.writeFile(path.join(out,name+'.png'),data)
    const sample=await app.evaluate(({nativeImage},s)=>{
      const img=nativeImage.createFromDataURL('data:image/png;base64,'+s.bytes)
      const row=img.crop({x:s.x,y:s.y,width:16,height:1}).toBitmap()
      return Array.from({length:16},(_,i)=>row[i*4+2])
    },{bytes:data.toString('base64'),x:Math.round(t.x+t.width)-16-clip.x,y:Math.round(t.y)+18+dy-clip.y})
    const info={name,row:sample,width:sample.filter(v=>v!==sample.at(-1)).length,state:await state()}
    log.samples.push(info)
    return info
  }
  const top=()=>p.locator(tasks).evaluate(e=>e.scrollTop)
  const rewind=async()=>{await p.locator(tasks).evaluate(e=>e.scrollTop=0);await settle()}
  const outside=async()=>{const b=await box('#capture-bar');await p.mouse.move(50,b.y+5)}
  const active=()=>p.evaluate(()=>[...document.querySelectorAll('.scroll-visible')].map(e=>e.classList[0]))
  const duration=()=>p.locator(tasks).evaluate(e=>getComputedStyle(e).transitionDuration)
  const atRest=async()=>{await outside();await policy('always');await rewind();await policy('auto')}
  for(const [scheme,tones] of [['light',[136,102,68]],['dark',[121,160,192]]]){
    await p.evaluate(scheme=>Object.assign(document.documentElement.dataset,{theme:'Classic '+(scheme==='dark'?'Dark':'Light'),scheme}),scheme)
    await atRest()
    assert.deepEqual(await active(),[])
    assert.equal(await duration(),'0s')
    for(const [i,name] of ['rest','visible','hover','held'].entries()){
      if(i===1)await move(tasks)
      if(i===2)await p.mouse.move(x,y)
      if(i===3)await p.mouse.down()
      const {width,row}=await shot(scheme+'-'+name)
      assert.equal(width,[0,4,7,7][i],scheme+' '+name+' '+row)
      if(i){
        assert.deepEqual(row.slice(10-width,10),Array(width).fill(tones[i-1]))
        assert.deepEqual(await active(),['task-list'])
      }
    }
    await p.mouse.move(x+20,y+130,{steps:6})
    const held=await shot(scheme+'-drag',130)
    assert.deepEqual(held.row.slice(3,10),Array(7).fill(tones[2]))
    await p.mouse.up()
    await wait(200)
    log[scheme+'Drag']=await top()
    assert.ok(log[scheme+'Drag']>0)
    await wait(650)
    log.afterDrag=await active()
    assert.ok(!log.afterDrag.includes('task-list'))
  }
  await outside();await policy('always');await rewind()
  assert.equal((await shot('dark-always')).width,4)
  // Force the minimum on the same native port without changing its layout.
  await p.locator(tasks).evaluate(e=>e.lastElementChild.style.minHeight='9000px')
  await settle()
  const t=await box(tasks)
  const strip=await p.screenshot({clip:{x:Math.round(t.x+t.width)-9,y:Math.round(t.y),width:1,height:64},scale:'css'})
  log.minimum=await app.evaluate(({nativeImage},bytes)=>{
    const row=nativeImage.createFromDataURL('data:image/png;base64,'+bytes).toBitmap()
    return Array.from({length:64},(_,i)=>row[4*i]).filter(v=>v>70).length
  },strip.toString('base64'))
  assert.equal(log.minimum,24)
  await p.locator(tasks).evaluate(e=>e.lastElementChild.style.removeProperty('min-height'))
  await atRest()
  await p.mouse.click(x,widths.y+widths.height-18)
  await wait(360)
  log.track=await top()
  assert.ok(log.track>0)
  const offset=await top()
  await policy('always')
  assert.equal(await top(),offset)
  await policy('native')
  assert.equal(await top(),offset)
  assert.equal(await p.locator(tasks).evaluate(e=>e.offsetWidth-e.clientWidth),15)
  await policy('auto')
  assert.equal(await top(),offset)
  await atRest()
  await p.locator(tasks).evaluate(e=>e.scrollTop=35)
  await settle()
  assert.deepEqual(await active(),[])
  await rewind()
  await p.emulateMedia({reducedMotion:'no-preference'})
  await move(plan);await settle()
  assert.deepEqual(await active(),['plan-compact-list'])
  await move(tasks);await settle()
  assert.deepEqual(await active(),['task-list'])
  assert.equal(await duration(),'0.1s')
  await outside();await settle()
  assert.deepEqual(await active(),[])
  assert.equal(await duration(),'0.15s')
  await move(tasks)
  await p.locator(tasks).evaluate(e=>{
    const observer=new MutationObserver(()=>{
      if(!e.classList.contains('scroll-visible')){
        window.elapsed=performance.now()-window.movement;observer.disconnect()
      }
    })
    observer.observe(e,{attributes:true,attributeFilter:['class']})
    for(const type of ['scroll','scrollend'])e.addEventListener(type,()=>window.movement=performance.now())
  })
  await p.mouse.wheel(0,125)
  await p.waitForFunction(()=>window.movement)
  await outside()
  await wait(350)
  assert.deepEqual(await active(),['task-list'])
  await p.waitForFunction(()=>window.elapsed)
  log.hold=await p.evaluate(()=>window.elapsed)
  assert.ok(log.hold>=625 && log.hold<850,'hold '+log.hold)
  await wait(200)
  await rewind()
  await p.locator(tasks+' button').first().focus()
  await p.keyboard.press('PageDown')
  await wait(850)
  log.keyboard={top:await top(),owner:await active()}
  assert.ok(log.keyboard.top>0,JSON.stringify(log.keyboard))
  assert.deepEqual(log.keyboard.owner,['task-list'])
  await p.evaluate(()=>document.activeElement.blur())
  await p.evaluate(()=>document.documentElement.dataset.motion='Reduced')
  await settle()
  assert.equal(await duration(),'0s')
  await p.evaluate(()=>document.documentElement.dataset.motion='System')
  await p.emulateMedia({forcedColors:'active'})
  await p.waitForFunction(()=>!document.documentElement.dataset.scrollbars)
  assert.equal(await p.locator(tasks).evaluate(e=>e.offsetWidth-e.clientWidth),15)
  await p.emulateMedia({forcedColors:'none',reducedMotion:'reduce'})
  await p.waitForFunction(()=>document.documentElement.dataset.scrollbars==='auto')
  await atRest()
  console.log('Interaction',log.lightDrag,log.darkDrag,log.track,log.hold,log.keyboard)
  // Compare unchanged content boxes to the checked-in, pre-integration captures.
  const baseline=JSON.parse(await fs.readFile('docs/scrollbars/investigation/evidence/home.json','utf8'))
  // The investigation captured local styling that is independent of the
  // scrollbar change. Reproduce its dimensions only for this comparison.
  await p.evaluate(()=>{
    const sheet=new CSSStyleSheet()
    sheet.replaceSync(':root{--panel-rule-thickness:0px}.plan-compact[data-state=active] .plan-card-note{font:var(--type-section)}.panel-actions .button .icon{--icon-size:var(--panel-identity-icon-size)}')
    document.adoptedStyleSheets.push(sheet)
    window.fixtureStyle=sheet
  })
  log.geometry=[]
  for(const entry of baseline.samples.filter(s=>s.trial==='current')){
    const {width,theme,textSize,density}=entry
    await p.setViewportSize({width,height:1040})
    await p.evaluate(data=>Object.assign(document.documentElement.dataset,data),{theme,scheme:theme.endsWith('Dark')?'dark':'light',textSize,density})
    await settle()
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
    const props=['agenda','tasks','plan']
    const rects=o=>[...o.head,...o.view.slice(1),...props.flatMap(k=>[...o[k].panel,...o[k].child||[],o[k].end,o[k].x,o[k].y,...o[k].footer||[]])]
    const before=rects(entry),after=rects(sample)
    const delta=Math.max(...before.map((v,i)=>Math.abs(v-after[i])))
    log.geometry.push({width,theme,textSize,density,delta,columns:sample.columns,
      lanes:props.map(k=>sample[k].gutter),inside:props.map(k=>sample[k].inner)})
    if(delta>.05 || sample.columns!==entry.columns)console.log({entry,sample})
    assert.equal(sample.columns,entry.columns)
    assert.ok(delta<=.05,JSON.stringify(log.geometry.at(-1)))
  }
  assert.equal(log.geometry.length,5)
  await p.evaluate(()=>{
    document.adoptedStyleSheets=document.adoptedStyleSheets.filter(s=>s!==window.fixtureStyle)
    delete window.fixtureStyle
  })
  console.log('Baseline',log.geometry.map(g=>[g.width,g.delta]))
  // Probe real windows with the same records, alternating UA and enhanced
  // modes. Measure the controls and the frame, independent of lane placement.
  const open=name=>p.locator('#capture-bar [aria-label="'+name+'"]').click()
  const close=async()=>{await p.locator('dialog[open] [aria-label="Close dialog"]').last().click();await settle()}
  const inspect=selector=>p.locator(selector).evaluate(node=>{
    const rect=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}
    const b=node.getBoundingClientRect(),s=getComputedStyle(node)
    const targets=[...node.querySelectorAll('button,textarea,select,input,[role=option]')].filter(n=>n.getClientRects().length)
    const lane=node.offsetWidth-node.clientWidth-parseFloat(s.borderLeftWidth)-parseFloat(s.borderRightWidth)
    const edge=b.right-lane-parseFloat(s.borderRightWidth)
    return {box:rect(node.closest('dialog')||node),count:targets.length,targets:targets.flatMap(n=>{
      // Full-row commands redistribute their trailing clickable inset.
      if(n.closest('.destination-picker'))return [rect(n)[0],rect(n)[1],rect(n)[3],...rect(n.querySelector('[data-intent=discloseClosed]')||n.firstElementChild)]
      if(n.matches('.inbox-row'))return [...rect(n.querySelector('time')),...rect(n.querySelector('.inbox-item-title'))]
      return rect(n)
    }),range:node.scrollHeight-node.clientHeight,
      spill:node.scrollWidth-node.clientWidth,lane,clearance:Math.min(...targets.map(n=>edge-n.getBoundingClientRect().right))}
  })
  log.windows=[]
  const compare=async selector=>{
    await policy('native')
    const a=await inspect(selector)
    await policy('always')
    const b=await inspect(selector)
    const delta=Math.max(...[...a.box,...a.targets].map((v,i)=>Math.abs(v-[...b.box,...b.targets][i])))
    const row={selector,delta,range:b.range,lane:b.lane,clearance:b.clearance,targets:b.count}
    log.windows.push(row)
    if(delta>.05 || b.spill || a.range!==b.range)console.log(selector,a,b)
    console.log('Window',Object.values(row))
    assert.ok(delta<=.05 && b.spill===0 && a.range===b.range && b.targets.length>0,selector)
    if(b.range)assert.ok(b.lane===16 && b.clearance>=4,selector)
    await policy('auto')
  }
  await p.setViewportSize({width:900,height:850})
  const search=p.locator('[aria-label="Search Itacan"]')
  await search.fill('e')
  await p.locator('.search-results.scroll-y').waitFor()
  await compare('.search-results')
  const viewTop=()=>p.locator('#view').evaluate(e=>e.scrollTop)
  const start=await viewTop()
  await search.press('ArrowUp')
  await settle()
  assert.deepEqual(await active(),['search-results'])
  assert.ok(await p.locator('.search-results').evaluate(e=>e.scrollTop>0))
  assert.equal(await viewTop(),start)
  const searchBox=await box('.search-results')
  const beforeClick=await p.locator('.search-results').evaluate(e=>e.scrollTop)
  await p.mouse.click(searchBox.x+searchBox.width-8,searchBox.y+18)
  await settle()
  await wait(350)
  assert.ok(await search.evaluate(e=>document.activeElement===e && e.getAttribute('aria-expanded')==='true'))
  assert.ok(await p.locator('.search-results').evaluate((e,top)=>e.scrollTop<top,beforeClick))
  await p.locator('.search-results').evaluate(e=>e.scrollTop=0)
  await settle()
  await p.mouse.move(searchBox.x+searchBox.width-8,searchBox.y+18)
  await p.mouse.down();await p.mouse.move(searchBox.x+searchBox.width-8,searchBox.y+98,{steps:5});await p.mouse.up()
  await settle()
  log.searchDrag=await p.locator('.search-results').evaluate(e=>e.scrollTop)
  assert.ok(log.searchDrag>0 && await search.evaluate(e=>document.activeElement===e))
  await search.fill('no-matching-text-here')
  await p.locator('.search-results .empty').waitFor()
  await settle()
  assert.ok(await p.locator('.search-results').evaluate(e=>!e.matches('.scroll-y,.scroll-visible')))
  await search.press('Escape')
  await open('Settings')
  await p.locator('.settings-page select').first().waitFor()
  for(const [width,height] of [[900,490],[664,340],[1200,850]]){
    await p.setViewportSize({width,height})
    await compare('.settings-page')
    await compare('.settings-navigation')
  }
  await p.setViewportSize({width:664,height:340})
  await p.locator('.settings-navigation button').first().focus()
  await p.keyboard.press('End');await settle()
  assert.ok(await p.locator('.settings-navigation').evaluate(e=>e.contains(document.activeElement) && e.scrollTop>0))
  await close()
  await p.setViewportSize({width:850,height:610})
  await p.locator('#view [aria-label="Add task"]').first().click()
  await p.locator('.task-form [aria-label="Task location"]').click()
  const destinations=p.locator('.destination-picker .picker-list')
  await destinations.locator('button').first().waitFor()
  if(await destinations.locator('button').count()<5)await destinations.locator('button').first().click()
  await destinations.locator('button').nth(6).waitFor()
  await compare('.destination-picker .picker-list')
  await destinations.evaluate(e=>e.scrollTop=75)
  await p.locator('.destination-picker [aria-label="Filter"]').fill('Visit 11')
  await settle()
  assert.equal(await destinations.evaluate(e=>e.scrollTop),0)
  assert.equal(await destinations.evaluate(e=>e.scrollHeight-e.clientHeight),0)
  await close();await close()
  await p.setViewportSize({width:664,height:340})
  await open('Quick Add')
  await p.locator('.capture-editor textarea').fill('Winter survey\n'+'Route notes\n'.repeat(40))
  await compare('.capture-editor')
  assert.ok(await p.locator('.capture-editor textarea').evaluate(e=>e.scrollHeight>e.clientHeight && !e.matches('.scrollport')))
  await p.getByRole('button',{name:'Send to Inbox'}).click()
  await p.getByText('Sent to Inbox.').waitFor()
  await close()
  await p.setViewportSize({width:850,height:415})
  await open('Inbox')
  await p.locator('.inbox-row[aria-label="Winter survey"]').click()
  await p.locator('.inbox-detail textarea').waitFor()
  await compare('.inbox-detail')
  await compare('.inbox-list')
  const draftState=()=>p.locator('.inbox').evaluate(e=>{
    const draft=e.querySelector('.inbox-text')
    return [e.querySelector('.inbox-list').scrollTop,e.querySelector('.inbox-detail').scrollTop,
      draft.selectionStart,draft.selectionEnd,draft.scrollTop]
  })
  await p.locator('.inbox').evaluate(e=>{
    const draft=e.querySelector('.inbox-text')
    draft.focus({preventScroll:true})
    draft.setSelectionRange(10,25);draft.scrollTop=32
    e.querySelector('.inbox-list').scrollTop=72
    e.querySelector('.inbox-detail').scrollTop=47
  })
  await settle()
  log.draft=await draftState()
  assert.deepEqual(log.draft,[72,47,10,25,32])
  await policy('native');assert.deepEqual(await draftState(),log.draft)
  await policy('auto');assert.deepEqual(await draftState(),log.draft)
  await p.locator('.inbox-toolbar [aria-label="Sort by"]').click()
  await p.locator('.action-menu').evaluate(e=>e.style.maxHeight='96px')
  await settle()
  await compare('.action-menu')
  await p.keyboard.press('End');await settle()
  assert.ok(await p.locator('.action-menu').evaluate(e=>e.matches(':popover-open') && e.scrollTop>0 && e.contains(document.activeElement)))
  await p.keyboard.press('Escape');await settle()
  assert.ok(await p.locator('.inbox-toolbar [aria-label="Sort by"]').evaluate(e=>document.activeElement===e))
  await close()
  await p.setViewportSize({width:1440,height:1040})
  await settle()
  await p.locator('[aria-label="Expand Progress"]').first().click()
  await p.setViewportSize({width:496,height:780})
  const plot=p.locator('.heatmap[data-period="annual"]')
  await plot.waitFor()
  await plot.evaluate(e=>e.scrollLeft=0)
  await plot.scrollIntoViewIfNeeded()
  await settle()
  const a=await plot.boundingBox()
  const plotX=Math.round(a.x+50),baseY=Math.round(a.y+a.height)
  log.horizontal=[]
  for(const [name,colour,count] of [['visible',136,4],['hover',102,7],['held',68,7]]){
    if(name==='held')await p.mouse.down()
    else await p.mouse.move(plotX,name==='hover'?baseY-8:baseY-28)
    await wait(200)
    const clip={x:Math.round(a.x),y:Math.round(a.y),width:Math.floor(a.width),height:baseY-Math.round(a.y)}
    const bytes=await p.screenshot({clip,scale:'css'})
    if(evidence)await fs.writeFile(path.join(out,'horizontal-'+name+'.png'),bytes)
    const row=await app.evaluate(({nativeImage},s)=>{
      const img=nativeImage.createFromDataURL('data:image/png;base64,'+s.bytes)
      const strip=img.crop({x:s.x,y:s.y,width:1,height:16}).toBitmap()
      return Array.from({length:16},(_,i)=>strip[4*i+2])
    },{bytes:bytes.toString('base64'),x:plotX-clip.x,y:clip.height-16})
    log.horizontal.push({name,row})
    assert.equal(row.filter(v=>v===colour).length,count,JSON.stringify(row))
    assert.equal(row.lastIndexOf(colour),9)
  }
  await p.mouse.move(plotX+60,baseY-8,{steps:5});await p.mouse.up()
  log.horizontalDrag=await plot.evaluate(e=>e.scrollLeft)
  assert.ok(log.horizontalDrag>0)
  console.log('Horizontal drag',log.horizontalDrag)
  assert.deepEqual(log.errors,[])
  if(evidence)await fs.writeFile(path.join(out,'results.json'),JSON.stringify(log,null,2))
} finally {
  // A failed assertion may leave a working window open. The ordinary close
  // request then waits for a decision. Destroy only this disposable window.
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{})
    await app.close()
  }
  if(path.dirname(tmp)===await fs.realpath(os.tmpdir()) && path.basename(tmp).startsWith('itacan-home-bars-'))await fs.rm(tmp,{recursive:true,force:true})
}
