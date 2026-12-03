import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';

const out=path.resolve('docs/phase-4e/implementation-review');
const source='renderer/ui/elements.js';
const original=await fs.readFile(source,'utf8');
const {icon}=await import('../renderer/ui/elements.js');
for(const unknown of ['unknown-icon','constructor','__proto__'])assert.throws(()=>icon(unknown),/Unknown icon intent.*renderer\/ui\/elements.js/);
const readState=async mode=>JSON.parse(await fs.readFile(path.join(out,mode,'dark/measurements.json'),'utf8')).state;
const approved=await readState('approved');
const edits=[
  ['mapping',"discloseClosed: ['chevron',","discloseClosed: ['left',",['closed','tree-right']],
  ['drawing',"close: 'm6 6 12 12 M18 6 6 18'","close: 'm5 5 14 14 M19 5 5 19'",['dismiss','tab-close']]
];
for(const [mode,from,to,affected] of edits){
  assert.equal(original.split(from).length,2);
  const temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-icon-edit-'));
  try{
    await fs.cp('build/app',temp,{recursive:true});
    await build({entryPoints:['renderer/app.js'],outdir:path.join(temp,'public'),bundle:true,minify:true,format:'esm',splitting:true,
      chunkNames:'chunks/[name]-[hash]',assetNames:'fonts/[name]-[hash]',loader:{'.woff2':'file','.woff':'file','.ttf':'file'},external:['/assets/*'],
      plugins:[{name:'isolated-source-edit',setup(build){build.onLoad({filter:/[\\/]ui[\\/]elements\.js$/},()=>({contents:original.replace(from,to),loader:'js'}));}}]});
    const result=spawnSync(process.execPath,['docs/baselines/0.4.0-internal.1/capture.mjs',out,'--icons'],{env:{...process.env,ITACAN_ICON_APP:temp,ITACAN_ICON_TRIAL:mode},stdio:'inherit'});
    assert.equal(result.status,0);
    const changed=await readState(mode);
    const comparisons={};
    for(const [name,before] of Object.entries(approved)){
      if(!changed[name])throw Error('Missing trial observation '+name);
      const during=changed[name];
      if(affected.includes(name))assert.notEqual(before.path,during.path,name);else assert.equal(before.path,during.path,name);
      for(const field of ['role','label','title','tab','disabled','pressed','expanded','intent','ax','padding','font','units'])assert.deepEqual(before[field],during[field],name+' '+field);
      assert.deepEqual(before.target.slice(2),during.target.slice(2),name+' target');
      comparisons[name]={before:before.path,during:during.path,target:during.target.slice(2),accessibility:during.ax};
    }
    await fs.writeFile(path.join(out,mode,'comparison.json'),JSON.stringify({source,from,to,affected,comparisons},null,2));
  }finally{await fs.rm(temp,{recursive:true,force:true});}
  assert.equal(await fs.readFile(source,'utf8'),original);
}
const restoredRun=spawnSync(process.execPath,['docs/baselines/0.4.0-internal.1/capture.mjs',out,'--icons'],{env:{...process.env,ITACAN_ICON_TRIAL:'restored',ITACAN_ICON_APP:path.resolve('build/app')},stdio:'inherit'});
assert.equal(restoredRun.status,0);
const restored=await readState('restored');
for(const [name,row] of Object.entries(approved))assert.equal(restored[name].path,row.path,name+' restored');
console.log('PASS isolated mapping and drawing edits, unrelated consumers, accessibility, targets and restored production render.');
