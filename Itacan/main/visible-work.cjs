const {oathAllows,oathAllowsTask,historicalOathOwners}=require('../contracts/oath-scope.cjs');
const {allowsLayout}=require('../contracts/oath-layout.cjs');
const {isArchivedReport}=require('../contracts/report-evidence.cjs');
const {publicItem}=require('./project-planning.cjs');

// The only work payload sent to a renderer, including nested mutation results.
// Recheck the live directory names, rather than accepting a case alias or an
// orphaned roadmap key as a navigable Project.
async function visibleWork(state,library) {
  const restricted=state.oath?.status==='active';
  if(!state.roadmaps && !restricted)return state;
  const roots=new Set((await library.entries('Projects',1))
    .filter(item=>item.kind==='folder' && oathAllows(state,item.path)).map(item=>item.path));
  const result={...state};
  if(state.roadmaps) {
    result.roadmaps=Object.fromEntries(Object.entries(state.roadmaps)
      .filter(([owner])=>roots.has(owner)).map(([owner,items])=>[owner,items.map(publicItem)]));
  }
  if(!restricted)return result;

  const allowedRecord=r=>!r.removedWorkspace && (r.owner.startsWith('Projects/') ?
    roots.has(r.owner) : oathAllows(state,r.owner));
  const tasks=state.tasks.filter(task=>oathAllowsTask(state,task));
  const permittedTasks=new Set(tasks.map(task=>task.id));
  function evidence(record) {
    const safe={...record};
    for(const key of ['path','recordedPath','previous']) {
      if(safe[key] && !oathAllows(state,safe[key]))delete safe[key];
    }
    if(safe.taskId && !permittedTasks.has(safe.taskId)) {
      delete safe.taskId;
      delete safe.stepId;
    }
    return safe;
  }
  return {...result,tasks,
    reports:state.reports?.filter(r=>allowedRecord(r) && !isArchivedReport(r)).map(r=>
      Array.isArray(r.evidence)?{...r,evidence:r.evidence.map(evidence)}:r),
    activity:state.activity?.filter(allowedRecord).map(evidence),
    presets:state.presets?.filter(p=>allowsLayout(state,p.layout)),
    history:[],finishedPreview:null,lifecycleReceipts:[],
    oathHistory:state.oathHistory?.filter(record=>
      historicalOathOwners(record).every(owner=>owner && oathAllows(state,owner)))};
}

module.exports={visibleWork};
