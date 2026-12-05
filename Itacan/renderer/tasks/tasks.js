import { el, button, icon, report } from '../ui/elements.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {addToCurrentPlan} from '../plan/plan-actions.js';
import { showDialog, confirmAction } from '../ui/dialog.js';
import { reorderRows,reorderHandle } from '../ui/reorder.js';
import { onContext } from '../ui/menu.js';
import { checkTarget, field } from '../ui/field.js';
import { pickPath } from '../ui/forms.js';
import {panelTaskGroups,taskDates,taskPriorities,taskRoute} from './task-presentation.js';

function propertyControl(parent, label, symbol, render, display) {
  const group = el('div','task-property');
  const section = el('div','task-property-fields');
  section.id = 'property-' + crypto.randomUUID();
  section.hidden = true;
  const caption = el('span','',display() || label);
  const trigger = button('', () => {
    const open = section.hidden;
    if (!open) return close();
    parent.querySelector('button[aria-expanded=true]')?.click();
    setExpanded(true);
    render(section, close);
    section.querySelector('input,textarea,select')?.focus();
  }, {appearance:'quiet'});
  function close() {
    setExpanded(false);
    section.replaceChildren();
    caption.textContent = display() || label;
    trigger.focus({preventScroll:true});
  }
  section.onkeydown = event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
  };
  function setExpanded(expanded) {
    section.hidden = !expanded;
    trigger.setAttribute('aria-expanded', String(expanded));
    trigger.lastElementChild.replaceWith(icon(expanded ? 'discloseOpen' : 'discloseClosed'));
  }
  trigger.append(icon(symbol),caption,icon('discloseClosed'));
  trigger.setAttribute('aria-label',label);
  trigger.setAttribute('aria-controls',section.id);
  trigger.setAttribute('aria-expanded','false');
  group.append(trigger,section);
  parent.append(group);
  return group;
}

async function chooseSource(ctx,task,title) {
  const currentOwner=[...ctx.library.projects,...ctx.library.resources,...(ctx.library.extraResources || [])].some(w=>w.path===task.owner)?task.owner:'';
  let source;
  const path=await pickPath(ctx,title,'location',currentOwner,{commit(path,workspace) {
    const candidate=workspace?.startsWith('Projects/') ? workspace : currentOwner;
    const owner=ctx.workspaces.contextFor(path,candidate);
    source={owner,location:path===owner?'':path};
  }});
  return path && source;
}

