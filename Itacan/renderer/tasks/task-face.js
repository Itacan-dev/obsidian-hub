import {el,button,icon} from '../ui/elements.js';
import {checkTarget} from '../ui/field.js';
import {taskDates,taskRoute} from './task-presentation.js';

// Only the hovered action owns a preview. The full description stays inline
// for explicit activation, including keyboard and touch.
function descriptionPreview(info,description){
  info.addEventListener('pointerenter',event=>{
    if(event.pointerType!=='mouse' || !description.hidden)return;
    const listeners=new AbortController();
    const listen={capture:true,signal:listeners.signal};
    const preview=el('div','task-description-preview multiline');
    preview.popover='manual';
    preview.setAttribute('aria-hidden','true');
    const timer=setTimeout(()=>{
      if(!info.isConnected || !info.matches(':hover') || !description.hidden)return dismiss();
      preview.textContent=description.textContent;
      info.after(preview);
      preview.showPopover();
      const box=info.getBoundingClientRect(),size=preview.getBoundingClientRect();
      preview.style.left=Math.max(0,Math.min(box.right-size.width,innerWidth-size.width))+'px';
      preview.style.top=(box.bottom+size.height<=innerHeight?box.bottom:Math.max(0,box.top-size.height))+'px';
    },350);
    function dismiss(){
      clearTimeout(timer);
      listeners.abort();
      preview.remove();
    }
    info.addEventListener('pointerleave',dismiss,{signal:listeners.signal});
    info.addEventListener('click',dismiss,listen);
    for(const type of ['scroll','resize','blur','pointerdown','keydown','itacan-work-updated']){
      window.addEventListener(type,dismiss,listen);
    }
  });
}

// The picker can use the same title, route and mark without mounting live controls.
export function taskHeading(title,check) {
  const entry=el('span','task-row-title'),heading=el('span','task-heading-text');
  if(check)entry.append(checkTarget(check));
  heading.append(title);entry.append(heading);
  return entry;
}

export function taskIndicator(importance) {
  const stripe=el('span','task-necessity');
  stripe.setAttribute('role','img');
  stripe.dataset.importance=importance;stripe.title=importance;
  stripe.setAttribute('aria-label',importance);
  return stripe;
}

export function renderTaskRoute(source,{segments,full,preview,cue},editable=false) {
  source.classList.add('task-row-location');
  source.replaceChildren();
  source.setAttribute('aria-description',full);
  if(preview){
    source.classList.add('task-panel-route');
    for(const [index,name] of segments.entries()){
      const part=el('span','task-route-unit');
      part.append(el('bdi','task-route-part',name??'…'));
      if(index<segments.length-1)part.append(icon('discloseClosed'));
      source.append(part);
    }
    if(cue)source.append(el('span','task-location-cue','· '+cue));
    return;
  }
  if(editable)source.append(icon('folder'));
  if(segments.length>1){
    const prefix=el('span','task-route-prefix');
    for(const name of segments.slice(0,-1)){
      prefix.append(el('span','task-route-part',name),icon('discloseClosed'));
    }
    source.append(prefix);
  }
  if(segments.length)source.append(el('span','task-route-part',segments.at(-1)));
  source.title=full;
}

// The caller owns title editing, navigation and writes. The face owns their placement.
export function taskFace(task,{title,check,owner,now=new Date(),compactPlan=false,showImportance=true,groupedDue=false,editLocation,openLocation,panelRoute}) {
  const row=el('div','task-row'),entry=taskHeading(title,check);
  const meta=el('div','task-row-meta');
  row.append(entry,meta);
  let stripe;
  const date=el('small','task-row-date muted');
  date.setAttribute('role','note');
  const description=el('p','task-description multiline');
  description.hidden=true;
  const info=button('',()=>{
    description.hidden=!description.hidden;
    info.setAttribute('aria-expanded',String(!description.hidden));
  },{appearance:'quiet',variant:'task-description-toggle',symbol:'taskDescription'});
  info.setAttribute('aria-label','Read task description');
  info.setAttribute('aria-expanded','false');
  descriptionPreview(info,description);
  const action=editLocation || (task.location && openLocation);
  const source=action?button('',action,{appearance:'quiet',variant:'type-meta'}):el('small','muted');
  function location(route=taskRoute(task,owner)) {
    title.removeAttribute('aria-description');
    if(!route.segments.length && editLocation)route.segments.push(task.owner?.split('/').at(-1) || 'Choose workspace');
    if(!route.segments.length){
      source.remove();
      if(route.full)title.setAttribute('aria-description',route.full);
      return;
    }
    renderTaskRoute(source,route,!!editLocation);
    if(editLocation){
      source.setAttribute('aria-label','Task location');
      source.setAttribute('aria-haspopup','dialog');
      source.setAttribute('aria-description',['Change task location',route.full].filter(Boolean).join(' · '));
      source.title=source.getAttribute('aria-description');
      source.dataset.route=route.full || 'Choose workspace';
    }else if(action) source.setAttribute('aria-label','Location');
    else {source.setAttribute('role','note');source.setAttribute('aria-label',route.full);source.tabIndex=0;}
    if(meta.firstChild!==source)meta.prepend(source);
  }
  function refresh() {
    row.classList.toggle('is-completed',!!task.done);
    if(showImportance && stripe?.dataset.importance!==task.importance){
      stripe?.remove();
      stripe=task.importance?taskIndicator(task.importance):null;
      if(stripe)row.prepend(stripe);
    }
    if(compactPlan)return;
    const dates=taskDates(task,now,{groupedDue});
    if(dates.dateLines.length){
      date.replaceChildren(...dates.dateLines.map((line,i)=>el('span',!i && dates.overdue?'is-overdue':'',line)));
      date.title=dates.full;date.setAttribute('aria-label',dates.full);
      if(!date.parentNode)entry.insertBefore(date,info.parentNode?info:null);
    }else date.remove();
    if(task.description?.trim()){
      description.textContent=task.description;
      if(!info.parentNode){entry.append(info);meta.after(description);}
    }else {
      description.hidden=true;info.setAttribute('aria-expanded','false');description.remove();info.remove();
    }
  }
  location(panelRoute);refresh();
  return {row,meta,refresh,location};
}

export function taskCheck(label,checked) {
  const control=el('input');control.type='checkbox';control.checked=!!checked;
  control.setAttribute('aria-label',label);
  return control;
}

export function taskSummary(progress) {
  const summary=el('summary');
  summary.append(icon('discloseClosed'),icon('discloseOpen'),progress);
  return summary;
}

export function taskChecklist() {
  const root=el('details','task-row-steps'),list=el('div','task-step-list');
  const progress=el('span');
  progress.setAttribute('aria-live','polite');
  const summary=taskSummary(progress);
  root.append(summary,list);
  function count(steps) {
    const label=steps.length ? steps.filter(s=>s.done).length+' of '+steps.length+(steps.length===1?' step':' steps') : 'Add steps';
    if(progress.textContent!==label)progress.textContent=label;
  }
  return {root,summary,list,count};
}

export function taskStep(check,text,{handle,remove}={}) {
  const row=el(handle?'div':'label',handle?'task-step':'');
  if(handle)row.append(handle);
  const target=checkTarget(check,handle?'label':'span');
  row.append(target,text);
  if(remove)row.append(remove);
  return row;
}
