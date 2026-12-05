import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';

export const base=+new Date(2026,11,5,10,0);
const owner='Projects/River transects';
export async function makeLibrary(directory,theme,{presentation=false}={}) {
  await fs.mkdir(directory);
  const lib=await openLibrary(directory,true);
  let now=+new Date(2026,10,23,9);
  const store=new LibraryWork(lib,false,{now:()=>now});
  const folder=await lib.create('Resources/Research','Gauges','folder');
  await lib.create(folder,'Archive','folder');
  await lib.create(folder,'Instrument register','note','# Instrument register');
  await lib.create(folder+'/Archive','November readings','note','# November readings');
  for(const [category,art,names] of [
    ['Field studies','project',['River transects','Canopy inventory','Wetland acoustics']],
    ['Observations','research',['Winter bird count','Coastal survey']]
  ]) {
    const saved=await store.command('category','save',{name:category,folders:[],
      artwork:{name:art+'.jpg',bytes:await fs.readFile(path.join('assets',art+'.jpg'))}});
    for(const name of names)await store.command('category','create-project',{name,categoryId:saved.projectCategories.at(-1).id});
  }
  await store.command('workspace','attach',{project:owner,folder});
  const note=await lib.create(owner,'Field notes','note','# Transect observations\n\nUpstream water level and bank conditions.');
  const taskName='Read the upstream gauge';
  for(const [title,project,day] of [[taskName,owner,'05'],['Identify alder samples','Projects/Canopy inventory','06'],
    ['Map the reed beds','Projects/Wetland acoustics','07'],['Count the winter flock','Projects/Winter bird count','05']]){
    await store.command('task','save',{title,owner:project,due:'2026-12-'+day,importance:'Should do',
      ...(title===taskName?{location:note,description:'Use the marked gauge at the river bend.',
        steps:[{text:'Read the water line'},{text:'Record the gauge height'}]}:{})});
  }
  const task=(await store.transaction()).tasks.find(t=>t.title===taskName);
  const items=[{kind:'task',ref:task.id},{kind:'note',ref:note},{kind:'workspace',ref:'Resources/Knowledge'}];
  const past=['First frost survey','Streambed photographs','Autumn site inventory','Gauge calibration','West bank sampling','Reed survey','Rainfall readings','Bank stability','Species register','Station handover','Review the field kit'];
  for(const [i,label] of past.entries()){
    now=+new Date(2026,10,25+i,8,15);
    const {plan}=await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:label,items:[items[1]]});
    now+=25*60000;
    await store.command('plan','finish',{planId:plan.id,expectedRevision:plan.revision,operationId:randomUUID()});
  }
  now=base;
  const {plan}=await store.command('plan','start',{newId:randomUUID(),operationId:randomUUID(),
    note:'Compare the morning river readings.',items});
  const timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const upcoming=['Prepare the sampling map','Compare canopy observations','Catalogue water samples','Map the estuary','Check the winter stations',
    'Photograph the shoreline','Update the species register','Measure the reed bed','Review transect coverage','Calibrate the field instruments','Plan the next survey'];
  for(const [i,label] of upcoming.entries()){
    const at=i===0?new Date(base+25*60000):i===1?new Date(2026,11,5,14):new Date(2026,11,4+i,9);
    const note=presentation && i===2?'Catalogue water samples at each crossing and compare the measurements with the upstream station before the next field visit':presentation && i===3?'':label;
    await store.command('plan','schedule',{newId:randomUUID(),operationId:randomUUID(),note,
      items:i===1?items:[items[1]],assignedAt:at.toISOString(),localTime:at.toTimeString().slice(0,5),day:at.toLocaleDateString('sv-SE'),timeZone});
  }
  for(const [i,days] of [1,3,6,9,13,16,19,25].entries()){
    const date=new Date(base);date.setDate(date.getDate()-days);
    await store.command('progress','save',{day:date.toLocaleDateString('sv-SE'),entries:[{owner,score:1+i%4,summary:'Recorded field observations.',expected:null}]});
  }
  await store.command('settings','save',{theme,textSize:'Standard',density:'Comfortable',motion:'System'});
  return {plan,taskName,owner};
}
