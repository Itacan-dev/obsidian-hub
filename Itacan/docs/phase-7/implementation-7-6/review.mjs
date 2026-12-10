import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {desktop} from '../implementation-7-5/refinement/desktop.mjs';
import {makeSettings} from './fixture.mjs';
import {preferenceChecks,reopenChecks} from './preferences.mjs';
import {recordChecks,restrictionChecks} from './records.mjs';

const out=path.dirname(fileURLToPath(import.meta.url)),temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-settings-review-'));
const dir=path.join(temp,'Field library'),result={screens:{},checks:{},rendererErrors:[]};
let run;
async function launch(profile) {
  const instance=await desktop(temp,dir,profile);
  const {page,button,action,dialog}=instance;
  const panel=()=>dialog().locator('.settings-page');
  const field=name=>dialog().getByLabel(name,{exact:true});
  async function close(name='Close dialog'){
    const count=await page.locator('dialog[open]').count();
    await action(name).click();await page.waitForFunction(n=>document.querySelectorAll('dialog[open]').length<n,count);
  }
  async function settings(name='Appearance'){
    await button('Settings').click();await action(name).click();
    await panel().getByRole('heading',{name,exact:true}).waitFor();
  }
  const state=async()=>JSON.parse(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8'));
  const paints=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  async function shot(key){
    await paints();await page.mouse.move(1,1);
    const m=await measure();assert.ok(m.horizontal<=1 && m.navHorizontal<=1,key+' horizontal overflow '+JSON.stringify(m));
    assert.equal(m.footer,false);result.screens[key]=m;
    await page.screenshot({path:path.join(out,key+'.png')});
  }
  function measure(){return dialog().evaluate(d=>{
    const rect=n=>{if(!n)return null;const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10);};
    const nav=d.querySelector('.settings-navigation'),page=d.querySelector('.settings-page,.statistics-grid'),row=page.querySelector('.setting-row');
    return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,text:document.documentElement.dataset.textSize,density:document.documentElement.dataset.density,
      window:rect(d),nav:rect(nav),page:rect(page),header:rect(d.querySelector('header')),row:rect(row),control:rect(row?.querySelector('select,input')),
      rowPadding:row && getComputedStyle(row).paddingTop,rowGap:row && getComputedStyle(row).columnGap,
      sectionGap:row && getComputedStyle(row.closest('.settings-section')).marginBlockStart,
      pageInset:getComputedStyle(page).paddingInlineStart,top:page.scrollTop,contentHeight:page.scrollHeight,
      horizontal:page.scrollWidth-page.clientWidth,navHorizontal:nav?nav.scrollWidth-nav.clientWidth:0,footer:!!d.querySelector('footer')};
  });}
  return {...instance,field,panel,close,settings,state,paints,shot,measure,dir,temp,result};
}
async function stop(){if(run){result.rendererErrors.push(...run.errors);await run.stop();run=null;}}
async function visuals(s){
  const {action,field,page,dialog,panel,settings,close,shot,measure,paints}=s;
  for(const [key,theme] of [['light','Classic Light'],['dark','Classic Dark']]){
    await settings();await field('Theme').selectOption(theme);await field('Density').selectOption('Comfortable');await field('Text size').selectOption('Standard');
    await page.waitForFunction(t=>document.documentElement.dataset.theme===t && document.documentElement.dataset.textSize==='Standard' && document.documentElement.dataset.density==='Comfortable',theme);
    for(const [id,title] of Object.entries({appearance:'Appearance',editing:'Editing',workspaces:'Workspaces',tasks:'Tasks',files:'Files & Data',shortcuts:'Shortcuts',music:'Music',device:'Device overrides'})){
      await action(title).click();if(title==='Device overrides')await dialog().getByText('No applications configured.').waitFor();
      await shot(key+'-'+id);
    }
    await action('History').click();
    for(const category of ['Tasks','Plans','Oaths','Activity']){
      await panel().getByRole('group',{name:'History category'}).getByRole('button',{name:category,exact:true}).click();
      if(category==='Oaths')await dialog().locator('.history-records summary').first().press('Enter');
      await shot(key+'-history-'+category.toLowerCase());
    }
    await action('Statistics').click();await dialog().getByRole('heading',{name:'Work distribution'}).waitFor();
    await shot(key+'-statistics');await dialog().locator('.statistics-grid').evaluate(n=>n.scrollTop=n.scrollHeight);await shot(key+'-statistics-inventory');await close();
    await action('Appearance').click();await field('Density').selectOption('Compact');await field('Text size').selectOption('Extra large');
    await page.waitForFunction(()=>document.documentElement.dataset.textSize==='Extra large' && document.documentElement.dataset.density==='Compact');
    await page.setViewportSize({width:480,height:620});await shot(key+'-constrained-appearance');
    await action('History').click();await action('Oaths').click();await shot(key+'-constrained-history');
    await action('Statistics').click();await dialog().getByText('Work distribution',{exact:true}).waitFor();await shot(key+'-constrained-statistics');await close();
    await page.setViewportSize({width:1200,height:850});await close();
  }
  await settings();await field('Density').selectOption('Comfortable');await field('Text size').selectOption('Standard');
  await page.waitForFunction(()=>document.documentElement.dataset.textSize==='Standard' && document.documentElement.dataset.density==='Comfortable');
  const base=await measure();
  const vars={'--dialog-width':'840px','--dialog-height':'620px','--settings-sidebar':'150px','--settings-page-inset':'16px','--settings-section-gap':'25px','--settings-row-padding':'11px','--settings-row-gap':'18px'};
  await dialog().evaluate((d,vars)=>{for(const [k,v] of Object.entries(vars))d.style.setProperty(k,v);},vars);await paints();
  const trial=await measure();assert.equal(trial.nav[2],150);assert.equal(trial.window[2],840);assert.equal(trial.window[3],620);assert.equal(trial.pageInset,'16px');assert.equal(trial.rowPadding,'11px');
  assert.equal(trial.sectionGap,'25px');assert.equal(trial.rowGap,'18px');
  await dialog().evaluate((d,vars)=>Object.keys(vars).forEach(k=>d.style.removeProperty(k)),vars);await paints();assert.deepEqual(await measure(),base);
  const start=await measure();await panel().evaluate(n=>n.scrollTop=n.scrollHeight);const scrolled=await measure();assert.deepEqual(scrolled.nav,start.nav);assert.deepEqual(scrolled.header,start.header);
  const motion=field('Motion');await motion.focus();const beforeEdit=await measure();assert.ok(beforeEdit.top>0);
  await motion.selectOption('Reduced');await page.waitForFunction(()=>document.documentElement.dataset.motion==='Reduced');
  assert.equal((await measure()).top,beforeEdit.top);assert.ok(await motion.evaluate(n=>document.activeElement===n));
  const appearance=action('Appearance');await appearance.focus();await appearance.press('ArrowDown');await page.keyboard.press('Enter');
  await panel().getByRole('heading',{name:'Editing',exact:true}).waitFor();await action('Editing').press('End');
  assert.ok(await action('Statistics').evaluate(n=>document.activeElement===n));await page.keyboard.press('Home');
  assert.ok(await appearance.evaluate(n=>document.activeElement===n));
  result.checks.geometry={base,trial,restored:true};await close();
}
try{
  const fixture=await makeSettings(dir);run=await launch('profile');
  const {electron,served}=await identity(run.page,run.app);Object.assign(result,{electron,served});
  console.log('Capturing Classic pages, history and statistics');await visuals(run);
  console.log('Checking preference ownership and transactions');await preferenceChecks(run);
  await stop();run=await launch('profile');await reopenChecks(run,false);await stop();
  run=await launch('second-profile');await reopenChecks(run,true);
  console.log('Checking historical sources and metric scopes');await recordChecks(run,fixture);
  console.log('Checking active and continuing restrictions');await restrictionChecks(run,fixture);
  await stop();assert.deepEqual(result.rendererErrors,[]);
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2)+'\n');
  console.log(Object.keys(result.screens).length+' production screenshots and all Settings checks passed.');
} finally {await stop();await fs.rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:180});}
