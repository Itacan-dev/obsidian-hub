import {chromium} from 'playwright-core';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
const tmp=process.argv[2]||await fs.mkdtemp(path.join(os.tmpdir(),'rm-review-'));
const browser=await chromium.launch({channel:'chrome',headless:true});
const p=await browser.newPage({offline:true,viewport:{width:1440,height:1010}});
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack)});
p.setDefaultTimeout(2800);
const delay=ms=>p.waitForTimeout(ms),q=s=>p.locator(s).first(),btn=a=>q('[data-act="'+a+'"]:visible'),hit=a=>btn(a).click(),key=k=>p.keyboard.press(k);
const shot=async n=>p.screenshot({path:path.join(tmp,n+'.png')});
const box=s=>q(s).boundingBox(),resize=(width,height=1000)=>p.setViewportSize({width,height});
const fill=(id,value)=>q('#editform [name='+id+']').fill(value);
const submit=()=>q('#editform button[type=submit]').click();
const assertSize=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Document overflow');
try {
 await p.goto(pathToFileURL(path.resolve(import.meta.dirname,'Review.html')).href);
 await delay(150);await shot('first');assert.deepEqual(errors,[]);
 await hit('layout:context');await delay(80);await shot('context');
 await hit('case:both');await hit('recent');await delay(240);await hit('layout:card');await shot('card');
 await hit('go:timeline');await shot('chart');
 await hit('go:history');await shot('history');
 await hit('go:choices');await shot('decisions');
 await hit('go:panel');await hit('case:empty');
 console.log('Initial review snapshots',tmp);
 const state=()=>p.evaluate(()=>({P,M,E,drawer,scope,tab,zoom,lo,hi,today}));
 const initial=await state();assert.equal(initial.E.length,0);
 await btn('new:phase').press('Enter');assert.equal(await q('[name=a]').inputValue(),'2026-12-16');
 assert.equal(await q('[name=z]').inputValue(),'');await fill('name','Phase Alpha');await key('Enter');
 assert.equal((await state()).P[0].end,null);await hit('phase:51');await hit('next:51');
 await fill('name','Stage 2');await submit();assert.equal((await state()).P[0].end,(await state()).today);
 await hit('undo');assert.equal((await state()).P.length,1);
 await hit('finish:51');await hit('back');await hit('case:empty');
 await btn('plus').press('Enter');await key('ArrowDown');await key('Enter');await fill('name','Gauge installed');await submit();
 assert.equal(await p.locator('.point').count(),1);assert.equal(await p.locator('.start,.drawer').count(),0);
 await hit('plus');await hit('new:report');await fill('a','2026-12-13');await fill('name','Quiet day');await submit();assert.equal(await p.locator('.workrow').count(),1);
 await hit('case:work');await hit('recent');await delay(250);
 const motion=()=>p.evaluate(async()=>{
   const q=s=>document.querySelector(s),box=s=>q(s).getBoundingClientRect();
   const snap=()=>[...['#panel','.start .symbol','.start strong','.start svg'].map(s=>box(s).x),box('#panel').width,box('#panel').height,box('.start strong').y,box('.reveal').height];
   const wait=ms=>new Promise(r=>setTimeout(r,ms)),toggle=()=>q('[data-act=recent]').click();
   const out=[snap()];toggle();await wait(78);out.push(snap());toggle();await wait(240);out.push(snap());toggle();await wait(245);out.push(snap());return out;
 });
 const start=await motion();console.log('Opening, reversal, settled',start);
 assert.ok(start[1][7]>0&&start[1][7]<start[3][7]);assert.equal(start[2][7],0);
 for(const row of start)assert.deepEqual(row.slice(0,6),start[0].slice(0,6));
 await hit('case:both');const keep=await box('#panel');await hit('recent');await delay(230);assert.deepEqual(await box('#panel'),keep);
 assert.equal(await p.locator('.node:not([inert])').count(),2);await hit('recent');await delay(230);assert.equal(await p.locator('.node:not([inert])').count(),5);
 await p.emulateMedia({reducedMotion:'reduce'});await hit('recent');assert.equal(await q('.reveal').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 await p.emulateMedia({reducedMotion:'no-preference'});await q('#reduce').check();
 for(const theme of ['Classic Dark','Classic Light'])for(const density of ['Comfortable','Compact']){
  await q('#theme').selectOption(theme);await q('#density').selectOption(density);
  for(const [layout,width] of [['card',1440],['context',1440],['narrow',380]]){
   await resize(width);await hit('layout:'+layout);
   for(const name of ['empty','work','structure','both']){
    await hit('case:'+name);await assertSize();
    const geometry=await p.evaluate(()=>{const n=document.querySelector('#panel'),m=n.querySelector('.middle');return [n.offsetWidth,n.offsetHeight,m.scrollWidth-m.clientWidth,m.scrollHeight-m.clientHeight]});
    assert.equal(geometry[1],layout==='narrow'?964:424);assert.ok(geometry[2]<2&&geometry[3]<2,[layout,theme,density,name,geometry].join(' '));
    if(['both','work'].includes(name)){await hit('recent');await hit('recent')}
   }
  }
  await resize(1440);await hit('layout:card');
 }
 console.log('Four states × three layouts × four appearance pairs passed.');
 await hit('case:work');await hit('all');await q('#rangeform button').click();await fill('name','Review the route');await submit();
 assert.equal((await state()).scope.kind,'phase');assert.equal(await p.locator('.event').count(),6);
 await hit('source:106');await key('Escape');assert.equal(await p.evaluate(()=>document.activeElement.dataset.act),'source:106');
 await hit('edit:51');await fill('a','2026-12-10');await submit();assert.equal(await p.locator('.event').count(),3);
 await hit('edit:51');await hit('remove:51');await hit('confirm:51');assert.equal((await state()).E.length,16);assert.equal((await state()).P.length,0);
 await hit('all');await q('.month [data-day][aria-current]').focus();await key('ArrowLeft');await key('Enter');
 assert.equal((await state()).scope.n,(await state()).today-1);
 await q('[data-act^="fromday:"]').click();await fill('name','Last two days');await submit();assert.equal(await p.locator('.event').count(),4);
 await hit('trace');assert.equal(await p.locator('.tracegrid .added').count(),2);await key('Escape');
 await hit('hist:month');await q('.month [data-day="'+((await state()).today-3)+'"]').click();
 await fill('name','A backdated reflection');await submit();assert.equal((await state()).E.length,17);
 await hit('hist:year');assert.equal(await p.locator('.year button').count(),365);
 await hit('period:-1');assert.equal(await p.locator('.event').count(),0);
 await q('.year [tabindex="0"]').focus();await key('ArrowRight');assert.equal(await p.evaluate(()=>document.activeElement.dataset.day===String(d('2025-01-08'))),true);
 await hit('go:timeline');await hit('sample');await hit('contrast:pattern');await shot('light');
 await hit('try:years');const ds=await state();
 await q('.historylane [title*="Sept 2026"]').click();assert.equal(await p.locator('.historylane [tabindex="0"]').count(),1);await q('#scale').selectOption('1095');
 await q('.historylane [title*="Dec 2026"]').click();assert.equal((await state()).zoom,'35');
 assert.ok((await state()).lo<=ds.today-15&&(await state()).hi>=ds.today+15);
 await q('.historylane [data-day="'+(ds.today-1)+'"]').click();assert.equal((await state()).scope.n,ds.today-1);await hit('back');assert.equal((await state()).zoom,'35');
 await hit('today');await q('#scale').selectOption('fit');await hit('try:crowd');await q('.caption[data-act^=cluster]').click();await key('Escape');await hit('sample');
 const move=async(selector,start,dx,cancel=false)=>{
 const target=q(selector);await target.scrollIntoViewIfNeeded();const r=await target.boundingBox(),x=r.x+r.width*start,y=r.y+r.height/2;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y,{steps:7});await q('#feedback').waitFor();
 if(cancel)await key('Escape');await p.mouse.up();await delay(290)
 };
 const old=await state();
 await move('[data-id="3"]',.5,53,true);assert.deepEqual((await state()).P,old.P);
 for(const sel of ['[data-id="3"]','[data-id="3"] .edge:not(.end)','[data-id="3"] .end','[data-id="14"]']){
  await move(sel,.5,20);const next=await state();
  assert.notDeepEqual([old.P,old.M],[next.P,next.M]);assert.deepEqual(next.E,old.E);
  await hit('undo');assert.deepEqual((await state()).P,old.P);assert.deepEqual((await state()).M,old.M)
 }
 await move('.dragarea',.18,155);await fill('name','Drawn');await submit();assert.equal((await state()).P.length,6);await hit('undo');
 await q('.diamonds').click({position:{x:12,y:14}});await fill('name','Independent');await submit();assert.equal((await state()).M.length,6);
 await hit('switch:Files');await hit('switch:Roadmap');await key('Escape');assert.equal((await state()).tab,'panel');
 console.log('Day, phase, report, year, drill-down, gesture and undo checks passed.');
 await resize(380,850);
 for(const name of ['timeline','history','choices','evidence']){
  await hit('go:'+name);await assertSize();if(name==='timeline'||name==='history')await shot('narrow-'+name);
 }
 await resize(1440);await hit('go:choices');await q('input[name=rm05][value=B]').check();await hit('go:panel');await hit('go:choices');assert.ok(await q('input[name=rm05][value=B]').isChecked());
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.testSummary=text}}));await hit('copy');assert.match(await p.evaluate(()=>window.testSummary),/RM-05.*B —/);
 const links=await p.locator('fieldset [data-act^="evidence:"]').evaluateAll(es=>es.map(e=>e.dataset.act));
 for(const act of new Set(links)){await hit(act);assert.equal(await p.locator('article #'+act.split(':')[2]).count(),1,act);await hit('go:choices')}
 assert.deepEqual(errors,[]);console.log('All decision links and simulated clipboard output passed.');
 await hit('go:evidence');await hit('doc:Findings');await shot('notes');
 for(const name of ['Findings','Capabilities','History','Sources']){
  await hit('doc:'+name);
  for(const href of await p.locator('article a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))){
    if(href.startsWith('#'))continue;
    assert.ok(!/^https?:/.test(href));await fs.access(path.resolve(import.meta.dirname,decodeURIComponent(href.split('#')[0])));
  }
 }
 console.log('Source link targets present.');
} catch(e){await shot('error');console.error('At failure',await p.evaluate(()=>[tab,demo,document.activeElement?.outerHTML.slice(0,200)]).catch(()=>null));throw e}
finally{await browser.close()}
