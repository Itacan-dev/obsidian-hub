const childProcess = require('node:child_process');
const path = require('node:path');
const {createInterface} = require('node:readline');

function windowsPreference(directory, publish) {
  const child = childProcess.spawn(path.join(directory, 'scrollbar-policy.exe'), [], {
    windowsHide:true, stdio:['pipe', 'pipe', 'ignore']
  });
  const lines = createInterface({input:child.stdout});
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    lines.close();
    child.stdin.end();
    publish('native');
  }
  child.on('error', close);
  child.once('close', close);
  child.stdout.once('end', close);
  child.stdin.on('error', close);
  lines.on('error', close);
  lines.on('line', value => {
    if (!closed) publish(value === 'auto' || value === 'always' ? value : 'native');
  });
  return {
    refresh() { if (!closed) child.stdin.write('refresh\n'); },
    close
  };
}

function macPreference(preferences, publish) {
  function refresh() {
    let style;
    try { style = preferences.getUserDefault('AppleShowScrollBars', 'string'); }
    catch { /* Missing or device-dependent defaults keep AppKit in control. */ }
    publish(style === 'Always' ? 'always' : style === 'WhenScrolling' ? 'auto' : 'native');
  }
  const id = preferences.subscribeNotification('AppleShowScrollBarsSettingChanged', refresh);
  refresh();
  return {refresh, close:() => preferences.unsubscribeNotification(id)};
}

// Keep the verified OS choice while accessibility overrides take precedence.
// Each renderer can read the latest value, including after a reload.
function watchScrollbarPolicy({nativeTheme, systemPreferences, powerMonitor}, directory, notify) {
  let preference = 'native', current = 'native', source, disposed = false;
  function update() {
    if (disposed) return;
    const system = nativeTheme.shouldUseHighContrastColors || nativeTheme.shouldUseInvertedColorScheme ||
      (process.platform === 'win32' && nativeTheme.inForcedColorsMode);
    const next = system ? 'native' : preference;
    if (current === next) return;
    current = next;
    notify(next);
  }
  function publish(value) {
    preference = value;
    update();
  }
  try {
    if (process.platform === 'win32') source = windowsPreference(directory, publish);
    if (process.platform === 'darwin') source = macPreference(systemPreferences, publish);
  } catch { publish('native'); }
  if (source) {
    nativeTheme.on('updated', update);
    powerMonitor.on('resume', source.refresh);
  }
  return {
    read:() => current,
    close() {
      if (disposed || !source) return;
      disposed = true;
      nativeTheme.removeListener('updated', update);
      powerMonitor.removeListener('resume', source.refresh);
      source.close();
    }
  };
}

module.exports = {watchScrollbarPolicy};
