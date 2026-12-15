import planTimeContract from '../../contracts/plan-time.cjs';
import {el,button,icon,quietIconCommand} from '../ui/elements.js';
import {taskDates,taskRoute} from '../tasks/task-presentation.js';
import {renderTaskRoute,taskHeading,taskIndicator} from '../tasks/task-face.js';
import {projectImage,resourceImage} from '../workspace/artwork.js';
import {workspaceName} from '../workspace/context.js';

export function planTime(plan) {
  const at=plan.assignedAt || plan.started;
  if(!at) return plan.proposed?(plan.localTime || 'Set start time'):'Start unknown';
  const options={hour:'2-digit',minute:'2-digit',timeZone:plan.timeZone};
  if(plan.timeZone && plan.timeZone!==Intl.DateTimeFormat().resolvedOptions().timeZone) options.timeZoneName='short';
  return new Intl.DateTimeFormat(undefined,options).format(new Date(at));
}

export function planStamp(plan,onTime) {
  const stamp=planTime(plan);
  if(!onTime)return el('span','muted plan-stamp',stamp);
  const time=button(stamp,onTime,{appearance:'quiet',variant:'plan-stamp',symbol:'setDate'});
  time.title='Change starting time';
  time.setAttribute('aria-label','Change starting time, '+stamp);
  time.dataset.control='time';
  return time;
}

export function planInterval(plan) {
  const when=stamp=>new Date(stamp).toLocaleString();
  return [plan.day,plan.started && 'Activated '+when(plan.started),plan.finished && 'Ended '+when(plan.finished)].filter(Boolean).join(' · ');
}

export const {planKey}=planTimeContract;
export const planDays=p=>[...new Set([p.visitDay || p.day,p.finished && p.activeDay].filter(Boolean))];
export function plansOnDay(records,day) {
  const start=p=>(p.finished && p.activeDay===day && p.day!==day ? p.started : p.assignedAt) || p.started || '';
  return records.filter(p=>planDays(p).includes(day)).sort((a,b)=>
    start(a).localeCompare(start(b)) || planKey(a).localeCompare(planKey(b)));
}
export function planTitle(p) {
  if(p.proposed)return 'New Plan';
  if(p.finished)return p.reason || 'Historical Plan';
  return p.started || !p.assignedAt?'Active Plan':'Scheduled Plan';
}

// Disclosure, time and management are separate keyboard targets. Each consumer
// supplies only the actions it supports and fills the same content region.
export function planCard(plan,{title=planTitle(plan),expanded=true,onToggle,onTime,onDelete,deleteLabel='Delete Plan',onEdit}={}) {
  const root=el('article','plan-card');
  root.dataset.planKey=planKey(plan);
  const head=el('header','plan-card-heading'),heading=el('h3','type-card');
  const body=el('div','plan-card-body');
  if(onToggle) {
    body.id='plan-body-'+crypto.randomUUID();
    const toggle=button(title,onToggle,{appearance:'quiet',variant:'plan-card-toggle',symbol:expanded?'discloseOpen':'discloseClosed'});
    toggle.setAttribute('aria-controls',body.id);
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.dataset.control='disclosure';
    heading.append(toggle);
  }else heading.textContent=title;
  const tools=el('div','plan-card-tools');
  tools.append(planStamp(plan,onTime));
  if(onEdit)tools.append(quietIconCommand('Edit plan','editPlan',onEdit));
  if(onDelete)tools.append(quietIconCommand(deleteLabel,'deletePlan',onDelete));
  head.append(heading,tools);root.append(head);
  body.hidden=!expanded;
  if(!expanded && plan.note) root.append(el('p','plan-card-summary muted',plan.note));
  root.append(body);
  return {root,body};
}

// Completion belongs to the task (or its recorded snapshot), never to row selection.
export function taskStatus(entry,task,historical) {
  const done=historical?entry.done:task?.done;
  const state=done==null?'Completion unknown':done?'Completed':'Open';
  return entry.missing?state+' · Source unavailable':state;
}

// The same noninteractive identity sits inside a select button or a read-only item.
export function planItem(ctx,entry,{historical=false,candidate=false,compact=false,control}={}) {
  const item=el('span','plan-item-identity'),lines=el('span','plan-item-caption');
  const task=entry.kind==='task' && !historical && ctx.tasks.find(entry.ref);
  let marker,detail=entry.route || entry.ref.split('/').slice(0,-1).join(' / ');
  let label=task?.title || entry.label || entry.ref;
  if(entry.kind==='task') {
    marker=icon('planTask');
    if(candidate && task && !entry.missing){
      const source=el('small','muted'),route=taskRoute(task);
      item.classList.add('task-candidate');
      if(task.importance)item.append(taskIndicator(task.importance));
      lines.append(taskHeading(el('span','type-body',label)));
      if(route.segments.length){
        renderTaskRoute(source,route);
        lines.append(source);
      }
      item.setAttribute('aria-label',[task.importance,route.full].filter(Boolean).join(' · '));
      item.append(marker,lines);
      return item;
    }
    const state=taskStatus(entry,task,historical);
    item.classList.add('plan-task-identity');
    control?.setAttribute('aria-description',state);
    const route=task && taskRoute(task).full;
    const dates=task && taskDates(task,new Date()).dateLines.join(' · ');
    detail=entry.missing?state:[state,route || detail,dates].filter(Boolean).join(' · ');
  } else if(entry.kind==='workspace') {
    const project=entry.ref.startsWith('Projects/');
    const name=workspaceName(entry.ref);
    label=historical?label:name;
    marker=compact ? icon('planWorkspace') : project ? projectImage(ctx.categories?.forProject(entry.ref),ctx.library.session) : resourceImage(name);
    detail=project?'Project':'Resource';
  } else if(compact) {
    marker=icon('note');
    detail=control?.disabled?'Source unavailable':entry.ref.split('/').slice(0,-1).join(' › ');
  }
  item.append(marker || icon(entry.kind==='workspace'?'folder':entry.kind==='note'?'note':'file'));
  lines.append(el('span','',label));
  if(entry.missing && entry.kind!=='task') detail='Source unavailable';
  if(compact && entry.kind!=='task')control?.setAttribute('aria-description',control.disabled?detail:entry.ref);
  if(detail) lines.append(el('small','muted',detail));
  item.append(lines);
  return item;
}

export function selectablePlanCard(ctx,plan,{selected,eligible=()=>true,onSelect,readonly=false}) {
  const card=planCard(plan,{title:'Active Plan'});
  card.root.classList.add('oath-plan-card');
  if(plan.note) card.body.append(el('p','multiline plan-card-note',plan.note));
  const list=el('ol','plan-card-items');
  for(const entry of plan.entries) {
    const row=el('li');
    if(readonly) row.append(planItem(ctx,entry));
    else {
      const control=button('',()=>{
        onSelect(entry);
        control.setAttribute('aria-pressed',String(selected.has(entry.id)));
      },{appearance:'quiet',variant:'plan-pick-row'});
      control.append(planItem(ctx,entry));
      control.disabled=!eligible(entry);
      control.dataset.entry=entry.id;
      control.setAttribute('aria-pressed',String(selected.has(entry.id)));
      row.append(control);
    }
    list.append(row);
  }
  card.body.append(list);
  return card.root;
}
