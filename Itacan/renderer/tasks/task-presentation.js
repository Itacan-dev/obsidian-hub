import {workspaceName} from '../workspace/context.js';

const dayStamp=date=>date.toLocaleDateString('sv-SE');
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function instant(day,time,endOfDay=false) {
  return day ? new Date(day+'T'+(time || (endOfDay?'23:59:59.999':'00:00'))).getTime() : NaN;
}

function dateLabel(day,time,now,{relative=false,year=false}={}) {
  const date=new Date(day+'T00:00'), tomorrow=new Date(now);
  tomorrow.setDate(tomorrow.getDate()+1);
  let label=date.getDate()+' '+months[date.getMonth()];
  if(year || date.getFullYear()!==now.getFullYear()) label+=' '+date.getFullYear();
  if(relative && day===dayStamp(now)) label='Today';
  else if(relative && day===dayStamp(tomorrow)) label='Tomorrow';
  return label+(time?', '+time:'');
}

export function taskDates(task,now) {
  const future=!task.done && instant(task.start,task.startTime)>now;
  const overdue=!task.done && !future && instant(task.due,task.dueTime,true)<now;
  const dateLines=[];
  if(future && task.due) {
    if(task.start===task.due){
      let label=dateLabel(task.start,task.startTime || task.dueTime,now);
      if(task.startTime && task.dueTime && task.startTime!==task.dueTime) label+=' → '+task.dueTime;
      dateLines.push(label);
    }else{
      const year=task.start.slice(0,4)!==task.due.slice(0,4);
      dateLines.push(dateLabel(task.start,task.startTime,now,{year})+' → '+dateLabel(task.due,task.dueTime,now,{year}));
    }
  }else if(future) dateLines.push('Starts '+dateLabel(task.start,task.startTime,now));
  else if(task.due) dateLines.push((overdue?'Overdue ':'Due ')+dateLabel(task.due,task.dueTime,now,{relative:true}));
  // These two independent fields are supported by standalone, including existing libraries.
  for(const [key,label] of [['until','Until'],['planned','Planned']]){
    if(task[key]) dateLines.push(label+' '+dateLabel(task[key],task[key+'Time'],now,{relative:true}));
  }
  const full=[['start','Start'],['due',overdue?'Due (overdue)':'Due'],['until','Until'],['planned','Planned']]
    .filter(([key])=>task[key]).map(([key,label])=>label+' '+[task[key],task[key+'Time']].filter(Boolean).join(' '));
  return {dateLines,full:full.join(' · '),overdue};
}

export function taskRoute(library,task,context) {
  const owner=task.owner || task.missingOwner;
  const location=task.location || task.missingLocation;
  const physical=location?.split('/').slice(0,2).join('/');
  const route=location?.split('/').slice(2) || [];
  // An attached Resource source keeps its physical Resource name inside its Project.
  if(physical && physical!==owner) route.unshift(workspaceName(library,physical));
  const parts=owner?[workspaceName(library,owner),...route]:route;
  const missing=task.missingOwner || task.missingLocation;
  const visible=missing?['Location unavailable']:owner && context===owner?route:parts;
  const compact=visible.length>3?[visible[0],'…',...visible.slice(-2)]:visible;
  return {segments:compact,full:[missing?'Location unavailable':'',parts.join(' / ')].filter(Boolean).join(' · ')};
}

export function taskPriorities(ctx) {
  const plan=new Map();
  for(const entry of ctx.plans.current()?.entries || []){
    if(entry.kind==='task' && !entry.missing) plan.set(entry.ref,plan.size);
  }
  const oath=ctx.oaths.current();
  return {plan,oath,selected:new Set(oath && oath.status!=='scheduled'?oath.taskIds:[])};
}