export async function taskEditor(ctx, original = {}, captureId) {
  const body = el('div','task-form');
  const task = structuredClone(original);
  if(!task.id) task.owner ||= ctx.oaths.current()?.owner || ctx.workspaces.lastWorkspace() || ctx.workspaces.lastFolder()?.split('/').slice(0,2).join('/') || [...ctx.library.projects,...ctx.library.resources][0]?.path;
  const card = el('section','task-preview panel content-card');
  const title = el('input','text-input'); title.setAttribute('aria-label','Title'); title.value = task.title || '';
  const done = el('input'); done.type='checkbox'; done.checked=!!task.done;
  done.setAttribute('aria-label','Task complete');
  const titleRow = el('div','task-title'); card.prepend(titleRow); titleRow.append(checkTarget(done),title);
  title.autofocus = true;
  title.required = true; title.placeholder = 'What needs doing?';
  const locationLabel = el('span','',task.location || task.owner || 'Choose workspace');
  const location = button('',async () => {
    const source=await chooseSource(ctx,task,'Task location');
    if (!source) return;
    Object.assign(task,source);
    locationLabel.textContent = task.location || task.owner;
  },{appearance:'quiet', variant:'type-meta',symbol:'folder'});
  location.append(locationLabel);
  card.append(location);
  const checklist = el('details','task-checklist'); checklist.open = !!task.steps?.length;
  const summary = el('summary','label-nowrap','Steps');
  const steps = el('div','task-steps');
  reorderRows(steps,'.task-step',(row,index,items)=>{
    if(index>items.indexOf(row))items[index].after(row);else items[index].before(row);
    row.querySelector('[draggable]').focus({preventScroll:true});
  });
  function updateCount() {
    const boxes = [...steps.querySelectorAll('input[type=checkbox]')];
    summary.textContent = boxes.length ? 'Steps · '+boxes.filter(b => b.checked).length+'/'+boxes.length : 'Add steps';
  }
  function addStep(step = {}) {
    const row = el('div','actions task-step');
    const grip=reorderHandle('Reorder step');
    if (step.id) row.dataset.step=step.id;
    const check = el('input'); check.type = 'checkbox'; check.checked = !!step.done; check.setAttribute('aria-label','Step complete');
    const input = el('input','text-input'); input.value = step.text || ''; input.setAttribute('aria-label','Step text');
    row.append(grip,checkTarget(check),input,button('Remove',() => { row.remove(); updateCount(); }));
    check.onchange = updateCount; steps.append(row); updateCount(); return input;
  }
  (task.steps || []).forEach(addStep); updateCount();
  checklist.append(summary,steps,button('Add step',() => addStep().focus())); card.append(checklist);
  const props = el('div','task-properties');
  for (const [key,label] of [['start','Start date'],['due','Due date'],['until','Until date'],['planned','Planned date']]) {
    propertyControl(props,label,'setDate',(pop,close) => {
      const fields=el('div','task-dates'); pop.append(fields);
      const date = field(fields,label,'date',task[key]);
      const time = field(fields,label.replace('date','time'),'time',task[key+'Time']);
      time.disabled = !date.value;
      date.onchange = () => { time.disabled = !date.value; if (!date.value) time.value = ''; };
      pop.append(button('Cancel',close),button('Apply',() => { task[key] = date.value; task[key+'Time'] = time.value; syncRepeat(); close(); }));
    },() => task[key] && [task[key],task[key+'Time']].filter(Boolean).join(' '));
  }
  for (const [key,label] of [['importance','Set importance'],['description','Description']]) {
    propertyControl(props,label,key==='importance'?'importance':'description',(pop,close) => {
      const input = field(pop,label,key === 'importance' ? 'select' : 'textarea',task[key] || '',
        key === 'importance' ? ['','Should do','Must do'] : undefined);
      pop.append(button('Cancel',close),button('Apply',() => { task[key] = input.value; close(); }));
    },() => task[key]);
  }
  const repeatGroup = propertyControl(props,'Repeat task','recurrence',(pop,close) => {
    const repeat = field(pop,'Repeat frequency','select',task.repeat || '',['','daily','weekly']);
    const interval = field(pop,'Repeat interval','number',task.interval || 1);
    interval.min = 1; interval.max = 366; interval.step = 1;
    pop.append(button('Cancel',close),button('Apply',() => {
      if (repeat.value && (!interval.reportValidity() || !interval.value)) return;
      if (repeat.value && (!(task.start || task.due) || task.startTime || task.dueTime)) throw Error('Repeating tasks need a date without a time.');
      task.repeat = repeat.value; task.interval = Number(interval.value) || 1; close();
    }));
  },() => task.repeat && 'Repeats '+task.repeat);
  function syncRepeat() { repeatGroup.hidden = !(task.start || task.due || task.repeat); }
  syncRepeat();
  body.append(card,props);
  const actions = [{label:'Cancel',value:false}];
  if (task.id && !ctx.oaths.current()?.taskIds?.includes(task.id)) actions.unshift({label:'Delete task',value:true,appearance:'destructive-entry',run:async () => {
    if (!await confirmAction('Delete task?',task.title,'Delete',{destructive:true})) return false;
    await ctx.tasks.remove({id:task.id});
  }});
  actions.push({label:task.id ? 'Save' : 'Add task',primary:true,value:true,run:() => ctx.tasks.save({
    ...task,captureId,done:done.checked,title:title.value,steps:[...steps.children].map(row => {
      const [check,input] = row.querySelectorAll('input'); return {id:row.dataset.step,text:input.value,done:check.checked};
    })
  })});
  return showDialog({title:task.id ? 'Edit task' : 'Add task',wide:true,content:body,actions});
}

