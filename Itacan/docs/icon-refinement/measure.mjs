import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {desktop} from '../phase-7/implementation-7-5/refinement/desktop.mjs';

const stage=process.argv[2];
if (!['before','after'].includes(stage)) throw Error('Specify before or after');
const root=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-lucide-'));
try {
  const bundle='build/app';
  const sizes={total:0,rendererJs:0,css:0,notices:0};
  for (const entry of await fs.readdir(bundle,{recursive:true,withFileTypes:true})) {
    if (entry.isDirectory()) continue;
    const file=path.join(entry.parentPath,entry.name);
    const stat=await fs.stat(file);
    if (!stat.isFile()) continue;
    const bytes=stat.size;
    const relative=path.relative(bundle,file).split(path.sep).join('/');
    sizes.total+=bytes;
    if (/^public\/(app\.js|chunks\/.*\.js)$/.test(relative)) sizes.rendererJs+=bytes;
    if (relative==='public/app.css') sizes.css=bytes;
    if (relative==='THIRD-PARTY-NOTICES.txt') sizes.notices=bytes;
  }
  const times=[];
  for (let i=0;i<3;i++) {
    const dir=path.join(root,'library'+i),profile='profile'+i;
    await fs.cp('examples/Field Library',dir,{recursive:true});
    await fs.mkdir(path.join(root,profile));
    await fs.writeFile(path.join(root,profile,'settings.json'),JSON.stringify({directory:dir}));
    const start=performance.now(),run=await desktop(root,dir,profile);
    try {
      await run.page.getByRole('button',{name:'Forest survey',exact:true}).waitFor();
      times.push(Math.round(performance.now()-start));
    } finally {await run.stop();}
  }
  const result={sizes,homeReadyMs:times,medianMs:[...times].sort((a,b)=>a-b)[1]};
  console.log(result);
  await fs.writeFile(new URL(stage+'.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
} finally {await fs.rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
