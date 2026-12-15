import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {PassThrough} from 'node:stream';
import {runInNewContext} from 'node:vm';
import {setImmediate} from 'node:timers/promises';

const require = createRequire(import.meta.url);
const policy = await readFile('main/scrollbar-policy.cjs', 'utf8');

// Isolate platform and Electron providers here so no live preference is changed.
function fixture(platform, {spawn, preferences} = {}) {
  const module = {}, values = [], nativeTheme = new EventEmitter(), powerMonitor = new EventEmitter();
  runInNewContext(policy, {module, process:{platform},
    require:name => name === 'node:child_process' ? {spawn} : require(name)});
  const watcher = module.exports.watchScrollbarPolicy({nativeTheme, powerMonitor, systemPreferences:preferences},
    'fixture', value => values.push(value));
  return {watcher, values, nativeTheme, powerMonitor};
}

test('Windows changes, contrast overrides, resume and clean unsubscribe', () => {
  const child = Object.assign(new EventEmitter(), {stdout:new PassThrough(), stdin:new PassThrough()});
  const {watcher, values, nativeTheme, powerMonitor} = fixture('win32', {spawn:() => child});
  assert.equal(watcher.read(), 'native');
  child.stdout.write('au');
  child.stdout.write('to\r\nauto\r\nalways\r\n');
  assert.deepEqual(values, ['auto','always']);
  nativeTheme.inForcedColorsMode = true;
  nativeTheme.emit('updated');
  child.stdout.write('auto\n');
  assert.equal(watcher.read(), 'native');
  nativeTheme.inForcedColorsMode = false;
  nativeTheme.emit('updated');
  assert.equal(watcher.read(), 'auto');
  powerMonitor.emit('resume');
  assert.equal(String(child.stdin.read()), 'refresh\n');
  child.stdout.write('unknown\n');
  assert.equal(watcher.read(), 'native');
  watcher.close();
  watcher.close();
  assert.equal(child.stdin.writableEnded, true);
  assert.equal(powerMonitor.listenerCount('resume'), 0);
  assert.equal(nativeTheme.listenerCount('updated'), 0);
  child.stdout.write('auto\n');
  assert.deepEqual(values, ['auto','always','native','auto','native']);
});

test('Missing, denied or lost Windows helper stays or returns native', () => {
  const child = Object.assign(new EventEmitter(), {stdout:new PassThrough(), stdin:new PassThrough()});
  const {watcher, values} = fixture('win32', {spawn:() => child});
  child.stdout.write('auto\n');
  child.emit('error', Error('helper stopped'));
  child.emit('close');
  assert.deepEqual(values, ['auto','native']);
  watcher.close();
  for (const platform of ['win32','darwin','linux']) {
    const {watcher, values} = fixture(platform, {spawn() { throw Error('unavailable'); }});
    assert.equal(watcher.read(), 'native');
    assert.deepEqual(values, []);
    watcher.close();
  }
});

test('macOS follows explicit defaults, defers device-dependent style and releases the subscription', () => {
  let style = 'Always', change, unsubscribed;
  const preferences = {
    getUserDefault(key, type) {
      assert.deepEqual([key,type], ['AppleShowScrollBars','string']);
      if (!style) throw Error('read failed');
      return style;
    },
    subscribeNotification(name, fn) {
      assert.equal(name, 'AppleShowScrollBarsSettingChanged');
      change = fn;
      return 12;
    },
    unsubscribeNotification(id) { unsubscribed = id; }
  };
  const {watcher, values, nativeTheme, powerMonitor} = fixture('darwin', {preferences});
  style = 'Automatic';
  change();
  style = 'WhenScrolling';
  powerMonitor.emit('resume');
  nativeTheme.shouldUseHighContrastColors = true;
  nativeTheme.emit('updated');
  nativeTheme.shouldUseHighContrastColors = false;
  nativeTheme.emit('updated');
  style = undefined;
  change();
  watcher.close();
  assert.deepEqual(values, ['always','native','auto','native','auto','native']);
  assert.equal(unsubscribed, 12);
});

test('preload keeps the newest policy, drops event objects and releases the listener', async () => {
  const ipcRenderer = new EventEmitter(), values = [];
  let api, reply;
  ipcRenderer.invoke = () => new Promise(resolve => { reply = resolve; });
  const contextBridge = {exposeInMainWorld:(_name, value) => { api = value; }};
  runInNewContext(await readFile('main/preload.cjs','utf8'), {require:() => ({contextBridge, ipcRenderer})});
  const stop = api.onScrollbarPolicy((...args) => values.push(args));
  ipcRenderer.emit('scrollbar-policy', {}, 'always');
  reply({value:'auto'});
  await setImmediate();
  ipcRenderer.emit('scrollbar-policy', {}, 'always');
  ipcRenderer.emit('scrollbar-policy', {}, 'auto');
  ipcRenderer.emit('scrollbar-policy', {}, {unknown:true});
  stop();
  api.onScrollbarPolicy(value => values.push(value))();
  reply({value:'always'});
  await setImmediate();
  assert.deepEqual(values, [['always'],['auto'],['native']]);
  assert.equal(ipcRenderer.listenerCount('scrollbar-policy'), 0);
});
