// From Itacan after node scripts/build.mjs. Run sequentially to avoid focus races.
// Keep only commands, totals and build identities in the portable evidence.
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';

const base='docs/task-association-routes/implementation/evidence';
const temp=await fs.realpath(os.tmpdir());
const env={...process.env,TMP:temp,TEMP:temp};
const evidence=path.join(base,'regressions.json');
const report={node:process.version,suites:[]};
for(const name of ['app.js','app.css','index.html']){
  report[name]=createHash('sha256').update(await fs.readFile('build/app/public/'+name)).digest('hex');
}
const desktop=[
  'preset-save','desktop','commitments','plan-oath','navigation-desktop','recovery','manuscript',
  'checkboxes pending','checkboxes hosts','checkboxes all','checkboxes passive','checkboxes interaction',
  'move-scope','document-relocation','document-authorization','desk-sidebar','desk-sidebar --oath',
  'desk-presentation','desk-session','workspaces','calendar','design-appearance','design-lab',
  'task-association-repair','task-association '+base,'task-association-cases '+base+' --before','task-association-cases '+base
].map(s=>{
  const [name,...args]=s.split(' ');
  return ['test/'+name+(name.endsWith('desktop')?'':'.desktop')+'.mjs',...args];
});
await fs.mkdir(base,{recursive:true});
for(const args of [['--test','--test-reporter=spec','test/*.test.mjs'],...desktop]){
  const command='node '+args.join(' ');
  const child=spawn(process.execPath,args,{env,windowsHide:true});
  let output='';
  for(const stream of [child.stdout,child.stderr])stream.setEncoding('utf8').on('data',s=>output+=s);
  const code=await new Promise((resolve,reject)=>child.once('close',resolve).once('error',reject));
  const result={command,code};
  if(args[0]==='--test'){
    for(const field of ['tests','pass','fail','skipped','cancelled','todo']){
      result[field]=Number(output.match(new RegExp('\\b'+field+' (\\d+)\\s*$','m'))?.[1]);
    }
  }else if(/^PASS /m.test(output))result.groups=output.split(/\r?\n/).filter(s=>s.startsWith('PASS ')).map(s=>s.slice(5));
  console.log(code===0?'PASS':'FAIL',command,result.pass??result.groups?.length??'');
  if(code!==0){
    console.error(output.slice(-2200));process.exitCode=1;
  }
  report.suites.push(result);
  await fs.writeFile(evidence,JSON.stringify(report,null,2)+'\n');
}
