import {button,el,icon,quietIconCommand} from '../ui/elements.js';
import {choiceGroup} from '../ui/choice.js';
import {showDialog} from '../ui/dialog.js';
import {taskEditor} from '../tasks/task-editor.js';
import {taskStatus} from '../plan/plan-card.js';
import {createHeatmap} from '../progress/heatmap.js';
import {monthlySummary,projectReports} from '../progress/report-projection.js';
import {createProgressReport,dailyReport,progressEditor} from '../progress/report.js';
import {formatDate,formatDay,phaseStatus,previousDay,rangeText} from './dates.js';
import './history.css';

const pageSize=50;
const mounted=new WeakMap();
const types={task:'Completed task',step:'Completed step',plan:'Finished Plan',report:'Progress report'};
const symbols={task:'roadmapTask',step:'roadmapStep',plan:'roadmapPlan',report:'panelProgress'};
const monthTitle=new Intl.DateTimeFormat(undefined,{timeZone:'UTC',calendar:'gregory',month:'long',year:'numeric'});
const weekday=new Intl.DateTimeFormat(undefined,{timeZone:'UTC',calendar:'gregory',weekday:'long'});
const score=report=>report.score==null?'Unrated':report.score+'/4';
const civil=day=>new Date(day+'T00:00:00Z');

function taskSource(api,id){
  if(!id)return;
  const {ctx,owner}=api;
  const tasks=ctx.tasks.list().filter(t=>t.id===id);
  const task=tasks[0];
  if(tasks.length===1 && task.owner===owner && !task.missingOwner && ctx.allowsTask(task))return task;
}

export function entryAvailable(api,row){
  if(row.kind==='plan')return !api.ctx.roadmaps.scope();
  if(row.kind==='report')return row.day<=api.today;
  const task=taskSource(api,row.taskId);
  return !!task && (row.kind!=='step' || !!row.stepId && task.steps.filter(s=>s.id===row.stepId).length===1);
}

// Resolve from the latest permitted projection. In particular a Plan occurrence
// can have a different subset of navigable entries after a move or deletion.
function currentEntry(api,row){
  if(!api.allowed() || row.owner!==api.owner)return;
  const current=api.ctx.roadmaps.history(api.owner);
  return (row.day?current.byDay.get(row.day):current.undated)?.find(r=>r.key===row.key);
}

// Opening the normal Planner here would resolve the unfiltered Plan again.
async function showOccurrence(api,row){
  const {ctx,owner}=api,{plan}=row;
  const body=el('div','daily-plan historical-plan'),list=el('ol','plan-list');
  if(plan.note)body.append(el('p','multiline',plan.note));
  const signature=JSON.stringify(plan);
  const permitted=()=>JSON.stringify(currentEntry(api,row)?.plan)===signature;
  for(const entry of plan.entries){
    const task=entry.kind==='task';
    const available=!entry.missing && entry.ref && (task?taskSource(api,entry.ref):
      (entry.ref===owner || entry.ref.startsWith(owner+'/')) && ctx.allowsPath(entry.ref));
    const label=entry.label || (task?'Task':'Source');
    const line=el('li','plan-entry');
    const open=async()=>{
      if(!permitted())throw Error('This Plan changed. Reopen its history.');
      if(task){
        const source=taskSource(api,entry.ref);
        if(!source)throw Error('This task is no longer available.');
        return taskEditor(ctx,source,undefined,owner,{signal:api.signal});
      }
      const opened=entry.kind==='workspace'?await ctx.openFolder(entry.ref):await ctx.openNote(entry.ref,undefined,'','replace',owner);
      if(opened)body.closest('dialog')?.close();
    };
    line.append(available?button(label,open,{appearance:'quiet',variant:'type-body'}):el('span','',label));
    if(task || !available)line.append(el('small','muted',task?taskStatus({...entry,missing:!available},null,true):'Source unavailable'));
    list.append(line);
  }
  body.append(list);
  const guard=()=>{if(!permitted())body.closest('dialog')?.close();};
  document.addEventListener('itacan-work-updated',guard);
  try{
    return await showDialog({title:'Finished Plan',symbol:'windowPlanner',content:body,signal:api.signal,
      description:row.day?formatDate(row.day):'Date unknown',actions:[{label:'Close'}]});
  }finally{document.removeEventListener('itacan-work-updated',guard);}
}

export async function openEntry(api,entry,{edit=false}={}){
  const row=currentEntry(api,entry);
  if(!row || !entryAvailable(api,row))throw Error('This source is no longer available.');
  const {ctx,owner}=api;
  if(row.kind==='plan')return showOccurrence(api,row);
  if(row.kind==='report'){
    const options={signal:api.signal,expectedReport:row.report};
    return edit?progressEditor(ctx,row.day,owner,options):dailyReport(ctx,row.day,owner,null,options);
  }
  return taskEditor(ctx,taskSource(api,row.taskId),undefined,owner,{focusStepId:row.stepId,signal:api.signal});
}

