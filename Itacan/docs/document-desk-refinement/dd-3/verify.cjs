// From Itacan, run node docs/document-desk-refinement/dd-3/verify.cjs.
// Optionally pass the temporary capture root to compare with the raw PNGs too.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const {_electron} = require('playwright-core');

const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const inventory = JSON.parse(read('index.json'));
const checks = JSON.parse(read('verification.json'));
const launcher = JSON.parse(read('launcher.json'));
const gallery = read('Gallery.html');
const images = JSON.parse(gallery.match(/<script type="application\/json" id="images">([^\n]+)<\/script>/)[1]);
const keys = inventory.map(item=>item.key);
assert.equal(new Set(keys).size,41);
assert.deepEqual(Object.keys(images),keys);
for (const [i,item] of inventory.entries()) {
  const {src,...metadata} = images[keys[i]];
  assert.deepEqual(metadata,item);
  assert.match(src,/^data:image\/png;base64,/);
  const bytes = Buffer.from(src.split(',')[1],'base64');
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),item.width);
  assert.equal(bytes.readUInt32BE(20),item.height);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
  if (process.argv[2]) {
    for(const file of [item.source,...(item.identical||[])]) {
      assert.ok(bytes.equals(fs.readFileSync(path.join(process.argv[2],file))),file);
    }
  }
}
const json=file=>JSON.parse(read(file+'.json'));
const {before,after}=json('commands');
const faults=json('failures'),media=json('media'),tabs=json('tabs'),controls=json('controls'),drag=json('drag');
assert.equal(new Set(inventory.map(r=>r.sha256)).size,inventory.length);
const prior=json('../dd-2b/launcher').served,old=json('../dd-2b/index');
const presentation=json('presentation');
for (const [result,served] of [[before,prior],[after,launcher.served],[presentation,launcher.served],[controls,launcher.served],[media,launcher.served]]) {
  assert.equal(result.appHash,served['app.js']);
  assert.equal(result.cssHash,served['app.css']);
  assert.deepEqual(result.errors,[]);
  if(result.external)assert.deepEqual(result.external,[]);
}
for(const i of inventory) {
  if(i.key==='edge0'){
    assert.equal(i.revision,checks.preliminary.production);
    assert.ok(i.identity.includes(checks.preliminary.ids['public/app.js']));
    continue;
  }
  const historical=i.source.startsWith('before/');
  assert.equal(i.revision,historical?checks.baseline:checks.production);
  assert.ok(i.identity.includes((historical?prior:launcher.served)['app.js']));
  assert.ok(i.identity.includes((historical?prior:launcher.served)['app.css']));
  for(const key of i.priorIdentical||[])assert.equal(i.sha256,old.find(o=>o.key===key).sha256);
}
for (const {shots} of [before,after])for(const s of shots)assert.ok(inventory.some(i=>i.sha256===s.sha256));
assert.equal(images.read0.sha256,before.shots[2].sha256);
const event=(name,trace=after)=>trace.observations.find(s=>s.event===name);
const files='Selected Companion again via Files';
for(const [data,mode,edit] of [[before,'Read',false],[after,'Live Preview','live']]){
  const o=event(files,data);
  assert.deepEqual([o.panes[0].mode,o.saved[0].edit,o.saved[0].view],[mode,edit,'live']);
  assert.equal(event('Selected tab again',data).panes[0].mode,'Live Preview');
}
const modes=new Map([['Read',false],['Live Preview','live'],['Edit',true]]);
for(const o of after.observations.filter(o=>o.saved)){
  assert.equal(o.panes.findIndex(p=>p.current),o.active);
  for(const [i,pane] of o.panes.entries()){
    if(!modes.has(pane.mode))continue;
    assert.equal(pane.file,o.saved[i].file);
    assert.equal(modes.get(pane.mode),o.saved[i].edit);
    if(o.saved[i].view!==undefined)assert.equal(o.saved[i].view,o.saved[i].edit);
  }
}
for(const [i,d] of ['read','live','source'].entries()){
  const m=[...modes.keys()];
  for(const key of [' new view',' closed and reopened'])assert.equal(event(d+key).panes[0].mode,m[i]);
  for(const key of [' existing via Files',' current via Files'])assert.equal(event(d+key).panes[0].mode,m[(i+1)%3]);
}
for(const name of ['Explicit older Preset wins','Workspace return','Startup saved pair','Independent modes and one draft']){
  assert.deepEqual(event(name).panes.map(p=>p.mode),['Edit','Read']);
}
for(const [file,mode] of [['selected','Edit'],['unrelated','Read']]){
  assert.deepEqual(event('Files edge split of '+file+' file').panes.map(p=>p.mode),['Edit',mode]);
}
assert.equal(event('Line result selects Edit').panes[0].mode,'Edit');
assert.match(event('Source selection').line,/survey markers/);
assert.ok(event('Detached before command dispatch'));
assert.equal(event('Stale attached mode command after Preset replacement').panes[0].mode,'Read');
assert.ok(event('Open menu settled and focus moved to checked mode'));
assert.ok(event('Offscreen failure, retry and unchanged geometry').browsed>0);
assert.deepEqual(event('Two views share an unresolved problem').panes.map(p=>p.state),['error','error']);
for(const m of modes.keys()){
  const a=event('Clean Automatic '+m).panes[0],b=event('Clean Manual '+m).panes[0];
  assert.deepEqual([a.buttons.length,a.status,b.buttons.length,b.buttons.at(-1)[1],b.status],[1,'',2,true,'']);
}
for(const [d,h] of [['Comfortable',45],['Compact',41]]){
  const nested=after.observations.filter(o=>o.event.startsWith('Classic ')&&o.event.endsWith(d));
  assert.equal(nested.length,6);
  for(const p of nested.flatMap(o=>o.panes))assert.deepEqual([p.tools[3],...p.overflow],[h,0,0]);
}
assert.equal(after.observations.length,102);
assert.equal(after.observations.filter(o=>o.event==='Confirmed file and cleared recovery draft').length,14);
assert.deepEqual([...new Set(after.observations.filter(o=>o.event==='Menu and focus').map(o=>o.expected))],
  ['Ctrl+S','Ctrl+Shift+S','Alt+S','']);
