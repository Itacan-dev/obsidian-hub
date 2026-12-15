// Read-only probes of existing functions and a bounded cost model for ordinary, live, unheaded routes.
// This model has no UI, storage or navigation. Exceptional identity policy is left to Product.
import fs from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {taskRoute,taskPriorities,hasTaskWorkspaceGroups,panelTaskGroups} from '../../../renderer/tasks/task-presentation.js';
import {taskInWorkspace,workspaceContext} from '../../../contracts/workspace.cjs';
import {oathAllowsTask,oathAllows} from '../../../contracts/oath-scope.cjs';
import {rewriteRefs} from '../../../main/work.cjs';

const owner='Projects/Survey',resource='Resources/Research',folder=resource+'/Shared',location=folder+'/Data.md';
const projectTask={id:'p',owner,location},resourceTask={id:'r',owner:resource,location};
const state={sharedFolders:{[owner]:[folder]},oath:{owner,status:'active',taskIds:[]}};
const samples=[projectTask,resourceTask].map(t=>({
  owner:t.owner,inProject:taskInWorkspace(state,owner,t),inResource:taskInWorkspace(state,resource,t),
  underProject:taskRoute(t,owner),permitted:oathAllowsTask(state,t),projectContext:workspaceContext(state,t.location,owner)
}));
assert.deepEqual(samples.map(s=>s.inResource),[false,true]);
assert.ok(samples.every(s=>s.inProject && s.permitted && s.projectContext===owner));
assert.deepEqual(samples[0].underProject.segments,samples[1].underProject.segments);
assert.equal(oathAllows(state,resource),false);
const deleted={tasks:[{...projectTask}],history:[],presets:[],sharedFolders:structuredClone(state.sharedFolders)};
rewriteRefs(deleted,owner,'');
assert.equal(deleted.tasks[0].missingOwner,owner);
assert.equal(deleted.tasks[0].location,location);
const ctx={tasks:{list:()=>[projectTask,resourceTask]},plans:{current:()=>({entries:[{kind:'task',ref:'p'}]})},
  oaths:{current:()=>null},workspaces:{status:()=>'Active'},library:{resources:[{path:resource}]}};
const priorities=taskPriorities(ctx);
const groupKeys=p=>panelTaskGroups(ctx,null,'Workspace',null,new Date('2026-12-10T10:00:00'),p).groups.map(g=>g.key);
const baseline={samples,deleted:deleted.tasks[0],settings:hasTaskWorkspaceGroups(ctx),common:groupKeys(priorities),
  home:groupKeys({...priorities,plan:new Set()}),example:['East','West'].map(side=>taskRoute({owner:'Projects/P',location:'Projects/P/'+side+'/Plans/Drawings/Structure'}))};
assert.equal(baseline.settings,false);
assert.ok(baseline.home.every(key=>key.startsWith('Workspace/')));
assert.deepEqual(baseline.example[0].segments,baseline.example[1].segments);

// Candidate identity uses names in real order, independent of spacing and ellipsis.
const fold=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
function project(paths) {
  const buckets=new Map(),output=new Map();
  for(const path of paths){
    if(output.has(path))continue;
    const parts=path.split('/'),primary=parts.pop(),key=fold(primary);
    const item={path,parts,primary,anc:parts.map(fold)};
    output.set(path,primary);
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(item);
  }
  for(const items of buckets.values()){
    if(items.length===1)continue;
    const unresolved=new Set(items);
    for(const size of [1,2]){
      const index=new Map(),choices=new Map();
      for(const entry of items){
        const {anc}=entry,candidates=new Map();
        for(let last=anc.length-1;last>=0;last--){
          if(size===1){if(!candidates.has(anc[last]))candidates.set(anc[last],[last]);}
          else for(let first=last-1;first>=0;first--){
            const key=JSON.stringify([anc[first],anc[last]]);
            if(!candidates.has(key))candidates.set(key,[first,last]);
          }
        }
        for(const sig of candidates.keys())index.set(sig,(index.get(sig)||0)+1);
        if(unresolved.has(entry))choices.set(entry,candidates);
      }
      for(const [item,candidates] of choices){
        for(const [sig,positions] of candidates){
          if(index.get(sig)!==1)continue;
          const labels=[];
          for(const i of [...positions,item.parts.length]){
            if(labels.length && i>labels.at(-1).i+1)labels.push({text:'…'});
            labels.push({i,text:item.parts[i]??item.primary});
          }
          output.set(item.path,labels.map(l=>l.text).join(' › '));
          unresolved.delete(item);break;
        }
      }
      if(!unresolved.size)break;
    }
    for(const item of unresolved)output.set(item.path,null);
  }
  return output;
}
const grid=['East','West'].flatMap(a=>['Red','Blue'].flatMap(b=>['Draft','Final'].map(c=>'P/'+a+'/'+b+'/'+c+'/Map.md')));
const sets=[
 ['Project A/Structure'],
 ['Project A/Structure','Project A/Structure'],
 ['Project A/Structure','Project B/Structure'],
 ['Household/Flat/Notes.md','Household/Cabin/Notes.md'],
 ['P/East/Plans/Drawings/Structure','P/West/Plans/Drawings/Structure'],
 ['A/Flat/Notes.md','B/Flat/Notes.md','C/Cabin/Notes.md'],
 ['A/Flat/Notes.md','B/Flat/Notes.md','A/Cabin/Notes.md','B/Cabin/Notes.md'],
 ['P/East/Logs/Notes.md','P/West/Notes.md','Q/North/Station/Logs/Notes.md'],
 ['P/East/Notes.md','P/West/NOTES.md'],['P/A/Notes.md','P/A/Ｎｏｔｅｓ.md'],grid
];
const examples=sets.map(paths=>{
  const out=project(paths),reverse=project([...paths].reverse());
  assert.deepEqual(out,reverse);
  const known=[...out.values()].filter(Boolean).map(fold);
  assert.equal(known.length,new Set(known).size);
  return paths.map(path=>({path,label:out.get(path)}));
});
assert.deepEqual(examples[1].map(s=>s.label),['Structure','Structure']);
assert.deepEqual(examples[4].map(s=>s.label),['East › … › Structure','West › … › Structure']);
assert.deepEqual(examples[5].map(s=>s.label),['A › … › Notes.md','B › … › Notes.md','Cabin › Notes.md']);
assert.ok(examples[6].every(s=>s.label.split(' › ').length===3));
assert.ok(examples.at(-1).every(s=>s.label===null));
const cost=[];
for(const [profile,make] of [
  ['different leaves',i=>'P/Site/Log '+i+'.md'],
  ['repeat 100 paths',i=>'P/Station '+(i%100)+'/Log.md'],
  ['one common leaf',i=>'P/Station '+i+'/Plots/Maps/Log.md'],
  ['two ancestors needed',i=>'P/Zone '+Math.floor(i/100)+'/Station '+(i%100)+'/Logs/Log.md']
]){
  for(const n of [1000,10000]){
    const input=Array.from({length:n},(_,i)=>make(i));
    const timings=[];
    for(let i=0;i<9;i++){
      const start=performance.now(),result=project(input);
      const time=performance.now()-start;
      assert.ok([...result.values()].every(Boolean));
      if(i>=2)timings.push(+time.toFixed(2));
    }
    cost.push({profile,n,unique:new Set(input).size,medianMs:[...timings].sort((a,b)=>a-b)[3],timings});
  }
}
const data={node:process.version,platform:process.platform,baseline,examples,cost};
await fs.writeFile(new URL('probe.json',import.meta.url),JSON.stringify(data,null,2)+'\n');
console.table(cost.map(({timings,...r})=>r));
