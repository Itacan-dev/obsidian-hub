// From Itacan. Check retained evidence, source links and the offline reader in an isolated hidden window.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
const here=import.meta.dirname;
const read=p=>fs.readFile(path.join(here,p),'utf8');
const json=async p=>JSON.parse(await read(p));
const digest=b=>createHash('sha256').update(b).digest('hex');
const sources=(await json('evidence/sources.json')).sha256;
for(const [file,sha] of Object.entries(sources))assert.equal(digest(await fs.readFile(path.join(here,file))),sha,file);
for(const file of (await fs.readdir(here)).filter(f=>f.endsWith('.md'))){
  const raw=await read(file);
  for(const [,target,num] of raw.matchAll(/\]\(([^)#]+)(?:#L(\d+))?\)/g)){
    await fs.access(path.join(here,target));
    if(num)assert.ok(+(num)<=(await read(target)).split('\n').length,target+' '+num);
  }
  let columns;
  for(const line of raw.split('\n')){
    if(!line.startsWith('|')){columns=null;continue;}
    columns??=line.split('|').length;
    assert.equal(line.split('|').length,columns,line);
  }
}
const probe=await json('evidence/probe.json');
assert.equal(probe.examples.at(-1).filter(t=>t.label===null).length,8);
const pics={};
for(const theme of ['light','dark']){
  const data=await json('evidence/'+theme+'.json'),s=data.shots;
  assert.equal(Object.keys(s).length,28);assert.deepEqual(data.errors,[]);
  for(const [name,info] of Object.entries(s)){
    const bytes=await fs.readFile(path.join(here,'evidence',info.file));
    assert.equal(digest(bytes),info.sha256);
    pics[theme+'-'+name]=info.sha256;
  }
  const task=(shot,n)=>s[shot].rows.find(r=>r.task===n);
  assert.equal(task('home',0).label,task('home',3).label);
  assert.notEqual(task('home-trial',0).label,task('home-trial',3).label);
  assert.equal(task('home-trial',1).label,task('home-trial',2).label);
  assert.equal(task('home-trial',8).box[1]>s.home.height,true);
  assert.equal(task('home-wide-trial',6).label,'Log.md');
  assert.equal(task('future-trial',6).label,'North › Log.md');
  assert.equal(task('future-trial',9).label,'South › Log.md');
  for(const i of [1,2])assert.equal(task('completed-trial',i).label,'Forest survey › … › Canopy.md');
  for(const i of [4,8])assert.equal(task('grouped-trial',i).label,'Methods.md');
  assert.equal(task('workspace-wide',4).label,task('workspace-wide',8).label);
  for(const key of ['resource-trial','resource-wide-trial']){
    assert.equal(s[key].rows.length,1);assert.equal(task(key,8).label,'Methods.md');
  }
  assert.ok(data.previewGeometryUnchanged && data.keyboardGeometryUnchanged);
  assert.deepEqual(s['home-trial'].rows,s['keyboard-trial'].rows);
  assert.deepEqual(s['home-trial'].rows,s['preview-trial'].rows);
  assert.deepEqual(['desk-narrow','desk-narrow-trial','desk-wrap-trial'].map(k=>s[k].rows.filter(r=>r.open&&r.clipped).length),[6,4,0]);
  assert.equal(s['desk-wrap-trial'].scrollHeight-s['desk-narrow'].scrollHeight,79);
  assert.ok(data.focusAX.some(n=>n.role==='button' && n.name==='Location' && n.description===task('desk-focus',0).full));
  assert.ok(data.rename.mounted.every(t=>t.location.endsWith('Needles.md')&&t.display.endsWith('Canopy.md')));
  assert.ok(data.rename.afterHome.every(t=>t.display.endsWith('Needles.md')));
  assert.ok(data.detach.mounted[0].missingLocation && !data.detach.mounted[0].relink && data.detach.afterHome[0].relink);
  assert.deepEqual(data.detach.mounted[1],data.detach.afterHome[1]);
}
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-routes-reader-'));
let app;
try {
  const start=path.join(temp,'reader.cjs');
  await fs.writeFile(start,'const {BrowserWindow,app}=require("electron");app.whenReady().then(()=>{global.win=new BrowserWindow({show:false,width:1440,height:940,webPreferences:{offscreen:true,backgroundThrottling:false,contextIsolation:true,sandbox:true}});global.win.loadFile('+JSON.stringify(path.join(here,'Review.html'))+')})');
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,args:['--user-data-dir='+path.join(temp,'profile'),start],env});
  const page=await app.firstWindow();page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.context().setOffline(true);await page.locator('#plates img').first().waitFor();
  const data=JSON.parse(await page.locator('#data').textContent());
  assert.deepEqual(Object.keys(data).sort(),Object.keys(pics).sort());
  for(const [id,url] of Object.entries(data))assert.equal(digest(Buffer.from(url.split(',')[1],'base64')),pics[id]);
  const links=await page.locator('a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
  for(const target of new Set(links)){
    if(target.startsWith('#'))assert.equal(await page.locator(target).count(),1,target);
    else await fs.access(path.join(here,target.split('#')[0]));
  }
  for(const width of [1440,1024,720,390]){
    await page.setViewportSize({width,height:940});
    await page.evaluate(()=>Promise.all([...document.images].filter(n=>n.src).map(n=>n.decode())));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
    if(process.argv.includes('--preview')&&[1440,390].includes(width))await page.screenshot({path:path.join(os.tmpdir(),'itacan-routes-review-'+width+'.png')});
  }
  await page.setViewportSize({width:1440,height:940});
  const seen=new Set();
  for(const theme of ['light','dark']){
    await page.locator('#'+theme).click();
    for(let i=0;i<16;i++){
      await page.selectOption('#view',{index:i});
      const ids=await page.evaluate(async()=>{
        const images=[...document.querySelectorAll('#plates img')];await Promise.all(images.map(n=>n.decode()));
        const data=JSON.parse(document.getElementById('data').textContent);
        return images.map(img=>Object.keys(data).find(k=>data[k]===img.src));
      });
      assert.equal(ids.length,2);
      for(const id of ids){assert.ok(id.startsWith(theme+'-'));seen.add(id);}
    }
  }
  assert.equal(seen.size,56);
  await page.locator('#next').press('Enter');assert.equal(await page.locator('#view').evaluate(n=>n.selectedIndex),0);
  await page.locator('.frame').first().press('Space');
  await page.locator('dialog[open] img').waitFor();
  await page.keyboard.press('Escape');await page.locator('dialog').waitFor({state:'hidden'});
  await page.locator('[data-picture]').first().click();await page.locator('dialog[open] img').waitFor();await page.locator('#close').click();
  assert.deepEqual(errors,[]);
  console.log('Passed',Object.keys(sources).length,'source hashes,',seen.size,'embedded PNGs,',new Set(links).size,'unique link targets, 32 comparisons, four widths, zoom, keyboard and evidence assertions.');
} finally {
  if(app)await app.close();
  if(path.dirname(temp)===await fs.realpath(os.tmpdir()) && path.basename(temp).startsWith('itacan-routes-reader-'))
    await fs.rm(temp,{recursive:true,force:true,maxRetries:3});
}