// Keep eligibility with the same Task list used by the dashboard and Settings.
function partition(task,priorities,now){
  if(task.done) return 'Completed';
  if(priorities.plan.has(task.id)) return 'In Plan';
  if(priorities.selected.has(task.id)) return 'Oath';
  if(instant(task.start,task.startTime)>now) return 'Future';
  if(instant(task.until,task.untilTime,true)<now) return 'Window ended';
  return 'Open';
}
function eligibleTasks(ctx,owner,priorities){
  const {oath,selected}=priorities;
  return ctx.tasks.list().filter(t=>(!owner || ctx.tasks.inWorkspace(owner,t)) &&
    (oath?.status!=='active' || ctx.tasks.inWorkspace(oath.owner,t)) &&
    (owner || selected.has(t.id) || ctx.workspaces.status(t.owner)==='Active'));
}
export function hasTaskWorkspaceGroups(ctx) {
  const priorities=taskPriorities(ctx),now=Date.now();
  const open=eligibleTasks(ctx,null,priorities).filter(t=>partition(t,priorities,now)==='Open');
  return new Set(open.map(t=>t.owner).filter(Boolean)).size>1;
}

const dueSections=['Overdue','Today','Tomorrow','Later','No due date'];
function dueSection(task,now,today,tomorrow) {
  if(!task.due) return 'No due date';
  if(instant(task.due,task.dueTime,true)<now) return 'Overdue';
  if(task.due===today) return 'Today';
  return task.due===tomorrow?'Tomorrow':'Later';
}
function suggested(a,b) {
  const rank={'Must do':0,'Should do':1};
  return (a.due || '99999').localeCompare(b.due || '99999') ||
    (a.dueTime || '24:00').localeCompare(b.dueTime || '24:00') ||
    (rank[a.importance] ?? 2)-(rank[b.importance] ?? 2);
}

export function panelTaskGroups(ctx,owner,mode,projectOrder,now,priorities) {
  const items=eligibleTasks(ctx,owner,priorities);
  const tomorrow=new Date(now);tomorrow.setHours(24,0,0,0);
  const todayKey=dayStamp(now),tomorrowKey=dayStamp(tomorrow);
  let nextChange=tomorrow.getTime();
  const fixed=new Map(['In Plan','Oath','Open','Future','Window ended','Completed'].map(name=>[name,[]]));
  for(const task of items){
    fixed.get(partition(task,priorities,now)).push(task);
    if(!task.done) for(const [day,time,end] of [[task.start,task.startTime,false],[task.due,task.dueTime,true],[task.until,task.untilTime,true]]){
      const at=instant(day,time,end)+(end?1:0);
      if(at>now) nextChange=Math.min(nextChange,at);
    }
  }
  fixed.get('In Plan').sort((a,b)=>Number(priorities.selected.has(b.id))-Number(priorities.selected.has(a.id)) ||
    priorities.plan.get(a.id)-priorities.plan.get(b.id));
  fixed.get('Oath').sort(suggested);
  fixed.get('Open').sort(suggested);
  fixed.get('Future').sort((a,b)=>a.start.localeCompare(b.start) || suggested(a,b));
  fixed.get('Window ended').sort(suggested);
  const ordinary=fixed.get('Open'),groups=[];
  const byWorkspace=mode==='Workspace' && !owner && new Set(ordinary.map(t=>t.owner).filter(Boolean)).size>1;
  for(const [name,tasks] of fixed){
    if(!tasks.length) continue;
    if(name!=='Open' || (!byWorkspace && mode!=='Due date')){
      groups.push({key:name,label:name,tasks,disclosure:['Future','Window ended','Completed'].includes(name)});
      continue;
    }
    const subgroups=new Map();
    for(const task of tasks){
      const key=byWorkspace?(task.owner || task.missingOwner || ''):dueSection(task,now,todayKey,tomorrowKey);
      if(!subgroups.has(key)) subgroups.set(key,[]);
      subgroups.get(key).push(task);
    }
    const keys=byWorkspace?new Set([...(projectOrder?.() || []),...ctx.library.resources.map(r=>r.path),...subgroups.keys()]):dueSections;
    for(const key of keys){
      if(subgroups.has(key)){
        const label=byWorkspace?(key?workspaceName(ctx.library,key):'Location unavailable'):key;
        groups.push({key:mode+'/'+key,label,tasks:subgroups.get(key)});
      }
    }
  }
  return {groups,nextChange};
}
