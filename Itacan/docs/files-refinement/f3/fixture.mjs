import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {makeFixture,project,resource,attached,second,deep,longFile} from '../f2/fixture.mjs';
import {now} from '../../phase-7/implementation-7-5/fixture.mjs';
export {project,resource,attached,second,deep,longFile,now};
export const station=project+'/'+deep,planned=station+'/'+longFile,taskFile=station+'/Survey notes.md';
export const paper=attached+'/Reference notes.md',other=second+'/Reference notes.md';
export const attachedTask=attached+'/Field protocol.md';
export const target=p=>({planId:p.id,expectedRevision:p.revision || 0});
export async function fixture(dir){
  await makeFixture(dir);
  const work=new LibraryWork(await openLibrary(dir),false,{now:()=>now});
  await fs.writeFile(path.join(dir,attachedTask),'# Field protocol');
  const tasks=[];
  for(const [title,location] of [['Review canopy notes',taskFile],['Check the long record',planned],['Read the attached protocol',attachedTask]]){
    const saved=await work.command('task','save',{title,location,owner:project});
    tasks.push(saved.tasks.find(t=>t.title===title).id);
  }
  const state=await work.transaction();
  await work.command('plan','addMany',{...target(state.plan),operationId:randomUUID(),
    items:[{kind:'workspace',ref:project},{kind:'note',ref:planned},{kind:'note',ref:paper},...tasks.map(ref=>({kind:'task',ref}))]});
  return tasks;
}
