// Real task locations. Run with a destination and optional --before for the original build.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {now} from '../docs/phase-7/implementation-7-5/fixture.mjs';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';
import {beforeDriver} from '../docs/task-association-routes/implementation/baseline.mjs';
import {rail} from '../docs/tasks-refinement/t1/before.mjs';

const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-routes-cases-'));
const out=process.argv[2],before=process.argv.includes('--before');
const project='Projects/Harbour restoration',attachment='Resources/Research/Archive';
const examples=[];
for(const shore of ['East','West'])for(const team of ['Red','Blue'])for(const phase of ['Draft','Final'])
  examples.push([['Confirm the buoy positions','Check the depth labels','Trace the access channel','Review the mooring area',
    'Compare the two surveys','Verify the scale bar','Add the sampling stations','Publish the approved map'][examples.length],
    project+'/'+[shore,team,phase,'Map.md'].join('/')]);
examples.push(['Record the water level',project+'/Alpha/Beta/Notes.md'],['Review the calibration',project+'/Beta/Alpha/Notes.md'],
  ['Check the transcription',project+'/Field/Minutes.md'],['Send the correction',project+'/Field/Ｍｉｎｕｔｅｓ.md'],
  ['Find the original entry',attachment+'/Outer/Log.md'],['Restore the reading',attachment+'/Inner/Log.md'],
  ['Compare seasonal totals',project+'/Field/Station-14-maximum-daily-water-levels-over-the-entire-autumn-observation-period-and-corrected-instrument-offsets.md'],
  ['Review the field key',project+'/Field/سجل المحطة.md']);