const saving=json('saving');
assert.equal(saving.authorization.length,25);
for (const name of ['active','fulfilled and continuing','handoff excludes previous Project','handoff excludes attached Resource']){
  const {blocked}=saving.authorization.find(a=>a.event===name).values;
  for(const field of ['read','save','verify','get','put','clear'])assert.match(blocked[field],/Oath/i);
}
assert.equal(saving.authorization.find(a=>a.event==='restricted close after backup failure').values.exitCode,null);
assert.equal(faults.length,50);
for(const f of faults.filter(f=>f.shot)){
  assert.equal(images[f.shot.filename.slice(0,-4)].sha256,f.shot.sha256);
  assert.ok(f.tab.description.includes(f.status));
}
assert.deepEqual(faults.filter(f=>f.shot).map(f=>f.tab.state),['warning','error','warning','warning','warning']);
const records=presentation.observations;
assert.equal(records.length,60);
const titles=records.filter(o=>o.event==='Read title');
assert.equal(titles.length,11);
assert.deepEqual(titles.filter(o=>!o.titles.length).map(o=>o.name),['Exact','East bank','Level','Setext']);
for (const o of titles)assert.match(o.unchanged,/^[a-f0-9]{64}$/);
for (const r of records.find(o=>o.event==='Resize both axes').boundaries) {
  assert.equal(r.rule[r.stacked?1:0],'1px');
  assert.equal(r.hits.filter(Boolean).length,5);
}
assert.equal(records.filter(o=>o.event.startsWith('Classic ')).length,12);
for (const o of records.filter(o=>o.event==='Document actions')) {
  const {x,y,width,height}=o.box;
  assert.ok(x>=0&&y>=0&&x+width<=o.vp.width&&y+height<=o.vp.height);
}
assert.equal(records.filter(o=>o.event==='Revealed').length,8);
assert.equal(records.find(o=>o.event==='Copy path').copied,records.find(o=>o.event==='Revealed').file);
for(const o of controls.observations) {
  if(o.panes)for(const p of o.panes)assert.deepEqual(p.overflowX,[0,0]);
  if(o.event==='Keyboard traversal')assert.ok(o.results.every(r=>r.visible && r.focus));
}
assert.equal(controls.observations.filter(r=>r.event==='horizontalMatrix').length,12);
assert.deepEqual(tabs.errors,[]);
for(const label of ['Preset','Home to Last File','two panes']) {
  for(const row of tabs.trace.find(t=>t.event===label).readings) {
    for(const [a,b,c,d] of [row.box,row.close]) {
      assert.ok(a>=row.view[0]&&b<=row.view[1]&&c>=row.view[2]&&d<=row.view[3]);
    }
  }
}
assert.match(tabs.trace.at(-1).event,/held Manual reply/);
for (const i of [0,2]) {
  const {initial,returned,snapshot}=media.trace[i];
  assert.deepEqual(returned,initial);
  for(const field of ['page','scrollX','scrollY'])assert.equal(returned[field],snapshot[field]);
}
assert.equal(media.trace.filter(o=>o.event.startsWith('Reveal rejected')).length,2);
assert.deepEqual(json('../dd-2a/drag').history.failures.map(r=>r.trial),[2,6]);
for (const [key,count,gestures] of [['prefix',6,0],['observe',2,3],['overflow',1,4],['directions',1,9]]) {
  assert.equal(drag.runs[key].length,count);
  for (const run of drag.runs[key]) {
    assert.equal(run.exit,0);
    if(!gestures)continue;
    assert.equal(run.chain.length,gestures);
    for(const movement of run.chain){
      const sequence=run.events.slice(movement.index,movement.end+1);
      const data=sequence.find(e=>e.event==='drag data');
      assert.ok(data.payload.length && data.allowed==='move');
      assert.deepEqual(data.payload,movement.payload);
      for(const event of ['dragstart','dragover','drop','dragend'])assert.ok(sequence.some(e=>e.event===event&&e.trusted));
      assert.ok(sequence.every(e=>run.geometry[e.panes]));
    }
    for(const snap of run.snapshots||[]) {
      assert.ok(snap.geometry.every(p=>p.fits));
      assert.ok(snap.geometry[snap.active].current);
      for(const [i,p] of snap.geometry.entries())assert.deepEqual([p.order,p.selected],[snap.saved[i].tabs,snap.saved[i].file]);
    }
  }
}
assert.deepEqual([...new Set(drag.runs.directions[0].chain.map(m=>m.selected))],[false,true]);
const edges=drag.runs.directions[0].snapshots.filter(s=>s.step.endsWith('edge split'));
assert.deepEqual(edges.map(s=>s.step.split(' ')[0]),['right','bottom','left','top']);
for(const {active,geometry,step} of edges){
  const axis=/left|right/.test(step)?0:1;
  assert.equal(active,/left|top/.test(step)?0:1);
  assert.ok(geometry[0].bounds[axis]<geometry[1].bounds[axis]);
}
assert.deepEqual(launcher.externalRequests,[]);
assert.equal(checks.ids['public/app.css'],launcher.served['app.css']);
assert.equal(checks.ids['public/app.js'],launcher.served['app.js']);
assert.equal(checks.checks.length,28);
assert.equal(checks.preliminary.edgeSplit.exit,1);
assert.deepEqual(checks.preliminary.edgeSplit.actual,['Edit','Read']);
assert.deepEqual(checks.results,{tests:149,lab:120,saving:11,failures:50,authorization:25,relocation:6,scope:13,presetSave:1});
assert.equal(checks.renameBack.length,11);
assert.ok(checks.renameBack.every(r=>r.result==='ok' && r.reopen==='ok'));
assert.ok([...checks.checks,...checks.additional].every(run=>run.exit===0));
assert.deepEqual(checks.sidebar.samples,json('../dd-1/observations').sidebar.trace.slice(0,3));

