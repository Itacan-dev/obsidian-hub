// From Itacan after npm run build. The hidden app, profile and library are disposable.
import './hidden-desktop.mjs';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {project,today,now} from '../docs/phase-7/implementation-7-5/fixture.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-timeline-'));
const dir=path.join(temp,'Field library');
await fs.mkdir(dir);
const store=new LibraryWork(await openLibrary(dir,true),false,{now:()=>now});
const category=(await store.command('category','save',{name:'Field studies',folders:[]})).projectCategories[0];
await store.command('category','create-project',{name:project.split('/')[1],categoryId:category.id});
const phase={id:'field',kind:'phase',title:'Fieldwork',start:'2026-12-04',end:'2026-12-13'};
const marker={id:'gate',kind:'milestone',title:'Access confirmed',start:'2026-12-17',achieved:true,achievedDay:'2026-12-09'};
const items=[phase,marker,
  {...phase,id:'offscreen',title:'Earlier field trip',start:'2026-08-03',end:'2026-08-03'},
  {kind:'phase',id:'next',title:'Interview the river survey volunteers about the spring flooding',start:'2027-01-02'},
  ...['Counts verified','Map annotated','Photos indexed','Data shared','Permits renewed','Notes reviewed','Route signed off']
    .map((title,i)=>({id:'goal'+i,kind:'milestone',title,start:'2026-12-25'}))
];
for(const after of items)await store.command('roadmap','change',{owner:project,changes:[{before:null,after}]});
for(const [day,score] of [['1992-02-29',1],['2026-10-31',2],['2026-12-06',null],['2026-12-07',0],[today,4]]){
  await store.command('progress','save',{day,entries:[{owner:project,score,summary:'Walked the route',expected:null}]});
}
const disk=async()=>JSON.parse(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8'));
const records=async()=>(await disk()).roadmaps[project];
const baseline=await disk();
const evidence=process.argv.includes('--evidence')&&path.resolve('docs/roadmap/evidence');
if(evidence)await fs.mkdir(evidence,{recursive:true});
const ui=await desktop(temp,dir);
try{
  const {page,button}=ui;
  const panel=page.locator('.roadmap-panel:not(.panel-motion-copy)');
  const timeline=panel.locator('.rm-timeline');
  const bar=timeline.locator('.rm-phase-bar[data-id="field"]');
  const diamond=timeline.locator('.rm-marker[data-id="gate"]');
  const picker=timeline.locator('.rm-range');
  const scale=async name=>{
    await picker.click();
    await page.getByRole('menuitemradio',{name,exact:true}).click();
  };
  const settle=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  };
  const capture=async name=>{
    if(!evidence)return;
    await page.mouse.move(1,1);
    await settle();
    await panel.screenshot({path:path.join(evidence,name+'.png'),scale:'css'});
  };
  const bounds=()=>timeline.evaluate(root=>{
    const box=e=>e.getBoundingClientRect();
    const tracks=[...root.querySelectorAll('.rm-plot')].map(e=>[box(e).x,box(e).right]);
    const nav=box(root.querySelector('.rm-nav')),range=box(root.querySelector('.rm-range'));
    return {
      bins:root.querySelectorAll('.rm-bin').length,
      aligned:tracks.every(t=>t.every((v,i)=>Math.abs(v-tracks[0][i])<1)),
      separation:range.left-nav.right,vertical:Math.abs(nav.top-range.top),
      gap:range.left-Math.max(...[...root.querySelectorAll('.rm-month')].map(c=>box(c).right)),
      normalOverflow:root.scrollWidth-root.clientWidth
    };
  });
  const drag=async(locator,delta,from=.5,cancel)=>{
    await locator.scrollIntoViewIfNeeded();
    const box=await locator.boundingBox(),x=box.x+box.width*from,y=box.y+box.height/2;
    const unit=(await timeline.locator('.rm-bin').first().boundingBox()).width;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+delta*unit,y,{steps:6});
    const message=await timeline.locator('.rm-drag-tip').innerText();
    if(cancel==='escape')await page.keyboard.press('Escape');
    if(cancel==='blur')await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    if(cancel==='capture'){
      await locator.evaluate(node=>node.releasePointerCapture(1));
      await page.mouse.move(x+delta*unit+1,y);
    }
    await page.mouse.up();
    return message;
  };
  const undo=async()=>{
    await page.locator('.rm-undo').getByRole('button',{name:'Undo',exact:true}).click();
    await page.locator('.rm-undo').waitFor({state:'detached'});
    assert.deepEqual(await records(),items);
  };
  async function checkMove(locator,delta,expected){
    const revision=(await disk()).revision;
    const feedback=await drag(locator,delta);
    await page.locator('.rm-undo').waitFor();
    assert.deepEqual((await records()).find(item=>item.id===expected.id),expected);
    assert.equal((await disk()).revision,revision+1);
    assert.equal(await page.locator('.rm-history,.rm-detail,dialog[open]').count(),0);
    console.log(expected.id,feedback);
    await undo();
  }
  await page.setViewportSize({width:1440,height:1460});
  await page.locator('.collection-card[data-path="'+project+'"]').click();
  await button('Expand Roadmap',panel).press('Enter');
  await timeline.waitFor();await settle();
  const wide=await bounds();
  console.log('35-year overview',wide);
  assert(wide.aligned&&wide.separation>0&&wide.vertical<=1&&wide.gap>=0&&wide.bins<=100&&wide.normalOverflow<=1);
  assert.match(await timeline.getAttribute('aria-label'),/1991/);
  const sparse=timeline.locator('.rm-bin').first();
  assert.match(await sparse.getAttribute('aria-label'),/1 recorded day/);
  await capture('long');
  await sparse.click();
  for(let i=0;i<5;i++){
    const target=await timeline.locator('.rm-bin').evaluateAll(cells=>cells.findIndex(c=>
      c.dataset.day<='1992-02-29'&&c.dataset.through>='1992-02-29'));
    assert(target>=0,'A drill must retain the selected dates');
    const bin=timeline.locator('.rm-bin').nth(target);
    if(await bin.getAttribute('data-day')===await bin.getAttribute('data-through'))break;
    await bin.click();
  }
  assert.equal(await timeline.locator('[data-day="1992-02-29"][data-through="1992-02-29"]').count(),1);
  await scale('Entire project');
  await scale('12 weeks');
  await timeline.locator('.rm-caption').filter({hasText:'7 milestones'}).click();
  assert.equal(await page.getByRole('menuitem').count(),7);
  await capture('chooser');
  await page.keyboard.press('Escape');
  await scale('Month');
  assert.equal(await timeline.locator('.rm-bin').count(),31);
  assert.equal(await timeline.locator('.rm-bin:disabled').count(),21);
  assert.equal(await timeline.locator('[data-badge="zero"]').count(),1);
  assert.equal(await timeline.locator('[data-badge="unrated"]').count(),1);
  await bar.click();await panel.locator('.rm-history').waitFor();
  await button('Back to Roadmap',panel).click();
  assert(await bar.evaluate(n=>document.activeElement===n));
  await diamond.press('Enter');await page.locator('.rm-detail').waitFor();
  await button('Close milestone').click();
  for(const cancel of ['escape','capture','blur']){
    await drag(bar,2,.5,cancel);
    await timeline.waitFor();
    assert.equal(await page.locator('.rm-history,.rm-undo,.rm-drag-tip').count(),0);
    assert.deepEqual(await records(),items);
  }
  await checkMove(bar,2,{...phase,start:'2026-12-06',end:'2026-12-15'});
  await checkMove(bar.locator('[data-edge=start]'),-1,{...phase,start:'2026-12-03'});
  await checkMove(bar.locator('[data-edge=end]'),2,{...phase,end:'2026-12-15'});
  await checkMove(diamond,2,{...marker,start:'2026-12-19'});
  const selected=await drag(timeline.locator('.rm-draw'),-5,8.5/31);
  assert.match(selected,/entries/);
  const name=page.getByRole('textbox',{name:'Phase name'});
  await name.fill('Recorded range');await name.press('Enter');
  await page.locator('.rm-undo').waitFor();
  const created=(await records()).find(p=>p.title==='Recorded range');
  assert.equal(created.start,'2026-12-04');assert.equal(created.end,'2026-12-09');
  await undo();
  for(let i=0;i<2;i++)await button('Earlier dates',panel).click();
  const end=timeline.locator('[data-day="2026-10-31"]');
  await end.focus();await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.day),'2026-10-29');
  await page.keyboard.press('End');await page.keyboard.press('Enter');
  await panel.locator('.rm-history').waitFor();
  await button('Back to Roadmap',panel).click();assert(await end.evaluate(n=>document.activeElement===n));
  await timeline.locator('.rm-today').click();
  await page.setViewportSize({width:380,height:1120});await settle();
  const narrow=await bounds();console.log('Narrow Month',narrow);
  assert(narrow.aligned&&narrow.vertical<=1&&narrow.gap>=0&&narrow.separation>0&&narrow.normalOverflow<=1);
  await scale('2 weeks');
  assert.equal(await timeline.locator('.rm-bin').count(),14);
  await capture('narrow');
  await scale('Entire project');
  assert((await bounds()).bins<40);
  assert.deepEqual((await disk()).reports,baseline.reports);
  assert.deepEqual(await records(),items);
  assert.deepEqual(ui.errors,[]);
  console.log('Timeline checks passed');
}catch(error){
  console.error('Temporary fixture',temp,ui.errors,await ui.page.locator('body').innerText().then(s=>s.slice(-660)));
  throw error;
}finally{await ui.stop()}
