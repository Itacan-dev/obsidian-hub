// Recreate the four companion suite types recorded alongside the original drag timeout.
import {spawn} from 'node:child_process';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const [rootArg,id,outArg,appearance]=process.argv.slice(2);
const root=path.resolve(rootArg), out=path.resolve(outArg),label='concurrent-build';
await mkdir(out,{recursive:true});
const scratch=await mkdtemp(path.join(tmpdir(),'itacan-4c-load-'));
const prefix=fileURLToPath(new URL('./prefix.mjs',import.meta.url));
async function run(name,args){
  const start=Date.now();
  const child=spawn(process.execPath,args,{cwd:root,windowsHide:true,env:{...process.env,ITACAN_PREFIX_EVENTS:'1'}});
  let log='';
  child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
  const exit=await new Promise((resolve,reject)=>{child.on('close',resolve);child.on('error',reject);});
  return {name,start,end:Date.now(),exit,tail:log.slice(-900)};
}
try{
  const results=await Promise.all([
    run('lab',['test/design-lab.desktop.mjs',path.join(scratch,'lab'),...(appearance?[path.resolve(appearance)]:[])]),
    run('prefix',[prefix,root,'prefix',label,id,out]),
    run('commitments',['test/commitments.desktop.mjs']),
    run('recovery',['test/recovery.desktop.mjs']),
    run('manuscript',['test/manuscript.desktop.mjs'])
  ]);
  await writeFile(path.join(out,'group-'+id+'.json'),JSON.stringify(results,null,2)+'\n');
  console.log(id,results.map(r=>r.name+'='+r.exit).join(' '));
}finally{await rm(scratch,{recursive:true,force:true});}
