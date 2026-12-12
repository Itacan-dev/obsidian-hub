import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {makeFixture,names} from '../standalone/fixture.mjs';

const [mode,scheme='light']=process.argv.slice(2);
const theme=scheme==='light'?'Classic Light':'Classic Dark';
const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-t3-'));
const dir=path.join(temp,'Library'),out=import.meta.dirname;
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
  const state=async()=>JSON.parse(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8'));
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
  const result={mode,theme,electron,served,clock:'2026-12-10 10:00 local',captures:[],behavior:{}};
  async function shot(key,scope=panel,options={}){
    if(!options.pointer)await page.mouse.move(1,1);
    await stable();
    const file=scheme+'-'+key+'.png';
    if(options.pointer){
      const {x,y,width,height}=await scope.boundingBox();
      const scale=await page.evaluate(()=>devicePixelRatio);
      const rect={x:Math.floor(x*scale),y:Math.floor(y*scale),width:Math.ceil((x+width)*scale)-Math.floor(x*scale),height:Math.ceil((y+height)*scale)-Math.floor(y*scale)};
      const image=await run.app.evaluate(async ({BrowserWindow},r)=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(r)).toPNG().toString('base64'),rect);
      await fs.writeFile(path.join(out,file),Buffer.from(image,'base64'));
    }else await scope.screenshot({path:path.join(out,file)});
    result.captures.push(file);
  }
  const editor=page.locator('dialog[open]:has(.task-form)');
  const h={editor,dir,mode,theme,scheme,page,button,action,dialog,panel,list,row,id,title,target,checkbox,summary,group,prop,state,stored,label,paint,stable,change,viewport,plan,expand,result,shot,run};
  await viewport();await panel.waitFor();
  await (await import('./'+mode+'.mjs'))[mode](h);
  assert.deepEqual(run.errors,[]);
  await fs.writeFile(path.join(out,scheme+'-'+mode+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log(mode,scheme,'passed',result.captures);
}finally{
  await run?.stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
