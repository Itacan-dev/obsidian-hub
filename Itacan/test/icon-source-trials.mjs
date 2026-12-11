import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {build} from 'esbuild';
import {icons} from 'lucide';
import {iconNames} from '../renderer/ui/icon-names.mjs';
import {desktop} from '../docs/phase-7/implementation-7-5/refinement/desktop.mjs';

const root=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-icon-trial-'));
const map='renderer/ui/icon-names.mjs',original=await fs.readFile(map,'utf8');
const swaps={quickAdd:'bird',panelPlan:'atom',panelCalendar:'person-cycling'};
const names={...iconNames,...swaps};
let trial=original;
for(const [intent,value] of Object.entries(swaps)){
  assert.ok(!Object.values(iconNames).includes(value));
  const line=intent+": '"+iconNames[intent]+"'";
  assert.equal(trial.split(line).length,2);
  trial=trial.replace(line,intent+": '"+value+"'");
}
const rebuild=()=>execFileSync(process.execPath,['scripts/build.mjs']);
const key=name=>name.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join('');
const dir=path.join(root,'library'),checks={};
let run;
async function sample(profile,choices){
  run=await desktop(root,dir,profile);
  const {page,button}=run;
  async function measure(intent){
    const svg=page.locator('svg[data-intent="'+intent+'"]').first();
    return svg.evaluate(s=>{
      const css=getComputedStyle(s),owner=s.closest('button,h2,dialog header')||s.parentElement;
      const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
      const geom=n=>[n.localName,Object.fromEntries([...n.attributes].map(a=>[a.name,a.value])),...(n.childElementCount?[[...n.children].map(geom)]:[])];
      return {geometry:[...s.children].map(geom),glyph:rect(s),target:rect(owner),name:owner.getAttribute('aria-label')||owner.textContent,
        role:s.dataset.iconRole,hidden:s.getAttribute('aria-hidden'),stroke:css.stroke,width:css.strokeWidth,color:css.color,align:getComputedStyle(owner).alignItems};
    });
  }
  const state={};
  for(const intent of Object.keys(swaps))state[intent]=await measure(intent);
  await button('Quick Add').press('Enter');
  state.windowQuickAdd=await measure('windowQuickAdd');
  await run.action('Close dialog').press('Escape');
  for(const [intent,{geometry,hidden,stroke,width,color}] of Object.entries(state)){
    assert.deepEqual(geometry,icons[key(choices[intent])],intent);
    assert.equal(hidden,'true');assert.equal(stroke,color);assert.equal(width,'2px');
  }
  assert.deepEqual(run.errors,[]);
  return state;
}
try{
  await fs.cp('examples/Field Library',dir,{recursive:true});
  // Check every canonical filename against its own official module, including digits and acronyms.
  const modules=await fs.readdir('node_modules/lucide/dist/esm/icons');
  const canonical=modules.filter(f=>f.endsWith('.mjs')&&f!=='index.mjs');
  for(const f of canonical){
    const definition=await import('lucide/dist/esm/icons/'+f);
    assert.deepEqual(icons[key(f.slice(0,-4))],definition.default,f);
  }
  checks.canonicalDefinitions=canonical.length;
  const before=await sample('before',iconNames);
  // Exercise every factory intent in the real renderer DOM, including currently unmounted ones.
  const fixture=await build({stdin:{contents:"export {icon} from './renderer/ui/elements.js'; export {iconNames} from './renderer/ui/icon-names.mjs';",resolveDir:process.cwd()},
    bundle:true,format:'iife',globalName:'fixture',write:false,minify:true});
  const all=await run.page.evaluate(fixture.outputFiles[0].text+`
    (()=>{const rows={};for(const intent of Object.keys(fixture.iconNames)){
      const svg=fixture.icon(intent); rows[intent]={role:svg.dataset.iconRole,geometry:[...svg.children].map(n=>[n.localName,Object.fromEntries([...n.attributes].map(a=>[a.name,a.value]))])};
    }fixture.iconNames.quickAdd='absent-itacan-test';let diagnostic;try{fixture.icon('quickAdd')}catch(e){diagnostic=e.message}return {rows,diagnostic};})();`);
  assert.match(all.diagnostic,/absent-itacan-test.*quickAdd.*icon-names.mjs/);
  checks.diagnostic=all.diagnostic;
  const previous=execFileSync('git',['show','422b9de263e3a0a9898e23c488028f3944e72f1d:Itacan/renderer/ui/elements.js'],{encoding:'utf8'});
  const roles=Object.fromEntries([...previous.matchAll(/^  (\w+): \['[^']+',\s*'([^']+)'\]/gm)].map(m=>[m[1],m[2]]));
  for (const intent of ['treeFolderClosed','treeFolderOpen','treeMarkdown','treeImage','treePdf','treeTable','treeFile'])
    roles[intent]='object';
  assert.deepEqual(Object.keys(all.rows).sort(),Object.keys(roles).sort());
  for(const [intent,row] of Object.entries(all.rows)){
    assert.equal(row.role,roles[intent],intent);assert.deepEqual(row.geometry,icons[key(iconNames[intent])],intent);
  }
  checks.intents=Object.keys(roles).length;
  await run.stop();run=null;
  const invalid=original.replace("quickAdd: '"+iconNames.quickAdd+"'","quickAdd: 'maximize2'");
  try {
    await fs.writeFile(map,invalid);
    const buildError=spawnSync(process.execPath,['scripts/build.mjs'],{encoding:'utf8'});
    assert.equal(buildError.status,1);assert.match(buildError.stderr,/maximize2.*quickAdd.*icon-names.mjs/);
    checks.invalidBuild='Rejected noncanonical maximize2 before replacing the build';
  } finally {
    assert.equal(await fs.readFile(map,'utf8'),invalid);
    await fs.writeFile(map,original);
  }
  try {
    await fs.writeFile(map,trial);rebuild();
    const changed=await sample('trial',names);
    for(const intent of Object.keys(before)){
      const {geometry:a,...layout}=before[intent],{geometry:b,...after}=changed[intent];
      if(intent in swaps)assert.notDeepEqual(a,b);else assert.deepEqual(a,b);
      assert.deepEqual(after,layout,intent+' layout and accessibility');
    }
    checks.swaps=swaps;checks.unaffected='windowQuickAdd';
    await run.stop();run=null;
  } finally {
    assert.equal(await fs.readFile(map,'utf8'),trial,'Mapping edited externally during trial');
    await fs.writeFile(map,original);rebuild();
  }
  const restored=await sample('restored',iconNames);
  assert.deepEqual(restored,before);
  checks.restored=Object.keys(restored);
  await fs.writeFile(new URL('../docs/icon-refinement/trials.json',import.meta.url),JSON.stringify(checks,null,2)+'\n');
} finally {
  if(run)await run.stop();
  await fs.rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
