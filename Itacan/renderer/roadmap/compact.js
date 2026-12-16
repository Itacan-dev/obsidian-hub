import {button,el,icon} from '../ui/elements.js';
import {phaseStatus,formatDay,previousDay,rangeText} from './dates.js';
import {entryAvailable} from './history.js';
import './compact.css';

const pointBudget=5,previewBudget=4;
const workLabels={task:'Completed task',step:'Completed step',plan:'Finished Plan',report:'Progress report'};
const workIcons={task:'roadmapTask',step:'roadmapStep',plan:'roadmapPlan',report:'panelProgress'};

// Choose the two anchors first. Missing categories release space to nearby points.
export function sequence(phases,milestones,today){
  const past=[],current=[],future=[],pending=[];
  for(const item of phases){
    const status=phaseStatus(item,today);
    if(status==='past')past.push({item,date:item.end,caption:'Past phase',status});
    else if(status==='current')current.push({item,date:item.start,caption:'Current phase',status});
    else future.push({item,date:item.start,caption:'Upcoming phase',status});
  }
  for(const item of milestones){
    if(item.achieved)past.push({item,date:item.achievedDay||item.start,caption:'Milestone reached',status:'past'});
    else pending.push({item,date:item.start,caption:item.start<today?'Overdue milestone':'Upcoming milestone',status:'pending'});
  }
  const ascending=(a,b)=>a.date.localeCompare(b.date)||a.item.id.localeCompare(b.item.id);
  current.sort(ascending).reverse();past.sort(ascending).reverse();pending.sort(ascending);future.sort(ascending);
  if(current.length>1)current[0].caption+=' · '+current.length+' active';
  if(pending.length&&pending[0].date>=today)pending[0].caption='Next milestone';
  if(future.length)future[0].caption='Next phase';
  const upcoming=[...pending,...future].sort(ascending);
  const preferred=[current[0],pending[0],current[1],future[0],past[0],past[1],...current,...upcoming,...past];
  const selected=[...new Set(preferred.filter(Boolean))].slice(0,pointBudget);
  const retained=selected.slice(0,2);
  return selected.sort(ascending)
    .map(p=>({...p,primary:p===current[0],keep:retained.includes(p)}));
}

function sign(diamond,filled=false){
  const column=el('span','rm-sign');
  column.setAttribute('aria-hidden','true');
  column.append(el('span','rm-symbol'+(diamond?' rm-diamond':'')+(filled?' rm-filled':'')));
  return column;
}

function starter(label,detail,diamond,run){
  const row=button('',run,{appearance:'quiet',variant:'rm-starter'});
  const text=el('span','rm-text'),sub=el('span','rm-description');
  sub.append(el('span','type-support muted',detail));
  text.append(el('span','type-card',label),sub);
  row.append(sign(diamond),text,icon('add'));
  row.setAttribute('aria-label',label);
  row.setAttribute('aria-description',detail);
  row.dataset.rmFocus=diamond?'new-mark':'new-phase';
  return row;
}

function stop(api,point){
  const {item,status,caption,primary,date,keep}=point;
  const mark=item.kind==='milestone',duration=mark?formatDay(date):rangeText(item);
  const block=el('div','rm-point'+(keep?'':' rm-secondary')),clip=el('div');
  const row=button('',()=>mark?api.milestone(row,item):api.openHistory({phaseId:item.id}),
    {appearance:'quiet',variant:'rm-stop rm-'+status+(primary?' rm-primary':'')});
  const text=el('span','rm-text');
  text.append(el('small','muted',caption),el('span',primary?'type-card':'type-section',item.title));
  row.append(sign(mark,mark&&item.achieved),text,el('small','muted',duration));
  row.title=[caption,item.title,duration].join(' · ');
  row.setAttribute('aria-label',row.title);
  row.dataset.rmFocus=item.id;
  clip.append(row);block.append(clip);
  return block;
}

function preview(api,entry){
  const date=entry.day===api.today?'Today':entry.day===previousDay(api.today)?'Yesterday':formatDay(entry.day);
  const available=entryAvailable(api,entry);
  const row=button('',()=>{
    api.state.source=entry.key;
    return available?api.openEntry(entry):api.openHistory({day:entry.day});
  },
    {appearance:'quiet',variant:'rm-preview-row'});
  row.dataset.rmFocus=entry.key;
  row.title=[workLabels[entry.kind],entry.title,date,entry.reopenedOn&&'Reopened '+formatDay(entry.reopenedOn)].filter(Boolean).join(' · ');
  row.setAttribute('aria-label',row.title+(available?'':' · Show day'));
  const text=el('span','type-body',entry.title);
  if(entry.reopenedOn)text.append(el('small','muted',' · Reopened '+formatDay(entry.reopenedOn)));
  row.append(icon(workIcons[entry.kind]),text,el('small','muted',date));
  return row;
}

export function compactView(api){
  const root=el('div','rm-compact'),middle=el('div','rm-middle scrollport');
  root.append(middle);
  const points=sequence(api.phases,api.milestones,api.today);
  const work=api.history.dated.slice(0,previewBudget);
  if(points.length){
    const line=el('div','rm-sequence');
    line.append(...points.map(p=>stop(api,p)));
    middle.append(line);
    if(!work.length)root.append(el('p','muted rm-still','Your work will appear here as you go.'));
  }else{
    const starters=el('div','rm-starters');
    starters.append(starter('Start a phase','Name a period of work. The end date can wait.',false,()=>api.newPhase()),
      starter('Set a milestone','Mark a goal or achievement on the timeline.',true,()=>api.newMilestone()));
    middle.append(starters);
    if(!work.length)middle.append(el('p','muted rm-invitation','Completed tasks, finished Plans and progress reports will appear here automatically.'));
  }
  if(!work.length)return root;
  const drawer=el('div','rm-drawer'),head=el('div','rm-drawer-head'),fold=el('div','rm-fold'),list=el('div','rm-preview');
  fold.id='recent-'+crypto.randomUUID();
  const toggle=button('Recent work',()=>setOpen(api.state.disclosure=!root.classList.contains('rm-shown')),
    {appearance:'quiet',symbol:'discloseOpen'});
  toggle.dataset.rmFocus='recent';toggle.setAttribute('aria-controls',fold.id);
  const all=button('All history',()=>api.openHistory(),{appearance:'quiet'});
  all.append(icon('pathSeparator'));all.dataset.rmFocus='all';
  head.append(toggle,all);
  list.append(...work.map(e=>preview(api,e)));fold.append(list);drawer.append(head,fold);root.append(drawer);
  const secondary=[...root.querySelectorAll('.rm-secondary')],pins=[...root.querySelectorAll('.rm-point:not(.rm-secondary)')];
  pins[0]?.classList.add('rm-first');pins.at(-1)?.classList.add('rm-last');
  root.classList.toggle('rm-busy',work.length>1);
  function setOpen(open){
    if((!open&&fold.contains(document.activeElement))||(open&&secondary.some(n=>n.contains(document.activeElement))))toggle.focus({preventScroll:true});
    root.classList.toggle('rm-shown',open);
    toggle.setAttribute('aria-expanded',String(open));
    fold.inert=!open;
    for(const node of secondary)node.inert=open;
  }
  setOpen(api.state.disclosure??!points.length);
  return root;
}
