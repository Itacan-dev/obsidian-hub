// From Itacan, run node docs/document-desk-refinement/dd-2a/verify.cjs.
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
assert.equal(new Set(keys).size,28);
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
const media=JSON.parse(read('media.json')), tabs=JSON.parse(read('tabs.json')), controls=JSON.parse(read('controls.json'));
const drag=JSON.parse(read('drag.json'));
for(const set of [media,controls]) {
  assert.equal(set.after.appHash,launcher.served['app.js']);
  assert.equal(set.after.cssHash,launcher.served['app.css']);
  assert.deepEqual(set.before.errors,[]);
  assert.deepEqual(set.after.errors,[]);
}
for(const label of ['Preset','Home to Last File','two panes']) {
  const values=run=>run.trace.find(t=>t.event===label).readings;
  assert.ok(values(tabs.before).every(m=>m.box[0]>m.strip[1]));
  for(const row of values(tabs.after)) {
    for(const [a,b,c,d] of [row.box,row.close]) {
      assert.ok(a>=row.view[0]&&b<=row.view[1]&&c>=row.view[2]&&d<=row.view[3]);
    }
  }
}
for(const i of [0,2]) {
  const original=media.before.trace[i], revised=media.after.trace[i];
  assert.notDeepEqual(original.returned,original.initial);
  assert.deepEqual(revised.returned,revised.initial);
  assert.equal(revised.returned.page,revised.snapshot.page);
  assert.equal(revised.returned.scrollX,revised.snapshot.scrollX);
  assert.equal(revised.returned.scrollY,revised.snapshot.scrollY);
}
assert.deepEqual(tabs.before.errors,[]);
assert.deepEqual(tabs.after.errors,[]);
assert.equal(images.sidebar0.sha256,images.sidebar1.sha256);
const replay=JSON.parse(read('replay.json'));
for (const stage of ['before','after']) {
  for (const sample of [replay[stage].check,replay[stage].overflow]) {
    assert.deepEqual(sample.at(-1).errors,[]);
    assert.deepEqual(sample.at(-1).remoteRequests,[]);
  }
  for(const set of [media,controls]) {
    assert.equal(set[stage].appHash,drag.builds[stage].app);
    // The original media replay recorded JS only. Check baseline CSS
    // independently against controls, drag and the approved DD-1 launcher.
    if (stage==='after' || set===controls) assert.equal(set[stage].cssHash,drag.builds[stage].css);
  }
  const {prefix,observed,overflow}=drag[stage];
  assert.deepEqual([prefix.length,observed.length,overflow.length],[6,2,1]);
  assert.ok([...prefix,...observed,...overflow].every(r=>r.exit===0));
  for (const r of [...observed,...overflow]) {
    assert.equal(r.chain.length,overflow.includes(r)?4:3);
    assert.ok(r.chain.every(m=>m.trusted && m.transfer.length && m.dragover && m.drop && m.dragend && m.stableHorizontalGeometry));
  }
}
const baseline=JSON.parse(read('../dd-1/launcher.json')).served;
assert.equal(baseline['app.js'],drag.builds.before.app);
assert.equal(baseline['app.css'],drag.builds.before.css);
assert.deepEqual(drag.history.failures.map(r=>r.trial),[2,6]);
assert.ok(drag.after.overflow[0].snapshots.every(r=>r.geometry.every(p=>p.fits)));
for (const o of controls.after.observations) {
  if (o.panes) for (const p of o.panes) assert.deepEqual(p.overflowX,[0,0]);
  if (o.event==='Keyboard traversal') assert.ok(o.results.every(r=>r.visible && r.focus));
}
assert.equal(controls.after.observations.filter(r=>r.event==='horizontalMatrix').length,12);
assert.equal(drag.builds.after.app,launcher.served['app.js']);
assert.equal(drag.builds.after.css,launcher.served['app.css']);
assert.deepEqual(launcher.externalRequests,[]);
assert.equal(checks.ids['public/app.css'],launcher.served['app.css']);
assert.equal(checks.ids['public/app.js'],launcher.served['app.js']);
assert.equal(checks.checks.length,20);
assert.equal(checks.renameBack.length,11);
assert.ok(checks.renameBack.every(r=>r.result==='ok' && r.reopen==='ok'));
assert.ok(checks.checks.every(run=>run.exit===0));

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
    assert.equal(total,15);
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
    assert.deepEqual(await selected(),['long0','long1']);
    await left.selectOption('history');
    await page.click('#swap');
    assert.deepEqual(await selected(),['long1','history']);
    await page.click('#solo');
    assert.ok(await page.locator('section').last().isHidden());
    await page.locator('.picture').first().click();
    const pixels = await page.locator('#pixels img').evaluate(async img=>{await img.decode();return [img.width,img.height]});
    assert.deepEqual(pixels,[images.long1.width,images.long1.height]);
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    await page.click('#solo');
    await page.click('#prev');
    assert.deepEqual(await selected(),['sidebar0','sidebar1']);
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
