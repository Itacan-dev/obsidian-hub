import { el, button, icon, report } from '../ui/elements.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {addToCurrentPlan} from '../plan/plan-actions.js';
import { confirmAction } from '../ui/dialog.js';
import { onContext } from '../ui/menu.js';
import {taskCheck,taskChecklist,taskFace,taskStep} from './task-face.js';
import {chooseTaskLocation,taskEditor} from './task-editor.js';
import {panelTaskGroups,taskPriorities} from './task-presentation.js';
export {taskEditor};

export function taskRow(ctx,task,afterChange = () => {}, {owner,priorities=taskPriorities(ctx),now=new Date(),group,compactPlan=false}={}) {
  const check=taskCheck((task.done?'Reopen ':'Complete ')+task.title,task.done);
  let toggling = false;
  check.onclick = event => { if (toggling) event.preventDefault(); };
  check.onchange = async () => {
    toggling = true;
    try { await ctx.tasks.setCompleted({id:task.id,done:check.checked}); afterChange(); }
    catch (e) { check.checked = task.done; report(e); } finally { toggling = false; }
  };
  const title=button(task.title,edit,{appearance:'quiet',variant:'type-body'});
  const {row,meta:metadata}=taskFace(task,{title,check,owner,now,compactPlan,openLocation});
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
  const showPlan=inPlan && !compactPlan && group!=='In Plan';
  if(bound || showPlan){
    const label=[bound?'Oath':'',showPlan?'In Plan':''].filter(Boolean).join(' · ');
    const mark=el('small','task-relevance',label);
    mark.title=[bound?'Selected for this Oath':'',inPlan && !compactPlan?'Included in the active Plan':''].filter(Boolean).join(' · ');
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
      const box=taskCheck(step.text,step.done);
      box.onchange=async()=>{
        try { await ctx.tasks.setStepCompleted({id:task.id,index,stepId:step.id,done:box.checked}); afterChange(); }
        catch(error){ box.checked=step.done; report(error); }
      };
      list.append(taskStep(box,el('span','task-step-text',step.text)));
    });
    row.append(root);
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
