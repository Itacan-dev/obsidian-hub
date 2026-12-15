// Isolated shelf of field notes for the route comparison. Called only in a new TEMP directory.
import fs from 'node:fs/promises';
import path from 'node:path';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {now} from '../../phase-7/implementation-7-5/fixture.mjs';

const forest='Projects/Forest survey',river='Projects/River transects',research='Resources/Research';
export const examples=[
  [forest,'Check the east footing','East/Plans/Drawings/Structure',{importance:'Must do',description:'Recheck the east footing against the latest site drawing.'}],
  [forest,'Compare the canopy readings','Fieldwork/Canopy.md',{importance:'Should do'}],
  [forest,'Send the revised sampling dates','Fieldwork/Canopy.md'],
  [forest,'Mark the west entrance','West/Plans/Drawings/Structure'],
  [forest,'Review the sampling method','Papers/Methods.md'],
  [river,'Confirm the boat booking','Logistics'],
  [forest,'Record the water level','North/Log.md'],
  [forest,'Archive the site map',''],
  [research,'Check the published method','Papers/Methods.md'],
  [forest,'Schedule a second reading','South/Log.md',{start:'2026-12-12'}],
  [river,'File the initial survey','Fieldwork/Canopy.md',{done:true}]
];
export async function fixture(dir,theme){
  await fs.mkdir(dir);
  const lib=await openLibrary(dir,true);
  const work=new LibraryWork(lib,false,{now:()=>now});
  const categoryId=(await work.command('category','save',{name:'Field studies',folders:[]})).projectCategories[0].id;
  for(const name of [forest,river]) await work.command('category','create-project',{name:name.split('/')[1],categoryId});
  await fs.mkdir(path.join(dir,research,'Papers'),{recursive:true});
  await work.command('workspace','attach',{project:forest,folder:research+'/Papers'});
  await work.command('settings','save',{theme,textSize:'Standard',density:'Comfortable',homeTaskGrouping:'No grouping'});
  const records=[];
  for(const [i,[owner,title,rel,extra]] of examples.entries()){
    const location=rel?(rel.startsWith('Papers/')?research:owner)+'/'+rel:'';
    const file=path.join(dir,location),note=rel.endsWith('.md');
    await fs.mkdir(note?path.dirname(file):file,{recursive:true});
    if(note)await fs.writeFile(file,'# '+path.basename(rel,'.md')+'\n\nField observations.\n');
    const state=await work.command('task','save',{owner,title,location,due:'2026-12-'+(10+i),...extra});
    const {id}=state.tasks.find(t=>t.title===title);
    records.push({id,title,owner,location});
  }
  return records;
}
