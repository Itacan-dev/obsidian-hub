import {el,button,icon} from '../ui/elements.js';
import {taskDates,taskRoute} from '../tasks/task-presentation.js';
import {projectImage,resourceImage} from '../workspace/artwork.js';
import {workspaceName} from '../workspace/context.js';

export function planTime(plan) {
  const at=plan.assignedAt || plan.started;
  if(!at) return 'Start unknown';
  const options={hour:'2-digit',minute:'2-digit',timeZone:plan.timeZone};
  if(plan.timeZone && plan.timeZone!==Intl.DateTimeFormat().resolvedOptions().timeZone) options.timeZoneName='short';
  return new Intl.DateTimeFormat(undefined,options).format(new Date(at));
}

export function planHeading(plan,title) {
  const heading=el('span','plan-card-heading');
  heading.append(el('strong','type-section',title),el('span','muted plan-stamp',planTime(plan)));
  return heading;
}

// The same noninteractive identity sits inside a select button or a read-only item.
export function planItem(ctx,entry,{historical=false}={}) {
  const item=el('span','plan-item-identity'),lines=el('span','plan-item-caption');
  const task=entry.kind==='task' && !historical && ctx.tasks.find(entry.ref);
  let marker,detail=entry.route || entry.ref.split('/').slice(0,-1).join(' / ');
  let label=task?.title || entry.label || entry.ref;
  if(entry.kind==='task') {
    const done=historical?entry.done:task?.done;
    marker=el('span','plan-task-state',done?'✓':'');
    marker.setAttribute('aria-hidden','true');
    const state=done==null?'Completion unknown':done?'Completed':'Open';
    const route=task && taskRoute(ctx.library,task).full;
    const dates=task && taskDates(task,new Date()).dateLines.join(' · ');
    detail=[state,route || detail,dates].filter(Boolean).join(' · ');
  } else if(entry.kind==='workspace') {
    const project=entry.ref.startsWith('Projects/');
    const name=workspaceName(ctx.library,entry.ref);
    label=historical?label:name;
    marker=project ? projectImage(ctx.categories?.forProject(entry.ref),ctx.library.session) : resourceImage(name);
    detail=project?'Project':'Resource';
  }
  item.append(marker || icon(entry.kind==='workspace'?'folder':entry.kind==='note'?'note':'file'));
  lines.append(el('span','',label));
  if(entry.missing || detail) lines.append(el('small','muted',entry.missing?'Source unavailable':detail));
  item.append(lines);
  return item;
}

export function selectablePlanCard(ctx,plan,{selected,eligible=()=>true,onSelect,readonly=false}) {
  const card=el('article','plan-card oath-plan-card');
  card.append(planHeading(plan,'Active Plan'));
  if(plan.note) card.append(el('p','multiline plan-card-note',plan.note));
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
  card.append(list);
  return card;
}
