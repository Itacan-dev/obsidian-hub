// Optional replay of the investigation build, for cases added after the original review.
// The published Workspaces commit includes the original Home edits. Restore the remaining Tasks edit below.
// Refuse a different before image. No checkout writes or source staging.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
const read=f=>fs.readFile(f,'utf8');
const digest=b=>createHash('sha256').update(b).digest('hex');
const load=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const moduleUrl=s=>JSON.stringify(pathToFileURL(path.resolve(s)).href);

const base='docs/task-association-routes/evidence/';
export async function beforePlugin(){
  const manifest=JSON.parse(await read(base+'sources.json'));
  const publishedBaseline='d9783df2cf4e8833b03f255f79d36d65f0ecb0f8';
  const old=new Map();
  for(const file of ['app.js','tasks/tasks.css','tasks/task-face.js','workspace/workspace.js','workspace/desk.js','tasks/tasks.js','home/home.js',
    'plan/plan-card.js','plan/plan.css','plan/plan.js','plan/plan-actions.js','ui/elements.js','ui/icon-names.mjs','work-operations.js']){
    const rel='renderer/'+file;
    let input=execFileSync('git',['show',publishedBaseline+':Itacan/'+rel],{encoding:'utf8'});
    input=input.replaceAll('\r\n','\n');
    if(file==='tasks/tasks.js')input=input.replace('const now=new Date(),priorities=taskPriorities(ctx);',
      "const now=new Date(),actualPriorities=taskPriorities(ctx);\n    const priorities=owner\n      ? actualPriorities\n      : {...actualPriorities,plan:new Set()};");
    // The survey omitted plan-actions.js. The final bundle digests cover it too.
    const exact=file==='plan/plan-actions.js'?input:[input,input.replaceAll('\n','\r\n')].find(v=>digest(v)===manifest.sha256['../../'+rel]);
    assert.ok(exact,rel+' differs from the original review');
    old.set(path.resolve(rel),exact);
  }
  return {name:'prior',setup(api){api.onLoad({filter:/\.(m?js|css)$/},({path:file})=>{
    if(old.has(file))return {contents:old.get(file),loader:file.endsWith('.css')?'css':'js'};
  });}};
}
export async function beforeDriver(tmp){
  const dest=path.join(tmp,'prior'),plugin=await beforePlugin();
  const original=JSON.parse(await read(base+'light.json'));
  const recipe=await read('scripts/build.mjs');
  assert.ok(recipe.includes("const out = 'build/app';"));
  globalThis.buildPrior=options=>build({...options,plugins:[plugin]});
  try {
    await load(recipe.replace("const out = 'build/app';","const out = "+JSON.stringify(dest)+";")
      .replace("import { build } from 'esbuild';","const build=globalThis.buildPrior;")
      .replace("'../renderer/ui/icon-names.mjs'",moduleUrl('renderer/ui/icon-names.mjs')));
  }finally{delete globalThis.buildPrior;}
  for(const file of ['app.js','app.css'])assert.equal(digest(await fs.readFile(path.join(dest,'public',file))),original[file]);
  const driver=await read('docs/phase-7/implementation-7-5/refinement/desktop.mjs');
  return (await load(driver.replace("path.resolve('build/app')",JSON.stringify(dest))
    .replace("'electron'",JSON.stringify(import.meta.resolve('electron')))
    .replace("'playwright-core'",JSON.stringify(import.meta.resolve('playwright-core')))
    .replace("'../fixture.mjs'",moduleUrl('docs/phase-7/implementation-7-5/fixture.mjs')))).desktop;
}
