// Run from Itacan after build. Supply a fresh directory under the long TEMP path.
// node test/desk-drag.desktop.mjs prefix|observe|overflow <count> <out> [--before] [--directions]
import {readFileSync,writeFileSync,mkdirSync,realpathSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const [, ,mode,count,dir]=process.argv;
assert.ok(['prefix','observe','overflow'].includes(mode)&&/^[1-9]\d?$/.test(count)&&dir);
const out=path.resolve(dir),trial=mode==='overflow'?'overflow':'prefix';
const directions=process.argv.includes('--directions');
const relative=path.relative(realpathSync(tmpdir()),out);
assert.ok(relative&&!path.isAbsolute(relative)&&!relative.startsWith('..'));
mkdirSync(out,{recursive:true});
for(const name of ['run.mjs','overflow.js','prefix.jsonl','overflow.jsonl'])
  assert.ok(!existsSync(path.join(out,name)),'Choose a fresh output directory');
const original=readFileSync('docs/document-desk-refinement/investigation/evidence/navigation/evidence/run.mjs','utf8');
const fixture=readFileSync('test/desktop.mjs','utf8').split(/\r?\n/);
assert.match(fixture[175],/dragTo\(tab\('Results copy.md'\)/);
assert.match(fixture[218],/Unsaved changes/);

// Installed in the renderer before the preserved select and drag sequence.
function observe(){
  const target=n=>n?.closest?.('[data-path]')?.dataset.path?.split('/').pop()||n?.className||n?.tagName;
  const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
  const app=document.querySelector('#application'), source=document.querySelectorAll('.tabs [data-path]')[1];
  const evidence=window.dragEvidence=[];
  const panes=()=>Array.from(document.querySelectorAll('.pane'),p=>({
    current:p.matches('.selected-pane'),scroll:p.firstChild.scrollLeft,strip:rect(p.firstChild),
    tabs:[...p.querySelectorAll('.tabs [data-path]')].map(b=>[target(b),b.matches('[aria-pressed=true]'),rect(b),rect(b.parentNode)])
  }));
  function record(event,data={}){
    evidence.push({event,t:performance.now(),...data,connected:source.isConnected,focus:target(document.activeElement),
      inert:app.inert,panes:panes()});
  }
  new MutationObserver(()=>record('inert change')).observe(app,{attributes:true,attributeFilter:['inert']});
  let pending=false;
  for(const type of ['pointermove','pointerdown','mousedown','mousemove','pointerup','mouseup','pointercancel','click','dragstart','dragover','drop','dragend','scroll']){
    document.addEventListener(type,e=>{
      if(type==='scroll'&&!e.target.matches?.('.tabs'))return;
      if(type==='pointerdown')pending=true;
      if(type.endsWith('move')&&!pending)return;
      if(['pointerup','dragend','pointercancel'].includes(type))pending=false;
      const data={trusted:e.isTrusted,xy:[e.clientX,e.clientY],buttons:e.buttons,to:target(e.target),
        hit:target(document.elementFromPoint(e.clientX||0,e.clientY||0)),draggable:e.target.draggable};
      if(e.dataTransfer)data.types=[...e.dataTransfer.types];
      record(type,data);
    },true);
  }
  document.addEventListener('dragstart',e=>record('drag data',{
    types:[...e.dataTransfer.types],payload:[...e.dataTransfer.types].map(t=>e.dataTransfer.getData(t)),allowed:e.dataTransfer.effectAllowed
  }));
  window.recordDragEnd=()=>record('final');
  record('ready');
}

// Run as a continuation of the archived driver's common desktop setup.
async function overflow({page,assert,library,path,writeFile,readFile,select,btn,row,title,context,rail,errors,remoteRequests},observer,directions){
  const first='Companion.md',names=Array.from({length:9},(_,i)=>'Call '+i+'.md');
  const directory=path.join(library,'Projects/Forest survey');
  for(const name of names)await writeFile(path.join(directory,name),'Field notes');
  await select(page,library,'Choose a folder');await btn('Forest survey').click();
  await page.setViewportSize({width:1060,height:742});
  await row(first).dblclick();await title('Companion').waitFor();
  const panes=page.locator('.pane'),left=panes.first(),right=panes.nth(1);
  const tab=(pane,name)=>pane.locator('.tabs').getByRole('button',{name,exact:true});
  async function selected(name,count=1){
    await page.waitForFunction(([name,count])=>!document.querySelector('#application').inert&&
      document.querySelectorAll('.pane').length===count&&
      document.querySelector('.selected-pane .tabs [aria-pressed=true]')?.textContent===name,[name,count]);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
  }
  for(const name of names){
    await context(rail(name),'New tab');
    await selected(name);
  }
  const snapshots=[];
  async function snapshot(step){
    const geometry=await panes.evaluateAll(nodes=>nodes.map(node=>{
      const strip=node.firstChild,tab=strip.querySelector('[aria-pressed=true]').parentElement;
      const rect=el=>{const box=el.getBoundingClientRect();return [box.left,box.right]};
      const {x,y,width,height}=node.getBoundingClientRect();
      return {bounds:[x,y,width,height],order:[...strip.querySelectorAll('[data-path]')].map(b=>b.textContent),
        current:node.matches('.selected-pane'),selected:tab.firstChild.textContent,
        scroll:strip.scrollLeft,visible:rect(strip),tab:rect(tab),close:rect(tab.lastChild)};
    }));
    const saved=JSON.parse(await readFile(path.join(library,'itacan-work.json'),'utf8')).lastLayout;
    snapshots.push({step,geometry,active:saved.active,saved:saved.panes.map(p=>({tabs:p.tabs.map(t=>path.basename(t)),file:path.basename(p.file)}))});
    assert.equal(geometry.findIndex(p=>p.current),saved.active);
    for(const [i,p]of geometry.entries()){
      assert.deepEqual(p.order,snapshots.at(-1).saved[i].tabs);
      assert.equal(p.selected,snapshots.at(-1).saved[i].file);
      p.fits=[p.tab,p.close].every(([l,r])=>l>=p.visible[0]-1&&r<=p.visible[1]+1);
    }
    return geometry;
  }
  const strip=left.locator('.tabs');
  const [last]=await snapshot('opened');
  assert.ok(last.scroll>0);
  await page.evaluate(observer);
  const box=await strip.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+10);
  await page.mouse.wheel(-4096,0);
  await page.waitForFunction(()=>document.querySelector('.tabs').scrollLeft<=1);
  const before={targetPosition:{x:2,y:10}};
  await tab(left,names[0]).dragTo(tab(left,first),before);
  await selected(names[0]);
  const [leading]=await snapshot('leading reorder after deliberate browsing');
  assert.deepEqual(leading.order.slice(0,2),[names[0],first]);
  if(directions){
    // Drag from the selected title to the second half of a later tab.
    const dest=tab(left,names[1]),width=(await dest.boundingBox()).width;
    await tab(left,names[0]).dragTo(dest,{targetPosition:{x:Math.floor(width)-3,y:10}});
    await page.waitForFunction(name=>document.querySelector('.tabs').firstChild.dataset.file.endsWith('/'+name),first);
    await selected(names[0]);
    const [forward]=await snapshot('forward reorder');
    assert.deepEqual(forward.order.slice(0,3),[first,names[1],names[0]]);
    await tab(left,names[0]).dragTo(tab(left,first),before);
    await page.waitForFunction(name=>document.querySelector('.tabs').firstChild.dataset.file.endsWith('/'+name),names[0]);
    await selected(names[0]);await snapshot('backward reorder');
  }
  await page.keyboard.press('Control+Shift+Tab');
  await selected(names.at(-1));
  assert.ok((await snapshot('cycle to last'))[0].scroll>0);
  await tab(left,names.at(-1)).dragTo(tab(left,names.at(-2)),before);
  await page.waitForFunction(name=>document.querySelector('.tabs').lastChild.firstChild.textContent===name,names.at(-2));
  await selected(names.at(-1));
  const [trailing]=await snapshot('trailing reorder while scrolled');
  assert.deepEqual(trailing.order.slice(-2),[names.at(-1),names.at(-2)]);
  const pane=await left.boundingBox();
  await tab(left,names.at(-1)).dragTo(left,{targetPosition:{x:Math.floor(pane.width*.88),y:Math.floor(pane.height/2)}});
  await selected(names.at(-1),2);
  assert.ok((await snapshot('right edge split'))[1].current);
  await tab(left,names.at(-2)).dragTo(right.locator('.tabs'));
  await selected(names.at(-2),2);
  assert.ok((await snapshot('cross-pane'))[1].current);
  await page.keyboard.press('Control+w');await selected(names.at(-1),2);
  await snapshot('close moved tab');
  await page.keyboard.press('Control+w');await selected(names.at(-3));
  await snapshot('close split');
  if(directions){
    for (const [edge,index,x,y,side] of [
      ['bottom',-3,.5,.9,1],['left',-4,.1,.5,0],['top',-5,.5,.14,0]
    ]) {
      const area=await left.boundingBox();
      await tab(left,names.at(index)).dragTo(left,{targetPosition:{x:Math.floor(area.width*x),y:Math.floor(area.height*y)}});
      await selected(names.at(index),2);
      const split=await snapshot(edge+' edge split');
      assert.ok(split[side].current);
      const axis=edge==='left'?0:1;
      assert.ok(split[0].bounds[axis]<split[1].bounds[axis]);
      await panes.nth(side).locator('.tab-close').click();
      await selected(names.at(index-1));await snapshot('close '+edge+' by button');
    }
  }
  const events=await page.evaluate(()=>window.dragEvidence);
  console.log(JSON.stringify({kind:'overflow',events,snapshots,errors,remoteRequests}));
}

let driver=original;
if(mode==='observe'){
  driver=driver.replace('window.trace=[];',()=> 'window.trace=[];('+observe.toString()+')();')
    .replace('const error=',`const detail=\`
      console.log(JSON.stringify({kind:'detail',events:await page.evaluate(()=>{window.recordDragEnd?.();return window.dragEvidence}),
        saved:JSON.parse(await readFile(path.join(fresh,'itacan-work.json'),'utf8')).lastLayout}));\`;
const error=`)
    .replace('if(page) ${report}', 'if(page) {${report}${detail}}')
    .replace('...desktop.slice(178,219),','...desktop.slice(178,219),detail,');
}
if(mode==='overflow'){
  writeFileSync(path.join(out,'overflow.js'),`await (${overflow})({page,assert,library,path,writeFile,readFile,select,btn,row,title,context,rail,errors,remoteRequests},${observe},${directions});
    console.log(JSON.stringify({kind:'overflowPassed'}));`);
  driver=driver.replace('events:window.trace','events:window.dragEvidence');
}
const script=path.join(out,'run.mjs');
writeFileSync(script,driver);
const run=spawnSync(process.execPath,[script,trial,count],{windowsHide:true,stdio:'inherit'});
assert.equal(run.status,0);
const trials=readFileSync(path.join(out,trial+'.jsonl'),'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
assert.equal(trials.length,Number(count));
for(const {status,results} of trials){
  if(status!==0||!results.some(r=>r.kind===trial+'Passed')){
    process.exitCode=1;continue;
  }
  const pass=results.find(r=>r.kind===trial+'Passed');
  if(mode==='prefix'){
    assert.deepEqual(pass.errors,[]);
    assert.deepEqual(pass.remoteRequests,[]);
    continue;
  }
  const detail=results.find(r=>r.kind===(mode==='overflow'?'overflow':'detail'));
  const {events}=detail;
  assert.deepEqual(pass.errors||detail.errors,[]);
  assert.deepEqual(pass.remoteRequests||detail.remoteRequests,[]);
  if(mode==='overflow'&&!process.argv.includes('--before')){
    for(const s of detail.snapshots)for(const p of s.geometry)assert.ok(p.fits,s.step+' '+p.tab);
  }
  const starts=events.map((e,i)=>e.event==='dragstart'?i:-1).filter(i=>i>=0);
  assert.equal(starts.length,mode==='overflow'?(directions?9:4):3);
  for(const start of starts){
    const press=events.slice(0,start).findLast(e=>e.event==='pointerdown');
    const drag=events.slice(start),drop=drag.find(e=>e.event==='drop'),data=drag.find(e=>e.event==='drag data');
    assert.ok(press.trusted&&press.draggable&&drag[0].trusted&&drop.trusted);
    assert.ok(data.payload[0].includes(press.to));
    assert.deepEqual(data.types,drop.types);
    const horizontal=e=>e.panes.map(p=>[p.scroll,...p.tabs.map(([name,,button,wrapper])=>[name,button[0],button[2],wrapper[0],wrapper[2]])]);
    assert.deepEqual(horizontal(press),horizontal(drag[0]));
    assert.deepEqual(horizontal(press),horizontal(drop));
  }
}
