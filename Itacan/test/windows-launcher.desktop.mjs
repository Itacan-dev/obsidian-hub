import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import storage from '../main/library.cjs';

const appRoot = path.resolve(import.meta.dirname, '..');

function launch(profile) {
  // Exercise the same batch file that Explorer opens, including its quoting and runtime selection.
  const command = '""Open Itacan.cmd" "--user-data-dir=%ITACAN_LAUNCH_TEST_PROFILE%" --remote-debugging-address=127.0.0.1 --remote-debugging-port=0"';
  execFileSync(process.env.ComSpec, ['/d','/s','/c',command], {
    cwd:appRoot, env:{...process.env, ITACAN_LAUNCH_TEST_PROFILE:profile},
    windowsVerbatimArguments:true, windowsHide:true, stdio:'ignore', timeout:15000
  });
}

function checkSecondLaunch(profile) {
  // Electron's DevTools endpoint has no Browser.setWindowBounds. Select the
  // native window by this test's unique profile before minimizing it.
  const script = `
    $ErrorActionPreference = 'Stop'
    $processes = @(Get-CimInstance Win32_Process -Filter "Name='electron.exe'" | Where-Object {
      $_.CommandLine -and $_.CommandLine.Contains($env:ITACAN_LAUNCH_TEST_PROFILE) -and $_.CommandLine -notmatch '--type='
    })
    if ($processes.Count -ne 1) { throw 'Expected one Electron main process for the temporary profile.' }
    $window = (Get-Process -Id $processes[0].ProcessId).MainWindowHandle
    if ($window -eq [IntPtr]::Zero) { throw 'The test window has no native handle.' }
    Add-Type -Namespace ItacanTest -Name Window -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool ShowWindowAsync(System.IntPtr hwnd, int command);
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool IsIconic(System.IntPtr hwnd);
'@
    function Wait-Minimized([bool] $expected) {
      for ($i=0; $i -lt 100; $i++) {
        if ([ItacanTest.Window]::IsIconic($window) -eq $expected) { return }
        Start-Sleep -Milliseconds 50
      }
      throw "Window did not reach expected minimized state ($expected)."
    }
    if (-not [ItacanTest.Window]::ShowWindowAsync($window, 6)) { throw 'Could not minimize the test window.' }
    Wait-Minimized $true
    & '.\\Open Itacan.cmd' "--user-data-dir=$env:ITACAN_LAUNCH_TEST_PROFILE"
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
    Wait-Minimized $false
  `;
  execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{
    cwd:appRoot, env:{...process.env,ITACAN_LAUNCH_TEST_PROFILE:profile}, windowsHide:true, timeout:20000
  });
}

async function connect(profile) {
  const portFile = path.join(profile,'DevToolsActivePort');
  for (let attempt=0; attempt<100; attempt++) {
    const port = await readFile(portFile,'utf8').then(text=>text.split(/\r?\n/)[0], error=>{
      if (error.code !== 'ENOENT') throw error;
      return '';
    });
    if (port) return chromium.connectOverCDP('http://127.0.0.1:'+port, {timeout:8000});
    await delay(150);
  }
  throw Error('Open Itacan.cmd did not start Electron using the temporary profile.');
}

async function checkLaunch(t, reopen) {
  const scratch = await mkdtemp(path.join(tmpdir(),'itacan-launch-'));
  const profile = path.join(scratch,'Profile with spaces');
  let browser;
  t.after(async()=>{
    if (browser) {
      const session = await browser.newBrowserCDPSession().catch(()=>null);
      await session?.send('Browser.close').catch(()=>{});
      await browser.close();
    }
    await rm(scratch,{recursive:true,force:true,maxRetries:12,retryDelay:200});
  });
  await mkdir(profile);
  if (reopen) {
    const directory = path.join(scratch,'Synthetic field station');
    await mkdir(directory);
    await storage.openLibrary(directory,true);
    await writeFile(path.join(directory,'itacan-work.json'),JSON.stringify({
      version:1,tasks:[],inbox:[],settings:{theme:'dark',accent:'Blue'}
    }));
    await writeFile(path.join(profile,'settings.json'),JSON.stringify({directory}));
  }
  launch(profile);
  browser = await connect(profile);
  const context = browser.contexts()[0];
  const page = context.pages()[0] || await context.waitForEvent('page',{timeout:15000});
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  const button = name=>page.getByRole('button',{name,exact:true});
  if (reopen) {
    await button('New project').waitFor();
    assert.equal(new URL(page.url()).protocol,'itacan:');
    const root = page.locator('html');
    assert.equal(await root.getAttribute('data-theme'),'Classic Dark');
    assert.equal(await root.getAttribute('data-scheme'),'dark');
    assert.equal(await root.getAttribute('data-accent'),'Blue');
    for (const command of ['Add task','Settings']) {
      await button(command).click();
      await button('Cancel').click();
    }
    checkSecondLaunch(profile);
    assert.equal(context.pages().length,1);
    await button('New project').click();
    await button('Cancel').click();
  } else {
    await button('Choose a folder').waitFor();
    await button('Library guide').click();
    await button('Close dialog').click();
  }
  assert.deepEqual(errors,[]);
}

test('Windows launcher opens an interactive welcome screen', {skip:process.platform!=='win32'}, t=>checkLaunch(t,false));
test('Windows launcher reopens a library and restores its existing window', {skip:process.platform!=='win32'}, t=>checkLaunch(t,true));