async function offline() {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'itacan-gallery-'));
  const entry = path.join(tmp,'main.cjs');
  const alone = path.join(tmp,'alone');
  fs.mkdirSync(alone);
  const copy = path.join(alone,'Gallery.html');
  fs.copyFileSync(path.join(__dirname,'Gallery.html'),copy);
  fs.writeFileSync(entry,`const {app,BrowserWindow} = require('electron');
    let window;
    app.whenReady().then(()=>{window=new BrowserWindow({show:false,width:1440,height:940,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});window.loadURL('about:blank');});`);
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  let app;
  try {
    app = await _electron.launch({executablePath:require('electron'),env,args:['--user-data-dir='+path.join(tmp,'profile'),entry]});
    const page = await app.firstWindow();
    const errors = [], requests = [], seen = new Set();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',req=>requests.push(req.url()));
    await page.context().setOffline(true);
    const url = pathToFileURL(copy).href;
    await page.goto(url);
    const pair = page.locator('#pair'), left = page.locator('section select').first();
    const selected = () => page.locator('section select').evaluateAll(nodes=>nodes.map(node=>node.value));
    const total = await pair.locator('option').count();
    assert.equal(total,25);
    for (let i=0;i<total;i++) {
      await pair.selectOption({index:i});
      const captures = await page.locator('section').evaluateAll(nodes=>Promise.all(nodes.map(async node=>{
        const img=node.querySelector('img');
        await img.decode();
        return [node.querySelector('select').value,img.alt,img.naturalWidth,img.naturalHeight];
      })));
      for(const [key,alt,w,h] of captures) {
        const {title,width,height} = images[key];
        assert.deepEqual([alt,w,h],[title,width,height]);
        seen.add(key);
      }
    }
    assert.deepEqual(seen,new Set(keys));
    await page.click('#next');
    assert.deepEqual(await selected(),['read0','read']);
    await left.selectOption('failed');
    await page.click('#swap');
    assert.deepEqual(await selected(),['read','failed']);
    const right = page.locator('section select').last();
    await right.selectOption('conflict');
    assert.deepEqual(await selected(),['read','conflict']);
    await page.locator('summary').first().click();
    assert.ok((await page.locator('section .info p').first().innerText()).includes(images.read.sha256));
    await page.click('#solo');
    assert.ok(await page.locator('section').last().isHidden());
    await page.locator('.picture').first().click();
    const pixels = await page.locator('#pixels img').evaluate(async img=>{await img.decode();return [img.width,img.height]});
    assert.deepEqual(pixels,[images.read.width,images.read.height]);
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    await page.click('#solo');
    await page.click('#prev');
    assert.deepEqual(await selected(),['ordinary','resized']);
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[url]);
    console.log('PASS',seen.size,'PNGs,',total,'offline comparisons, selection, swap, single view, native size, Escape, 0 dependencies, 0 page errors.');
    if (process.argv[2]) console.log('All embedded bytes match the source captures.');
  } finally {
    if (app) await app.close();
    fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
}
offline().catch(err=>{console.error(err);process.exitCode=1;});
