import test from 'node:test';
import assert from 'node:assert/strict';
import {association,associationKey,panelTaskRoutes} from '../renderer/tasks/association.js';
import {panelTaskGroups,taskPriorities,taskRoute} from '../renderer/tasks/task-presentation.js';
import {taskInWorkspace} from '../contracts/workspace.cjs';
import {oathAllowsTask,oathAllows} from '../contracts/oath-scope.cjs';

const p='Projects/Forest survey',q='Projects/River transects',r='Resources/Research';
const t=(id,rel='',owner=p)=>({id,owner,location:rel?owner+'/'+rel:''});
const attach=(id,owner=p)=>({id,owner,location:r+'/Papers/Methods.md'});
const group=(tasks,key='Open',label=key.split('/').at(-1))=>({tasks,key,label,disclosure:['Future','Completed'].includes(key)});
const byOwner=(owner,...tasks)=>group(tasks,'Workspace/'+owner);
const plan=(groups,host,...open)=>panelTaskRoutes(groups,host,new Map(open.map(k=>[k,true])));
const one=(tasks,host)=>plan([group(tasks)],host);
const labels=routes=>[...routes.values()].map(v=>v.segments.map(n=>n??'…').join(' › '));
const check=(tasks,expected,host)=>{
  const result=one(tasks,host);
  assert.deepEqual(labels(result),expected);
  assert.deepEqual(result,one([...tasks].reverse(),host));
  for(const route of result.values())assert.ok(route.preview.filter(s=>s && s!=='Location unavailable').length<=3);
  return result;
};

