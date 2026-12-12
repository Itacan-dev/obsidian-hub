// Run from Itacan after npm run build. Optional directory receives real renderer PNGs and a receipt.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID as uuid,createHash} from 'node:crypto';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';
import {identity} from '../docs/phase-4h/implementation-review/measure.mjs';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {localInstants} from '../contracts/plan-time.cjs';

const out=process.argv[2],temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-agenda-'));
const today='2026-12-10',tomorrow='2026-12-11',yesterday='2026-12-09',zone='Europe/Stockholm';
const when=(localTime,day=today,timeZone=zone)=>({day,localTime,timeZone,assignedAt:localInstants(day,localTime,timeZone)[0]});
const clock=(time,day)=>Date.parse(when(time,day).assignedAt);
const target=p=>({planId:p.id,expectedRevision:p.revision});
const ref=t=>({kind:'task',ref:t.id});
const record={checks:[],captures:[],geometry:[],rendererErrors:[]};
function passed(message){record.checks.push(message);console.log(message);}
const owner='Resources/Research';
const long='Compare the winter field observations with the annotated September survey before submitting the annual report';
const privateName='Restricted species inventory and unpublished cross-site observations';
async function seed(name){
  const dir=path.join(temp,name);
  await fs.mkdir(dir);
  const library=await openLibrary(dir,true);
  let now=clock('08:00');
  const store=new LibraryWork(library,false,{now:()=>now});
  const command=(group,action,data)=>store.command(group,action,{...data,operationId:uuid()});
  const plan=(action,data)=>command('plan',action,data);
  const start=async(note,items=[])=>(await plan('start',{newId:uuid(),note,items})).plan;
  const schedule=async(note,at,items=[])=>{
    const newId=uuid();
    return (await plan('schedule',{newId,...at,note,items})).scheduledPlans.find(p=>p.id===newId);
  };
  const task=async(title,due=today,dueTime='',extra={})=>
    (await store.command('task','save',{title,owner,due,dueTime,...extra})).tasks.at(-1);
  const event=(title,time,end,day=today,last=day)=>command('event','create',
    {title,allDay:false,start:{day,time},end:{day:last,time:end},location:'North station',description:'Meet at the main entrance.'});
  const allDay=(title,startDay=today,endDay=startDay)=>command('event','create',{title,allDay:true,startDay,endDay});
  return {library,dir,store,plan,start,schedule,task,event,allDay,at:(time,day)=>{now=clock(time,day);}};
}
async function inspect(f,run){
  const ui=await desktop(temp,f.dir,path.basename(f.dir)+'-profile');
  const {app,page,button,action,dialog,errors}=ui;
  const panel=page.locator('.calendar-panel:not(.panel-motion-slot)'),body=panel.locator('.calendar-agenda');
  const plus=button('Create in Calendar',panel),menu=page.getByRole('menu',{name:'Create in Calendar'});
  const row=(title,day)=>body.locator((day?'[data-day="'+day+'"] ':'')+'.agenda-entry').filter({has:page.getByText(title,{exact:true})});
  const field=name=>dialog().getByLabel(name,{exact:true});
  const heading=name=>dialog().getByRole('heading',{name,exact:true}).waitFor();
  const closed=()=>page.locator('dialog[open]').waitFor({state:'detached'});
  const click=name=>action(name).click();
  const close=async(name='Close dialog')=>{await click(name);await closed();};
  const settle=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const viewport=async(width=1320,height=960)=>{await page.setViewportSize({width,height});await settle();};
  const work=()=>page.evaluate(async()=>window.itacan.work((await window.itacan.home()).library.session));
  const command=(group,action,data)=>page.evaluate(async({group,action,data})=>
    window.itacan[group]((await window.itacan.home()).library.session,action,data),{group,action,data});
  async function wake(time,day=today){
    const value=time && clock(time,day);
    if(value)await page.clock.setFixedTime(new Date(value));
    await page.evaluate(()=>{window.updated=false;document.addEventListener('itacan-work-updated',()=>{window.updated=true;},{once:true});});
    await app.evaluate(({powerMonitor},value)=>{if(value)globalThis.reviewTime=value;powerMonitor.emit('resume');},value);
    await page.waitForFunction(()=>window.updated);await settle();
  }
  async function preferences(theme='Classic Light',textSize='Standard',density='Comfortable',motion='System'){
    await command('settings','save',{theme,textSize,density,motion});await wake();
  }
  async function choose(label,name){
    await plus.click();await menu.getByRole('menuitem',{name:label,exact:true}).click();await heading(name);await settle();
  }
  async function shot(key,caption,area=panel){
    if(!out)return;
    await page.mouse.move(1,1);await settle();
    const file=key+'.png',bytes=await area.screenshot({path:path.join(out,file)});
    record.captures.push({file,caption,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),
      sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  const motionDone=async()=>{
    await page.locator('.dashboard-panels[data-panel-moving]').waitFor({state:'detached'});await settle();
  };
  const toggle=async(expand=true)=>{
    await button((expand?'Expand':'Collapse')+' Calendar',panel).click();await motionDone();
    assert.equal(await panel.evaluate(n=>n.hasAttribute('data-expanded')),expand);
  };
  const focus=node=>node.evaluate(n=>document.activeElement===n);
  const position=()=>body.evaluate(n=>n.scrollTop);
  const scroll=async top=>{await body.evaluate((n,y)=>{n.scrollTop=y;},top);await settle();await settle();};
  const offset=node=>node.evaluate(n=>n.getBoundingClientRect().top-n.closest('.calendar-agenda').getBoundingClientRect().top);
  const back=button('Back to today',panel);
  try{
    await body.waitFor();await viewport();
    const {served,electron,zoom}=await identity(page,app);
    if(record.served)assert.deepEqual(served,record.served);
    Object.assign(record,{served,electron,zoom,zone});
    assert.equal(await page.evaluate(()=>Intl.DateTimeFormat().resolvedOptions().timeZone),zone);
    assert.equal(await page.evaluate(()=>typeof window.itacanCalendar),'undefined');
    await run({...ui,panel,body,plus,menu,row,field,heading,closed,click,close,settle,viewport,work,command,wake,preferences,
      choose,shot,motionDone,toggle,focus,position,scroll,offset,back});
    record.rendererErrors.push(...errors);assert.deepEqual(errors,[]);
  }catch(error){
    console.error('Renderer errors',errors,'Dialog',await dialog().allTextContents(),'Message',await page.locator('#message').allTextContents());
    throw error;
  }finally{await ui.stop();}
}

export {today,tomorrow,yesterday,zone,when,clock,target,ref,record,passed,owner,long,privateName,seed,inspect};
export async function runCalendar(...cases){
  try{
    if(out)await fs.mkdir(out,{recursive:true});
    for(const run of cases)await run();
    if(out)await fs.writeFile(path.join(out,'renderer.json'),JSON.stringify(record,null,2)+'\n');
  }finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
}
