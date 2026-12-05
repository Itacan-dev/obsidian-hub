// Run from Itacan/ after npm run build. Every file and profile belongs to this run.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,copyFile,rename,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {_electron} from 'playwright-core';
import {samplePdf} from './sample-pdf.mjs';
import {createTestProject} from './project-fixture.mjs';

const require=createRequire(import.meta.url);
const directory=await mkdtemp(path.join(tmpdir(),'itacan-commitment-desktop-'));
const library=path.join(directory,'Library');
const profile=path.join(directory,'Profile');
const workfile=path.join(library,'itacan-work.json');
const disk=async()=>JSON.parse(await readFile(workfile,'utf8'));
let desktop;
try {
  await mkdir(library);
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  desktop=await _electron.launch({executablePath:require('electron'),env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
  const page=await desktop.firstWindow();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().setOffline(true);
  page.setDefaultTimeout(8000);
  const btn=name=>page.getByRole('button',{name,exact:true});
  const dlg=()=>page.getByRole('dialog').last();
  const db=name=>dlg().getByRole('button',{name,exact:true});
  await desktop.evaluate(({dialog},selected)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[selected]});},library);
  await btn('Choose a folder').click();
  await btn('New project').waitFor();
  const papers=path.join(library,'Resources','Research','Papers');
  await mkdir(path.join(papers,'Incoming'),{recursive:true});
  await copyFile('examples/Field Library/Projects/Forest survey/canopy.jpg',path.join(papers,'Incoming','Canopy.jpg'));
  await writeFile(path.join(papers,'Incoming','Sampling.pdf'),samplePdf());
  await createTestProject(page,'Measurements');
  await btn('Measurements').click({button:'right'});
  await page.getByRole('menuitem',{name:'Attach Resource folder'}).click();
  await dlg().getByLabel('Resource',{exact:true}).selectOption('Research');
  await db('Papers').click();await db('Attach folder').click();
  await btn('Measurements').click();
  await btn('Research / Papers').click();
  await btn('Quick Add').click();
  await dlg().getByLabel('Capture text').fill('Calibrate instrument');
  await db('Create task…').click();await db('Projects/Measurements').click();
  for(const name of ['Research / Papers','Incoming','Canopy.jpg','Choose']) await db(name).click();
  await db('Add task').click();await db('Close dialog').click();
  await btn('Location').click();
  await page.waitForFunction(()=>document.querySelector('.media-image')?.naturalWidth>0);
  assert.equal((await disk()).lastLayout.workspace,'Projects/Measurements');
  await btn('Workspace').click();
  // Moving the parent outside Itacan leaves the original source unavailable.
  await rename(path.join(papers,'Incoming'),path.join(papers,'Relocated'));
  await btn('Location').click();
  await dlg().getByRole('heading',{name:'Relink task source'}).waitFor();
  for(const name of ['Research / Papers','Relocated','Sampling.pdf','Choose']) await db(name).click();
  await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
  await btn('Location').click();
  await page.locator('.pdf-text-layer').getByText('Sampling methods').waitFor();
  assert.equal((await disk()).tasks[0].owner,'Projects/Measurements');
  await btn('Workspace').click();
  // An existing library may contain a roadmap even after its dashboard route retires.
  await page.evaluate(async()=>{
    const {library}=await window.itacan.home();
    await window.itacan.roadmap(library.session,'save',{owner:'Projects/Measurements',kind:'milestone',title:'Dataset release',start:'2026-12-15'});
  });
  assert.equal(await btn('Roadmap').count(),0);

  async function start(condition) {
    await btn('The Oath').click();
    assert.equal(await dlg().getByLabel('Workspace',{exact:true}).inputValue(),'Projects/Measurements');
    await dlg().getByLabel('Fulfilment').selectOption(condition);
    await dlg().getByRole('checkbox',{name:'Calibrate instrument'}).check();
    await db('Take Oath').click();await btn('The Oath · active').waitFor();
  }
  await start('Until selected tasks are complete');
  const refused=await page.evaluate(async()=>{
    const {library}=await window.itacan.home();
    try { await window.itacan.entries(library.session,'Resources/Explorations'); return false; }
    catch {return true;}
  });
  assert.equal(refused,true);
  await btn('The Oath · active').click();
  await dlg().getByRole('checkbox',{name:'Calibrate instrument'}).check();
  await dlg().getByText('Oath fulfilled',{exact:true}).waitFor();await db('Done').click();
  assert.equal((await disk()).oathHistory[0].status,'fulfilled');

  await page.getByText('Completed (1)',{exact:true}).click();
  await page.getByLabel('Reopen Calibrate instrument',{exact:true}).uncheck();
  await start('Fixed duration');
  assert.ok(await btn('Home').isDisabled());
  await btn('Settings').click();await db('History').click();
  assert.equal(await dlg().getByLabel('History workspace').inputValue(),'Projects/Measurements');
  assert.ok(await dlg().getByLabel('History workspace').isDisabled());
  assert.equal(await dlg().getByRole('group',{name:'History category'}).getByRole('button',{name:'Plans'}).count(),0);
  assert.equal(await db('Statistics').count(),0);
  await db('Files & Data').click();await db('Switch library').click();
  await db('Keep Oath').click();
  await db('Cancel').click();
  assert.equal((await disk()).oath.status,'active');
  await btn('The Oath · active').click();await db('Break Oath').click();
  await db('Keep Oath').click();assert.equal((await disk()).oath.status,'active');
  await db('Break Oath').click();await db('Break Oath').click();
  await dlg().getByText('Oath broken',{exact:true}).waitFor();await db('Done').click();
  assert.ok(await btn('Home').isEnabled());
  await btn('Settings').click();await db('History').click();
  await dlg().getByRole('group',{name:'History category'}).getByRole('button',{name:'Oaths'}).click();
  await page.getByText(/^Oath fulfilled ·/).waitFor();
  await page.getByText(/^Oath broken ·/).waitFor();
  await db('Cancel').click();
  const state=await disk();
  assert.equal(state.oath,null);
  assert.deepEqual(state.oathHistory.map(o=>o.status),['broken','fulfilled']);
  assert.equal(state.roadmaps['Projects/Measurements'][0].title,'Dataset release');
  assert.equal(state.tasks.length,1);
  assert.deepEqual(errors,[]);
  console.log('Passed shared image/PDF task source, relink, retained roadmap data, Oath fulfilment, deliberate Break and history.');
} finally {
  if(desktop) {
    await desktop.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(win=>win.destroy())).catch(()=>{});
    await desktop.close().catch(()=>{});
  }
  await rm(directory,{recursive:true,force:true,maxRetries:4,retryDelay:200});
}
