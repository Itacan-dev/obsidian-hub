import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {samplePdf} from '../../../test/sample-pdf.mjs';
import {now} from '../../phase-7/implementation-7-5/fixture.mjs';

export const project='Projects/Forest survey',resource='Resources/Research';
export const attached=resource+'/Papers', second=resource+'/Methods/Papers';
export const deep='Fieldwork/Seasons/Autumn/Observations';
export const longFile='Long-term canopy observations and seasonal changes at the northern boundary.md';
export const longRoute='Long-term monitoring at the northern boundary/Survey archive/Calibration of the northern observation stations';
export const note='# Seasonal comparison\nDetailed monitoring notes.';

export async function makeFixture(dir){
  await fs.mkdir(dir);
  const library=await openLibrary(dir,true),work=new LibraryWork(library,false,{now:()=>now});
  const {projectCategories}=await work.command('category','save',{name:'Field studies',folders:[]});
  await work.command('category','create-project',{name:'Forest survey',categoryId:projectCategories[0].id});
  for(const owner of [project,resource]){
    for (const folder of [deep,longRoute,'Empty','Reading room/Station']) await fs.mkdir(path.join(dir,owner,folder),{recursive:true});
    const base=path.join(dir,owner,deep);
    await fs.writeFile(path.join(base,'Survey notes.md'),'# Survey notes\n\nWe measured canopy cover at the northern boundary.');
    await fs.writeFile(path.join(base,longFile),note);
    await fs.copyFile('assets/project.jpg',path.join(base,'Canopy.jpg'));
    await fs.writeFile(path.join(base,'Readings.csv'),'station,canopy\nNorth,47\n');
    await fs.writeFile(path.join(base,'Sampling protocol.pdf'),samplePdf());
    // Same local day, deliberately different hours. The renderer reads the real filesystem stats.
    for(const [name,time] of [['Survey notes.md','08:09'],[longFile,'14:51'],['Canopy.jpg','11:30'],['Readings.csv','13:25'],['Sampling protocol.pdf','09:12']]){
      const stamp=new Date('2026-12-11T'+time+':26');
      await fs.utimes(path.join(base,name),stamp,stamp);
    }
    await fs.writeFile(path.join(dir,owner,longRoute,longFile),note);
    const room=path.join(dir,owner,'Reading room');
    await fs.writeFile(path.join(room,'Station.md'),'# A note beside a folder of the same name');
    await fs.writeFile(path.join(room,'Survey archive.bin'),'Archive');
    await fs.writeFile(path.join(room,'Notebook.md'),Array.from({length:160},(_,i)=>'Station '+(i+1)+' · canopy readings').join('\n'));
    for(let i=1;i<=38;i++)await fs.mkdir(path.join(room,'Station',String(i).padStart(2,'0')));
    for(let i=1;i<=36;i++)await fs.writeFile(path.join(room,'Transect '+String(i).padStart(2,'0')+'.md'),'# Transect '+i);
  }
  for(const folder of [attached,second]){
    await fs.mkdir(path.join(dir,folder),{recursive:true});
    await fs.writeFile(path.join(dir,folder,'Reference notes.md'),'Reference in '+folder);
    await work.command('workspace','attach',{project,folder});
  }
  await work.command('settings','save',{theme:'Classic Light',textSize:'Standard',density:'Comfortable',filesPreviewOpen:true});
  await work.command('inbox','add',{text:'Forest survey field capture'});
  const taskState=await work.command('task','save',{owner:project,title:'Inspect the northern station',importance:'Should do'});
  const {plan}=await work.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),
    items:[{kind:'task',ref:taskState.tasks[0].id},{kind:'note',ref:attached+'/Reference notes.md'}]});
  return plan.entries[0].id;
}
