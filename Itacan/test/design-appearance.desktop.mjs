// Run from Itacan/ after a production build. Optional argument records the computed styles.
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {_electron} from 'playwright-core';
import {selectMode} from './document-ui.mjs';
import preferences from '../contracts/preferences.cjs';

const scratch = await mkdtemp(path.join(tmpdir(), 'itacan-appearance-'));
const library = path.join(scratch, 'Synthetic library');
const env = {...process.env};
delete env.ELECTRON_RUN_AS_NODE;
const samples = [];
let app, page;
const button = name => page.getByRole('button',{name,exact:true});
async function openLibrary(profile, osScheme) {
  app = await _electron.launch({executablePath:createRequire(import.meta.url)('electron'),env,
    args:['--user-data-dir='+path.join(scratch,profile),path.resolve('build/app')]});
  if (osScheme) await app.evaluate(({nativeTheme},scheme)=>{nativeTheme.themeSource=scheme;},osScheme);
  page = await app.firstWindow();
  page.setDefaultTimeout(6000);
  await page.setViewportSize({width:1440,height:900});
  await page.context().setOffline(true);
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
  await button('Choose a folder').click();
  await button('New project').waitFor();
}
async function closeApp() {
  if (!app) return;
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
  await app.close().catch(()=>{});
  app = undefined;
}
try {
  await mkdir(library);
  await openLibrary('first-profile');
  for (const theme of preferences.choices.theme) {
    for (const [i,accent] of preferences.choices.accent.entries()) {
      // Keep the historical four named-accent samples comparable to Phase 3.
      const sampleIndex=Math.max(0,i-1);
      const density=preferences.choices.density[sampleIndex%2], textSize=preferences.choices.textSize[sampleIndex%3];
      await button('Settings').click();
      for (const [label,value] of Object.entries({Theme:theme,'Accent colour':accent,Density:density,'Text size':textSize}))
        await page.getByLabel(label,{exact:true}).selectOption(value);
      await button('Close dialog').click();
      await button('New project').click();
      await page.mouse.move(0,0);
      await page.evaluate(()=>document.fonts.ready);
      const result = await page.evaluate(()=>{
        const selectors=['html','.calendar-panel','dialog[open]','dialog[open] .primary','dialog[open] input','.heat-day'];
        return Object.fromEntries(selectors.map(selector=>{
          const css=getComputedStyle(document.querySelector(selector));
          const keys=['color','backgroundColor','borderTopColor','borderRadius','fontFamily','fontSize','padding','minHeight','outlineColor','boxShadow'];
          return [selector,Object.fromEntries(keys.map(key=>[key,css[key]]))];
        }));
      });
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      samples.push({theme,accent,density,textSize,result});
      await page.keyboard.press('Escape');
    }
  }
  if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(samples,null,2)+'\n');
  console.log('Inspected production Home and New project across',samples.length,'saved appearance combinations.');
  await button('Settings').click();
  await page.getByLabel('Theme',{exact:true}).selectOption('Classic Dark');
  await page.getByLabel('Motion',{exact:true}).selectOption('Reduced');
  await button('Editing').click();
  await page.getByLabel('Reading width',{exact:true}).selectOption('Narrow');
  await button('Close dialog').click();
  await page.getByRole('dialog').waitFor({state:'detached'});
  await closeApp();
  await writeFile(path.join(library,'Resources/Research/Field log.md'),'# Field log\n\nTwo readings recorded.');
  await openLibrary('fresh-profile');
  for (const colorScheme of ['dark','light']) {
    await page.emulateMedia({colorScheme});
    assert.equal(await page.locator('html').getAttribute('data-theme'),'Classic Dark');
    assert.equal(await page.locator('html').evaluate(node=>getComputedStyle(node).colorScheme),'dark');
  }
  const saved = await page.locator('html').evaluate(root=>({...root.dataset}));
  for (const [key,value] of Object.entries({accent:'Amber',density:'Compact',textSize:'Standard',motion:'Reduced',readingWidth:'Narrow'}))
    assert.equal(saved[key],value);
  await button('Research').click();
  await page.getByRole('option').filter({hasText:'Field log.md'}).dblclick();
  await selectMode(page,'Read');
  // A matching Markdown heading replaces the generated reading title.
  const title = page.locator('.prose > h1').filter({hasText:'Field log'});
  await title.waitFor();
  for (const [width,pixels] of [['Narrow','600px'],['Wide','900px'],['Standard','700px']]) {
    if (width!=='Narrow') {
      await button('Settings').click();
      await button('Editing').click();
      await page.getByLabel('Reading width',{exact:true}).selectOption(width);
      await button('Close dialog').click();
      await page.getByRole('dialog').waitFor({state:'detached'});
    }
    assert.equal(await title.evaluate(node=>getComputedStyle(node).maxWidth),pixels);
  }
  console.log('Reopened saved appearance in a fresh Electron profile, preserved its concrete theme across OS changes, and checked all three widths in a real document.');
  await closeApp();
  const workFile = path.join(library,'itacan-work.json');
  const oldState = JSON.parse(await readFile(workFile,'utf8'));
  oldState.settings.theme = 'system';
  oldState.settings.accent = 'Forest';
  await writeFile(workFile,JSON.stringify(oldState));
  await openLibrary('legacy-system','dark');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'Classic Dark');
  assert.equal(await page.locator('html').getAttribute('data-accent'),'Forest');
  assert.equal(JSON.parse(await readFile(workFile,'utf8')).settings.theme,'Classic Dark');
  await closeApp();
  await openLibrary('migrated-system','light');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'Classic Dark');
  console.log('Legacy System resolved to Classic Dark on first open and survived reopening on a light OS with its Forest accent.');
} finally {
  await closeApp();
  await rm(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
