import {offerAfterFinish} from '../progress/report.js';
import { el,button,report } from '../ui/elements.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import { showDialog, confirmAction } from '../ui/dialog.js';
import { taskRow,taskEditor,replaceTaskRow } from '../tasks/tasks.js';
import { reorderRows,reorderHandle } from '../ui/reorder.js';
import { planPicker } from './picker.js';
import {openPlanner} from './planner.js';
import {confirmPlanDeletion,planTarget} from './plan-actions.js';
import {planCard,planInterval,planItem,planKey,planTime,taskStatus} from './plan-card.js';
import {planBrowser,planSummary} from './plan-browser.js';
export {addToCurrentPlan} from './plan-actions.js';
export {openPlanner} from './planner.js';

async function openEntry(ctx,entry){
  if(entry.kind==='task'){
    const task=ctx.tasks.find(entry.ref);
    if(!task) throw Error('Task unavailable.');
    await taskEditor(ctx,task); return false;
  }
  if(entry.kind==='note') return ctx.openNote(entry.ref);
  if(entry.kind==='workspace') return ctx.openFolder(entry.ref);
  return ctx.openNote(entry.ref);
}

function entryList(ctx,plan,{edit=false,historical=false,card=false,compactPlan=false,execute=!historical,refresh=()=>{},before=async()=>{},leave=()=>{}}={}) {
  const list=el('ol',card?'plan-card-items plan-execution-items':'plan-list');

  const contents = new Map();
  const change=async(operation,data)=>{await before();await operation({planId:plan.id,...data});refresh();};
  if(edit) reorderRows(list,'.plan-entry',(row,to)=>change(ctx.plans.move,{id:row.dataset.entry,to}));
  for(const entry of plan.entries){
    const row=el('li','plan-entry');
    row.dataset.entry = entry.id;
    const task=entry.kind==='task' && ctx.tasks.find(entry.ref);
    const permitted=task ? ctx.allowsTask?.(task)!==false : ctx.allowsPath?.(entry.ref)!==false;
    if(task && execute && permitted && !entry.missing) row.append(taskRow(ctx,task,refresh,{
      planView:card?(compactPlan?'compact':'expanded'):undefined
    }));
    else {
      const open=button(card?'':entry.label,async()=>{
        await before();
        if(await openEntry(ctx,entry)) leave();
      },{appearance:'quiet', variant:'type-body'});
      open.disabled=!permitted || !!entry.missing || entry.kind==='task' && !task;
      if(card) {
        open.setAttribute('aria-label',entry.label);
        open.append(planItem(ctx,entry,{historical,control:open}));row.append(open);
      }else {
        const status=entry.kind==='task'?taskStatus(entry,task,historical):'';
        const route=entry.kind==='workspace'?entry.ref.startsWith('Projects/')?'Project':'Resource':entry.ref.split('/').slice(0,-1).join(' / ');
        const detail=entry.missing?status || 'Source unavailable':[status,historical && entry.route || route].filter(Boolean).join(' · ');
        if(status)open.setAttribute('aria-description',status);
        row.append(open,el('small','muted',detail));
      }
    }
    if(edit){
      if(['note','file'].includes(entry.kind)){
        const relink=button('Relink',async()=>{await before();await planPicker(ctx,plan,entry);refresh();});
        row.append(relink); relink.hidden=!entry.missing;
        if (!entry.missing) {
          const parent=entry.ref.split('/').slice(0,-1).join('/');
          if (!contents.has(parent)) contents.set(parent,window.itacan.entries(ctx.library.session,parent).catch(()=>[]));
          contents.get(parent).then(items=>{
            const available=items.some(item=>item.path===entry.ref);
            relink.hidden=available;
            row.querySelector('button').disabled=!available;
          });
        }
      }
      const controls=el('div','actions entry-controls');
      const grip=reorderHandle('Reorder '+entry.label,'');
      controls.append(grip,button('Remove',()=>change(ctx.plans.remove,{id:entry.id})));row.append(controls);
    }
    list.append(row);
  }
  return list;
}
async function editor(ctx) {
  const body=el('div','daily-plan');
  const {id,day,endsAt}=ctx.plans.current();
  const end=new Date(endsAt || day+'T00:00:00');
  if (!endsAt) end.setDate(end.getDate()+1);
  let pending;
  const current=()=>ctx.plans.current()?.id===id;
  const notes=el('textarea','text-input'); notes.setAttribute('aria-label','Plan notes');
  notes.rows=2; notes.value=ctx.plans.current().note; body.append(notes);
  notes.placeholder='Add a note for today…';
  const collection=el('div','plan-collection');
  async function flush(){if(current() && notes.value!==ctx.plans.current().note)await ctx.plans.saveNote({planId:id,note:notes.value});}
  notes.oninput=()=>{clearTimeout(pending);pending=setTimeout(()=>flush().catch(report),350);};
  function refresh(){
    if (!current()) return;
    const focused = document.activeElement.closest('[data-entry]')?.dataset.entry;
    const label = document.activeElement.getAttribute('aria-label');
    collection.replaceChildren(entryList(ctx,ctx.plans.current(),{edit:true,before:flush,refresh,leave:()=>body.closest('dialog')?.close()}));
    if (!ctx.plans.current().entries.length) collection.append(el('p','empty','No planned items.'));
    if (focused && label) [...collection.querySelectorAll('[aria-label]')].find(b=>b.closest('[data-entry]')?.dataset.entry===focused && b.getAttribute('aria-label')===label)?.focus({preventScroll:true});
  }
  body.append(collection,button('Add to plan',async()=>{await flush();await planPicker(ctx,ctx.plans.current());refresh();}));
  refresh();
  const answer=showDialog({title:'Plan',description:'Choose work to include in your plan.',wide:true,content:body,beforeClose:async()=>{
    clearTimeout(pending); await flush();
    if (current() && !ctx.plans.current().entries.length) await ctx.plans.discardEmpty({planId:id});
  },actions:[{label:'Done',value:true}]});
  const dialog=body.closest('dialog');
  // Let a nested task form or picker finish before turning this editor into history.
  async function checkDay(){
    if (Date.now()<end || !dialog.open || dialog!==[...document.querySelectorAll('dialog[open]')].at(-1)) return;
    clearTimeout(pending);
    await flush(); await ctx.reloadWork();
    const history=ctx.plans.history().find(p=>p.id===id);
    if (!dialog.open) return;
    if (!history) { dialog.close(); return; }
    dialog.querySelector('.dialog-description').textContent='Historical plan · '+history.day;
    body.classList.add('historical-plan');
    body.replaceChildren(el('p','multiline',history.note || 'No note'),entryList(ctx,history,{historical:true,leave:()=>dialog.close()}));
    stop();
  }
  const check=()=>checkDay().catch(report);
  const timer=setTimeout(check,end-Date.now()+100);
  function stop(){
    clearTimeout(timer);clearTimeout(pending);
    window.removeEventListener('focus',check);document.removeEventListener('close',check,true);
  }
  window.addEventListener('focus',check);document.addEventListener('close',check,true);
  try { return await answer; } finally { stop(); }
}
export async function openPlan(ctx,plan) {
  if(ctx.plans.dated())return openPlanner(ctx,{selected:plan});
  if (ctx.plans.current()?.id === plan.id) return editor(ctx);
  const body=el('div','daily-plan historical-plan');
  body.append(el('p','multiline',plan.note || 'No note'),entryList(ctx,plan,{historical:true,leave:()=>body.closest('dialog')?.close()}));
  return showDialog({title:'Plan',description:'Historical plan · '+plan.day,wide:true,content:body,actions:[{label:'Done',value:true}]});
}

