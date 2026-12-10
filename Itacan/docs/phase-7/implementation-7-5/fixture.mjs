import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {mock} from 'node:test';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {createItem,moveItem} from '../../../main/files.cjs';
import {samplePdf} from '../../../test/sample-pdf.mjs';

export const project='Projects/River transects',research='Resources/Research',knowledge='Resources/Knowledge';
export const marsh='Projects/Marsh survey',former='Resources/Literature';
export const today='2026-12-10',historical='2026-12-09',backfill='2026-12-08',busyDay='2026-12-07',archiveDay='2026-12-06';
export const now=+new Date(today+'T10:00:00');

// Advance only the disposable library's clock. Reports, moves, task transitions and archiving use production operations.
export async function makeReports(dir) {
  await fs.mkdir(dir);
  const at=(day,time='09:00')=>mock.timers.setTime(+new Date(day+'T'+time+':00'));
  mock.timers.enable({apis:['Date'],now:+new Date('2026-12-04T08:00:00')});
  try {
    const library=await openLibrary(dir,true),store=new LibraryWork(library);
    const category=(await store.command('category','save',{name:'Field studies',folders:[],artwork:{name:'River.jpg',bytes:await fs.readFile('assets/project.jpg')}})).projectCategories[0];
    const makeProject=(name,categoryId=category.id)=>store.command('category','create-project',{name,categoryId});
    const note=(owner,name)=>createItem(store,owner,name,'note','# '+name+'\n\nWinter survey field observations.');
    const makeTask=async(owner,title,done=true,steps=[])=>{
      const state=await store.command('task','save',{owner,title,done,steps});
      mock.timers.tick(1000);
      return state.tasks.find(t=>t.title===title).id;
    };
    const entry=(owner,score,summary)=>({owner,score,summary,expected:null});
    const save=(day,...entries)=>store.command('progress','save',{day,entries});
    await makeProject('River transects');await makeProject('Marsh survey');
    await fs.mkdir(path.join(dir,former));
    await fs.writeFile(path.join(dir,knowledge,'Field guide.pdf'),samplePdf());
    at(archiveDay);
    await note(marsh,'Former nesting stations');
    await save(archiveDay,entry(marsh,3,'Matched the [nesting stations](Former%20nesting%20stations.md) to the original [field guide](https://example.invalid/wetlands).'));
    await moveItem(store,marsh,null,null,true);
    at(archiveDay,'14:00');
    const replacement=(await store.command('category','save',{name:'Conservation',folders:[]})).projectCategories.find(c=>c.name==='Conservation');
    await makeProject('Marsh survey',replacement.id);
    await note(marsh,'Former nesting stations');
    await save(archiveDay,entry(marsh,1,'Opened a new survey at the marsh.'));
    at(busyDay);
    const titles=['Compare the winter waterline with the previous high-water mark',
      'Check the reed bed for signs of overnight flooding','Record the sediment depth beside the downstream stake'];
    for(let i=0;i<32;i++) await makeTask(project,titles[i%3]+' · Station '+String(i+1).padStart(2,'0'),true,[{text:'Log the field measurement',done:true}]);
    await note(project,'Transect register');
    const spaces=[project,research,knowledge,'Resources/Inspiration','Resources/Explorations',marsh,former];
    for(const owner of spaces.slice(1)) await note(owner,'Field index');
    await save(busyDay,...spaces.map((owner,i)=>entry(owner,i%5,i===0?'Checked all monitoring stations along the river.':'Updated the field index.')));
    at(backfill);const backFile=await note(research,'Estuary chart');
    const backTask=await makeTask(research,'Check the chart scale');
    at(historical);
    const original=await note(project,'Gauge notebook');
    const reopenedId=await makeTask(project,'Measure the upstream water level',true,[{text:'Read the gauge at the footbridge',done:true}]);
    await note(research,'Seasonal inventory');
    const past=(await save(historical,entry(project,0,'Floodwater interrupted the second transect.'),
      entry(research,null,'Compared the winter records with the autumn inventory.'))).reports.find(r=>r.day===historical && r.owner===project);
    // A genuine pre-D3 saved row, with neither recorded events nor a score.
    await store.transaction(state=>{
      state.reports.push({owner:knowledge,score:null,summary:'Prepared the reference list.',day:historical,
        created:new Date().toISOString(),updated:new Date().toISOString(),evidence:[]});
    });
    at(today,'08:30');
    await store.command('task','complete',{id:reopenedId,done:false});
    await store.command('task','complete',{id:backTask,done:false});
    await moveItem(store,original,research,'Water-level archive.md');
    await moveItem(store,backFile,research,'Chart reference.md');
    await note(research,'Winter bibliography');
    await makeTask(research,'Catalogue the new field references');
    await note(project,'Morning readings');
    await makeTask(project,'Compare the north and south gauges',true,[{text:'Read the downstream gauge',done:true}]);
    const pledge='Map the upstream gravel bank';
    const taskId=await makeTask(project,pledge,false);
    const plan=(await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Morning survey',items:[{kind:'task',ref:taskId}]})).plan;
    await store.command('settings','save',{theme:'Classic Light',textSize:'Standard',density:'Comfortable'});
    return {snapshot:past.evidence,original,reopenedId,backTask,backFile,taskId,pledge,entryId:plan.entries[0].id};
  } finally {mock.timers.reset();}
}
