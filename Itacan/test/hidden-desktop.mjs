// Optional Node preload for Playwright suites using disposable Electron profiles.
// node --import ./test/hidden-desktop.mjs test/desktop.mjs
import {mkdir,writeFile,stat,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {_electron} from 'playwright-core';

const launch=_electron.launch.bind(_electron);
_electron.launch=async options=>{
  const args=[...options.args],entry=args.pop();
  const profile=args.find(arg=>arg.startsWith('--user-data-dir='))?.slice('--user-data-dir='.length);
  const relative=profile && path.relative(await realpath(tmpdir()),await realpath(path.dirname(profile)));
  if(!relative || relative.startsWith('..') || path.isAbsolute(relative))throw Error('Expected a temporary desktop profile');
  await mkdir(profile,{recursive:true});
  const bootstrap=path.join(profile,'hidden.cjs');
  const appPath=(await stat(entry)).isDirectory()?entry:path.dirname(entry);
  await writeFile(bootstrap,[
    'const {app}=require("electron");',
    'app.on("browser-window-created",(_,win)=>{',
    '  win.webContents.setBackgroundThrottling(false);',
    process.env.ITACAN_TEST_NATIVE
      ? '  win.setOpacity(0);win.setSkipTaskbar(true);'
      : '  win.show=win.focus=win.setFullScreen=()=>{};win.setFocusable(false);',
    '});',
    'app.setAppPath('+JSON.stringify(appPath)+');',
    'require('+JSON.stringify(path.resolve(entry))+');'
  ].join('\n'));
  return launch({...options,args:[...args,bootstrap]});
};