export function planPanel(ctx) {
  const root=el('section','panel work-panel bounded-panel plan-panel');
  const body=el('div','plan-panel-body'),compact=el('div','plan-compact');
  const compactList=el('div','plan-compact-list scroll-body'),footer=el('footer','plan-footer');
  compact.append(compactList,footer);body.append(compact);
  let expanded=false,historyOpen=false,initialKey,compactScroll=0,expandedScroll;
  const compactRecord=()=>ctx.plans.current() || ctx.plans.history().find(p=>p.id===ctx.plans.finishedPreviewId());
  const browser=planBrowser(ctx,dashboardCard,refresh);
  const planner=button('Planner',()=>openPlanner(ctx,expanded?browser.selection():{}));
  const create=panelCreate('New plan',async()=>{
    await ctx.reloadWork();
    if(ctx.plans.dated())return openPlanner(ctx,{create:true});
    if(!ctx.plans.current()){
      await ctx.plans.start({expectEmpty:true});
      await editor(ctx);
    }
  });
  const header=panelHeader('Plan',{center:planner,create});
  root.append(header.root,body);
  const taskDisclosures=new Map();
  function rememberTasks(){
    if(!expanded)return;
    for(const row of body.querySelectorAll('.task-row')){
      taskDisclosures.set(row.dataset.id,{steps:!!row.querySelector('.task-row-steps[open]'),
        description:!!row.querySelector('.task-description-toggle[aria-expanded=true]')});
    }
  }
  function restoreTasks(){
    for(const row of body.querySelectorAll('.task-row')){
      const saved=taskDisclosures.get(row.dataset.id);
      if(saved?.steps && row.querySelector('.task-row-steps'))row.querySelector('.task-row-steps').open=true;
      if(saved?.description)row.querySelector('.task-description-toggle[aria-expanded=false]')?.click();
    }
  }

  function dashboardCard(plan,{onBrowse,date,compactView=false}={}) {
    const active=!plan.finished && ctx.plans.current()?.id===plan.id;
    if(!active && ctx.plans.access(plan)==='timing'){
      if(onBrowse)return planSummary({...plan,note:'Scheduled Plan'},{onBrowse,date,active});
      return planCard(plan,{title:'Scheduled Plan'});
    }
    const dated=ctx.plans.dated(),bound=active && !!ctx.oaths.current();
    const editable=dated && !plan.finished && !bound;
    const deletion=active?'Delete Plan':'Cancel scheduled Plan';
    const deletionTarget=editable && planTarget(plan);
    const openEditor=async(editTime=false)=>{
      await ctx.reloadWork();
      const live=[ctx.plans.current(),...ctx.plans.scheduled()].find(p=>p?.id===plan.id);
      if(!live)throw Error('This Plan has ended. Open its historical interval in Planner.');
      if(dated)await openPlanner(ctx,{selected:live,editTime});
      else await editor(ctx);
      // Saving while Planner is open can replace the original native focus target.
      if(root.isConnected && document.activeElement===document.body && !document.querySelector('dialog[open]')){
        const owner=body.querySelector('[data-plan-key="'+CSS.escape(planKey(plan))+'"]');
        const command=owner?.querySelector(editTime?'[data-control=time]':'[aria-label="Edit plan"]');
        (command || planner).focus({preventScroll:true});
      }
    };
    const actions={onTime:editable?()=>openEditor(true):undefined,
      deleteLabel:deletion,onDelete:editable?async()=>{
        if(await confirmPlanDeletion(plan,!active))await ctx.plans.delete(deletionTarget);
      }:undefined};
    if(onBrowse)return planSummary(plan,{...actions,onBrowse,date,active});
    const card=planCard(plan,{...actions,onEdit:!plan.finished?()=>openEditor():undefined});
    if(compactView)card.root.classList.add('plan-compact-card');
    if(plan.finished)card.body.append(el('small','muted',planInterval(plan)));
    if(plan.note)card.body.append(el('p','plan-card-note multiline',plan.note));
    card.body.append(entryList(ctx,plan,{card:true,compactPlan:compactView,historical:!!plan.finished,execute:active}));
    if(active) {
      const target=planTarget(plan);
      const finish=button('Finish plan',async()=>{
        if(await confirmAction('Finish this plan?','Unfinished tasks will stay open.','Finish plan')) {
          await ctx.plans.finish(target);
          if (root.isConnected && document.activeElement===document.body) planner.focus({preventScroll:true});
          await offerAfterFinish(ctx);
        }
      },{appearance:'quiet',variant:'plan-finish'});
      finish.disabled=dated && bound;
      (compactView?footer:card.body).append(finish);
    }
    return card;
  }
  function drawCompact(){
    const plan=compactRecord(),past=ctx.plans.history();
    footer.replaceChildren();
    if(plan) {
      historyOpen=false;
      compactList.replaceChildren(dashboardCard(plan,{compactView:true}).root);
      if(plan.finished)footer.append(button('Hide',()=>ctx.plans.hidePreview({planId:plan.id}),{appearance:'quiet'}));
    }else{
      const open=new Set([...compactList.querySelectorAll('.plan-history[open]')].map(node=>node.dataset.key));
      compactList.replaceChildren();
      if(!historyOpen || !past.length)compactList.append(el('p','empty','No active plan for today.'));
      if(past.length)footer.append(button(historyOpen?'Hide earlier plans':'Show earlier plans',()=>{
        historyOpen=!historyOpen;refresh();
      },{appearance:'quiet'}));
      if(historyOpen)for(const p of past){
        const details=el('details','plan-history'),list=el('div');
        details.dataset.key=planKey(p);details.open=open.has(details.dataset.key);
        const summary=el('summary','',[p.day,planTime(p),p.reason].filter(Boolean).join(' · '));
        summary.title=[p.reason,p.timeZone].filter(Boolean).join(' · ');
        summary.append(el('span','plan-history-note',p.note || 'No note'),
          el('small','muted',p.entries.length+(p.entries.length===1?' planned item':' planned items')));
        details.append(summary,list);
        const items=()=>list.replaceChildren(...(details.open?[el('small','muted',planInterval(p)),entryList(ctx,p,{card:true,historical:true})]:[]));
        details.ontoggle=items;items();compactList.append(details);
      }
    }
    footer.hidden=!footer.childElementCount;
  }
  function refresh(changedTask) {
    planner.hidden=!ctx.plans.dated();
    create.hidden=!ctx.plans.dated() && !!ctx.plans.current();
    // Row replacement retains open steps and the actual keyboard target of a live task.
    if(changedTask && !expanded){
      const previous=[...compactList.querySelectorAll('.task-row')].find(row=>row.dataset.id===changedTask);
      const task=ctx.tasks.find(changedTask);
      if(previous && task){replaceTaskRow(ctx,task,previous,document.activeElement,{planView:'compact'}).focus?.focus({preventScroll:true});return;}
    }
    const focus=document.activeElement,within=body.contains(focus);
    const focusedKey=focus?.closest('[data-plan-key]')?.dataset.planKey;
    // Parent labels change on completion and two steps can have the same text.
    const focusedTask=within && focus.closest('.task-row[data-id]');
    const checkIndex=focusedTask?[...focusedTask.querySelectorAll('input')].indexOf(focus):-1;
    const label=focus?.getAttribute('aria-label') || focus?.textContent;
    const positions=[...body.querySelectorAll('.scroll-body,[data-panel-scroll]')].map(n=>n.scrollTop);
    rememberTasks();
    if(expanded)browser.refresh(compactRecord());else drawCompact();
    restoreTasks();
    body.querySelectorAll('.scroll-body,[data-panel-scroll]').forEach((n,i)=>{n.scrollTop=positions[i] || 0;});
    if(within && !focus.isConnected && !document.querySelector('dialog[open]')){
      const card=focusedKey && body.querySelector('[data-plan-key="'+CSS.escape(focusedKey)+'"]');
      const check=checkIndex>=0 && (card || body).querySelector('.task-row[data-id="'+CSS.escape(focusedTask.dataset.id)+'"]')?.querySelectorAll('input')[checkIndex];
      const control=check || [...(card || body).querySelectorAll('button,input,summary')].find(n=>(n.getAttribute('aria-label') || n.textContent)===label);
      (control || header.root.querySelector('.panel-actions button:not([hidden])'))?.focus({preventScroll:true});
    }
  }
  function setExpanded(value,{fromCompact=false}={}){
    rememberTasks();
    const scrollers=()=>[...browser.root.querySelectorAll('[data-panel-scroll]')];
    const record=compactRecord(),key=record && planKey(record);
    if(value){
      compactScroll=compactList.scrollTop;
      const browsed=browser.selection().selected;
      if(!expandedScroll || key!==initialKey || fromCompact && key && (!browsed || planKey(browsed)!==key)){
        browser.reset(record);expandedScroll=null;
      }
      initialKey=key;
      browser.refresh(record);body.replaceChildren(browser.root);
    }else{
      expandedScroll=scrollers().map(n=>n.scrollTop);
      drawCompact();body.replaceChildren(compact);
    }
    expanded=value;
    restoreTasks();
    return ()=>{
      if(!value){compactList.scrollTop=compactScroll;return;}
      if(expandedScroll)scrollers().forEach((n,i)=>{n.scrollTop=expandedScroll[i];});
      else if(key){
        const target=browser.center.querySelector('[data-plan-key="'+CSS.escape(key)+'"]');
        if(target)browser.center.scrollTop+=target.getBoundingClientRect().top-browser.center.getBoundingClientRect().top;
      }
    };
  }
  refresh();return {root,header,replacement:body,setExpanded,refresh,dispose:header.dispose};
}
