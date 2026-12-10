import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {openLibrary} from '../main/library.cjs';
import {LibraryWork} from '../main/work.cjs';
import {oathReview} from '../contracts/oath-scope.cjs';

export const former='Resources/Literature', research='Resources/Research';
export const project='Projects/River survey', papers=former+'/Papers';
export const filename='Sampling protocol.md', longName='Winter monitoring — downstream sediment sampling and instrument calibration observations.md';
export const note=papers+'/'+filename, now=Date.parse('2026-12-05T10:00:00Z');
export const atResearch=route=>research+route.slice(former.length);

export async function reopen(root,drafts,time=now) {
  const library=await openLibrary(root);
  const work=new LibraryWork(library,undefined,{now:()=>time,drafts});
  const state=await work.transaction();
  return {library,work,state};
}

export function pledge(work) {
  const {plan,scheduledPlans}=work.latest;
  const entryIds=plan.entries.filter(e=>e.kind==='note').map(e=>e.id);
  return work.command('oath','start',{operationId:randomUUID(),planId:plan.id,expectedRevision:plan.revision,
    minutes:5,entryIds,nextStart:scheduledPlans[0]?.assignedAt || null,review:oathReview(work.latest,plan,entryIds)});
}

// Model an existing portable library with genuine domain operations at its original physical path.
export async function legacyFixture(root) {
  const library=await openLibrary(root,true);
  await fs.rename(path.join(root,research),path.join(root,former));
  let time=now-120000;
  const work=new LibraryWork(library,undefined,{now:()=>time});
  await library.create(former,'Papers','folder');
  await library.create(papers,filename,'note','\ufeff# Sampling protocol\r\n\r\nMeasure the channel at three stations. Keep a literature review alongside the observations.\r\n');
  await library.create(papers,longName,'note','# Downstream observations\n\nRecord the water level before calibrating the instrument.');
  await fs.copyFile('assets/research.jpg',path.join(root,papers,'River.jpg'));
  await fs.writeFile(path.join(root,papers,'Field recording.wav'),Buffer.from([82,73,70,70,0,1]));
  const {projectCategories:[category]}=await work.command('category','save',{name:'Field studies',folders:[papers]});
  await work.command('category','create-project',{name:'River survey',categoryId:category.id});
  await library.create(project,'Guide.md','note','[Sampling protocol](<../../Resources/Literature/Papers/Sampling protocol.md>)\n\n![River photograph](../../Resources/Literature/Papers/River.jpg)');
  await work.command('settings','save',{theme:'Classic Light',covers:{Morning:{art:'research',position:48,path:papers+'/River.jpg'}}});
  await work.command('music','setPlaylist',{tracks:[papers+'/Field recording.wav']});
  await work.command('task','save',{owner:former,location:note,title:'Compare field observations',description:'Read the literature review before sampling.'});
  const {tasks}=await work.command('task','save',{owner:project,location:note,title:'Check the water level'});
  const items=[{kind:'workspace',ref:former},{kind:'note',ref:note},{kind:'task',ref:tasks[0].id}];
  const plan=await work.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Morning survey',items});
  const {oath}=await pledge(work);
  await work.command('oath','break',{operationId:randomUUID(),id:oath.id});
  time=now;
  await work.command('plan','replace',{newId:randomUUID(),operationId:randomUUID(),planId:plan.plan.id,
    expectedRevision:plan.plan.revision,note:'Review the survey notes',items});
  await work.command('plan','schedule',{operationId:randomUUID(),newId:randomUUID(),day:'2026-12-06',localTime:'11:00',
    timeZone:'UTC',assignedAt:'2026-12-06T11:00:00.000Z',note:'Prepare the next survey',items});
  const layout={workspace:former,folder:papers,expanded:[papers],active:1,
    explorer:{folder:papers,expanded:[papers],order:[papers]},panes:[
      {id:'empty',file:'',tabs:[]},{id:'reading',file:note,tabs:[note],views:{[note]:{editing:false,read:17,workspace:former}}}],
    split:{axis:'row',share:.56,first:'empty',second:'reading'}};
  await work.command('layout','remember',{layout});
  await work.command('layout','preset',{name:'Literature seminar',layout});
  await work.command('workspace','explorer',{path:former,folder:papers,expanded:[papers],order:[papers]});
  await work.command('workspace','visit',{path:papers,workspace:former});
  await work.transaction(state=>{
    state.activity.unshift({day:'2026-12-05',at:'2026-12-05T09:00:00.000Z',action:'edited',owner:former,path:note,title:filename});
    const report={day:'2026-12-05',owner:former,score:3,summary:'Reviewed the sampling protocol.',updated:'2026-12-05T09:10:00.000Z',
      evidence:[{action:'edited',path:note,title:filename,at:'2026-12-05T09:00:00.000Z'}]};
    state.reports=[report,{...report,removed:true,removedWorkspace:true,summary:'Earlier workspace on this path.'}];
    state.quickText='Keep the literature bibliography.';
  });
  return {library,work,state:await work.transaction()};
}
