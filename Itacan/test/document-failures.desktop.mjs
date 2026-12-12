import {contextualSave} from './document-ui.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { _electron } from 'playwright-core';
import storage from '../main/library.cjs';
import work from '../main/work.cjs';
import drafts from '../main/drafts.cjs';

// Run from Itacan after npm run build. Only disposable Electron instances
// receive faults. Observe disk and the device draft outside the work queue.
const dir = await fs.mkdtemp(path.join(tmpdir(), 'itacan-document-failures-'));
const root = path.join(dir,'Library'), profile = path.join(dir,'Profile');
const device = new drafts.DeviceDrafts(profile);
const digest = text => createHash('sha256').update(text).digest('hex');
const windows = text => '\ufeff' + text.replaceAll('\n','\r\n');
const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
const initial = 'First\nline';
let app, page, library, file, target;
const traces = [], errors = [];
const captures=process.argv.indexOf('--evidence');
const images=new Map([
  ['verification unavailable',['unconfirmed','error']],
  ['backup failed',['backup','warning']],
  ['clear failed',['clear','warning']],
  ['metadata failed',['activity','warning']],
  ['verified exact bytes',['verified','warning']]
]);
const button = (name, scope = page) => scope.getByRole('button',{name,exact:true});
const dialog = () => page.getByRole('dialog').last();
const click = name => button(name).click();
const action = name => button(name,dialog()).click();
const focus = () => page.evaluate(() => window.dispatchEvent(new Event('focus')));
const status = () => page.locator('.save-status').evaluate(n=>n.textContent||n.dataset.state);
const editor = () => page.locator('.cm-line').evaluateAll(lines => lines.map(e => e.textContent).join('\n'));
const draft = () => device.read(library,file);
const read = () => fs.readFile(target).catch(error => {
  if (error.code === 'ENOENT') return null;
  throw error;
});

async function until(description, condition) {
  const end = Date.now()+8000;
  while (Date.now() < end) {
    if (await condition()) return;
    await delay(35);
  }
  assert.fail(description + ' · ' + JSON.stringify({status:await status(),editor:await editor(),
    disk:(await read())?.toString() ?? null,draft:await draft(),notice:await page.locator('#message').textContent()}));
}
async function edit(text, backedUp = true) {
  await page.getByRole('textbox',{name:'Markdown source'}).focus();
  await page.keyboard.press(modifier+'+a');
  await page.keyboard.insertText(text);
  await until('editor update',async () => await editor() === text);
  if (backedUp) await until('draft update',async () => (await draft())?.text === text);
}
async function saving(value) {
  await click('Settings');
  await action('Editing');
  await dialog().getByLabel('Saving',{exact:true}).selectOption(value);
  await action('Close dialog');
  await dialog().waitFor({state:'hidden'});
  const state = JSON.parse(await fs.readFile(path.join(root,'itacan-work.json'),'utf8'));
  assert.equal(state.settings.saveMode,value);
}
const arm = type => app.evaluate((_,type) => {
  globalThis.fault = {type,attempts:[],verifications:[],release:Promise.withResolvers(),hits:0};
},type);
const probe = () => app.evaluate(() => {
  const {attempts,hits,verifications} = globalThis.fault;
  return {attempts,hits,verifications};
});
const release = () => app.evaluate(() => globalThis.fault.release.resolve());

