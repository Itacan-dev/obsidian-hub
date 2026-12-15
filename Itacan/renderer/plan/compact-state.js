import clock from '../../contracts/plan-time.cjs';
import scope from '../../contracts/oath-scope.cjs';

// Only the main process can reconcile a boundary. Never skip a due assignment
// or treat a filtered history (or the list getters' empty defaults) as a free day.
export function compactPlanState(state,now=Date.now(),zone=Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const day=clock.civilDay(now,zone);
  const local=stamp=>clock.civilDay(Date.parse(stamp),zone);
  const view=(kind,plan,extra)=>({kind,day,plan,...extra});
  if(!state)return view('loading');
  const {plan,history,scheduledPlans,oath,finishedPreview}=state;
  const dated=state.version===2,bound=oath?.model==='plan-time';
  if(!Array.isArray(state.tasks) || !Array.isArray(history) || (dated && !Array.isArray(scheduledPlans)) ||
      (!dated && state.version!==1))return view('unavailable');

  let next;
  for(const p of scheduledPlans || []){
    const at=Date.parse(p.assignedAt);
    if(!Number.isFinite(at))return view('unavailable');
    if(!bound && at<=now)return view('loading');
    if(p.provisional || p.deferredOathId || at<=now || local(p.assignedAt)!==day)continue;
    if(scope.oathPlanAccess(state,p)!=='full')continue;
    if(!next || at<Date.parse(next.assignedAt))next=p;
  }
  if(plan){
    if(!bound && (plan.endsAt?Date.parse(plan.endsAt)<=now:plan.day<day))return view('loading');
    if(plan.provisional)return view('creating');
    return view('active',plan,{edit:scope.oathPlanAccess(state,plan)==='full',finish:!oath || !dated && oath.status!=='active'});
  }
  if(oath?.status==='active' || bound)return view('unavailable');
  if(finishedPreview){
    // Archives are newest first. An older rescheduled interval can share this ID.
    const preview=history.find(p=>p.id===finishedPreview);
    if(!preview?.finished || preview.day!==day)return view('loading');
    return view('preview',preview);
  }
  if(next){
    const format={timeZone:zone,hour:'2-digit',minute:'2-digit'};
    if(next.timeZone && next.timeZone!==zone)format.timeZoneName='short';
    return view('upcoming',next,{time:new Intl.DateTimeFormat(undefined,format).format(Date.parse(next.assignedAt))});
  }
  // Recording or closing yesterday's work today is not an occurrence today.
  const earlier=history.some(p=>{
    if(!p.assignedAt && !p.started)return p.day===day;
    return p.assignedAt && local(p.assignedAt)===day || p.started && local(p.started)===day;
  });
  return view(earlier?'past':'open');
}

export function sameCompactView(a,b) {
  if(!a || !b || a.kind!==b.kind)return false;
  const p=a.plan,q=b.plan;
  if(!p || !q)return !p && !q && a.day===b.day;
  return clock.planKey(p)===clock.planKey(q) && p.started===q.started && p.assignedAt===q.assignedAt;
}
