import { el, button, icon, report } from '../ui/elements.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {addToCurrentPlan} from '../plan/plan-actions.js';
import { confirmAction } from '../ui/dialog.js';
import { onContext } from '../ui/menu.js';
import {taskCheck,taskChecklist,taskFace,taskStep,taskSummary} from './task-face.js';
import {chooseTaskLocation,taskEditor} from './task-editor.js';
import {panelTaskGroups,taskPriorities} from './task-presentation.js';
export {taskEditor};

// Tasks and the executing Plan can mount the same task and replace its controls
// while a write is pending. Keep the guard only for the lifetime of that write.
const completing=new Map();
function showCompletion(row,task,request){
  if(request)row.setAttribute('aria-busy','true');
  else row.removeAttribute('aria-busy');
  row.querySelectorAll('input[type=checkbox]').forEach((box,i)=>{
    if(request)box.setAttribute('aria-disabled','true');
    else box.removeAttribute('aria-disabled');
    const item=i===0?task:task.steps[i-1];
    const target=request && (i===0 ? request.index===undefined :
      request.stepId ? item?.id===request.stepId : request.index===i-1);
    box.checked=target?request.done:!!item?.done;
  });
}

export function taskRow(ctx,task,afterChange = () => {}, {owner,priorities=taskPriorities(ctx),now=new Date(),group,planView}={}) {
  const session=ctx.library.session,key=session+':'+task.id;
  function syncCompletion(){
    if(ctx.library?.session!==session)return;
    const current=ctx.tasks.find(task.id) || task;
    for(const copy of document.querySelectorAll('.task-row[data-id="'+CSS.escape(task.id)+'"]'))
      showCompletion(copy,current,completing.get(key));
  }
  function liveCheck(label,item,index){
    const box=taskCheck(label,item.done);
    // Keep focus on the native control, including activation through its label.
    box.onclick=event=>{if(completing.has(key))event.preventDefault();};
    box.onchange=async()=>{
      if(completing.has(key))return;
      const request={id:task.id,done:box.checked,expected:task};
      if(index!==undefined)Object.assign(request,{index,stepId:item.id});
      completing.set(key,request);
      try{
        syncCompletion();
        if(index===undefined)await ctx.tasks.setCompleted(request);
        else await ctx.tasks.setStepCompleted(request);
        if(ctx.library?.session===session)afterChange();
      }catch(error){report(error);}
      finally{completing.delete(key);syncCompletion();}
    };
    return box;
  }
  const check=liveCheck((task.done?'Reopen ':'Complete ')+task.title,task);
  const title=button(task.title,edit,{appearance:'quiet',variant:'type-body'});
  const compactPlan=planView==='compact',planCollection=!!planView || group==='In Plan';
  const {row,meta:metadata}=taskFace(task,{title,check,now,compactPlan,openLocation,
    showImportance:!planCollection,groupedDue:group?.startsWith('Due date/'),
    owner:group?.startsWith('Workspace/')?task.owner:owner});
  row.dataset.id=task.id;
  async function edit() {
    const host=row.closest('.panel,dialog');
    await taskEditor(ctx,task,undefined,owner);
    afterChange();
    if(!host?.isConnected || document.activeElement!==document.body && document.activeElement!==host.closest('dialog'))return;
    const replacement=host.querySelector('.task-row[data-id="'+CSS.escape(task.id)+'"]');
    const closed=replacement?.closest('details:not([open])');
    const target=closed?.querySelector(':scope > summary') || replacement?.querySelector('.task-row-title .button.type-body') ||
      host.querySelector('header button:enabled,footer button:enabled');
    target?.focus({preventScroll:true});
  }
  async function relink() {
    await chooseTaskLocation(ctx,task,'Relink task source',async source=>{
      await ctx.tasks.attach({id:task.id,...source,expected:task});
      afterChange();
    });
  }
  async function openLocation() {
    const path=task.location;
    let workspace=ctx.workspaces.contextFor(path,task.owner?.startsWith('Projects/') ? task.owner : owner || task.owner);
    if(!ctx.allowsPath(workspace)) workspace=ctx.oathOwners().find(w=>ctx.workspaces.contextFor(path,w)===w) || workspace;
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
  if (task.missingLocation || task.missingOwner) metadata.append(button('Relink',relink,{appearance:'quiet',variant:'type-meta'}));
  const inPlan=!task.done && priorities.plan.has(task.id),bound=!task.done && priorities.selected.has(task.id);
  const showPlan=inPlan && !planCollection;
  if(bound || showPlan){
    const label=[bound?'Oath':'',showPlan?'In Plan':''].filter(Boolean).join(' · ');
    const mark=el('small','task-relevance',label);
    mark.title=[bound?'Selected for this Oath':'',showPlan?'Included in the active Plan':''].filter(Boolean).join(' · ');
    metadata.append(mark);
  }
  onContext(row,()=>{
    const active=ctx.plans.current();
    const member=active?.entries.some(entry=>entry.kind==='task' && entry.ref===task.id && !entry.missing);
    const permitted=ctx.allowsTask(task);
    return [
    {label:member?'Already in Plan':'Add to plan',disabled:member || task.done || !task.owner || task.missingOwner || !permitted,
      run:()=>addToCurrentPlan(ctx,{kind:'task',ref:task.id},active)},
    {label:'Relink source',disabled:!permitted,run:relink},
    {label:'Edit',disabled:!permitted,run:edit},
    {label:'Delete',disabled:!permitted || ctx.oaths.current()?.taskIds?.includes(task.id),
      run:async()=>{if(await confirmAction('Delete task?',task.title,'Delete',{destructive:true})) {await ctx.tasks.remove({id:task.id});afterChange();}}}
    ];
  },{name:task.title+' actions',resolveFocus:()=>document.querySelector('.task-row[data-id="'+CSS.escape(task.id)+'"] .task-row-title button'),fallback:()=>document.querySelector('.task-row-title button')});
  if (!compactPlan && task.steps?.length) {
    const {root,list,count}=taskChecklist();
    count(task.steps);
    task.steps.forEach((step,index) => {
      const box=liveCheck(step.text,step,index);
      list.append(taskStep(box,el('span','task-step-text multiline',step.text)));
    });
    row.append(root);
  }
  if(completing.has(key))showCompletion(row,task,completing.get(key));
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
  // Regrouping can add or remove a route before the checklist.
  let focus;
  if(previous.contains(active)){
    const controls=active.matches('.task-row-location')?'.task-row-location':active.localName;
    const index=[...previous.querySelectorAll(controls)].indexOf(active);
    focus=row.querySelectorAll(controls)[index] || row.querySelector('.task-row-title .button.type-body');
  }
  previous.replaceWith(row);
  return {row,focus};
}
export function taskPanel(ctx,owner,source,projectOrder) {
  const root = el('section','panel work-panel bounded-panel');
  function addTask(){
    const path=typeof source==='function' ? source() : source;
    return taskEditor(ctx,path ? {owner:ctx.workspaces.contextFor(path,owner),location:path} : {owner},undefined,owner);
  }
  const create=panelCreate('Add task',addTask);
  const header=source ? null : panelHeader('Tasks',{create});
  const heading=header?.root || el('header','rail-task-heading');
  if(source) {
    const title=el('h2','type-panel');
    title.append(icon('panelTasks'),document.createTextNode('Tasks'));
    heading.append(title,create);
  }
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
          section.append(taskSummary(el('span')));
          section.open=disclosures.get(key) || false;
        }else if(key!=='Open') section.append(el('h3','type-section',label));
        section.append(el('div','task-group-rows'));
      }
      if(section!==collection.children[i]) collection.insertBefore(section,collection.children[i] || empty);
      sections.delete(key);
      if (key==='Oath') section.firstElementChild.textContent=priorities.oath?.condition==='tasks'?'Required for this Oath':'Pinned for this Oath';
      const summary = section.querySelector(':scope > summary');
      if (summary) summary.lastElementChild.textContent = label+' ('+tasks.length+')';
      const rows=section.lastElementChild;
      for (const [index,task] of tasks.entries()) {
        const previous = existing.get(task.id);
        existing.delete(task.id);
        let row = previous;
        // A mode change replaces the list presentation, preserving live row controls and disclosures.
        if (row?.closest('[data-task-group]')?.dataset.taskGroup!==key ||
            prior===collection && (!changedId || changedId === task.id)) {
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
