import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {identity} from './measure.mjs';

export async function run({app,page,openLibrary,populated,settle,out}){
  await openLibrary('Choose a folder',populated);
  const runtime=await identity(page,app);
  const future=page.getByRole('group',{name:'Project status'}).getByRole('button',{name:'Future (0)',exact:true});
  const read=action=>JSON.parse(execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(out,'..','uia.ps1'),action,String(runtime.pid)],{encoding:'utf8',windowsHide:true,timeout:15000}));
  await app.evaluate(({app})=>app.setAccessibilitySupportEnabled(true));await settle();
  const report={runtime,beforeDOM:await future.getAttribute('aria-pressed'),before:read('read')};
  read('toggle');await settle();report.afterDOM=await future.getAttribute('aria-pressed');report.after=read('read');
  assert.deepEqual([report.before.state,report.after.state,report.beforeDOM,report.afterDOM],['Off','On','false','true']);
  await fs.writeFile(path.join(out,'verification','uia.json'),JSON.stringify(report,null,2));
}
