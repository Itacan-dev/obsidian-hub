import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import electron from 'electron';
import {buildLab} from './build.mjs';

const directory = await mkdtemp(path.join(tmpdir(),'itacan-design-lab-'));
try {
  await buildLab(directory);
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(electron,['--user-data-dir='+path.join(directory,'profile'),path.join(directory,'host.cjs')],{env,stdio:'inherit'});
  const [code] = await once(child,'exit');
  process.exitCode = code ?? 1;
} finally {
  await rm(directory,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
