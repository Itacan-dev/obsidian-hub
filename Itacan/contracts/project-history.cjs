const {validDay}=require('./calendar-time.cjs');
const {reportsByDay,countsOnRecordedDay}=require('./report-evidence.cjs');
const {planKey}=require('./plan-time.cjs');
const {physicalWorkspace}=require('./workspace.cjs');
const {oathAllows}=require('./oath-scope.cjs');

const day=value=>validDay(value) && value>='0001-01-01';
const text=value=>typeof value==='string' && value.trim() ? value : undefined;
const compare=(a,b)=>a<b ? -1 : a>b ? 1 : 0;

// The old task snapshot only captured a physical route. For non-task entries
// the direct, live reference must agree with the recorded workspace.
function finishedEntryOwner(entry) {
  if(entry.removedWorkspace)return;
  if(entry.owner!==undefined)return entry.owner;
  if(entry.missing || entry.kind==='task')return;
  const owner=physicalWorkspace(entry.ref);
  if(!entry.route || physicalWorkspace(entry.route)===owner)return owner;
}

function projectPlan(plan,owner,tasks) {
  const entries=[];
  for(const entry of plan.entries){
    if(finishedEntryOwner(entry)!==owner)continue;
    const {id,kind,label,ref,done}=entry;
    const available=!entry.missing && (kind==='task' ? tasks.has(ref) : physicalWorkspace(ref)===owner);
    // Never pass a current route in a different workspace to a Project viewer.
    entries.push({id,kind,label,owner,...(available?{ref}:{missing:true}),
      ...(typeof done==='boolean'?{done}:{})});
  }
  if(!entries.length)return;
  const {id,occurrenceId,finished,reason}=plan;
  const note=entries.length===plan.entries.length ? plan.note : '';
  return {id,occurrenceId,finished,reason,note,entries,
    ...(day(plan.finishedDay)?{finishedDay:plan.finishedDay}:{})};
}

function indexHistory(dated,undated) {
  dated.sort((a,b)=>compare(b.day,a.day) || compare(b.at,a.at) || compare(a.key,b.key));
  const byDay=new Map();
  for(const row of dated) {
    if(!byDay.has(row.day))byDay.set(row.day,[]);
    byDay.get(row.day).push(row);
  }
  // Descending lower and upper bounds. The same row can appear in both
  // overlapping phases without ever being copied into a second collection.
  function bound(target,include) {
    let low=0,high=dated.length;
    while(low<high){
      const mid=Math.floor((low+high)/2),value=dated[mid].day;
      if(value>target || (include && value===target))low=mid+1;
      else high=mid;
    }
    return low;
  }
  function between(start,end) {
    return dated.slice(end?bound(end,false):0,start?bound(start,true):dated.length);
  }
  return {dated,undated,byDay,between};
}

function projectHistory(state,owner) {
  if(!state || !/^Projects\/[^/]+$/.test(owner) || !oathAllows(state,owner))return indexHistory([],[]);
  const dated=[],undated=[],seen=new Map();
  for(const event of state.activity || []) {
    const {action:kind,day:date}=event;
    if(event.owner!==owner || !['task','step'].includes(kind) || !day(date) || !countsOnRecordedDay(event))continue;
    const step=kind==='step',taskId=text(event.taskId),stepId=step && text(event.stepId);
    const parent=text(event.title),title=(step ? text(event.step) : parent) || (step?'Completed step':'Completed task');
    const at=text(event.at) || '';
    // A millisecond alone is not unique. With no source identity retain the
    // recorded label, without creating a title-based navigation target.
    const key=JSON.stringify([kind,date,at,taskId,taskId?null:parent,stepId || null,stepId?null:title]);
    if(seen.has(key)){
      seen.get(key).uncertain=true;
      continue;
    }
    const row={key,kind,owner,day:date,at,title,taskId,...(step?{parent,stepId}:{}),
      ...(event.reopened?{reopenedOn:event.reopenedOn}:{})};
    dated.push(row);
    seen.set(key,row);
  }
  if(state.oath?.status!=='active') {
    const tasks=new Set((state.tasks || []).filter(t=>t.owner===owner && !t.missingOwner).map(t=>t.id));
    for(const source of state.history || []) {
      if(source.reason!=='Finished' || !text(source.id) || !Number.isFinite(Date.parse(source.finished)))continue;
      const key='plan:'+planKey(source);
      if(seen.has(key))continue;
      const plan=projectPlan(source,owner,tasks);
      if(!plan)continue;
      const row={key,kind:'plan',owner,day:plan.finishedDay,at:plan.finished,
        title:plan.note?.trim() || 'Finished Plan',plan};
      seen.set(key,row);
      (row.day?dated:undated).push(row);
    }
  }
  for(const [date,report] of reportsByDay(state.reports || [],owner)) {
    if(!day(date))continue;
    const key=JSON.stringify(['report',owner,date,report.created || report.updated]);
    dated.push({key,kind:'report',day:date,owner,at:report.updated,
      title:report.summary?.trim() || 'Progress report',report});
  }
  return indexHistory(dated,undated);
}

module.exports={projectHistory,finishedEntryOwner};
