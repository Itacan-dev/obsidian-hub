import { el, button, report } from '../ui/elements.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {addToCurrentPlan} from '../plan/plan-actions.js';
import { confirmAction } from '../ui/dialog.js';
import { onContext } from '../ui/menu.js';
import {taskCheck,taskChecklist,taskFace,taskStep,taskSummary} from './task-face.js';
import {chooseTaskLocation,taskEditor} from './task-editor.js';
import {panelTaskGroups,taskPriorities,taskInstant} from './task-presentation.js';
import {associationKey,panelTaskRoutes} from './association.js';
import {panelLocations} from './location-detail.js';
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

export function taskRow(ctx,task,afterChange = () => {}, {owner,priorities=taskPriorities(ctx),now=new Date(),group,planView,panelItem}={}) {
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
  const {row,meta:metadata,location}=taskFace(task,{title,check,now,compactPlan,openLocation,panelRoute:panelItem?.route,
    showImportance:!planCollection,groupedDue:group?.startsWith('Due date/'),
    owner:group?.startsWith('Workspace/')?task.owner:owner});
  row.dataset.id=task.id;
  if(panelItem){
    Object.assign(panelItem,{row,location,title,association:associationKey(task)});
    panelItem.locations.touch(panelItem);
  }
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
  if (task.missingLocation || task.missingOwner) metadata.append(button('Relink',relink,{appearance:'quiet',variant:'type-meta task-relink'}));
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
    panelItem && {label:'Show full location',disabled:!permitted || !panelItem.route.full,
      run:()=>panelItem.locations.inspect(panelItem)},
    {label:'Relink source',disabled:!permitted,run:relink},
    {label:'Edit',disabled:!permitted,run:edit},
    {label:'Delete',disabled:!permitted || ctx.oaths.current()?.taskIds?.includes(task.id),
      run:async()=>{if(await confirmAction('Delete task?',task.title,'Delete',{destructive:true})) {await ctx.tasks.remove({id:task.id});afterChange();}}}
    ];
  },{name:task.title+' actions',resolveFocus:()=> (panelItem?.root || document).querySelector('.task-row[data-id="'+CSS.escape(task.id)+'"] .task-row-title button'),fallback:()=> (panelItem?.root || document).querySelector('.task-row-title button')});
  if (!compactPlan && task.steps?.length) {
    const {root,list,count}=taskChecklist();
    count(task.steps);
    task.steps.forEach((step,index) => {
      const box=liveCheck(step.text,step,index);
      if(panelItem && step.id)box.dataset.taskStep=step.id;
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
    const controls=active.dataset.taskStep?'[data-task-step="'+CSS.escape(active.dataset.taskStep)+'"]':
      ['.task-row-location','.task-inspect','.task-relink','.task-description-toggle'].find(s=>active.matches(s)) || active.localName;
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
  const header=panelHeader('Tasks',{create});
  const list = el('div','task-list scroll-body scrollport');
  list.classList.add(source?'scroll-measure':'scroll-edge');
  root.append(header.root,list);
  const disclosures = new Map();
  const dormant={segments:[],preview:[],full:''};
  let items=new Map(),groups=[],disposed=false;
  const locations=panelLocations(ctx,list,id=>items.get(id));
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
    locations.dismiss();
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
    refresh();
    return ()=>{
      list.scrollTop=scrollPositions.get(next) ?? 0;
      if(anchor?.isConnected) list.scrollTop+=anchor.getBoundingClientRect().top-list.getBoundingClientRect().top-offset;
    };
  }
  function rememberPosition(eligible){
    if(!list.scrollTop || !list.clientHeight)return;
    const top=list.getBoundingClientRect().top;
    for(const [id,{row}] of items){
      if(eligible && !eligible.has(id))continue;
      const box=row.getBoundingClientRect();
      if(box.height && box.bottom>top)return {id,offset:box.top-top};
    }
  }
  function restorePosition(anchor){
    const row=anchor && items.get(anchor.id)?.row;
    if(!row?.isConnected || !list.clientHeight)return;
    const box=row.getBoundingClientRect();
    if(box.height)list.scrollTop+=box.top-list.getBoundingClientRect().top-anchor.offset;
  }
  function updateLocation(item,route){
    const old=item.route;
    if(old===route)return;
    const same=(a,b)=>a.length===b.length && a.every((name,i)=>name===b[i]);
    if(old.full===route.full && same(old.segments,route.segments)){
      if(!same(old.preview,route.preview))item.route=route;
      return;
    }
    const focused=item.row.contains(document.activeElement) && document.activeElement.matches('.task-row-location');
    item.route=route;
    item.location(route);
    if(focused && !route.segments.length)item.title.focus({preventScroll:true});
  }
  function routes(){
    for(const section of collection.querySelectorAll(':scope > details[data-task-group]'))
      disclosures.set(section.dataset.taskGroup,section.open);
    return panelTaskRoutes(groups,owner,disclosures,ctx.allowsPath);
  }
  function toggle(event){
    const section=event.currentTarget;
    if(disposed || section.parentNode!==collection || section.open===disclosures.get(section.dataset.taskGroup))return;
    locations.dismiss();
    const labels=routes(),anchor=rememberPosition(labels);
    for(const [id,item] of items)updateLocation(item,labels.get(id) || dormant);
    restorePosition(anchor);
  }
  function refresh() {
    if(disposed)return;
    locations.dismiss();
    const now=new Date(),actualPriorities=taskPriorities(ctx);
    const priorities=owner
      ? actualPriorities
      : {...actualPriorities,plan:new Set()};
    const mode=!source && ctx.settings.taskGrouping(owner);
    const projection=panelTaskGroups(ctx,owner,mode,projectOrder,now,priorities);
    groups=projection.groups;
    clearTimeout(timer);
    timer=setTimeout(()=>{if(root.isConnected) refresh();},Math.max(1,projection.nextChange-now));
    const existing=items,labels=routes(),day=now.toDateString();
    const anchor=rememberPosition(labels);
    const active=document.activeElement;
    let nextFocus;
    // Remove departures before ordering the survivors. Otherwise deleting the
    // first row would move every following row (including a focused peer).
    const target=new Map();
    for(const {tasks,key} of groups)for(const task of tasks)target.set(task.id,key);
    for(const [id,item] of existing){
      if(item.group===target.get(id))continue;
      if(item.row.contains(active))nextFocus=target.has(id)?active:create;
      item.row.remove();
    }
    items=new Map();
    const sections=new Map([...collection.querySelectorAll(':scope > [data-task-group]')].map(n=>[n.dataset.taskGroup,n]));
    if(empty.hidden!==!!groups.length)empty.hidden=!!groups.length;
    for (const [i,{key,label,tasks,disclosure}] of groups.entries()) {
      let section=sections.get(key);
      if(!section){
        section=el(disclosure?'details':'section','task-partition');
        section.dataset.taskGroup=key;
        if(disclosure){
          section.append(taskSummary(el('span')));
          section.open=disclosures.get(key) || false;
          section.addEventListener('toggle',toggle);
        }else if(key!=='Open') section.append(el('h3','type-section',label));
        section.append(el('div','task-group-rows'));
      }
      if(section!==collection.children[i]) collection.insertBefore(section,collection.children[i] || empty);
      sections.delete(key);
      if (key==='Oath'){
        const heading=priorities.oath?.condition==='tasks'?'Required for this Oath':'Pinned for this Oath';
        if(section.firstElementChild.textContent!==heading)section.firstElementChild.textContent=heading;
      }
      const summary = section.querySelector(':scope > summary');
      const count=label+' ('+tasks.length+')';
      if(summary && summary.lastElementChild.textContent!==count)summary.lastElementChild.textContent=count;
      const rows=section.lastElementChild;
      for (const [index,task] of tasks.entries()) {
        const previous=existing.get(task.id),route=labels.get(task.id) || dormant;
        // IPC installs fresh objects, sometimes rewriting more than the initiating
        // ID. Keep controls only while their captured record and face inputs match.
        const signature=JSON.stringify([task,key==='In Plan',key.startsWith('Due date/'),priorities.selected.has(task.id),
          task.due && day,taskInstant(task.start,task.startTime)>now,taskInstant(task.due,task.dueTime,true)<now]);
        let item=previous;
        if(previous?.signature!==signature){
          item={signature,route,root,locations};
          const replacement=replaceTaskRow(ctx,task,previous?.row,active,{owner,priorities,now,group:key,panelItem:item});
          if (replacement.focus) nextFocus=replacement.focus;
        }else updateLocation(item,route);
        if(summary && !section.open && nextFocus && item.row.contains(nextFocus))nextFocus=summary;
        item.group=key;
        items.set(task.id,item);
        if(rows.children[index]!==item.row)rows.insertBefore(item.row,rows.children[index] || null);
      }
    }
    for(const [key,section] of sections){
      if(section.tagName==='DETAILS') disclosures.set(key,section.open);
      section.remove();
    }
    if(!nextFocus && active.isConnected && root.contains(active) && document.activeElement===document.body)nextFocus=active;
    restorePosition(anchor);
    nextFocus?.focus({preventScroll:true});
  }
  refresh(); return {root,header,list,setExpanded,refresh,dispose(){disposed=true;clearTimeout(timer);locations.dispose();items.clear();}};
}