async function interrupt() {
  await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows().forEach(win => win.destroy()));
  await app.close();
  app = null;
}
async function launch() {
  const first = !library;
  if (first) {
    await fs.mkdir(root);
    library = await storage.openLibrary(root,true);
    const project = await library.create('Projects','Laboratory','folder');
    file = await library.create(project,'Alpha','note',windows(initial));
    target = path.join(root,file);
    await new work.LibraryWork(library).command('settings','save',{saveMode:'manual',editorMode:'source'});
  }
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  app = await _electron.launch({executablePath:createRequire(import.meta.url)('electron'),
    env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
  page = await app.firstWindow();
  page.on('pageerror',error => errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.context().setOffline(true);
  await app.evaluate(({app,dialog},{root,file}) => {
    dialog.showOpenDialog = async () => ({canceled:false,filePaths:[root]});
    const require = process.getBuiltinModule('node:module').createRequire(app.getAppPath()+'/package.json');
    const store = require('./main/work.cjs').LibraryWork.prototype;
    const device = require('./main/drafts.cjs').DeviceDrafts.prototype;
    const {transaction,persist} = store, {put} = device;
    const observed = new WeakSet();
    store.transaction = function(...args) {
      const selected = this.library;
      if (!observed.has(selected)) {
        observed.add(selected);
        const save = selected.saveNote, verify = selected.verifyNote;
        if (verify) selected.verifyNote = async function(name,text,format) {
          const fault = globalThis.fault;
          if (!fault || name !== file) return verify.apply(this,arguments);
          const sample = {text,format};
          fault.verifications.push(sample);
          try { return sample.result = await verify.apply(this,arguments); }
          catch (error) { sample.unavailable = true; throw error; }
        };
        selected.saveNote = async function(name,text,revision) {
          const fault = globalThis.fault;
          if (!fault || name !== file) return save.apply(this,arguments);
          const attempt = {text,revision};
          fault.attempts.push(attempt);
          if (fault.type === 'reject') {
            fault.hits++;
            throw Error('Injected rejection before note replacement at '+name);
          }
          attempt.replaced = await save.apply(this,arguments);
          if (fault.type === 'lost' && !fault.hits) {
            fault.hits++;
            await fault.release.promise;
            throw Error('Injected lost reply after note replacement');
          }
          return attempt.replaced;
        };
      }
      return transaction.apply(this,args);
    };
    store.persist = async function(...args) {
      const fault = globalThis.fault;
      if (fault?.type === 'activity' && fault.attempts[0]?.replaced && !fault.hits) {
        fault.hits++;
        throw Error('Injected activity persistence failure');
      }
      return persist.apply(this,args);
    };
    device.put = async function(library,name,value) {
      const fault = globalThis.fault;
      if (name === file && fault?.type === (value === null ? 'clear' : 'backup')) {
        fault.hits++;
        throw Error('Injected draft '+fault.type+' failure');
      }
      return put.apply(this,arguments);
    };
  },{root,file});
  if (first) {
    await click('Choose a folder');
    await click('Laboratory');
    await page.getByRole('option').filter({has:page.getByText('Alpha.md',{exact:true})}).dblclick();
  } else await click('Last File');
  await page.getByRole('textbox',{name:'Markdown source'}).waitFor();
  await arm('normal');
}

// Check the renderer and recovery file independently. A later successful
// compare-and-swap also proves which baseline revision the renderer retained.
async function check(step, expected, local, bytes, recovery = null) {
  await until(step,async () => {
    const actual = await status();
    return (typeof expected === 'string' ? actual === expected : expected.test(actual)) &&
      await editor() === local && ((await draft())?.text ?? null) === recovery;
  });
  const disk = await read();
  assert.deepEqual(disk,bytes === null ? null : Buffer.from(bytes),step);
  const backup = await draft();
  const record = {step,status:await status(),editor:await editor(),disk:disk?.toString() ?? null,revision:disk && digest(disk),
    draft:backup && {text:backup.text,revision:backup.revision,intendedRevision:backup.intendedRevision},...await probe()};
  if(images.has(step)){
    const [key,expectedState]=images.get(step);
    const tab=page.locator('.tabs [aria-pressed=true]');
    const state=await tab.getAttribute('data-state');
    const description=await tab.getAttribute('aria-description');
    assert.equal(state,expectedState);
    assert.ok(description.includes(record.status));
    assert.ok(await page.locator('.save-status').isVisible());
    record.tab={state,description};
    if(captures>0){
      await page.mouse.move(2,2);
      const filename=key+'.png';
      const bytes=await page.screenshot({path:path.join(process.argv[captures+1],filename)});
      record.shot={filename,sha256:digest(bytes),settings:await page.locator('html').evaluate(n=>({...n.dataset}))};
    }
  }
  traces.push(record);
  console.log(JSON.stringify(record));
  return record;
}
async function saveAfter(step, baseline, local, bytes) {
  await arm('normal');
  await click('Save');
  const {attempts} = await check(step,'saved',local,bytes);
  assert.deepEqual(attempts,[{text:local,revision:digest(baseline),replaced:digest(bytes)}]);
}
async function loseReply(baseline, local, bytes) {
  await arm('lost');
  await edit(local);
  await contextualSave(page);
  await until('actual replacement before lost acknowledgement',async () => (await probe()).hits === 1);
  assert.deepEqual((await probe()).attempts,[{text:local,revision:digest(baseline),replaced:digest(bytes)}]);
  await check('replacement held','Saving…',local,bytes,local);
}
async function reload() {
  await click('Reload from disk');
  await page.getByRole('dialog',{name:'Reload from disk?'}).waitFor();
  await action('Reload');
}

async function run() {
  await launch();
  await check('opened','saved',initial,windows(initial));
  const matched = 'Verified\nλ';
  await loseReply(windows(initial),matched,windows(matched));
  await release();
  const verified = await check('verified exact bytes','Saved · Activity record may be incomplete',matched,windows(matched));
  assert.equal(verified.attempts.length,1);
  assert.deepEqual(verified.verifications[0].result,{revision:digest(windows(matched)),matches:true});
  verified.notice = await page.locator('#message').innerText();
  assert.match(verified.notice,/verified on disk/);

  const retry = 'Café 📝\nα + β';
  await arm('reject');
  await edit(retry);
  await click('Save');
  const failure = await check('pre-write rejection','Save failed · Activity record may be incomplete',retry,windows(matched),retry);
  assert.equal(failure.hits,1);
  failure.notice = await page.locator('#message').innerText();
  assert.match(failure.notice,/Save failed/);
  assert.doesNotMatch(failure.notice,/Alpha|Laboratory|Injected/);
  assert.deepEqual(failure.attempts,[{text:retry,revision:digest(windows(matched))}]);
  await saveAfter('explicit retry',windows(matched),retry,windows(retry));

  await arm('reject');
  await edit('Revert this change');
  await click('Save');
  const rejected = await check('rejection before undo','Save failed','Revert this change',windows(retry),'Revert this change');
  assert.deepEqual(rejected.verifications[0].result,{revision:digest(windows(retry)),matches:false});
  await page.getByRole('textbox',{name:'Markdown source'}).press(modifier+'+z');
  const undone = await check('undo to verified original','saved',retry,windows(retry));
  assert.equal(undone.attempts.length,1);
  assert.equal(await button('Save').isDisabled(),true);
  assert.equal(await button('Reload from disk').isVisible(),false);

  const older = 'Earlier\nintent', newer = 'Newer\nintent';
  await loseReply(windows(retry),older,windows(older));
  await edit(newer);
  await check('newer pending','Saving…',newer,windows(older),newer);
  await release();
  await until('new draft revision',async () => (await draft())?.revision === digest(windows(older)));
  const advanced = await check('verified earlier bytes','Unsaved changes · Activity record may be incomplete',newer,windows(older),newer);
  assert.equal(advanced.attempts.length,1);
  assert.equal(advanced.draft.revision,digest(windows(older)));
  await saveAfter('newer explicit write',windows(older),newer,windows(newer));

  // Once all newlines disappear, readNote chooses LF on the next save.
  await edit('Single');
  await saveAfter('single line',windows(newer),'Single',windows('Single'));
  const multiline = 'Next\nline';
  await loseReply(windows('Single'),multiline,'\ufeff'+multiline);
  await release();
  await check('LF after single line','Saved · Activity record may be incomplete',multiline,'\ufeff'+multiline);
  let baseline = windows('Reset\nformat');
  await arm('normal');
  await fs.writeFile(target,baseline);
  await focus();
  await check('CRLF restored','saved','Reset\nformat',baseline);
  // All three replacements normalize to the editor text. A mixed-ending file
  // even reports the same preferred newline. Do not adopt its revision.
  for (const [step,local,external] of [
    ['mixed newlines','Mixed\nnewline\ncase','\ufeffMixed\r\nnewline\ncase'],
    ['BOM removed','BOM\ncase','BOM\r\ncase'],
    ['CRLF replaced','EOL\ncase','EOL\ncase']
  ]) {
    const bytes = baseline.startsWith('\ufeff') ? windows(local) : local.replaceAll('\n','\r\n');
    await loseReply(baseline,local,bytes);
    await fs.writeFile(target,external);
    await release();
    const conflict = await check(step,'Disk conflict',local,external,local);
    assert.equal(conflict.attempts.length,1);
    assert.deepEqual(conflict.verifications[0].result,{revision:digest(external),matches:false});
    assert.equal(conflict.draft.revision,digest(baseline));
    assert.equal(conflict.draft.intendedRevision,digest(bytes));
    if (step === 'BOM removed') {
      await interrupt();
      await launch();
      const restarted = await check('BOM conflict after forced restart','Disk conflict',local,external,local);
      assert.deepEqual(restarted.draft,conflict.draft);
      assert.notEqual(restarted.draft.intendedRevision,restarted.revision);
      assert.deepEqual(restarted.attempts,[]);
      assert.equal(await button('Save a copy').isVisible(),true);
    }
    await reload();
    await check('confirmed reload','saved',local,external);
    baseline = external;
  }

  await loseReply(baseline,'My change','My change');
  await fs.writeFile(target,'Outside');
  await release();
  await check('divergent external replacement','Disk conflict','My change','Outside','My change');
  await click('Reload from disk');
  await action('Cancel');
  await check('reload cancelled','Disk conflict','My change','Outside','My change');
  await reload();
  await check('reload accepted','saved','Outside','Outside');

  // Temporarily remove the path before verification. An explicit retry after
  // it returns should verify the existing replacement without writing again.
  await loseReply('Outside','Read later','Read later');
  await fs.rename(target,target+'.offline');
  await release();
  const unavailable = await check('verification unavailable','Save unconfirmed','Read later',null,'Read later');
  assert.equal(unavailable.verifications[0].unavailable,true);
  await fs.rename(target+'.offline',target);
  await focus();
  // Give an erroneous asynchronous focus read a chance to change the status.
  await delay(250);
  const refocused = await check('restored before retry','Save unconfirmed','Read later','Read later','Read later');
  assert.deepEqual(refocused.attempts,unavailable.attempts);
  assert.deepEqual(refocused.verifications,unavailable.verifications);
  await click('Save');
  const restored = await check('retry verifies only','Saved · Activity record may be incomplete','Read later','Read later');
  assert.equal(restored.attempts.length,1);
  assert.deepEqual(restored.verifications[1].result,{revision:digest('Read later'),matches:true});

  await arm('normal');
  await fs.writeFile(target,'Clean refresh');
  await focus();
  await check('clean revalidation','saved','Clean refresh','Clean refresh');
  await fs.rename(target,target+'.offline');
  await focus();
  await check('clean path unavailable','Save unconfirmed','Clean refresh',null);
  await fs.rename(target+'.offline',target);
  await focus();
  const clean = await check('clean original restored','saved','Clean refresh','Clean refresh');
  assert.deepEqual(clean.attempts,[]);
  assert.equal(await button('Save').isDisabled(),true);
  assert.equal(await button('Save a copy').isVisible(),false);
  await edit('Local version');
  await fs.writeFile(target,'External modification');
  await click('Save');
  const stale = await check('stale revision','Disk conflict','Local version','External modification','Local version');
  assert.deepEqual(stale.attempts,[{text:'Local version',revision:digest('Clean refresh')}]);
  await reload();
  await check('reload after rejection','saved','External modification','External modification');

  await arm('normal');
  await edit('Retain me');
  await fs.writeFile(target,'Other writer');
  await focus();
  const dirty = await check('dirty revalidation','Disk conflict','Retain me','Other writer','Retain me');
  assert.equal(dirty.attempts.length,0);
  await saving('auto');
  await delay(1450);
  const blocked = await check('automatic blocked','Disk conflict','Retain me','Other writer','Retain me');
  assert.equal(blocked.attempts.length,0);
  await reload();
  await check('accept external change','saved','Other writer','Other writer');

  await loseReply('Other writer','First auto','First auto');
  await edit('Second auto');
  await release();
  const automatic = await check('verified, then automatic','saved','Second auto','Second auto');
  assert.deepEqual(automatic.attempts,[
    {text:'First auto',revision:digest('Other writer'),replaced:digest('First auto')},
    {text:'Second auto',revision:digest('First auto'),replaced:digest('Second auto')}
  ]);
  await saving('manual');
  await arm('backup');
  await edit('Unprotected',false);
  assert.ok((await check('backup failed',/Recovery draft/,'Unprotected','Second auto')).hits > 0);
  await arm('normal');
  await edit('Protected again');
  await check('backup recovered','Unsaved changes','Protected again','Second auto','Protected again');
  await arm('clear');
  await click('Save');
  const clear = await check('clear failed',/Saved.*Recovery draft/,'Protected again','Protected again','Protected again');
  assert.ok(clear.hits > 0);
  assert.equal(clear.attempts.length,1);
  await arm('normal');
  await click('Save');
  const cleaned = await check('retry clear only','saved','Protected again','Protected again');
  assert.equal(cleaned.attempts.length,0);

  await arm('activity');
  await edit('Activity warning');
  await contextualSave(page);
  const activity = await check('metadata failed','Saved · Activity record could not be updated','Activity warning','Activity warning');
  assert.equal(activity.hits,1);
  await page.locator('#message').filter({hasText:'Note saved. Its activity record could not be updated.'}).waitFor();
  activity.notice = await page.locator('#message').innerText();

  await arm('normal');
  await edit('Orphan draft');
  await fs.rename(target,target+'.moved');
  await click('Save');
  await check('missing path','Save unconfirmed · Activity record could not be updated','Orphan draft',null,'Orphan draft');
  await click('Save a copy');
  await action('Save copy');
  await page.getByRole('heading',{name:'Alpha copy',exact:true}).waitFor();
  assert.equal(await fs.readFile(target+'.moved','utf8'),'Activity warning');
  assert.equal(await read(),null);
  assert.equal(await fs.readFile(path.join(path.dirname(target),'Alpha copy.md'),'utf8'),'Orphan draft');
  assert.equal(await draft(),null);
  traces.push({step:'copy kept',original:null,moved:'Activity warning',copy:'Orphan draft',draft:null});
  assert.deepEqual(errors,[]);
}

try {
  if(captures>0)await fs.mkdir(process.argv[captures+1],{recursive:true});
  await run();
  if (process.argv[2] && captures!==2) {
    const lines = traces.map(row => JSON.stringify(row).replaceAll('\ufeff','\\ufeff'));
    await fs.writeFile(process.argv[2],lines.join('\n')+'\n');
  }
  console.log('PASS document failure checks, '+traces.length+' checkpoints');
} finally {
  if (app) await interrupt();
  if (path.dirname(dir) === tmpdir() && path.basename(dir).startsWith('itacan-document-failures-'))
    await fs.rm(dir,{recursive:true,force:true,maxRetries:3});
}
