import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import electron from 'electron';
import {_electron} from 'playwright-core';

test('new preset stays modal through persistence and renderer installation, including retry', {timeout:60000}, async t => {
  const tmp = await mkdtemp(path.join(tmpdir(), 'itacan-preset-save-'));
  const library = path.join(tmp, 'Library');
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const options = {executablePath:electron, env, args:['--user-data-dir='+path.join(tmp,'profile'), path.resolve('build/app')]};
  let app, page;
  async function launch() {
    app = await _electron.launch(options);
    page = await app.firstWindow();
    page.setDefaultTimeout(8000);
    await page.context().setOffline(true);
  }
  async function close() {
    if (!app) return;
    await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows().forEach(w => w.destroy()));
    await app.close();
    app = null;
  }
  t.after(async () => { try { await close(); } finally { await rm(tmp,{recursive:true,force:true}); } });
  await mkdir(library);
  await launch();
  await app.evaluate(({dialog},dir) => {dialog.showOpenDialog = async () => ({canceled:false,filePaths:[dir]});},library);
  const button = name => page.getByRole('button',{name,exact:true});
  const item = name => page.getByRole('menuitem',{name,exact:true});
  const dialog = page.getByRole('dialog',{name:'Save preset'});
  const name = dialog.getByLabel('Name',{exact:true});
  await button('Choose a folder').click();
  await button('New project').click();
  const project = page.getByRole('dialog');
  await project.getByLabel('Name',{exact:true}).fill('Forest survey');
  await project.getByRole('button',{name:'Create',exact:true}).click();
  await button('Forest survey').waitFor();
  await writeFile(path.join(library,'Projects/Forest survey/Field notes.md'),'A field observation.');
  await button('Forest survey').click();
  await page.getByRole('option').filter({has:page.getByText('Field notes.md',{exact:true})}).dblclick();
  const presetBox = await button('Presets').boundingBox();
  await button('Presets').click();
  await item('Save as new preset').click();
  await name.fill('Field desk');
  const saveBox = await dialog.getByRole('button',{name:'Save',exact:true}).boundingBox();

  // Hold the first command before writing. On retry hold the real revision after
  // the atomic write, before the IPC reply can install it in the renderer.
  await app.evaluate(({app}) => {
    const require = process.getBuiltinModule('node:module').createRequire(app.getAppPath()+'/package.json');
    const proto = require('./main/work.cjs').LibraryWork.prototype;
    const command = proto.command;
    const gate = globalThis.presetTest = {attempts:0};
    gate.started = Promise.withResolvers();
    gate.persisted = Promise.withResolvers();
    gate.release = Promise.withResolvers();
    proto.command = async function(group,action,data) {
      if (group !== 'layout' || action !== 'preset') return command.call(this,group,action,data);
      if (++gate.attempts === 1) {
        gate.started.resolve();
        await gate.release.promise;
        throw Error('Preset write failed for this test.');
      }
      const state = await command.call(this,group,action,data);
      gate.persisted.resolve();
      await gate.reply.promise;
      return state;
    };
    gate.reply = Promise.withResolvers();
  });
  async function rapidClicks(boxes) {
    await app.evaluate(({BrowserWindow},points) => {
      const contents = BrowserWindow.getAllWindows()[0].webContents;
      for (const box of points) {
        const point = {x:Math.floor(box.x+box.width/2),y:Math.floor(box.y+box.height/2)};
        contents.sendInputEvent({type:'mouseMove',...point});
        for (const type of ['mouseDown','mouseUp']) contents.sendInputEvent({type,button:'left',clickCount:1,...point});
      }
    },boxes);
  }
  await rapidClicks([saveBox,saveBox,presetBox]);
  await app.evaluate(() => globalThis.presetTest.started.promise);
  await page.keyboard.press('Escape');
  assert.ok(await dialog.isVisible());
  assert.ok(await dialog.locator('form').evaluate(f => f.inert));
  assert.equal(await page.getByRole('menu').count(),0);
  await app.evaluate(() => globalThis.presetTest.release.resolve());
  await dialog.getByText('Preset write failed for this test.',{exact:true}).waitFor();
  assert.equal(await name.inputValue(),'Field desk');
  const diskPresets = async () => JSON.parse(await readFile(path.join(library,'itacan-work.json'),'utf8')).presets;
  assert.ok(!(await diskPresets()).some(p => p.name === 'Field desk'));
  await dialog.getByRole('button',{name:'Save',exact:true}).click();
  await app.evaluate(() => globalThis.presetTest.persisted.promise);
  assert.ok(await dialog.isVisible());
  assert.equal((await diskPresets()).filter(p => p.name === 'Field desk').length,1);
  assert.equal(await app.evaluate(() => globalThis.presetTest.attempts),2);
  await app.evaluate(() => globalThis.presetTest.reply.resolve());
  await button('Presets').click();
  await item('Restore Field desk').click({button:'right'});
  await item('Rename').click();
  const rename = page.getByRole('dialog',{name:'Rename preset'});
  await rename.getByLabel('Name').fill('Review desk');
  await rename.getByRole('button',{name:'Rename',exact:true}).click();
  await button('Home').click();
  async function restore() {
    await button('Presets').click();
    await item('Restore Review desk').click();
    await page.getByRole('heading',{name:'Field notes',exact:true}).waitFor();
    assert.ok((await diskPresets()).some(p => p.name === 'Review desk' && p.layout.panes.some(pane => pane.file === 'Projects/Forest survey/Field notes.md')));
  }
  await restore();
  await close(); await launch(); await restore();
});
