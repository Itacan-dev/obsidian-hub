// Run from Itacan with a current, already built dev app. Outputs stay in a fresh temporary directory.
import '../../test/hidden-desktop.mjs';
import {desktop} from '../phase-7/implementation-7-5/refinement/desktop.mjs';
import {makeReports,project} from '../phase-7/implementation-7-5/fixture.mjs';
import {openLibrary} from '../../main/library.cjs';
import {LibraryWork} from '../../main/work.cjs';
import {createItem} from '../../main/files.cjs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-rm-'));
console.log(tmp);
const dir=path.join(tmp,'Field library');
await makeReports(dir);
const store=new LibraryWork(await openLibrary(dir));
for(const name of ['Field notes','Maps','Manuscript','Permissions']) await createItem(store,project,name,'folder');
for(const title of ['Confirm the ferry timetable','Return the spare gauge','Check transect labels','Send the route map to Liv'])await store.command('task','save',{owner:project,title,done:false,steps:[]});
const ui=await desktop(tmp,dir);
try{
  const {app,page,button}=ui;
  const session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  const now=+new Date('2026-12-16T14:00:00');
  await page.clock.setFixedTime(new Date(now));
  const settle=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  };
  await app.evaluate(({ },n)=>{globalThis.reviewTime=n},now);
  const data={};
  for(const theme of ['Classic Dark','Classic Light'])for(const density of ['Comfortable','Compact']){
    const tag=theme.split(' ')[1]+density;
    await page.setViewportSize({width:1440,height:1460});
    await page.evaluate(async args=>{
      await window.itacan.settings(args.session,'save',{theme:args.theme,density:args.density});
      window.refreshed=false;document.addEventListener('itacan-work-updated',()=>{window.refreshed=true},{once:true});
    },{theme,density,session});
    await app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));
    await page.waitForFunction(()=>window.refreshed);
    await page.locator('.collection-card[data-path="'+project+'"]').click();
    const card=page.locator('.workspace .progress-panel');
    await card.waitFor();await page.mouse.move(1,1);await settle();
    const grid=page.locator('.workspace .dashboard-panels');
    const frame=await grid.boundingBox(),box=await card.boundingBox();
    console.log(tag,frame,box);
    assert.equal(box.height,424);
    const clip={x:Math.floor(frame.x),y:Math.floor(frame.y),width:Math.ceil(frame.width),height:Math.ceil(frame.height)};
    const screenshot=await page.screenshot({clip,scale:'css'});
    data[tag]={x:box.x-clip.x,y:box.y-clip.y,w:box.width,h:box.height,width:clip.width,height:clip.height,image:screenshot.toString('base64')};
    if(tag==='DarkComfortable'){
      await fs.writeFile(path.join(tmp,'grid.png'),screenshot);
      await button('Expand Progress',card).press('Enter');await settle();
      console.log('expanded',await card.boundingBox());
      await page.keyboard.press('Escape');await settle();
      console.log('return',await page.evaluate(()=>document.activeElement.getAttribute('aria-label')));
      await page.setViewportSize({width:380,height:920});await settle();
      console.log('narrow',await card.boundingBox());
    }
    await button('Home').click();await page.locator('.home .progress-panel').waitFor();
  }
  assert.deepEqual(ui.errors,[]);
  await fs.writeFile(path.join(tmp,'frames.json'),JSON.stringify(data));
} finally {await ui.stop()}
