import {el,button,icon} from '../ui/elements.js';
import {checkTarget} from '../ui/field.js';
import {taskDates,taskRoute} from './task-presentation.js';

// The caller owns title editing, navigation and writes. The face owns their placement.
export function taskFace(task,{title,check,owner,now=new Date(),compactPlan=false,editLocation,openLocation}) {
  const row=el('div','task-row'),entry=el('div','task-row-title'),heading=el('div','task-heading-text');
  heading.append(title);entry.append(checkTarget(check),heading);
  const meta=el('div','task-row-meta');
  row.append(entry,meta);
  const stripe=el('span','task-necessity');
  stripe.setAttribute('role','img');
  const date=el('small','task-row-date muted');
  date.setAttribute('role','note');
  const description=el('p','task-description multiline');
  description.hidden=true;
  const info=button('',()=>{
    description.hidden=!description.hidden;
    info.setAttribute('aria-expanded',String(!description.hidden));
  },{appearance:'quiet',variant:'task-description-toggle',symbol:'taskDescription'});
  info.title='Read task description';info.setAttribute('aria-label',info.title);
  info.setAttribute('aria-expanded','false');
  const action=editLocation || (task.location && openLocation);
  const source=action?button('',action,{appearance:'quiet',variant:'type-meta'}):el('small','muted');
  source.classList.add('task-row-location');
  function location() {
    const route=taskRoute(task,owner);
    const segments=route.segments.length?route.segments:editLocation?[task.owner?.split('/').at(-1) || 'Choose workspace']:[];
    source.replaceChildren();
    if(editLocation)source.append(icon('folder'));
    for (const [i,name] of segments.entries()){
      if(i)source.append(icon('discloseClosed'));
      source.append(el('span','task-route-part',name));
    }
    source.title=route.full;source.setAttribute('aria-description',route.full);
    if(action) source.setAttribute('aria-label',editLocation?'Task location':'Location');
    else {source.setAttribute('role','note');source.setAttribute('aria-label',route.full);}
    if(segments.length){if(meta.firstChild!==source)meta.prepend(source);}
    else source.remove();
  }
  function refresh() {
    row.classList.toggle('is-completed',!!task.done);
    if(task.importance){
      stripe.dataset.importance=task.importance;stripe.title=task.importance;
      stripe.setAttribute('aria-label',task.importance);
      if(!stripe.parentNode)row.prepend(stripe);
    }else stripe.remove();
    if(compactPlan)return;
    const dates=taskDates(task,now);
    if(dates.dateLines.length){
      date.replaceChildren(...dates.dateLines.map((line,i)=>el('span',!i && dates.overdue?'is-overdue':'',line)));
      date.title=dates.full;date.setAttribute('aria-label',dates.full);
      if(!date.parentNode)entry.append(date);
    }else date.remove();
    if(task.description?.trim()){
      description.textContent=task.description;
      if(!info.parentNode){heading.append(info);meta.after(description);}
    }else {
      description.hidden=true;info.setAttribute('aria-expanded','false');description.remove();info.remove();
    }
  }
  location();refresh();
  return {row,meta,refresh,location};
}

export function taskCheck(label,checked) {
  const control=el('input');control.type='checkbox';control.checked=!!checked;
  control.setAttribute('aria-label',label);
  return control;
}

export function taskChecklist() {
  const root=el('details','task-row-steps'),summary=el('summary'),list=el('div','task-step-list');
  root.append(summary,list);
  function count(steps) {
    summary.textContent=steps.length ? steps.filter(s=>s.done).length+' of '+steps.length+(steps.length===1?' step':' steps') : 'Add steps';
  }
  return {root,summary,list,count};
}

export function taskStep(check,text,{handle,remove}={}) {
  const row=el(handle?'div':'label',handle?'task-step':'');
  if(handle)row.append(handle);
  row.append(checkTarget(check,handle?'label':'span'),text);
  if(remove)row.append(remove);
  return row;
}