export function taskRow(ctx,task,afterChange = () => {}, {owner,priorities=taskPriorities(ctx),now=new Date(),group,compactPlan=false}={}) {
  const row = el('div','task-row');
  row.dataset.id = task.id;
  row.classList.toggle('is-completed',!!task.done);
  const check = el('input'); check.type = 'checkbox'; check.checked = task.done;
  check.setAttribute('aria-label',(task.done ? 'Reopen ' : 'Complete ')+task.title);
  let toggling = false;
  check.onclick = event => { if (toggling) event.preventDefault(); };
  check.onchange = async () => {
    toggling = true;
    try { await ctx.tasks.setCompleted({id:task.id,done:check.checked}); afterChange(); }
    catch (e) { check.checked = task.done; report(e); } finally { toggling = false; }
  };
  const entry=el('div','task-row-title'), titleGroup=el('div','task-heading-text');
  const title=button(task.title,async () => { await taskEditor(ctx,task); afterChange(); },{appearance:'quiet',variant:'type-body'});
  titleGroup.append(title);
  entry.append(checkTarget(check),titleGroup);
  row.append(entry);
  if (task.importance) {
    const importance=el('span','task-necessity');
    importance.dataset.importance = task.importance;
    importance.setAttribute('role','img');
    importance.setAttribute('aria-label',task.importance);
    importance.title=task.importance;
    row.prepend(importance);
  }
  const dates=compactPlan?null:taskDates(task,now);
  if(dates?.dateLines.length){
    const date=el('small','task-row-date muted');
    date.title=dates.full;
    for(const [index,line] of dates.dateLines.entries()){
      const value=el('span','',line);
      if(!index && dates.overdue) value.classList.add('is-overdue');
      date.append(value);
    }
    // Keep absolute dates available to a screen reader when the visible label is relative.
    date.setAttribute('role','note');date.setAttribute('aria-label',dates.full);
    entry.append(date);
  }
  async function relink() {
    const source=await chooseSource(ctx,task,'Relink task source');
    if(!source)return;
    await ctx.tasks.attach({id:task.id,...source});
    afterChange();
  }
  async function openLocation() {
    const path=task.location;
    const workspace=ctx.workspaces.contextFor(path,task.owner?.startsWith('Projects/') ? task.owner : ctx.workspaces.lastWorkspace());
    let source;
    try {
      if(ctx.workspaces.attachments(workspace).includes(path)) {
        await window.itacan.entries(ctx.library.session,path);
        source={kind:'folder'};
      } else {
        const parent=path.slice(0,path.lastIndexOf('/'));
        source=(await window.itacan.entries(ctx.library.session,parent)).find(item=>item.path===path);
      }
    } catch(error) {
      if(!/ENOENT|ENOTDIR/.test(error.message)) throw error;
    }
    if(!source)return relink();
    if(source.kind==='folder') return ctx.openFolder(path,{workspace});
    if(source.kind==='note' || source.openable) return ctx.openNote(path,undefined,'','replace',workspace);
    return relink();
  }
  const metadata=el('div','task-row-meta');
  const route=taskRoute(ctx.library,task,owner);
  if(route.segments.length){
    const source=task.location?button('',openLocation,{appearance:'quiet',variant:'type-meta'}):el('small','muted');
    for(const [index,name] of route.segments.entries()){
      if(index) source.append(icon('discloseClosed'));
      source.append(el('span','task-route-part',name));
    }
    if(task.location) source.setAttribute('aria-label','Location');
    else {source.setAttribute('role','note');source.setAttribute('aria-label',route.full);}
    source.setAttribute('aria-description',route.full);source.title=route.full;
    source.classList.add('task-row-location');metadata.append(source);
  }
  if (task.missingLocation || task.missingOwner) metadata.append(button('Relink',relink,{appearance:'quiet',variant:'type-meta'}));
  const inPlan=!task.done && priorities.plan.has(task.id),bound=!task.done && priorities.selected.has(task.id);
  const showPlan=inPlan && !compactPlan && group!=='In Plan';
  if(bound || showPlan){
    const label=[bound?'Oath':'',showPlan?'In Plan':''].filter(Boolean).join(' · ');
    const mark=el('small','task-relevance',label);
    mark.title=[bound?'Selected for this Oath':'',inPlan && !compactPlan?'Included in the active Plan':''].filter(Boolean).join(' · ');
    metadata.append(mark);
  }
  if(metadata.childElementCount) row.append(metadata);
  onContext(row,()=>{
    const active=ctx.plans.current();
    const member=active?.entries.some(entry=>entry.kind==='task' && entry.ref===task.id && !entry.missing);
    const permitted=ctx.allowsTask(task);
    return [
    {label:member?'Already in Plan':'Add to plan',disabled:member || task.done || !task.owner || task.missingOwner || !permitted,
      run:()=>addToCurrentPlan(ctx,{kind:'task',ref:task.id},active)},
    {label:'Relink source',disabled:!permitted,run:relink},
    {label:'Edit',disabled:!permitted,run:async()=>{await taskEditor(ctx,task);afterChange();}},
    {label:'Delete',disabled:!permitted || ctx.oaths.current()?.taskIds?.includes(task.id),
      run:async()=>{if(await confirmAction('Delete task?',task.title,'Delete',{destructive:true})) {await ctx.tasks.remove({id:task.id});afterChange();}}}
    ];
  },{name:task.title+' actions',resolveFocus:()=>document.querySelector('.task-row[data-id="'+CSS.escape(task.id)+'"] .task-row-title button'),fallback:()=>document.querySelector('.task-row-title button')});
  if (!compactPlan && task.description) {
    const description=el('p','task-description multiline',task.description);
    description.hidden=true;
    const toggle=button('',()=>{
      description.hidden=!description.hidden;
      toggle.setAttribute('aria-expanded',String(!description.hidden));
    },{appearance:'quiet',variant:'task-description-toggle',symbol:'taskDescription'});
    toggle.title='Read task description';toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-expanded','false');
    titleGroup.append(toggle);row.append(description);
  }
  if (!compactPlan && task.steps?.length) {
    const steps = el('details','task-row-steps');
    const count=task.steps.length;
    steps.append(el('summary','',task.steps.filter(s=>s.done).length+' of '+count+(count===1?' step':' steps')));
    const list=el('div','task-step-list');
    task.steps.forEach((step,index) => {
      const label = el('label');
      const box = el('input'); box.type='checkbox'; box.checked=step.done;
      box.onchange=async()=>{
        try { await ctx.tasks.setStepCompleted({id:task.id,index,stepId:step.id,done:box.checked}); afterChange(); }
        catch(error){ box.checked=step.done; report(error); }
      };
      label.append(checkTarget(box,'span'),el('span','task-step-text',step.text)); list.append(label);
    });
    steps.append(list);row.append(steps);
  }
  return row;
}
// Retain the open details and keyboard control when a task is edited in either panel.
export function replaceTaskRow(ctx,task,previous,active = document.activeElement,options) {
  const row = taskRow(ctx,task,undefined,options);
  if (!previous) return {row};
  for (const open of previous.querySelectorAll('details[open]')) {
    const matching = [...row.querySelectorAll('details')].find(d => d.className === open.className);
    if (matching) matching.open = true;
  }
  if(previous.querySelector('.task-description-toggle[aria-expanded=true]')) row.querySelector('.task-description-toggle')?.click();
  const controls = 'input, button, summary';
  const index = [...previous.querySelectorAll(controls)].indexOf(active);
  previous.replaceWith(row);
  return {row, focus:row.querySelectorAll(controls)[index]};
}
export function taskPanel(ctx,owner,source,projectOrder) {
  const root = el('section','panel work-panel bounded-panel');
  function addTask(){
    const path=typeof source==='function' ? source() : source;
    return taskEditor(ctx,path ? {owner:ctx.workspaces.contextFor(path,owner),location:path} : {owner});
  }
  // The desk rail is independent of the dashboard and retains its labeled action.
  const header=source ? null : panelHeader('Tasks',{create:panelCreate('Add task',addTask)});
  const heading=header?.root || el('header','section-heading');
  if(source) heading.append(el('h2','type-panel','Tasks'),button('Add task',addTask,{symbol:'add'}));
  const list = el('div','task-list scroll-body'); root.append(heading,list);
  const disclosures = new Map();
  const empty = el('p','empty','No tasks to do.');
  function mountCollection(presentation){
    const body=el('div','task-collection');
    body.dataset.presentation=presentation;
    body.append(empty);
    list.replaceChildren(body);
    return body;
  }
  let collection=mountCollection('compact'),timer;
  const scrollPositions=new Map();
  function setExpanded(expanded){
    const next=expanded?'expanded':'compact',previous=collection;
    if(previous.dataset.presentation===next) return;
    let anchor,offset;
    if(list.getClientRects().length){
      scrollPositions.set(previous.dataset.presentation,list.scrollTop);
      if(!scrollPositions.has(next) && list.scrollTop){
        const top=list.getBoundingClientRect().top;
        anchor=[...previous.querySelectorAll('.task-row')].find(row=>row.getBoundingClientRect().bottom>top);
        if(anchor) offset=anchor.getBoundingClientRect().top-top;
      }
    }
    for(const section of previous.querySelectorAll('details[data-task-group]')) disclosures.set(section.dataset.taskGroup,section.open);
    collection=mountCollection(next);
    refresh(undefined,previous);
    return ()=>{
      list.scrollTop=scrollPositions.get(next) ?? 0;
      if(anchor?.isConnected) list.scrollTop+=anchor.getBoundingClientRect().top-list.getBoundingClientRect().top-offset;
    };
  }
  function refresh(changedId,prior=collection) {
    const now=new Date(),priorities=taskPriorities(ctx);
    const mode=!source && ctx.settings.taskGrouping(owner);
    const {groups,nextChange}=panelTaskGroups(ctx,owner,mode,projectOrder,now,priorities);
    clearTimeout(timer);
    timer=setTimeout(()=>{if(root.isConnected) refresh();},Math.max(1,nextChange-now));
    const existing = new Map([...prior.querySelectorAll('.task-row')].map(row => [row.dataset.id,row]));
    const sections=new Map([...collection.querySelectorAll(':scope > [data-task-group]')].map(n=>[n.dataset.taskGroup,n]));
    empty.hidden = !!groups.length;
    const active = document.activeElement;
    let nextFocus;
    for (const [i,{key,label,tasks,disclosure}] of groups.entries()) {
      let section=sections.get(key);
      if(!section){
        section=el(disclosure?'details':'section','task-partition');
        section.dataset.taskGroup=key;
        if(disclosure){
          section.append(el('summary'));
          section.open=disclosures.get(key) || false;
        }else if(label!=='Open') section.append(el('h3','type-section',label));
        section.append(el('div','task-group-rows'));
      }
      if(section!==collection.children[i]) collection.insertBefore(section,collection.children[i] || empty);
      sections.delete(key);
      if (key==='Oath') section.firstElementChild.textContent=priorities.oath?.condition==='tasks'?'Required for this Oath':'Pinned for this Oath';
      const summary = section.querySelector(':scope > summary');
      if (summary) summary.textContent = label+' ('+tasks.length+')';
      const rows=section.lastElementChild;
      for (const [index,task] of tasks.entries()) {
        const previous = existing.get(task.id);
        existing.delete(task.id);
        let row = previous;
        // A mode change replaces the list presentation, preserving live row controls and disclosures.
        if (!row || prior===collection && (!changedId || changedId === task.id)) {
          const replacement = replaceTaskRow(ctx,task,previous,active,{owner,priorities,now,group:key});
          row = replacement.row;
          if (replacement.focus) nextFocus = summary && !section.open ? summary : replacement.focus;
        }
        if (rows.children[index] !== row) rows.insertBefore(row,rows.children[index] || null);
      }
    }
    for (const row of existing.values()) row.remove();
    for(const [key,section] of sections){
      if(section.tagName==='DETAILS') disclosures.set(key,section.open);
      section.remove();
    }
    nextFocus?.focus({preventScroll:true});
  }
  refresh(); return {root,header,list,setExpanded,refresh,dispose:()=>clearTimeout(timer)};
}