test('one association, many tasks and same-named folders in different workspaces',()=>{
  const a=t(1,'Structure'),b=t(2,'Structure');
  check([a],['Structure']);check([a,b],['Structure','Structure']);
  check([a,b,t(3,'Structure',q)],['Forest survey › Structure','Forest survey › Structure','River transects › Structure']);
  check([t(1,'Flat/Notes.md'),t(2,'Cabin/Notes.md')],['Flat › Notes.md','Cabin › Notes.md']);
});
test('R-A tests adjacency before the other ancestors, including a third conflicting association',()=>{
  const a=t(1,'Alpha/Beta/Notes.md'),b=t(2,'Beta/Alpha/Notes.md');
  check([a,b],['Beta › Notes.md','Alpha › Notes.md']);
  const three=check([a,b,t(3,'Gamma/Beta/Notes.md')],['Alpha › Beta › Notes.md','Alpha › Notes.md','Gamma › … › Notes.md']);
  assert.deepEqual(three.get(1).preview,[]);
});
test('R-B adds the unestablished owner first and retains a distant distinction',()=>{
  const tasks=['East','West'].map((side,i)=>t(i,side+'/Plans/Drawings/Structure'));
  const home=check(tasks,['East › … › Structure','West › … › Structure']);
  assert.deepEqual(home.get(0).preview,['Forest survey','East',null,'Structure']);
  assert.deepEqual(one(tasks,p).get(0).preview,['East',null,'Drawings','Structure']);
  assert.deepEqual(one([tasks[0]]).get(0).preview,['Forest survey',null,'Drawings','Structure']);
  assert.deepEqual(one([t(0,'Alpha')],p).get(0).preview,[]);
  assert.deepEqual(one([t(0,'Alpha')]).get(0).preview,['Forest survey','Alpha']);
});
test('two and three independent axes preserve meaningful names without a number or a redundant preview',()=>{
  const four=['Flat','Cabin'].flatMap(site=>[p,q].map(owner=>t(site+owner,site+'/Log.md',owner)));
  check(four,['Forest survey › Flat › Log.md','River transects › Flat › Log.md','Forest survey › Cabin › Log.md','River transects › Cabin › Log.md']);
  const paths=['East','West'].flatMap(a=>['Red','Blue'].flatMap(b=>['Draft','Final'].map(c=>[a,b,c,'Map.md'])));
  const routes=check(paths.map((s,i)=>t(i,s.join('/'))),paths.map(s=>s.join(' › ')));
  for(const route of routes.values()){assert.deepEqual(route.preview,[]);assert.doesNotMatch(route.full,/ of /);}
});
test('stable comparison keys preserve literal case, Unicode, punctuation, accents and exact identity',()=>{
  for(const [a,b] of [['DATA.md','data.md'],['A   B.md','A B.md'],['É.md','E\u0301.md'],['Ｎｏｔｅｓ.md','Notes.md']]){
    const tasks=[t(1,'North/'+a),t(2,'South/'+b)];
    check(tasks,['North › '+a,'South › '+b]);
    const tied=one([t(1,'North/'+a),t(2,'North/'+b)]);
    assert.notEqual(associationKey(tasks[0]),associationKey(t(1,'North/'+b)));
    assert.match(tied.get(1).full,/Location [12] of 2/);
    assert.deepEqual(tied,one([t(2,'North/'+b),t(1,'North/'+a)]));
  }
  check([t(1,'Nótes.md'),t(2,'Notes.md'),t(3,'Notes'),t(4,'…'),t(5,'Log › Notes.md')],['Nótes.md','Notes.md','Notes','…','Log › Notes.md']);
});
test('three owners of one physical source and a repeated attachment',()=>{
  const a=attach(1),b=attach(2,q),c=attach(3,r);
  const routes=check([a,b,c,attach(4)],['Forest survey › … › Methods.md','River transects › … › Methods.md','Research › … › Methods.md','Forest survey › … › Methods.md']);
  assert.deepEqual(routes.get(1).preview,['Forest survey','Research',null,'Methods.md']);
  assert.equal(routes.get(1).full,'Project Forest survey / Resource Research / Papers / Methods.md');
  assert.deepEqual(one([a],p).get(1).preview,['Research','Papers','Methods.md']);
  assert.deepEqual(one([a]).get(1).preview,['Forest survey','Research',null,'Methods.md']);
});
test('workspace groups must visibly distinguish the owners, reused headings and roots',()=>{
  const a=attach(1),b=attach(2,r);
  assert.deepEqual(labels(plan([byOwner(p,a),byOwner(r,b)])),['Methods.md','Methods.md']);
  assert.deepEqual(labels(plan([byOwner(p,a),group([b],'Due date/Later')])),['Forest survey › … › Methods.md','Research › … › Methods.md']);
  const same='Projects/Research';
  assert.deepEqual(labels(plan([byOwner(same,attach(1,same)),byOwner(r,b)])),['Project Research › … › Methods.md','Resource Research › … › Methods.md']);
  check([t(0)],['Forest survey']);check([t(0)],[''],p);
  check([t(1,'',same),t(2,'',r)],['Project Research','Resource Research']);
  check([t(1),t(2,'Forest survey')],['Project Forest survey','Forest survey › Forest survey'],p);
});
test('closed partitions do not count, and repeated occurrences lose heading credit when disclosed',()=>{
  const groups=[byOwner(p,attach(1)),byOwner(r,attach(2,r)),group([attach(3)],'Future'),group([t(4,'Papers/Methods.md',q)],'Completed')];
  assert.deepEqual(labels(plan(groups)),['Methods.md','Methods.md']);
  const active=plan(groups,null,'Future');
  assert.deepEqual(labels(active),['Forest survey › … › Methods.md','Research › … › Methods.md','Forest survey › … › Methods.md']);
  assert.equal(plan(groups,null,'Completed').size,3);
  assert.equal(plan(groups,null,'Future','Completed').size,4);
  assert.deepEqual(labels(plan(groups)),['Methods.md','Methods.md']);
});
test('missing owner and missing source keep separate status, reliable context and live paths',()=>{
  const lost=(id,rel)=>({...t(id),missingLocation:p+'/'+rel});
  const a=lost(1,'East/Log.md'),b=lost(2,'West/Log.md');
  check([a,{...a,id:3}],['Location unavailable','Location unavailable']);
  check([a,b,t(3,'Log.md')],['Location unavailable › East › Log.md','Location unavailable › West › Log.md','Log.md']);
  assert.match(association(a).full,/Source missing/);
  const deleted={...attach(3),missingOwner:p,owner:''};
  assert.match(association(deleted).full,/Owner missing/);
  assert.equal(association(deleted).path,attach(3).location);
  const filtered=panelTaskRoutes([group([a,b])],p,new Map(),()=>false);
  assert.deepEqual(labels(filtered),['Location unavailable','Location unavailable']);
  for(const route of filtered.values())assert.doesNotMatch(JSON.stringify(route),/East|West|Log\.md/);
  const literal=one([a,t(2,'Location unavailable')]);
  assert.notDeepEqual(literal.get(1).segments,literal.get(2).segments);
});
test('local and attached names that coincide need semantic origin, without an ordinal',()=>{
  const routes=one([t(1,'Research/Papers/Methods.md'),attach(2)]);
  assert.notDeepEqual(routes.get(1).segments,routes.get(2).segments);
  assert.match(routes.get(2).segments.join(' '),/Resource Research/);
  for(const route of routes.values())assert.doesNotMatch(route.full,/ of /);
});
test('active Oath includes permitted shared work, excludes competitors before matching',()=>{
  const state={sharedFolders:{[p]:[r+'/Papers']},oath:{status:'active',owner:p,taskIds:[]}};
  const tasks=[attach(1),attach(2,r),t(3,'Field/Canopy.md',q),t(4,'Field/Canopy.md')];
  const ctx={tasks:{list:()=>tasks,inWorkspace:(owner,task)=>taskInWorkspace(state,owner,task)},
    workspaces:{status:()=>'Active'},allowsTask:task=>oathAllowsTask(state,task),
    plans:{current:()=>null},oaths:{current:()=>state.oath}};
  const {groups}=panelTaskGroups(ctx,p,'No grouping',null,new Date(),taskPriorities(ctx));
  const result=panelTaskRoutes(groups,p,new Map(),path=>oathAllows(state,path));
  assert.equal(result.size,3);assert.ok(!result.has(3));
  assert.deepEqual(result.get(4).segments,['Canopy.md']);
  assert.match(result.get(2).full,/Resource Research/);
  assert.deepEqual(taskRoute(tasks[0],p).segments,['Research','Papers','Methods.md']);
});
test('one closest useful name per route with unequal depth and three simultaneous peers',()=>{
  const a=t(1,'East/Logs/Notes.md'),b=t(2,'West/Notes.md'),c=t(3,'North/Station/Logs/Notes.md',q);
  check([a,b,c],['East › … › Notes.md','West › Notes.md','Station › … › Notes.md']);
  check([t(1,'East/Log.md'),t(2,'East/West/Log.md')],['East › Log.md','West › Log.md']);
  check([t(1,'A/Flat/Notes.md'),t(2,'B/Flat/Notes.md'),t(3,'C/Cabin/Notes.md')],
    ['A › … › Notes.md','B › … › Notes.md','Cabin › Notes.md']);
});
test('literal separators cannot imitate another label, and equivalent paths count only distinct identities',()=>{
  const routes=one([t(1,'East/Notes.md'),t(2,'West/Notes.md'),t(3,'East › Notes.md')]);
  assert.equal(new Set(labels(routes)).size,3);
  const a=Object.freeze(t(1,'North/DATA.md')),b=t(2,'North/data.md');
  const tied=one(Object.freeze([a,b,{...a,id:3}]));
  assert.equal(tied.get(1).cue,tied.get(3).cue);
  assert.notEqual(tied.get(1).cue,tied.get(2).cue);
  assert.equal(tied.get(1).cue,'Location 1 of 2');
  assert.deepEqual(tied.get(1).preview,[]);
  assert.equal(one([a]).get(1).cue,undefined);
});
test('the Start boundary reintroduces an offscreen competitor and the deadline leaves the route unchanged',()=>{
  const a=t(1,'North/Log.md'),b={...t(2,'South/Log.md'),start:'2026-12-10',startTime:'10:00',due:'2026-12-10',dueTime:'11:00'};
  const ctx={tasks:{list:()=>[a,b]},workspaces:{status:()=>'Active'},plans:{current:()=>null},oaths:{current:()=>null}};
  function snapshot(hour){
    const now=new Date('2026-12-10T'+hour+':00:00');
    const {groups}=panelTaskGroups(ctx,null,'Due date',null,now,taskPriorities(ctx));
    return labels(plan(groups));
  }
  assert.deepEqual(snapshot('09'),['Log.md']);
  assert.deepEqual(snapshot('10'),['South › Log.md','North › Log.md']);
  assert.deepEqual(snapshot('12'),snapshot('10'));
});
