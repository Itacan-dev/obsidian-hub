// Windows only. Run after building. Stage an unpacked application with the
// installed Electron distribution and a disposable profile for each launch.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createInterface} from 'node:readline';
import electron from 'electron';
import {buildScrollbarPolicy, releaseScrollbarPolicy} from '../scripts/scrollbar-policy.mjs';

assert.equal(process.platform, 'win32');
const parent = await fs.realpath(tmpdir());
const temp = await fs.mkdtemp(path.join(parent, 'itacan-scrollbars-'));
const executablePath = path.join(temp, 'Itacan.exe');
const payload = path.join(temp, 'resources', 'app');
const helper = path.join(payload, 'main', 'scrollbar-policy.exe');
const env = {...process.env};
delete env.ELECTRON_RUN_AS_NODE;

async function readWindows() {
  const output = path.join(temp, 'build', 'app');
  const copy = path.join(output, 'main', path.basename(helper));
  await fs.mkdir(path.dirname(copy), {recursive:true});
  await fs.copyFile(helper, copy);
  const child = spawn(copy, [], {windowsHide:true, timeout:8000});
  const lines = createInterface({input:child.stdout});
  const closed = once(child, 'close');
  try {
    const [value] = await once(lines, 'line', {signal:AbortSignal.timeout(6000)});
    assert.ok(['auto','always'].includes(value));
    // Simulate clearing the generated app while its preference reader is live.
    await releaseScrollbarPolicy(output);
    await assert.rejects(fs.stat(copy), {code:'ENOENT'});
    const refresh = once(lines, 'line', {signal:AbortSignal.timeout(6000)});
    child.stdin.write('refresh\n');
    assert.equal((await refresh)[0], value);
    return value;
  } finally {
    child.stdin.end();
    assert.equal((await closed)[0], 0);
    await releaseScrollbarPolicy(output);
    assert.deepEqual(await fs.readdir(path.dirname(output)), ['app']);
  }
}

async function verify(profile, expected) {
  const directory = path.join(temp, profile);
  const child = spawn(executablePath, ['--user-data-dir=' + directory],
    {env, stdio:'ignore', windowsHide:true, timeout:16000});
  const [code] = await once(child, 'close');
  assert.equal(code, 0);
  const details = JSON.parse(await fs.readFile(path.join(directory, 'observation.json'), 'utf8'));
  assert.ok(details.packaged && !details.focused && details.opacity === 0);
  assert.equal(details.policies.at(-1), details.contrast ? 'native' : expected);
  console.log(profile, details);
}

// Keep this harness entirely inside the disposable package. The main and
// preload files, including their IPC handling, remain the ones built by Itacan.
function observe({app, nativeTheme}, fs, path) {
  app.on('browser-window-created', (_, win) => {
    win.show = win.focus = win.setFullScreen = () => {};
    win.setOpacity(0);
    win.setSkipTaskbar(true);
    win.setFocusable(false);
    win.webContents.setBackgroundThrottling(false);
    win.webContents.once('did-finish-load', async () => {
      const policies = await win.webContents.executeJavaScript(`new Promise(resolve => {
        const values = [];
        const stop = window.itacan.onScrollbarPolicy(value => values.push(value));
        setTimeout(() => {stop();resolve(values);}, 1500);
      })`);
      const observation = {packaged:app.isPackaged, focused:win.isFocused(), opacity:win.getOpacity(),
        electron:process.versions.electron, chromium:process.versions.chrome, policies,
        contrast:nativeTheme.inForcedColorsMode || nativeTheme.shouldUseHighContrastColors || nativeTheme.shouldUseInvertedColorScheme};
      fs.writeFileSync(path.join(app.getPath('userData'), 'observation.json'), JSON.stringify(observation));
      app.exit(0);
    });
  });
}

try {
  await fs.cp(path.dirname(electron), temp, {recursive:true,
    filter:file => file !== electron && path.basename(file) !== 'default_app.asar'});
  await fs.copyFile(electron, executablePath);
  await fs.cp('build/app', payload, {recursive:true});
  const manifest = path.join(payload,'package.json');
  const identity = JSON.parse(await fs.readFile(manifest,'utf8'));
  await fs.writeFile(path.join(payload,'hidden.cjs'), [
    '(' + observe + ')(require("electron"), require("node:fs"), require("node:path"));',
    'require("./main/app.cjs");'
  ].join('\n'));
  await fs.writeFile(manifest, JSON.stringify({...identity, main:'hidden.cjs'}));
  await verify('with-helper', await readWindows());
  await fs.unlink(helper);
  const root = process.env.SystemRoot;
  try {
    process.env.SystemRoot = path.join(temp,'missing-compiler');
    await buildScrollbarPolicy(path.dirname(helper));
  } finally { process.env.SystemRoot = root; }
  await assert.rejects(fs.stat(helper), {code:'ENOENT'});
  await verify('missing-helper', 'native');
} finally {
  assert.equal(path.dirname(await fs.realpath(temp)), parent);
  await fs.rm(temp, {recursive:true, force:true, maxRetries:5, retryDelay:200});
}