function shiftMonth(month,amount){
  const value=civil(month+'-01');
  value.setUTCMonth(value.getUTCMonth()+amount);
  if(value.getUTCFullYear()<1 || value.getUTCFullYear()>9999)return;
  return value.toISOString().slice(0,7);
}

function workRow(api,row,open){
  const active=entryAvailable(api,row),edit=api.state.reports && row.kind==='report';
  const node=active?button('',()=>open(row,edit),{appearance:'quiet'}):el('div');
  node.classList.add('rm-history-row');
  node.dataset.kind=row.kind;
  const title=el('span','rm-entry-title',row.title);
  if(row.parent)title.append(el('small','muted',row.parent));
  const detail=[];
  if(row.report)detail.push(score(row.report));
  if(row.reopenedOn)detail.push('Reopened '+(row.day.slice(0,4)===row.reopenedOn.slice(0,4)?formatDay:formatDate)(row.reopenedOn));
  if(!active)detail.push('Source unavailable');
  node.append(icon(symbols[row.kind]),title);
  if(detail.length)node.append(el('small','muted',detail.join(' · ')));
  node.title=types[row.kind];
  node.setAttribute('aria-label',[(active?(edit?'Edit ':'Open '):'')+types[row.kind],row.title,row.parent,...detail].filter(Boolean).join(' · '));
  return node;
}

// Keep one set of day buttons and key handling for work, reports and the
// existing Progress panels. Activity markers add no ratings to the heat scale.
function historyCalendar(api,contains,projection,selectDay){
  const {state,history,today}=api;
  function decorateDay(cell,day,records){
    if(!state.annual)cell.append(el('span','',Number(day.slice(-2))));
    if(cell.disabled)return;
    const work=history.byDay.get(day) || [],report=records[0];
    const other=work.some(item=>item.kind!=='report');
    const marks=el('span','rm-history-marks');
    marks.setAttribute('aria-hidden','true');
    if(report)marks.append(el('span',report.score==null?'rm-unrated':report.score===0?'rm-zero':'rm-rated'));
    if(other)marks.append(el('span','rm-work-dot'));
    cell.append(marks);
    const action=state.reports && report?'View progress report':!work.length || state.reports?'Create progress report':'Show work';
    const kinds=[...new Set(work.filter(r=>r.kind!=='report').map(r=>types[r.kind]))];
    cell.title=[day,action,report && 'Report '+score(report),...kinds].filter(Boolean).join(' · ');
    cell.setAttribute('aria-label',cell.title);
    if(!state.reports)cell.setAttribute('aria-pressed',String(day===state.day));
  }
  const heat=createHeatmap(selectDay,{month:state.month,contains,decorateDay,localizeYear:true});
  heat.refresh(Number(state.month.slice(0,4)),today,projection,!state.annual,state.activeDay || state.day || today);
  return heat;
}

