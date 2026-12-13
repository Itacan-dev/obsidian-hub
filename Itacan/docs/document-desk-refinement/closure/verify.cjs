// From Itacan, run node docs/document-desk-refinement/closure/verify.cjs.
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
assert.equal(new Set(keys).size,15);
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
  if(process.argv[2]) for(const file of [item.source,...(item.identical||[])]) {
    assert.ok(bytes.equals(fs.readFileSync(path.join(process.argv[2],file))),file);
  }
}
const json=name=>JSON.parse(read(name+'.json'));
const digest=value=>createHash('sha256').update(value).digest('hex');
const promotion=json('promotion'), session=json('session'), attempts=json('attempts');
assert.equal(new Set(inventory.map(r=>r.sha256)).size,inventory.length);
assert.equal(promotion.production,checks.production);
assert.equal(checks.checks.length,33);
assert.ok(checks.checks.every(r=>r.exit===0));
assert.deepEqual(Object.values(json('history').archive).map(a=>a.entries),[103,26,28,48,41,60]);
for(const item of attempts.screens){
  const bytes=fs.readFileSync(path.join(__dirname,item.file));
  assert.equal(digest(bytes),item.sha256);
  if(process.argv[2])assert.ok(bytes.equals(fs.readFileSync(path.join(process.argv[2],item.source))));
}
for(const r of [promotion.before,promotion.after,session]){
  const assets=r.before?json('../dd-4/launcher').served:launcher.served;
  assert.equal(r.appHash,assets['app.js']);
  assert.equal(r.cssHash,assets['app.css']);
  assert.deepEqual(r.external,[]);assert.deepEqual(r.errors,[]);
  for(const s of r.shots){
    const row=inventory.find(item=>item.sha256===s.sha256);
    assert.deepEqual([row.width,row.height],[s.width,s.height]);
  }
}
for(const r of [promotion.before,promotion.after]){
  for(const id of ['fresh','missing','read','live','source']){
    const event=stage=>r.observations.find(o=>o.id===id&&o.stage===stage);
    const persisted=['fresh','missing'].includes(id)?null:id;
    const mode=persisted??(r.before?'read':'live');
    const seed=event('seed');
    assert.equal(seed.initial,persisted);
    if(id==='fresh')assert.ok(!seed.hasRecord&&seed.launcher);
    if(id==='missing')assert.ok(seed.hasSettings);
    assert.equal(event('settings').selected,mode);
    for(const stage of ['new','restart','new after restart',...(id==='fresh'&&!r.before?['after close']:[])]){
      const o=event(stage);
      assert.equal(o.checked,{live:'Live Preview',read:'Read',source:'Edit'}[mode]);
      assert.equal(o.recorded,mode==='live'?'live':mode==='source');
      assert.equal(o.persisted,persisted);
    }
  }
}
const automatic=promotion.after.observations.find(o=>o.stage==='Automatic');
assert.equal(automatic.original,digest(promotion.original));
assert.equal(automatic.bytes,digest(promotion.afterEdit));
const step=name=>session.observations.find(o=>o.event===name);
assert.equal(step('Exact restart bytes').sha256,digest(session.expected));
const layout=step('After tab reorder and cross-pane move').panes;
assert.deepEqual(layout.map(p=>p.mode),['Read','Edit']);
assert.equal(layout[0].file,layout[1].file);
assert.ok(layout[1].tabs.some(f=>f.endsWith('.pdf')));
for(const k of ['Preset','Last File','Restart and Last File'])assert.deepEqual(step(k).panes,layout);
assert.deepEqual(step('New tab beside recorded Read').panes.map(p=>p.mode),['Read','Live Preview']);
assert.equal(launcher.persistedEvent,true);assert.deepEqual(launcher.externalRequests,[]);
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
    assert.equal(total,8);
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
    assert.deepEqual(await selected(),['read','fresh']);
    await left.selectOption('manual');
    await page.click('#swap');
    assert.deepEqual(await selected(),['fresh','manual']);
    const right = page.locator('section select').last();
    await right.selectOption('mixed');
    assert.deepEqual(await selected(),['fresh','mixed']);
    await page.locator('summary').first().click();
    assert.ok((await page.locator('section .info p').first().innerText()).includes(images.fresh.sha256));
    await page.click('#solo');
    assert.ok(await page.locator('section').last().isHidden());
    await page.locator('.picture').first().click();
    const pixels = await page.locator('#pixels img').evaluate(async img=>{await img.decode();return [img.width,img.height]});
    assert.deepEqual(pixels,[images.fresh.width,images.fresh.height]);
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    await page.click('#solo');
    await page.click('#prev');
    assert.deepEqual(await selected(),['conflict','background']);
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
