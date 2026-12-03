import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {mock} from 'node:test';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {advanceOath,oathAction} from '../../../main/oath.cjs';

const start=Date.parse('2026-09-07T08:00:00Z'), report=[];
for(const motion of ['System','Reduced']){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-motion-deadline-'));
  mock.timers.enable({apis:['Date'],now:start});
  try {
    const library=await openLibrary(dir,true),store=new LibraryWork(library);
    const owner=await library.create('Projects','Measurement','folder');
    await store.command('settings','save',{motion});
    const state=await store.command('task','save',{owner,title:'Observe'});
    assert.equal(state.settings.motion,motion);
    await oathAction(state,'start',{owner,startsAt:new Date(start+60000).toISOString(),condition:'duration',minutes:3,taskIds:[state.tasks[0].id]},library,start);
    const scheduled=state.oath.status,deadline=state.oath.endsAt;
    assert.equal(advanceOath(state,{now:start+59999}),false);
    assert.ok(advanceOath(state,{now:start+60000}));assert.equal(state.oath.status,'active');
    assert.ok(advanceOath(state,{now:Date.parse(deadline)}));assert.equal(state.oathHistory[0].status,'fulfilled');
    assert.equal(state.oathHistory[0].endedAt,deadline);assert.equal(advanceOath(state,{now:start+300000}),false);
    const today=await store.command('plan','note',{note:'Observe the daily boundary'});
    const ends=today.plan.endsAt;
    mock.timers.setTime(Date.parse(ends)+1);
    const next=await store.command('plan','start',{});
    assert.equal(next.history[0].finished,ends);assert.notEqual(next.plan.id,today.plan.id);
    report.push({motion,scheduled,deadline,fulfillment:state.oathHistory[0].endedAt,planEnd:ends,newDay:next.plan.day,archived:next.history.length});
  }finally{mock.timers.reset();await fs.rm(dir,{recursive:true,force:true});}
}
const common=report.map(({motion,...rest})=>rest);assert.deepEqual(...common);
await fs.writeFile(new URL('verification/deadlines.json',import.meta.url),JSON.stringify(report,null,2));
