// Run from Itacan/ after npm run build. Output defaults to a new temporary directory.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {mock} from 'node:test';
import {_electron} from 'playwright-core';
import storage from '../../../main/library.cjs';
import work from '../../../main/work.cjs';
import preferences from '../../../contracts/preferences.cjs';

const out = path.resolve(process.argv[2] || await fs.mkdtemp(path.join(os.tmpdir(),'itacan-baseline-images-')));
console.log('Baseline output directory:',out);
const temp = await fs.mkdtemp(path.join(os.tmpdir(),'itacan-baseline-library-'));
const fixed = new Date('2026-11-28T12:00:00+01:00').getTime();
mock.timers.enable({apis:['Date'],now:fixed});
const env = {...process.env, TZ:'Europe/Stockholm'};
delete env.ELECTRON_RUN_AS_NODE;
const measurements = [], screens = [], errors = [];
const project = 'Projects/Canopy survey', task = 'Calibrate the light meter';
async function seed(dir,theme,empty) {
  await fs.mkdir(dir,{recursive:true});
  const library = await storage.openLibrary(dir,true);
  const store = new work.LibraryWork(library);
  const concrete = theme === 'light' ? 'Classic Light' : 'Classic Dark';
  await store.command('settings','save',{theme:preferences.choices.theme.includes(concrete) ? concrete : theme});
  if(empty) return;

  await library.create('Projects','Canopy survey','folder');
  await library.create('Projects','Soil archive','folder');
  await library.create(project,'Observations','note','# Canopy observations\n\nThe north transect contains twelve sampling plots.\n\n## Instrument check\n\nCompare the light meter with the reference reading before the afternoon pass.\n\n| Plot | Relative light |\n| --- | --- |\n| North 1 | 0.62 |\n| North 2 | 0.47 |');
  await library.create('Resources/Literature','Sampling handbook','note','## Reference method\n\nUse a paired reading in each plot.');
  if (process.argv.includes('--buttons')) {
    await library.create(project,'Button review reference','note','[Field observation](./Observations.md)');
  }
  if (process.argv.includes('--icons')) {
    for(const name of ['Samples','Archive']) await library.create(project,name,'folder');
    await library.create(project+'/Samples','Notebook','note','Synthetic field record.');
    await fs.copyFile('assets/horizon.jpg',path.join(dir,project,'Samples','Field.jpg'));
  }
  if (process.argv.includes('--typography')) {
    const {noteName,passage}=await import('../../../test/typography-review.mjs');
    await library.create(project,noteName,'note',passage);
  }
  if (process.argv.includes('--spacing')) {
    for (let n=1;n<=40;n++) await library.create('Resources/Literature','Reference '+n,'note','Synthetic field reference.');
  }
  if(process.argv.includes('--spacing-closure')){
    const title='Calibrate the light meter and compare the afternoon reference readings at the western sampling station';
    for(const owner of [project,'Resources/Literature']){
      await store.command('task','save',{owner,title,due:'2026-11-27'});
    }
    for(let date=10;date<=27;date++){
      const entries=[project,'Resources/Literature'].map(owner=>({owner,score:2,summary:'Checked the reference readings.',expected:null}));
      await store.command('progress','save',{day:'2026-11-'+date,entries});
    }
  }
  for(let n=1;n<=24;n++) await library.create(project,'Transect '+String(n).padStart(2,'0'),'note','A synthetic plot observation.');
  for(const title of [task,'Review the sampling protocol','Compare afternoon readings',...Array.from({length:12},(_,i)=>'Inspect transect '+String(i+1).padStart(2,'0'))])
    await store.command('task','save',{owner:project,title,due:'2026-11-28'});
  await store.command('task','save',{owner:project,title:'Take the evening reading',start:'2026-11-28',startTime:'19:00'});
  await store.command('inbox','add',{text:'Check the reference sensor before the next visit.'});
  await store.command('inbox','add',{text:'Compare the north and south transects.'});
  await store.command('plan','add',{kind:'note',ref:project+'/Observations.md'});
  await store.command('plan','note',{note:'Review the transect observations.'});
  await store.command('progress','save',{day:'2026-11-28',entries:[{owner:project,score:3,summary:'Completed paired readings across twelve plots.',expected:null}]});
}