const hash=async f=>createHash('sha256').update(await fs.readFile(f)).digest('hex');
try{
  if(out)await fs.mkdir(out,{recursive:true});
  const launch=before?await beforeDriver(tmp):desktop;
  for(const theme of ['light','dark']){
    const directory=path.join(tmp,'Library-'+theme);await fs.mkdir(directory);
    const store=new LibraryWork(await openLibrary(directory,true),false,{now:()=>now});
    const categoryId=(await store.command('category','save',{name:'Survey',folders:[]})).projectCategories[0].id;
    await store.command('category','create-project',{name:project.split('/')[1],categoryId});
    await store.command('settings','save',{theme:theme==='light'?'Classic Light':'Classic Dark'});
    await fs.mkdir(path.join(directory,attachment),{recursive:true});
    await store.command('workspace','attach',{project,folder:attachment});
    for(const [title,location] of examples){
      const file=path.join(directory,location);
      await fs.mkdir(path.dirname(file),{recursive:true});
      await fs.writeFile(file,'# Survey\n');
      await store.command('task','save',{owner:project,title,location});
    }
    const tasks=(await store.command('workspace','detach',{project,folder:attachment})).tasks;
    const run=await launch(tmp,directory,theme);
    try{
      const {page,button}=run;
      const prefix=(before?'before-':'')+theme+'-';
      const record={theme,before,images:{}};
      for(const name of ['app.js','app.css'])record[name]=await hash(path.join(before?path.join(tmp,'prior'):'build/app','public',name));
      await page.setViewportSize({width:1440,height:940});
      await page.emulateMedia({reducedMotion:'reduce'});
      const stable=async()=>{await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})};
      const panel=page.locator('.work-panel:visible:has(> .task-list)').first();
      const list=panel.locator('.task-list');
      const row=i=>panel.locator('.task-row[data-id="'+tasks[i].id+'"]');
      const source=i=>row(i).locator('.task-row-location');
      const tokens=i=>source(i).locator('.task-route-part').allTextContents();
      const shot=async(name,scope=panel)=>{
        if(!out)return;
        const file=prefix+name+'.png';
        await scope.screenshot({path:path.join(out,file),animations:'disabled',scale:'css'});
        record.images[name]={file,sha256:await hash(path.join(out,file))};
      };
      await row(0).waitFor();await page.mouse.move(1,1);await stable();
      await button('Expand Tasks').press('Enter');await stable();
      await page.evaluate(()=>document.activeElement.blur());
      await panel.scrollIntoViewIfNeeded();
      await shot('exceptional',list);
      const routes=[];
      for(let i=0;i<8;i++){
        routes.push(await tokens(i));
        if(!before)assert.deepEqual(routes[i],examples[i][1].split('/').slice(2));
      }
      record.different=new Set(routes.map(s=>s.join(' › '))).size;
      assert.equal(record.different,before?2:8);
      if(!before){
        await source(0).hover();await page.waitForTimeout(425);
        assert.equal(await page.locator('.task-location-preview').count(),0);
        await source(0).press('Shift+Tab');await page.keyboard.press('Tab');await stable();
        assert.equal(await page.locator('.task-location-preview').count(),0);
        assert.deepEqual(await tokens(8),['Beta','Notes.md']);
        assert.deepEqual(await tokens(9),['Alpha','Notes.md']);
        const cues=await panel.locator('.task-location-cue').allTextContents();
        assert.deepEqual(cues.sort(),['· Location 1 of 2','· Location 2 of 2']);
        assert.equal((await tokens(10)).at(-1),'Minutes.md');
        assert.deepEqual(await tokens(12),['Location unavailable','Outer','Log.md']);
        assert.deepEqual(await tokens(13),['Location unavailable','Inner','Log.md']);
        assert.equal(await button('Relink',row(12)).count(),1);
        assert.deepEqual(await tokens(15),['سجل المحطة.md']);
        assert.equal(await source(15).locator('bdi').evaluate(n=>getComputedStyle(n).direction),'rtl');
      }
      await button('Collapse Tasks').press('Enter');await stable();
      await page.mouse.move(1,1);await page.evaluate(()=>document.activeElement.blur());
      await row(10).evaluate(n=>n.scrollIntoView({block:'start'}));await stable();
      await shot('exceptions');
      await source(8).press('Enter');await page.locator('.desk').waitFor();
      await rail({page,stable},170);
      await button('Expand Tasks vertically').press('Enter');await stable();
      await page.mouse.move(1,1);await page.evaluate(()=>{getSelection().removeAllRanges();document.activeElement.blur()});
      await list.evaluate(n=>n.scrollTop=n.scrollHeight);await stable();
      await shot('long');
      if(!before){
        const fit=await list.evaluate(n=>({extra:n.scrollWidth-n.clientWidth,clipped:[...n.querySelectorAll('.task-route-part')].filter(s=>s.scrollWidth>s.clientWidth+1).length}));
        assert.deepEqual(fit,{extra:0,clipped:0});record.fit=fit;
        await source(14).press('Shift+F10');await page.getByRole('menuitem',{name:'Show full location'}).click();
        const text=page.locator('.task-full-location');
        assert.ok((await text.innerText()).endsWith(examples[14][1].split('/').at(-1)));
        await shot('long-detail',page.locator('dialog[open]'));
        await page.keyboard.press('Escape');await text.waitFor({state:'detached'});
        record.rails=[];
        for(const textSize of ['Standard','Large','Extra large'])for(const density of ['Comfortable','Compact']){
          await page.evaluate(async data=>window.itacan.settings((await window.itacan.home()).library.session,'save',data),{textSize,density});
          const updated=page.evaluate(()=>new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true})));
          await run.app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));await updated;await stable();
          for(const width of [170,300]){
            await rail({page,stable},width);
            const result=await list.evaluate(n=>({
              width:n.clientWidth,overflow:n.scrollWidth-n.clientWidth,
              clipped:[...n.querySelectorAll('.task-panel-route,.task-route-unit,.task-route-part,.task-location-cue')]
                .filter(s=>s.scrollWidth>s.clientWidth+1).length
            }));
            assert.equal(result.overflow,0);assert.equal(result.clipped,0);
            assert.equal((await tokens(0)).length,4);
            assert.equal((await tokens(14)).at(-1),examples[14][1].split('/').at(-1));
            record.rails.push({textSize,density,rail:width,...result});
          }
        }
      }
      assert.deepEqual(run.errors,[]);
      if(out)await fs.writeFile(path.join(out,prefix+'cases.json'),JSON.stringify(record,null,2)+'\n');
      console.log('PASS',prefix,record.different,'distinct map labels, reversed ancestors, visually equivalent names, missing attachments, long names');
    }finally{await run.stop();}
  }
}finally{await fs.rm(tmp,{recursive:true,force:true,maxRetries:4});}
