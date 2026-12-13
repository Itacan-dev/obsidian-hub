// From Itacan, run node docs/document-desk-refinement/dd-4/verify.cjs.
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
assert.equal(new Set(keys).size,60);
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
  if (item.source.startsWith('investigation/')) {
    const original=JSON.parse(read('../investigation/evidence/index.json')).find(r=>r.id===item.key);
    assert.deepEqual([item.sha256,item.width,item.height],[original.hash,original.w,original.h]);
    if (process.argv[2]) {
      const originalPNG=read('../investigation/Gallery.html').split('data-open="'+item.key+'"')[1].split('base64,')[1].split('"')[0];
      assert.equal(src.split(',')[1],originalPNG);
    }
  } else if (process.argv[2]) {
    for(const file of [item.source,...(item.identical||[])]) {
      assert.ok(bytes.equals(fs.readFileSync(path.join(process.argv[2],file))),file);
    }
  }
}
const json=name=>JSON.parse(read(name+'.json'));
const digest=value=>createHash('sha256').update(value).digest('hex');
const visual=json('visual'), edits=json('editing'), access=json('access'),trials=json('trials');
assert.equal(new Set(inventory.map(r=>r.sha256)).size,inventory.length);
assert.equal(checks.production,trials.corrected);
assert.equal(checks.initial,trials.initial);
assert.deepEqual(checks.supplemental.hierarchy.headings.map(h=>h[0]),['1','2','3','4','5','6','1','2']);
assert.ok(checks.supplemental.hierarchy.code && checks.supplemental.hierarchy.table && !checks.supplemental.hierarchy.example);
assert.ok(checks.additional.every(v=>v.exit===0));
assert.equal(checks.checks.length,31);
assert.ok(checks.checks.every(r=>r.exit===0));
assert.ok(trials.edges.every(r=>r.exit===1));
assert.ok(trials.repeated.every(r=>r.exit===0));
for(const [result,served] of [[visual.before,json('../dd-3/launcher').served],[visual.after,launcher.served],[edits.after,launcher.served],[access.after,launcher.served]]){
  assert.equal(result.appHash,served['app.js']);
  assert.equal(result.cssHash,served['app.css']);
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.external,[]);
}
for(const [prefix,result] of [['final/visual/',visual.after],['final/editing/',edits.after],['before-final/',visual.before]]){
  for(const shot of result.shots){
    const src=prefix+shot.name;
    const entry=inventory.find(item=>item.source===src||item.identical?.includes(src));
    if(!entry && prefix==='before-final/')continue;
    assert.equal(entry.sha256,shot.sha256);
    assert.deepEqual([entry.width,entry.height],[shot.width,shot.height]);
  }
}
assert.deepEqual(visual.before.specimens,visual.after.specimens);
assert.equal(visual.after.specimens.historical,read('../investigation/evidence/standalone/fixture.md').replace(/\r\n/g,'\n'));
const {original,expected,observations}=edits.after;
assert.equal(Object.keys(original).length,12);
for(const [id,value] of Object.entries(expected)){
  const event=name=>observations.find(r=>r.id===id&&r.event===name);
  assert.notEqual(value,original[id]);
  const bytes=['table','display'].includes(id)?'\uFEFF'+value.replace(/\n/g,'\r\n'):value;
  for(const label of ['Exact bytes after Manual Save','Exact bytes after restart'])assert.equal(event(label).diskHash,digest(bytes),id);
  assert.equal(event('Reopened in Live Preview').editorHash,digest(value),id);
  assert.equal(event('Undo').editorHash,digest(original[id]),id);
  assert.equal(event('Redo').editorHash,digest(value),id);
}
for(const id of ['display','table']){
  const vertical=observations.filter(o=>o.id===id && o.event==='Vertical movement');
  assert.equal(vertical.length,2);
  assert.ok(vertical.every(o=>o.revealed&&o.offset>=o.start&&o.offset<=o.end));
}
const views=visual.after.observations;
const layouts=views.filter(o=>o.event==='Nested widths');
assert.equal(layouts.length,12);
for(const item of layouts)for(const p of item.panes){
  for(const owner of [p.pane,p.scroller,p.body])assert.equal(owner.overflow,0);
  assert.ok(p.inline.every(([w,h])=>!w&&!h));
}
assert.deepEqual(views.find(o=>o.event.endsWith('adjacent markers')).inspected.expressions,['x','y']);
const held=access.after.trace.filter(o=>o.scope);
assert.equal(held.length,3);
assert.ok(held.every(o=>o.visibleImages===0&&o.status===403));
assert.equal(access.after.trace.filter(o=>o.event.startsWith('Delayed')).length,6);
assert.ok(access.after.trace.some(o=>o.event.includes('linked local JPEG')));
assert.equal(launcher.persistedEvent,true);
assert.deepEqual(launcher.externalRequests,[]);
assert.equal(checks.artifacts['build/app/public/app.js'],launcher.served['app.js']);
assert.equal(checks.artifacts['build/app/public/app.css'],launcher.served['app.css']);
assert.equal(json('drag').directions[0].trusted.drop,9);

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
    assert.equal(total,39);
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
    assert.deepEqual(await selected(),['historical0','historical']);
    await left.selectOption('science');
    await page.click('#swap');
    assert.deepEqual(await selected(),['historical','science']);
    const right = page.locator('section select').last();
    await right.selectOption('lists');
    assert.deepEqual(await selected(),['historical','lists']);
    await page.locator('summary').first().click();
    assert.ok((await page.locator('section .info p').first().innerText()).includes(images.historical.sha256));
    await page.click('#solo');
    assert.ok(await page.locator('section').last().isHidden());
    await page.locator('.picture').first().click();
    const pixels = await page.locator('#pixels img').evaluate(async img=>{await img.decode();return [img.width,img.height]});
    assert.deepEqual(pixels,[images.historical.width,images.historical.height]);
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    await page.click('#solo');
    await page.click('#prev');
    assert.deepEqual(await selected(),['image-edited','image-undo']);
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
