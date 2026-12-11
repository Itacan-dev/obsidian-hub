import fs from 'node:fs/promises';
import path from 'node:path';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {now} from '../../phase-7/implementation-7-5/fixture.mjs';
export const project='Projects/Forest survey',resource='Resources/Research';
export const local=project+'/Fieldwork',note=local+'/Canopy.md',attachment=resource+'/Papers',attached=attachment+'/Methods.md';
export const names=['Compare canopy readings','Check the sample labels','Archive field notes',
  'Summarize seasonal changes in the northern canopy and compare the results with last year’s observations',
  'Prepare the field kit','Visit the observation station','Review the instrument catalogue','Calibrate the next sensor','Close the survey window','Read local notes'];
const steps=['Check the field log','Compare the northern and southern stations before preparing the final summary','Record findings'].map((text,index)=>({text,done:index===0}));
export async function makeFixture(dir,theme,mode) {
  await fs.mkdir(dir);
  const lib=await openLibrary(dir,true);
  const store=new LibraryWork(lib,false,{now:()=>now});
  const saved=await store.command('category','save',{name:'Field studies',folders:[]});
  await store.command('category','create-project',{name:'Forest survey',categoryId:saved.projectCategories[0].id});
  const deep=local+'/Northern station/Seasonal measurements/Archived comparison of late autumn canopy photographs.md';
  for(const file of [note,attached,deep]){
    await fs.mkdir(path.dirname(path.join(dir,file)),{recursive:true});
    await fs.writeFile(path.join(dir,file),'# '+path.basename(file,'.md')+'\n\nField observations from the autumn survey.');
  }
  await store.command('workspace','attach',{project,folder:attachment});
  await store.command('settings','save',{theme,textSize:'Standard',density:'Comfortable'});
  const tasks=[
    {location:note,importance:'Must do',due:'2026-12-09',steps,description:'Use the marked gauge at the northern station. Verify the readings before filing.'},
    {location:local,importance:'Should do',due:'2026-12-10',dueTime:'16:30'},
    {due:'2026-12-11'},
    {location:deep,importance:'Should do',due:'2026-12-15'},
    {done:true,importance:'Must do',location:note,due:'2026-12-09',steps},
    {start:'2026-12-12',startTime:'08:15',due:'2026-12-14',dueTime:'17:00',importance:'Should do'},
    {owner:resource,location:attached,importance:'Must do',steps},
    {location:attached,importance:'Should do',due:'2026-12-18',repeat:'weekly',interval:2,until:'2026-12-19',planned:'2026-12-13'},
    {until:'2026-12-09',untilTime:'14:30',planned:'2026-12-08'},
    {owner:resource,location:attachment,due:'2026-12-12'}
  ];
  for(const [i,t] of tasks.entries()){
    if(mode==='empty' && i!==4)continue;
    await store.command('task','save',{title:names[i],owner:project,...t});
  }
  return (await store.transaction()).tasks;
}
