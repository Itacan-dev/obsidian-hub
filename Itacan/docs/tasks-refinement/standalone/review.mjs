import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {randomUUID} from 'node:crypto';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {makeFixture,names,project,resource,note,attached,attachment} from './fixture.mjs';
import {inspect} from './measure.mjs';
const [mode,scheme='light']=process.argv.slice(2);
const theme=scheme==='light'?'Classic Light':'Classic Dark';
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-task-comparison-'));
const dir=path.join(temp,'Field library'),out=import.meta.dirname;
let run;
try{
  const tasks=await makeFixture(dir,theme,mode);
  run=await desktop(temp,dir);
  const {page,button,action,dialog}=run;
  const panel=page.locator('.work-panel:visible:has(> .task-list)').first(),list=panel.locator('.task-list');
  const id=i=>tasks.find(t=>t.title===names[i]).id;
  const row=(i,area=panel)=>area.locator('.task-row[data-id="'+id(i)+'"]');
  const title=(i,area)=>row(i,area).locator('.task-row-title .button.type-body');
  const target=i=>row(i).locator('.task-row-title .check-target');
  const checkbox=i=>target(i).locator('input');
  const summary=(i,area)=>row(i,area).locator('.task-row-steps > summary');
  const group=name=>panel.locator('[data-task-group="'+name+'"] > summary');
  const prop=name=>dialog().getByRole('button',{name:new RegExp('^'+name)});
  const state=()=>page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));
  const stored=async i=>(await state()).tasks.find(t=>t.id===id(i));
  const label=name=>dialog().getByLabel(name,{exact:true});
  const paint=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  async function stable(){
    await page.waitForFunction(()=>!document.querySelector('#application').inert && !document.querySelector('[data-panel-moving],.panel-motion-slot'));await paint();
  }
  async function change(group,op,data){
    await page.evaluate(async({group,op,data})=>window.itacan[group]((await window.itacan.home()).library.session,op,data),{group,op,data});
    const changed=page.evaluate(()=>new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true})));
    await run.app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));
    await changed;await stable();
  }
  async function viewport(width=1440,height=940){await page.setViewportSize({width,height});await stable();}
  const plan=()=>change('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Finish the canopy survey.',items:[0,1,2].map(i=>({kind:'task',ref:id(i)}))});
  async function expand(open,name='Tasks'){await button((open?'Expand ':'Collapse ')+name).press('Enter');await stable();}
  const {electron,served}=await identity(page,run.app);
  const result={mode,theme,electron,served,clock:'2026-12-10 10:00 local',captures:{},behavior:{}};
  async function shot(key,scope=panel,options={}){
    if(!options.pointer)await page.mouse.move(1,1);
    await stable();
    const file=path.join(out,scheme+'-'+key+'.png');
    if(options.pointer){
      const {x,y,width,height}=await scope.boundingBox();
      const rect={x:Math.floor(x),y:Math.floor(y),width:Math.ceil(x+width)-Math.floor(x),height:Math.ceil(y+height)-Math.floor(y)};
      const image=await run.app.evaluate(async ({BrowserWindow},r)=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(r)).toPNG().toString('base64'),rect);
      await fs.writeFile(file,Buffer.from(image,'base64'));
    }else await scope.screenshot({path:file});
    result.captures[key]=await scope.evaluate(inspect,{detailed:!!options.detailed});
    console.log(key);
  }
  async function save(){
    result.pageErrors=run.errors;
    await fs.writeFile(path.join(out,scheme+'-'+mode+'.json'),JSON.stringify(result,null,2)+'\n');
  }
  const h={mode,theme,scheme,page,button,action,dialog,panel,list,row,id,title,target,checkbox,summary,group,prop,state,stored,label,paint,stable,change,viewport,plan,expand,result,shot,save,run};
  await viewport();await panel.waitFor();
  if(mode==='rows'){
    await shot('home',panel,{detailed:true});
    await save();
    await checkbox(0).hover();await shot('hover',row(0),{pointer:true,detailed:true});
    await title(0).press('Shift+Tab');await shot('focus',row(0),{detailed:true});
    await page.mouse.click(1,1);await title(0).hover();await shot('hover-title',row(0),{pointer:true,detailed:true});
    await summary(0).press('Enter');await row(0).locator('.task-description-toggle').press('Enter');
    await shot('home-steps',panel,{detailed:true});
    await expand(true);
    assert.ok(await row(0).locator('details').evaluate(n=>n.open));
    for(const g of ['Completed','Future','Window ended'])await group(g).press('Enter');
    await list.evaluate(n=>n.scrollTop=0);await shot('home-expanded',panel,{detailed:true});
    await list.evaluate(n=>n.scrollTop=n.scrollHeight);await shot('home-tail');
    await shot('completed',row(4),{detailed:true});
    await expand(false);
    result.behavior.retained=await row(0).evaluate(n=>({steps:n.querySelector('details').open,description:!n.querySelector('.task-description').hidden,scroll:n.closest('.task-list').scrollTop}));
    const scroll=async value=>list.evaluate((n,y)=>{if(y!==undefined)n.scrollTop=y;return n.scrollTop;},value);
    const compact=await scroll(77);await expand(true);const expanded=await scroll(47);await expand(false);
    const compactAgain=await scroll();await expand(true);const expandedAgain=await scroll();await expand(false);
    result.behavior.scroll={compact,expanded,compactAgain,expandedAgain};
    assert.equal(compactAgain,compact);assert.equal(expandedAgain,expanded);
    await button('Forest survey').click();await row(0).waitFor();await shot('project',panel,{detailed:true});
    await expand(true);await shot('project-expanded');await expand(false);
    await row(0).locator('.task-row-location').press('Enter');await page.locator('.desk').waitFor();
    await row(0).waitFor();await shot('desk',page.locator('.desk-rail'),{detailed:true});
    await summary(0).press('Enter');await shot('desk-steps',panel,{detailed:true});
    await button('Home').click();await button('Research').click();
    await row(6).waitFor();await shot('resource',panel,{detailed:true});
    await expand(true);await summary(6).press('Enter');await shot('resource-expanded');await expand(false);
    await button('Home').click();await row(0).waitFor();
    await change('settings','save',{homeTaskGrouping:'Workspace'});await shot('workspace-groups');
    await change('settings','save',{homeTaskGrouping:'Due date'});await shot('due-groups',panel,{detailed:true});
    await expand(true);await shot('grouped-expanded');await expand(false);
    await change('settings','save',{homeTaskGrouping:'No grouping',density:'Compact'});await shot('compact-density',panel,{detailed:true});
    await change('settings','save',{density:'Comfortable',textSize:'Extra large'});await viewport(620,710);
    await shot('constrained',panel,{detailed:true});await expand(true);await shot('constrained-expanded');
  }else if(mode==='empty'){
    await shot('all-completed');await group('Completed').press('Enter');await shot('only-completed',panel,{detailed:true});
    await button('Research').click();await panel.locator('.empty:visible').waitFor();await shot('empty');
  }else await (await import('./interactions.mjs'))[mode](h);
  assert.deepEqual(run.errors,[]);await save();
}finally{
  try{await run?.stop();}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
}
