import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {makeReports,now,project,research} from '../implementation-7-5/fixture.mjs';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {oathReview} from '../../../contracts/oath-scope.cjs';

export const extra='Resources/Watershed',empty='Resources/Survey maps';
export async function makeSettings(dir){
  const fixture=await makeReports(dir);
  const library=await openLibrary(dir);
  for(const name of [extra,empty])await fs.mkdir(path.join(dir,name));
  const folder=await library.create(research,'Field attachments','folder');
  const attached=await library.create(folder,'Field protocol','note','# Winter field protocol');
  await library.create(extra,'Survey stations','note','# Stations');
  await library.create(extra,'Charts','folder');
  await library.create(extra+'/Charts','Upper estuary','note','# Upper estuary');
  let time=now-300000;
  const store=new LibraryWork(library,false,{now:()=>time});
  await store.command('settings','save',{musicEnabled:true,websites:[{label:'Survey catalogue',url:'https://example.invalid/surveys'}]});
  await store.command('workspace','attach',{project,folder});
  const first=(await store.transaction()).plan,entryIds=[first.entries[0].id];
  const {oath}=await store.command('oath','start',{operationId:randomUUID(),planId:first.id,expectedRevision:first.revision,
    entryIds,minutes:1,nextStart:null,review:oathReview(store.latest,first,entryIds)});
  time+=60001;await store.transaction();
  await store.command('oath','end',{id:oath.id,operationId:randomUUID()});
  const previous=store.latest.plan;
  await store.command('plan','finish',{planId:previous.id,expectedRevision:previous.revision,operationId:randomUUID()});
  const {plan}=await store.command('plan','start',{operationId:randomUUID(),newId:randomUUID(),note:'Afternoon field survey',items:[{kind:'task',ref:fixture.taskId},{kind:'note',ref:attached,owner:project}]});
  // A v1 historical Oath supplies a prior year and its original captured owner.
  await store.transaction(state=>state.oathHistory.push({
    id:randomUUID(),status:'interrupted',condition:'manual',day:'2025-11-18',owner:research,originalOwner:'Resources/Literature',
    startsAt:'2025-11-18T10:00:00Z',startedAt:'2025-11-18T10:00:00Z',endedAt:'2025-11-18T10:15:00Z',activeMs:900000,
    taskIds:['prior-task'],selected:[{id:'prior-task',title:'Identify water marks'}],rests:[]
  }));
  return {...fixture,entryId:plan.entries[0].id,pastId:previous.id,attached};
}