async function run(theme) {
  if (process.argv.includes('--icons') && process.env.ITACAN_ICON_TRIAL && process.env.ITACAN_ICON_TRIAL!=='approved' && theme==='light') return;
  const populated = path.join(temp,theme,'Field station'), empty = path.join(temp,theme,'Empty library');
  await seed(populated,theme,false); await seed(empty,theme,true);
  const app = await _electron.launch({executablePath:createRequire(import.meta.url)('electron'),env,
    args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(temp,theme,'profile'),await fs.realpath(path.resolve(process.argv.includes('--buttons') && process.env.ITACAN_BUTTON_APP || process.argv.includes('--icons') && process.env.ITACAN_ICON_APP || 'build/app'))]});
  try {
    await app.evaluate((_,now)=>process.getBuiltinModule('node:test').mock.timers.enable({apis:['Date'],now}),fixed);
    const page = await app.firstWindow();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push({theme,message:e.message}));
    await page.context().setOffline(true);
    await page.clock.setFixedTime(new Date(fixed));
    const btn = name=>page.getByRole('button',{name,exact:true});
    const dlg = ()=>page.locator('dialog[open]').last();
    const db = name=>dlg().getByRole('button',{name,exact:true});
    async function openLibrary(name,dir) {
      await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({filePaths:[dir],canceled:false});},dir);
      await btn(name).click();
      await btn('New project').waitFor();
      await btn(path.basename(dir)).waitFor();
    }
    const size=(width,height)=>page.setViewportSize({width,height});
    async function settle() {
      await page.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    }
    async function snap(name,selector) {
      await page.locator(selector).first().waitFor();
      await settle();
      const file=theme+'/'+name+'.png';
      await fs.mkdir(path.join(out,theme),{recursive:true});
      await page.screenshot({path:path.join(out,file),caret:'hide'});
      screens.push({file,...await page.evaluate(()=>{
        const dialog=[...document.querySelectorAll('dialog[open]')].at(-1);
        const rect=dialog?.getBoundingClientRect();
        return {width:innerWidth,height:innerHeight,theme:document.documentElement.dataset.scheme || document.documentElement.dataset.theme,dialog:dialog?.querySelector('h2')?.textContent,dialogSize:rect&&[rect.width,rect.height],locale:navigator.language};
      })});
      console.log(file);
    }
    async function measure(view) {
      await settle();
      measurements.push(await page.evaluate(({theme,view})=>{
        const rect=e=>{const {x,y,width,height}=e.getBoundingClientRect();return {x,y,width,height};};
        const select=s=>[...document.querySelectorAll(s)].map(e=>({name:e.querySelector('h2')?.textContent||e.className,rect:rect(e),padding:getComputedStyle(e).padding,header:e.querySelector('header')&&rect(e.querySelector('header')),heading:e.querySelector('h2')&&rect(e.querySelector('h2'))}));
        const scroll=[...document.querySelectorAll('#view,.scroll-body,.home-section.panel,.project-grid,.resource-grid,.file-list,.tree-rows,.prose,.dialog-body')].map(e=>{
          const old=e.scrollTop,outer=document.querySelector('#view'),before=outer.scrollTop; e.scrollTop=old<10?25:0;
          const moved=e.scrollTop!==old,outerDelta=outer.scrollTop-before;e.scrollTop=old;
          return {name:e.className||e.id,overflow:getComputedStyle(e).overflowY,height:e.clientHeight,content:e.scrollHeight,moved,outerDelta};
        });
        const grid=document.querySelector('.home-panels,.workspace-work');
        return {theme,view,viewport:[innerWidth,innerHeight],canvas:grid?.getBoundingClientRect().width,columns:grid&&getComputedStyle(grid).gridTemplateColumns,gap:grid&&getComputedStyle(grid).gap,bodyWidth:document.documentElement.scrollWidth,panels:select('.home-panels > section,.workspace-work .files,.workspace-summary > section,.dashboard-cover,.desk-rail,.rail-panels > *,.tabs,.document-tools,.prose > h1,dialog[open],dialog[open] footer'),scroll};
      },{theme,view}));
    }
    async function close(){await db('Close dialog').click();}
    if (process.argv.includes('--buttons')) {
      const {reviewButtons}=await import('../../../test/button-review.mjs');
      await reviewButtons({page,app,out,theme,btn,db,dlg,close,task,size,settle,openLibrary,populated});
      if(errors.length) throw Error(JSON.stringify(errors));
      return;
    }
    if (process.argv.includes('--icons')) {
      const {reviewIcons}=await import('../../../test/icon-review.mjs');
      await reviewIcons({page,app,fs,path,out,theme,btn,db,dlg,close,task,size,settle,openLibrary,populated,project});
      if(errors.length)throw Error(JSON.stringify(errors));
      return;
    }
    if (process.argv.includes('--boundaries')) {
      const {reviewBoundaries}=await import('../../../test/boundary-review.mjs');
      await reviewBoundaries({page,app,fs,path,out,theme,btn,db,close,task,size,settle,openLibrary,empty,populated});
      if(errors.length) throw Error(JSON.stringify(errors));
      return;
    }
    if (process.argv.includes('--spacing-closure')) {
      await openLibrary('Choose a folder',populated);
      const {verifyAdjustments}=await import('../../../test/spacing-closure.mjs');
      await verifyAdjustments({page,out,btn,settle,size});
      if(errors.length) throw Error(JSON.stringify(errors));
      return;
    }
    if (process.argv.includes('--spacing')) {
      const {reviewSpacing} = await import('../../../test/spacing-review.mjs');
      await reviewSpacing({page,theme,out,zoom:factor=>app.evaluate(({BrowserWindow},z)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(z),factor),settle,size,btn,dlg,close,openLibrary,populated,empty,task});
      if (errors.length) throw Error(JSON.stringify(errors));
      return;
    }
    if (process.argv.includes('--typography')) {
      await openLibrary('Choose a folder',populated);
      const {reviewTypography}=await import('../../../test/typography-review.mjs');
      await reviewTypography({page,theme,out,settle,size,btn,dlg,close,task});
      if (errors.length) throw Error(JSON.stringify(errors));
      return;
    }
    await size(1920,1280);
    await openLibrary('Choose a folder',empty);
    await snap('home-empty','.home-panels');await measure('Home empty');
    await btn('Inbox').click();await snap('inbox-empty','.inbox');await close();
    await btn('Log progress').click();await snap('report-empty','.report-body');await close();
    await openLibrary('Empty library',populated);
    await snap('home','.task-row'); await measure('Home');
    if (process.argv.includes('--accent-comparison')) {
      for (const accent of ['Blue','Theme default']) {
        await btn('Settings').click();
        await dlg().getByLabel('Accent colour',{exact:true}).selectOption(accent);
        await db('Save settings').click(); await dlg().waitFor({state:'hidden'});
        if (accent==='Blue') await snap('home-blue','.task-row');
      }
    }
    measurements.push({view:'Task availability',theme,greeting:await page.locator('.dashboard-heading .muted').first().innerText(),
      visibleRows:await page.locator('.task-list .task-row:visible').count(),summaries:await page.locator('.task-list summary:visible').allTextContents()});
    if(theme==='light'){
      await size(2560,1440);await measure('Home historical viewport');
      // Derive viewport widths from the measured content box, including its gutters.
      for(const target of [1001,1000,701,700,699]){
        let width=target+70;
        for(let i=0;i<8;i++){
          await size(width,800);await settle();
          const actual=await page.locator('.home-panels').evaluate(e=>e.clientWidth);
          if(actual===target)break;
          width+=target-actual;
        }
        await measure('Home breakpoint '+target);
        if(target===699)await snap('home-narrow','.calendar-panel');
      }
    }
    await size(1440,900);
    await btn('New project').click();await snap('project-create','dialog[open] input');await close();
    await btn('Add task').click();await snap('task-create','.task-form');await close();
    await btn(task).first().click();await snap('task-edit','.task-form');await close();
    await btn('Edit plan').click();await snap('plan','.daily-plan');
    await db('Add to plan').click();await snap('plan-picker','.plan-picker');await close();await db('Done').click();
    await btn('Quick Add').click();await snap('quick-add','.capture-form');await close();
    await btn('Inbox').click();await snap('inbox','.inbox-detail');await close();
    await btn('Settings').click();await snap('settings','.settings-panel');await close();
    await btn('Log progress').click();await snap('report','.report-body');await close();
    await btn('Statistics').click();await snap('statistics','.statistics');await close();
    await size(1920,1280);await btn('Literature').click();await snap('resource','.file-row');await measure('Resource');
    await btn('Home').click();await btn('Canopy survey').click();await snap('project','.file-row');await measure('Project');
    if(theme==='light')for(const [width,height] of [[2560,1440],[1040,740],[960,740],[740,530]]){await size(width,height);await measure('Project responsive');}
    await size(1440,900);
    await page.getByRole('option').filter({hasText:'Observations.md'}).dblclick();
    await snap('desk','.reading-title');await measure('Desk');
    await btn('Workspace').click();await btn('The Oath').click();await snap('oath-setup','.oath-form');
    await dlg().getByRole('checkbox',{name:task,exact:true}).check();
    await db('Take Oath').click();const active=btn('The Oath · active');await active.waitFor();
    await page.mouse.move(0,0); await settle();
    measurements.push({view:'Active Oath',theme,...await active.evaluate(e=>({color:getComputedStyle(e).color,fill:getComputedStyle(e).backgroundColor}))});
    if (preferences.themes) {
      const paired = await active.evaluate(button=>{
        const style=getComputedStyle(button);
        const rgb=key=>'rgb('+style.getPropertyValue(key).trim().slice(1).match(/../g).map(v=>parseInt(v,16)).join(', ')+')';
        return style.color===rgb('--on-accent') && style.backgroundColor===rgb('--accent-fill');
      });
      if (!paired) throw Error('Active Oath does not use the theme action pair.');
    }
    await snap('oath-workspace','.oath-control.active');await active.click();await snap('oath-active','dialog[open]');
  } finally {
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await app.close().catch(()=>{});
  }
}
try {
  for(const theme of process.argv.includes('--spacing-closure') ? ['light'] : ['light','dark'])await run(theme);
} finally {
  await fs.mkdir(out,{recursive:true});
  if (!process.argv.includes('--buttons') && !process.argv.includes('--icons') && !process.argv.includes('--boundaries') && !process.argv.includes('--typography') && !process.argv.includes('--spacing') && !process.argv.includes('--spacing-closure')) await fs.writeFile(path.join(out,'measurements.json'),JSON.stringify({screens,measurements,errors},null,2)+'\n');
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  mock.timers.reset();
}