export function historyView(api){
  const {state,history,owner,today,ctx}=api;
  const phase=api.phases.find(p=>p.id===state.phaseId);
  const contains=day=>!phase || day>=phase.start && (!phase.end || day<=phase.end);
  const root=el('section','rm-history');
  const top=el('div','rm-history-header'),identity=el('div','rm-history-scope');
  const scroll=' scrollport scroll-edge scroll-measure scroll-vertical';
  const columns=el('div','rm-history-columns'+scroll);
  const rail=el('aside','rm-history-rail'+scroll);
  const feed=el('div','rm-history-feed'+scroll);
  for(const node of [rail,feed,columns])node.dataset.panelScroll='';
  rail.setAttribute('aria-label','Dates and phases');
  feed.setAttribute('role','region');
  feed.setAttribute('aria-label',state.reports?'Progress reports':'Project work');
  root.setAttribute('aria-label','Project history');
  const targets=new Map();
  let changing=false;
  function target(key,control){
    targets.set(key,control);
    control.dataset.rmFocus=key;
    control.addEventListener('focus',()=>{state.focus=key;});
    return control;
  }
  function change(patch,focus){
    if(!api.allowed())return;
    changing=true;
    Object.assign(state,{focus,limit:pageSize,restoreFocus:true,scroll:{rail:rail.scrollTop}},patch);
    api.refresh();
  }
  function scope(id){
    change({phaseId:id,day:null,activeDay:null,month:null,annual:false,unknown:false,scroll:null},id?'phase:'+id:'back');
  }
  if(!phase)state.phaseId=null;
  if(state.day && !contains(state.day))state.day=null;
  const anchor=state.day || (phase?.start>today?phase.start:phase?.end<today?phase.end:today);
  state.month ||= anchor.slice(0,7);
  state.limit ||= pageSize;
  const year=state.month.slice(0,4);
  const period=state.annual?year:state.month;
  const first=period+(state.annual?'-01-01':'-01');
  const monthEnd=civil(state.month+'-01');
  monthEnd.setUTCMonth(monthEnd.getUTCMonth()+1,0);
  const last=state.annual?year+'-12-31':monthEnd.toISOString().slice(0,10);
  const group=history.between(first,last).filter(e=>contains(e.day) && e.kind==='report');
  const projection=projectReports(group.map(r=>r.report),owner);
  const title=el('h3','type-card',phase?.title || 'All history');
  title.title=title.textContent;
  identity.append(target('back',quietIconCommand('Back to Roadmap','roadmapBack',api.back)),title);
  if(phase){
    const actions=quietIconCommand('Phase options','roadmapOptions',()=>api.phaseMenu(actions,phase));
    const date=el('small','muted',rangeText(phase));
    date.title=[formatDate(phase.start),phase.end && formatDate(phase.end)].filter(Boolean).join(' – ');
    identity.append(date,target('actions',actions));
  }
  const filter=choiceGroup('History view',next=>change({reports:next==='Reports',day:null,unknown:false},next),{secondary:true});
  filter.update([{id:'All work'},{id:'Reports'}],state.reports?'Reports':'All work');
  for(const control of filter.element.children)target(control.textContent,control);
  top.append(identity,filter.element);
  const nav=el('div','rm-history-month');
  function arrow(direction){
    const key=direction<0?'Previous':'Next';
    const next=shiftMonth(state.month,direction*(state.annual?12:1));
    const control=quietIconCommand(key+(state.annual?' year':' month'),direction<0?'previousPeriod':'nextPeriod',
      ()=>change({month:next,day:null,activeDay:null},key));
    const end=phase?.start>today?phase.start:today;
    control.disabled=!next || next.slice(0,period.length)>end.slice(0,period.length);
    return target(key,control);
  }
  const name=state.annual?year:monthTitle.format(civil(first));
  const mode=button(name,()=>{
    const activeDay=heat.activeDay();
    change({annual:!state.annual,day:null,activeDay,month:activeDay?.slice(0,7) || state.month},'period');
  },{appearance:'quiet'});
  mode.append(icon('discloseOpen'));
  mode.title=state.annual?'Show month':'Show year';
  mode.setAttribute('aria-label',name+', '+mode.title.toLowerCase());
  nav.append(arrow(-1),target('period',mode),arrow(1));
  const heat=historyCalendar(api,contains,projection,async day=>{
    if(!api.allowed() || !contains(day) || day>today)return;
    const entries=ctx.roadmaps.history(owner).byDay.get(day) || [];
    const report=entries.find(r=>r.kind==='report');
    state.activeDay=day;
    if(state.reports || !entries.length){
      return invoke(()=>report?openEntry(api,report):createProgressReport(ctx,owner,day,api.signal));
    }
    change({day:state.day===day?null:day},'date:'+day);
  });
  for(const control of heat.root.querySelectorAll('button:enabled'))target('date:'+control.dataset.day,control);
  rail.append(nav,heat.root);
  if(state.reports && !state.annual){
    rail.append(el('small','muted rm-month-count',monthlySummary(projection.reports,period===today.slice(0,7)?today:last)));
  }
  if(api.phases.length){
    const heading=el('div','section-heading type-section','Phases');
    if(phase)heading.append(target('all',button('All history',()=>scope(null),{appearance:'quiet',variant:'compact-command'})));
    rail.append(heading);
    for(const item of [...api.phases].sort((a,b)=>a.start.localeCompare(b.start))){
      const choice=button('',()=>scope(phase===item?null:item.id),{appearance:'quiet',variant:'rm-history-phase context-choice'});
      choice.setAttribute('aria-pressed',String(phase===item));
      const mark=el('span','rm-history-point');
      mark.style.setProperty('--rm-point',api.hues.get(item.id));
      choice.append(mark,el('span','',item.title));
      if(phaseStatus(item,today)==='current')choice.append(el('small','muted','Current'));
      choice.title=item.title+' · '+rangeText(item);
      rail.append(target('phase:'+item.id,choice));
    }
  }

  function showDay(day){
    change({day,activeDay:day,month:day.slice(0,7)},'clear');
  }
  function clearDay(){change({day:null},'date:'+state.day);}
  function dayHeader(day){
    const when=day===today?'Today':day===previousDay(today)?'Yesterday':weekday.format(civil(day));
    const heading=el('div','rm-day-header');
    const caption=button(when,()=>state.day?clearDay():showDay(day),{appearance:'quiet',variant:'compact-command'});
    caption.append(el('small','muted',day.slice(0,4)===today.slice(0,4)?formatDay(day):formatDate(day)));
    caption.title=state.day?'Show all dates':'Show this day';
    heading.append(target('heading:'+day,caption));
    if(state.day){
      const clear=button('All dates',clearDay,{appearance:'quiet',variant:'compact-command',symbol:'closeDocument'});
      clear.setAttribute('aria-label','Show all dates');
      heading.append(target('clear',clear));
      heading.append(target('start',button('Start a phase here',()=>api.newPhase(day),{appearance:'quiet',variant:'compact-command',symbol:'add'})));
      if(day<=today && !projection.byDay.has(day)){
        heading.append(target('log',button('Log progress',()=>invoke(()=>createProgressReport(ctx,owner,day,api.signal)),
          {appearance:'quiet',variant:'compact-command',symbol:'panelProgress'})));
      }
    }
    return heading;
  }
  async function invoke(action){
    state.restoreFocus=true;
    try{return await action();}
    finally{
      if(api.allowed() && !document.querySelector('dialog[open]'))mounted.get(state)?.();
    }
  }
  function appendRows(container,records,count,limitKey='limit'){
    let day,section=container;
    for(const row of records.slice(0,count)){
      if(row.day!==day){
        day=row.day;
        section=el('section','rm-day-group');
        section.append(dayHeader(day));container.append(section);
      }
      const node=workRow(api,row,(record,edit)=>invoke(()=>openEntry(api,record,{edit})));
      if(node.matches('button')){
        target(row.key,node);
        node.onfocus=()=>{state.sourceDay=row.day;};
      }
      section.append(node);
    }
    if(records.length>count){
      const more=button('Show more',()=>change({[limitKey]:count+pageSize,scroll:positions()},records[count]?.key),{appearance:'quiet',symbol:'discloseOpen'});
      container.append(target('more:'+limitKey,more));
    }
  }
  const rows=state.day?(history.byDay.get(state.day) || []).filter(r=>!state.reports || r.kind==='report'):
    state.reports?group:phase?history.between(phase.start,phase.end):history.dated;
  appendRows(feed,rows,state.limit);
  const showUnknown=history.undated.length && !phase && !state.reports && !state.day;
  if(!rows.length && !showUnknown){
    if(state.day)feed.append(dayHeader(state.day));
    const empty=phase?.start>today?'This phase hasn’t started yet.':state.reports?'No reports for this period.':'No recorded work.';
    feed.append(el('p','empty',empty));
  }
  if(showUnknown){
    const unknown=el('details','rm-unknown');
    unknown.open=!!state.unknown;
    unknown.append(target('unknown',el('summary','type-section','Date unknown')));
    const contents=el('div');
    unknown.append(contents);
    function populate(){
      state.unknown=unknown.open;
      if(unknown.open && !contents.childElementCount)appendRows(contents,history.undated,state.unknownLimit || pageSize,'unknownLimit');
    }
    unknown.ontoggle=populate;
    populate();
    feed.append(unknown);
  }
  columns.append(rail,feed);root.append(top,columns);
  function positions(){return {rail:rail.scrollTop,feed:feed.scrollTop,columns:columns.scrollTop,left:heat.root.scrollLeft};}
  function restoreTarget(){
    if(!root.isConnected || root.closest('[inert]') || document.querySelector('dialog[open]'))return;
    const requested=targets.get(state.focus) || targets.get('heading:'+state.sourceDay) || targets.get('date:'+state.sourceDay);
    const control=requested && !requested.disabled?requested:targets.get(requested?'period':'back');
    control.focus({preventScroll:true});
    control.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
    state.restoreFocus=false;
  }
  root.restore=()=>{
    mounted.set(state,restoreTarget);
    const scroll=state.scroll;
    if(scroll){
      rail.scrollTop=scroll.rail || 0;
      feed.scrollTop=scroll.feed || 0;
      columns.scrollTop=scroll.columns || 0;
      heat.root.scrollLeft=scroll.left || 0;
    }
    // At the minimum annual cell size the calendar scrolls within its rail.
    // Reveal the chosen day on entry, then respect the user's own position.
    if(state.annual && scroll?.left==null){
      heat.root.querySelector('[tabindex="0"]')?.scrollIntoView({block:'nearest',inline:'center',container:'nearest'});
    }
    if(state.restoreFocus)restoreTarget();
  };
  root.dispose=()=>{
    if(!changing){
      state.scroll=positions();
      state.activeDay=heat.activeDay();
      if(root.contains(document.activeElement))state.restoreFocus=true;
    }
    if(mounted.get(state)===restoreTarget)mounted.delete(state);
  };
  return root;
}
