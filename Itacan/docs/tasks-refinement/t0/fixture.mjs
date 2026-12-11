import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {mock} from 'node:test';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {localInstants} from '../../../contracts/plan-time.cjs';
import {now,today} from '../../phase-7/implementation-7-5/fixture.mjs';

export const project='Projects/Forest survey',resource='Resources/Research';
export const folder=resource+'/Papers',attached=folder+'/Methods.md';
export const legacy={until:'2026-12-09',untilTime:'11:05',planned:'2026-12-11',plannedTime:'13:10',repeat:'weekly',interval:1};

export async function seed(dir,theme){
  await fs.mkdir(dir);
  const library=await openLibrary(dir,true);
  const store=new LibraryWork(library,false,{now:()=>now});
  const save=(group,args)=>store.command(group,'save',args);
  const category=await save('category',{name:'Field studies',folders:[]});
  await store.command('category','create-project',{name:'Forest survey',categoryId:category.projectCategories[0].id});
  await fs.mkdir(path.join(dir,folder),{recursive:true});
  await fs.writeFile(path.join(dir,attached),'# Survey methods\n\nRead the marked gauge.\n');
  await store.command('workspace','attach',{project,folder});
  await save('settings',{theme,textSize:'Standard',density:'Comfortable'});
  await store.command('inbox','add',{text:'Index the reference maps'});
  const task=async(title,values={})=>(await save('task',{owner:project,title,...values})).tasks.at(-1).id;
  const refs={};
  mock.timers.enable({apis:['Date'],now});
  try {
    refs.bound=await task('Compare survey methods',{location:attached,importance:'Must do',due:today,dueTime:'16:30'});
    refs.late=await task('Check the sample labels',{due:'2026-12-09',importance:'Should do'});
    refs.first=await task('Read the rain gauge',{start:'2026-12-01',done:true,steps:[{text:'Log the level',done:true}]});
    refs.next=await task('Read the rain gauge',{start:'2026-12-08',steps:[{text:'Log the level'}]});
    refs.future=await task('Visit the northern station',{start:'2026-12-11',startTime:'08:15',due:'2026-12-12',dueTime:'17:00'});
    refs.outside=await task('Organize research notes',{owner:resource});
    await save('progress',{day:today,entries:[{owner:project,score:2,summary:'First reading recorded.',expected:null}]});
    // Reproduce the old file shape after creating legitimate tasks and completion evidence.
    await store.transaction(state=>{
      for(const row of state.tasks){
        if(row.id===refs.outside)continue;
        Object.assign(row,legacy,{successor:null});
        if(row.id===refs.first)Object.assign(row,{successor:refs.next,until:'2026-12-02',planned:'2026-12-04'});
        // The former clone operation also copied step IDs across occurrences.
        if(row.id===refs.next)row.steps[0].id=state.tasks.find(t=>t.id===refs.first).steps[0].id;
        if(row.id===refs.future)row.until='2026-12-12';
      }
    });
    const plan=(action,id,note,when={})=>store.command('plan',action,{newId:randomUUID(),operationId:randomUUID(),items:[{kind:'task',ref:id}],note,...when});
    await plan('start',refs.bound,'Review the survey');
    const day='2026-12-11',localTime='10:00',timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
    const [assignedAt]=localInstants(day,localTime,timeZone);
    await plan('schedule',refs.future,'Next visit',{day,localTime,timeZone,assignedAt});
    return refs;
  } finally {mock.timers.reset();}
}
