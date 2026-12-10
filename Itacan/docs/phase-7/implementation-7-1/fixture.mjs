import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {samplePdf} from '../../../test/sample-pdf.mjs';

export const project='Projects/River transects', resource='Resources/Research';
export const nested='Field records', attached=resource+'/'+nested, local=project+'/'+nested;
export const now=+new Date(2026,11,5,10);
export async function makeFixture(dir){
  await fs.mkdir(dir);
  const library=await openLibrary(dir,true);
  const store=new LibraryWork(library,false,{now:()=>now});
  const category=await store.command('category','save',{name:'Field studies',folders:[]});
  await store.command('category','create-project',{name:'River transects',categoryId:category.projectCategories[0].id});
  await library.create(project,nested,'folder');await library.create(resource,nested,'folder');
  await library.create(resource,'Private shelf','folder');
  await library.create(resource+'/Private shelf','Notebook','note','Private reference notes.');
  await library.create(resource+'/Private shelf','Restricted specimen','note','Held private specimen.');
  await library.create(resource,'Collection guide','note','# Collection guide\n\nSources for the winter survey.');
  for(const name of ['Sampling locations','Survey photographs','Water level observations'])await library.create(project,name,'folder');
  await store.command('workspace','attach',{project,folder:attached});
  const note=await library.create(local,'Transect journal','note','# Transect journal\n\nMorning survey, 5 December\n\nThe upstream gauge is stable. Compare the gravel bank with last week’s observations before the next field visit.');
  await library.create(local,'Observation checklist','note','# Observation checklist\n\n- Record gauge height\n- Mark the northern bank');
  await library.create(attached,'Reference table','note','# Reference table\n\nReadings from the reference collection.');
  await library.create(project,'Survey brief','note','# River transects\n\nField notes and sampling records for the winter survey.');
  await fs.copyFile('assets/project.jpg',path.join(dir,local,'Sampling site.jpg'));
  await fs.writeFile(path.join(dir,local,'Sampling methods.pdf'),samplePdf());
  await fs.writeFile(path.join(dir,local,'Field reading.txt'),'Ground temperature 4 °C');
  await fs.writeFile(path.join(dir,local,'Large transcript.txt'),' '.repeat(512*1024+1));
  await fs.writeFile(path.join(dir,local,'Unfiled data.csv'),'depth,value\n0,2');
  await fs.writeFile(path.join(dir,local,'Unavailable.txt'),'Fixture for missing-file preview');
  await fs.writeFile(path.join(dir,local,'Damaged text.txt'),Buffer.from([0xff,0xff]));
  for(let i=1;i<=29;i++)await library.create(local,'Station '+String(i).padStart(2,'0'),'note','Station record '+i);
  const pledge='Read the upstream gauge';
  for(const [owner,title] of [[project,pledge],[project,'Compare bank photographs'],[resource,'Catalogue seasonal observations']]){
    await store.command('task','save',{owner,title,importance:'Should do',steps:title===pledge?[{text:'Check zero mark'},{text:'Record water line'}]:[]});
  }
  const task=(await store.transaction()).tasks.find(t=>t.title===pledge);
  const state=await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Morning survey',
    items:[{kind:'task',ref:task.id},{kind:'note',ref:note}]});
  await store.command('settings','save',{theme:'Classic Light',textSize:'Standard',density:'Comfortable',motion:'System'});
  const work=path.join(dir,'itacan-work.json');
  const data=JSON.parse(await fs.readFile(work,'utf8'));
  // These are pre-existing, evidence-free reports from an older library.
  data.reports=[['2025-12-01',project,2,'Last winter survey'],['2026-11-29',project,3,'Compared the river bank'],
    ['2026-12-04',resource,1,'Catalogued the reference table'],['2026-12-05',project,0,'']].map(([day,owner,score,summary])=>{
    const stamp=day+'T07:00:00Z';
    return {day,owner,score,summary,created:stamp,updated:stamp,evidence:[]};
  });
  const current=data.reports.find(r=>r.day==='2026-12-05' && r.owner===project);
  data.reports.push({...current,removed:true,removedWorkspace:true,created:'2026-12-05T05:00:00Z',summary:'Earlier workspace on the same path'});
  await fs.writeFile(work,JSON.stringify(data,null,2));
  return {pledge,taskId:task.id,entryId:state.plan.entries[0].id,note};
}
