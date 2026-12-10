// Run from the ordinary Itacan checkout after npm run build.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {makeReports,now,project,research,knowledge,marsh,today,historical,busyDay,archiveDay} from './fixture.mjs';
import {workflowChecks} from './workflows.mjs';

const out=path.dirname(fileURLToPath(import.meta.url)),build=path.resolve('build/app');
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-report-review-')),directory=path.join(temp,'Field library');
const results={screens:{},checks:{},rendererErrors:[]};
let app,page;
const dlg=()=>page.locator('dialog[open]').last();
const btn=(name,area=page)=>area.getByRole('button',{name,exact:true});
const db=name=>btn(name,dlg()),panel=()=>page.locator('.progress-panel');
const cell=day=>panel().locator('.heat-day[data-day="'+day+'"]');
const card=owner=>dlg().locator('.report-card[data-owner="'+owner+'"]');
const note=owner=>dlg().getByLabel('Reflection for '+owner,{exact:true});
const score=(owner,n)=>btn(String(n),card(owner).locator('.report-scores'));
const stored=async()=>JSON.parse(await fs.readFile(path.join(directory,'itacan-work.json'),'utf8'));
const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const focused=node=>node.evaluate(n=>n===document.activeElement);
async function close(label) {
  await db(label).press('Enter');
  await page.locator('dialog[open]').waitFor({state:'hidden'});
}
async function theme(name,size='Standard',density='Comfortable') {
  await btn('Settings').click();await db('Appearance').click();
  for(const [field,value] of [['Theme',name],['Text size',size],['Density',density]])await dlg().getByLabel(field,{exact:true}).selectOption(value);
  await close('Save settings');
}
async function date(day) {
  await db('Choose report date').press('Enter');
  await dlg().getByLabel('Report date',{exact:true}).fill(day);await db('Use date').click();
}
async function expand(owner) {
  await card(owner).waitFor();
  const summary=card(owner).locator(':scope > summary');
  if (await summary.count() && !await card(owner).evaluate(n=>n.open)) await summary.press('Enter');
}
async function disclosure(owner) {
  await expand(owner);
  const el=card(owner).locator('.report-evidence');
  if(!await el.evaluate(n=>n.open)) await el.locator('summary').press('Enter');
}
async function measure() {
  return dlg().evaluate(d=>{
    const body=d.querySelector('.report-body');
    const rect=n=>{const r=n?.getBoundingClientRect();return r && [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10);};
    const art=body.querySelector('.report-art'),rating=body.querySelector('details[open] .report-scores');
    const bodyStyle=getComputedStyle(body),card=body.querySelector('.report-card');
    const nested=[...body.querySelectorAll('*')].filter(n=>n.tagName!=='TEXTAREA' && n.clientHeight && n.scrollHeight>n.clientHeight+1 && /^(auto|scroll)$/.test(getComputedStyle(n).overflowY));
    return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,text:document.documentElement.dataset.textSize,density:document.documentElement.dataset.density,
      window:rect(d),header:rect(d.querySelector('header')),body:rect(body),footer:rect(d.querySelector('footer')),art:rect(art),buttons:rating && [...rating.children].map(n=>rect(n).slice(2)),
      reflection:rect(body.querySelector('details[open] textarea')),cardGap:parseFloat(getComputedStyle(body.querySelector('.report-cards')).gap),
      eventPadding:body.querySelector('.report-event') && parseFloat(getComputedStyle(body.querySelector('.report-event')).paddingBlockStart),
      cards:body.querySelectorAll('.report-card').length,events:body.querySelectorAll('.report-event').length,cardInset:card && parseFloat(getComputedStyle(card).padding),
      scrolling:{offset:body.scrollTop,content:body.scrollHeight,visible:body.clientHeight,overflowY:bodyStyle.overflowY,nested:nested.map(n=>n.className),horizontal:body.scrollWidth-body.clientWidth}};
  });
}
async function shot(name) {
  await page.evaluate(()=>document.fonts.ready);await frames();await page.mouse.move(1,1);
  const m=await measure();
  assert.ok(m.scrolling.horizontal<=1 && !m.scrolling.nested.length,name+' body overflow');
  if(m.art) assert.equal(m.art[2],m.art[3]);
  if(m.buttons) assert.ok(Math.max(...m.buttons.map(b=>b[0]))-Math.min(...m.buttons.map(b=>b[0]))<=1);
  results.screens[name]=m;await page.screenshot({path:path.join(out,name+'.png')});
}
async function workspace(owner) {
  await page.locator('.home .collection-card[data-path="'+owner+'"]').click();await btn('Expand Files').waitFor();
}
async function home() {await btn('Home').click();await page.locator('.home .progress-panel').waitFor();}
async function askClose() {
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());
  await db('Keep working').waitFor();
}
async function emptyOffer() {
  const before=await stored();
  await workspace(knowledge);
  await page.locator('.file-row[data-path="'+knowledge+'/Field guide.pdf"]').dblclick();
  await page.locator('.selected-pane .media-paper canvas').waitFor();
  await btn('Next page',page.locator('.selected-pane')).click();
  await page.locator('canvas[aria-label="PDF page 2"]').waitFor();await home();
  for(const [k,name] of [['light','Classic Light'],['dark','Classic Dark']]){
    await theme(name);await askClose();
    assert.equal(await dlg().locator('.report-card').count(),0);
    assert.ok(await db('Save and close').isDisabled());assert.ok(await db('Close without reporting').isEnabled());
    await shot(k+'-empty-offer');await close('Keep working');
  }
  const after=await stored();assert.deepEqual(after.activity,before.activity);assert.deepEqual(after.reports,before.reports);
  results.checks.pdf={readPages:2,closeOffered:true,newActivities:0,newReports:0};
}
async function visuals(name,k) {
  await theme(name);await btn('Log progress').press('Enter');await db('Save progress').waitFor();
  assert.equal(await dlg().locator('.report-card').count(),2);assert.equal(await db('Add workspace').count(),0);
  await expand(project);await score(project,2).press('Space');
  await note(project).fill('Compared both gauges before the afternoon survey.');
  await expand(research);assert.equal(await dlg().locator('.report-card[open]').count(),2);
  await dlg().locator('.report-body').evaluate(n=>n.scrollTop=0);await shot(k+'-creation');await close('Cancel');
  await cell(historical).press('Enter');
  assert.equal(await dlg().locator('header time').first().textContent(),'9 December 2026');
  assert.equal(await dlg().locator('.report-card').count(),3);assert.equal(await dlg().locator('textarea,.report-scores').count(),0);
  assert.equal(await card(project).locator('.report-rating').textContent(),'0/4');
  assert.equal(await card(research).locator('.report-rating').textContent(),'Unrated');
  await shot(k+'-viewer');await disclosure(project);await shot(k+'-recorded-work');
  await db('Edit progress').click();await expand(project);await expand(research);
  assert.ok(await note(project).isDisabled());assert.equal(await score(project,0).getAttribute('aria-pressed'),'true');
  await shot(k+'-editing');await close('Cancel');assert.ok(await focused(cell(historical)));
  await btn('Expand Progress').click();await btn('Collapse Progress').waitFor();
  const archive=panel().getByRole('button',{name:/^Matched the \[nesting stations\]/});
  await archive.press('Enter');await card(marsh).waitFor();assert.equal(await db('Edit progress').count(),0);assert.equal(await dlg().locator('.report-card').count(),1);
  await disclosure(marsh);await shot(k+'-archive');await close('Close');assert.ok(await focused(archive));
  await btn('Collapse Progress').click();await btn('Expand Progress').waitFor();

  await theme(name,'Extra large','Compact');await page.setViewportSize({width:540,height:610});
  for(const kind of ['editor','viewer']){
    await cell(busyDay).press('Enter');
    if(kind==='editor')await db('Edit progress').click();
    await disclosure(project);
    const body=dlg().locator('.report-body'),initial=await measure();
    assert.equal(initial.cards,7);assert.ok(initial.events>=64);
    await body.evaluate((n,owner)=>{
      const section=n.querySelector('[data-owner="'+owner+'"] .report-evidence-section');
      n.scrollTop+=section.getBoundingClientRect().top-n.getBoundingClientRect().top-10;
    },project);await frames();const middle=await measure();
    assert.deepEqual(middle.header,initial.header);assert.deepEqual(middle.footer,initial.footer);assert.ok(middle.scrolling.offset>300);
    await shot(k+'-constrained-'+kind);
    await body.evaluate(n=>n.scrollTop=n.scrollHeight);await frames();
    const end=await measure();assert.ok(end.scrolling.offset+end.scrolling.visible>=end.scrolling.content-1);
    assert.deepEqual(end.footer,initial.footer);await close(kind==='editor'?'Cancel':'Close');
  }
  await page.setViewportSize({width:1200,height:850});await theme(name);
}
async function adjustment() {
  await btn('Log progress').click();await disclosure(project);
  const before=await measure();
  const vars={'--dialog-width':'656px','--report-art':'46px','--report-card-gap':'17px','--report-section-gap':'13px','--report-inset':'11px','--report-event-padding':'8px','--report-rating-height':'42px','--report-reflection-height':'82px'};
  await dlg().evaluate((d,vars)=>{for(const [k,v] of Object.entries(vars))d.style.setProperty(k,v);},vars);await frames();
  const trial=await measure();
  assert.equal(trial.window[2],656);assert.equal(trial.art[2],46);assert.equal(trial.cardGap,17);assert.equal(trial.cardInset,11);
  assert.equal(trial.eventPadding,8);assert.equal(trial.buttons[0][1],42);assert.equal(trial.reflection[3],82);
  await dlg().evaluate((d,vars)=>Object.keys(vars).forEach(k=>d.style.removeProperty(k)),vars);await frames();
  assert.deepEqual(await measure(),before);await close('Cancel');results.checks.adjustment={before,trial,restored:true};
}

