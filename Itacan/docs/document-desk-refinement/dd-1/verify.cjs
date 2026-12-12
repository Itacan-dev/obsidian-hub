// From Itacan, run node docs/document-desk-refinement/dd-1/verify.cjs.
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
const runs = JSON.parse(read('observations.json'));
const checks = JSON.parse(read('verification.json'));
const launcher = JSON.parse(read('launcher.json'));
const gallery = read('Gallery.html');
const images = JSON.parse(gallery.match(/<script type="application\/json" id="images">([^\n]+)<\/script>/)[1]);
const folders = {before:'base',sidebar:'sidebar-checked',oath:'oath-final'};
const keys = inventory.map(item => path.basename(item.name, '.png'));
assert.equal(new Set(keys).size,26);
assert.deepEqual(Object.keys(images),keys);
for (const [i,item] of inventory.entries()) {
  const {src,...metadata} = images[keys[i]];
  assert.deepEqual(metadata,item);
  assert.ok(runs[item.run].production.startsWith(item.build));
  assert.match(src,/^data:image\/png;base64,/);
  const bytes = Buffer.from(src.split(',')[1],'base64');
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),item.width);
  assert.equal(bytes.readUInt32BE(20),item.height);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
  if (process.argv[2]) assert.ok(bytes.equals(fs.readFileSync(path.join(process.argv[2],folders[item.run],item.name))),item.name);
}
for (const run of [runs.sidebar,runs.oath]) {
  assert.equal(run.production,checks.production);
  assert.equal(run.appHash,launcher.served['app.js']);
  assert.equal(run.cssHash,launcher.served['app.css']);
  assert.deepEqual(run.errors,[]);
}
for (const name of ['Home','Workspace']) {
  const get = run => run.trace.find(row => row.event===name).headers;
  assert.ok(get(runs.before).length);
  assert.deepEqual(get(runs.before),get(runs.sidebar));
}
const matrix = runs.sidebar.trace.filter(row => row.event==='geometry');
assert.equal(matrix.length,12);
for (const row of matrix) {
  assert.equal(row.transition.length,4);
  for (const result of row.transition) assert.equal(result.stacked,result.required>result.available);
  for (const test of Object.values(row.measured)) assert.ok(test.overflow.every(px=>px===0));
}
const fallback = runs.sidebar.trace.find(t=>t.event==='short fallback');
for(const [i,single] of [fallback.expandedFiles,fallback.expanded].entries()) {
  assert.ok(single.columns[i].body[3] >= 2*fallback.short.columns[i].body[3]);
  assert.ok(single.scroll < fallback.short.scroll);
}
assert.deepEqual(launcher.externalRequests,[]);
assert.equal(checks.ids['public/app.css'],launcher.served['app.css']);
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
    assert.equal(total,16);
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
    assert.deepEqual(await selected(),['before','ordinary']);
    await left.selectOption('oath');
    await page.click('#swap');
    assert.deepEqual(await selected(),['ordinary','oath']);
    await page.click('#solo');
    assert.ok(await page.locator('section').last().isHidden());
    await page.locator('.picture').first().click();
    const pixels = await page.locator('#pixels img').evaluate(async img=>{await img.decode();return [img.width,img.height]});
    assert.deepEqual(pixels,[images.ordinary.width,images.ordinary.height]);
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    await page.click('#solo');
    await page.click('#prev');
    assert.deepEqual(await selected(),['home','workspace']);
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