try {
  const fixture=await makeReports(directory);
  const start=path.join(temp,'clock.cjs');
  await fs.writeFile(start,[
    'const {app}=require("electron");globalThis.reviewTime=Number(process.env.ITACAN_REVIEW_TIME);',
    'const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]));}static now(){return globalThis.reviewTime;}};',
    'app.setAppPath(process.env.ITACAN_REVIEW_APP);require(process.env.ITACAN_REVIEW_APP+"/main/app.cjs");'
  ].join('\n'));
  const env={...process.env,ITACAN_REVIEW_APP:build,ITACAN_REVIEW_TIME:String(now)};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(temp,'profile'),start]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);page.on('pageerror',e=>results.rendererErrors.push(e.message));
  await page.context().setOffline(true);await page.clock.setFixedTime(new Date(now));
  await page.setViewportSize({width:1200,height:850});
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},directory);
  await btn('Choose a folder').click();await btn('Expand Tasks').waitFor();
  const {electron:version,served}=await identity(page,app);Object.assign(results,{electron:version,served});
  console.log('Checking visit and PDF offers');await emptyOffer();
  for(const [key,name] of [['light','Classic Light'],['dark','Classic Dark']]){console.log('Capturing '+name);await visuals(name,key);}
  await adjustment();
  await workflowChecks({page,app,fixture,results,stored,btn,db,dlg,panel,cell,card,score,note,close,date,expand,disclosure,workspace,home,focused,frames,directory,askClose});
  assert.deepEqual(results.rendererErrors,[]);
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log(Object.keys(results.screens).length+' production screenshots and report checks passed.');
} finally {
  if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close();}
  await fs.rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:180});
}
