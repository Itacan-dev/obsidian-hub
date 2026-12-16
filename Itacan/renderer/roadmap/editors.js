import {button,el,quietIconCommand} from '../ui/elements.js';
import {field,dateTimeField,checkTarget} from '../ui/field.js';
import {menu} from '../ui/menu.js';
import {showDialog,confirmAction} from '../ui/dialog.js';
import {formatDate,phaseStatus,previousDay} from './dates.js';
import './editors.css';

const quiet={appearance:'quiet'};
function dateField(parent,label,value,optional=false){
  const {input}=dateTimeField(parent,label,'date',value);
  input.required=!optional;
  input.min='0001-01-01';input.max='9999-12-31';
  return input;
}
function form(api,title,content,label,run,leadingControl){
  if(!api.allowed())return;
  // Native implicit submission no longer fires when a second date input is present.
  content.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&e.target.matches('input[type=text]')){
      e.preventDefault();content.closest('form').requestSubmit();
    }
  });
  return showDialog({title,content,leadingControl,signal:api.signal,actions:[
    {label:'Cancel',value:false},{label,primary:true,value:true,run}
  ]});
}
function itemTitle(input){
  const value=input.value.trim();
  if(!value)throw Error('Enter a name.');
  return value;
}
async function remove(api,item){
  const label='Delete '+item.kind;
  if(api.allowed()&&await confirmAction(label+'?',item.title+(item.kind==='phase'?' · Recorded work and milestones will stay in place.':''),label,{destructive:true,signal:api.signal})){
    await api.commit([{before:item,after:null}],item.kind==='phase'?'Phase deleted':'Milestone deleted');
    return true;
  }
  return false;
}
export function editItem(api,kind,item=null,start=api.today,end){
  const phase=kind==='phase',id=item?.id||crypto.randomUUID();
  const body=el('div','rm-editor'),dates=el('div','rm-editor-dates');
  const name=field(body,phase?'Phase name':'Milestone name','text',item?.title||'');
  name.required=true;name.placeholder=phase?'Name this period of work':'What do you want to achieve?';
  const first=dateField(dates,phase?'Start':'Target date',item?.start||start);
  const last=phase?dateField(dates,'End (optional)',item?.end||end,true):
    item?.achieved?dateField(dates,'Reached on',item.achievedDay||'',!item.achievedDay):null;
  if(!phase&&last)last.max=api.today;
  if(!item){
    const summary=button((start===api.today?'Today':formatDate(start))+
      (phase?' → '+(end?formatDate(end):'Add end date'):''),()=>{
        dates.hidden=false;summary.hidden=true;
        (phase&&!end?last:first).focus();
      },{...quiet,symbol:'datePicker',variant:'rm-date-summary'});
    dates.hidden=true;body.append(summary);
  }
  body.append(dates);
  if(phase){
    const matches=el('small','muted');matches.setAttribute('aria-live','polite');body.append(matches);
    function count(){
      const a=first.value,b=last.value;
      last.min=a||'0001-01-01';
      matches.hidden=!a||b&&b<a||a>=api.today&&!b;
      if(matches.hidden)return;
      const rows=api.history.between(a,b||undefined);
      matches.textContent=(rows.some(row=>row.uncertain)?'At least ':'')+
        (rows.length===1?'1 entry in this phase':rows.length+' entries in this phase');
    }
    dates.addEventListener('input',count);count();
  }
  const leading=item&&button('Delete '+kind,async()=>{
    if(await remove(api,item))body.closest('dialog')?.close();
  },{appearance:'destructive-entry'});
  return form(api,(item?'Edit ':'New ')+kind,body,item?'Save':'Create',async()=>{
    const after={...item,id,kind,title:itemTitle(name),start:first.value};
    if(phase){
      if(last.value)after.end=last.value;
      else delete after.end;
      if(item?.finished&&(!after.end||after.end>api.today))delete after.finished;
    }else{
      after.achieved=!!item?.achieved;
      if(last?.value)after.achievedDay=last.value;
    }
    await api.commit([{before:item,after}],(phase?'Phase':'Milestone')+(item?' updated':' created'));
    if(!item&&phase)api.created(id);
  },leading);
}

function finishPhase(api,item){
  const body=el('div','rm-editor');
  body.append(el('strong','type-section',item.title));
  const last=dateField(body,'Last day',api.today);
  last.min=item.start;last.max=api.today;
  return form(api,'Finish phase',body,'Finish',()=>api.commit([
    {before:item,after:{...item,end:last.value,finished:true}}
  ],'Phase finished'));
}
function handoff(api,item){
  const body=el('div','rm-editor'),id=crypto.randomUUID();
  const upcoming=api.phases.filter(p=>phaseStatus(p,api.today)==='future').sort((a,b)=>a.start.localeCompare(b.start));
  let choose;
  if(upcoming.length){
    choose=field(body,'Next phase','text','',[]);
    for(const phase of upcoming)choose.add(new Option(phase.title+' · '+formatDate(phase.start),phase.id));
    choose.add(new Option('New phase…',''));
  }
  const name=field(body,'Phase name'),start=dateField(body,'Start',api.today);
  start.min=item.start;
  const close=el('input'),caption=el('span'),row=el('label','rm-end-previous');
  close.type='checkbox';
  row.append(checkTarget(close,'span'),caption);body.append(row);
  const selection=()=>upcoming.find(p=>p.id===choose?.value);
  const proposed=()=>start.value>item.start?previousDay(start.value):item.start;
  function preview(){
    const next=selection(),end=proposed();
    name.parentElement.hidden=name.disabled=!!next;name.required=!next;
    start.max=next?.end||'9999-12-31';
    close.disabled=!!(item.end&&item.end<end);
    if(close.disabled)close.checked=false;
    caption.textContent=close.disabled?item.title+' ends on '+formatDate(item.end):'End '+item.title+' on '+formatDate(end);
    close.setAttribute('aria-label',caption.textContent);
  }
  choose?.addEventListener('change',preview);start.addEventListener('input',preview);preview();
  return form(api,'Start next phase',body,'Start',async()=>{
    const next=selection();
    const after=next?{...next,start:start.value}:{id,title:itemTitle(name),kind:'phase',start:start.value};
    const changes=[{before:next||null,after}];
    if(close.checked&&!close.disabled){
      const end=proposed(),prior={...item,end};
      if(end<=api.today)prior.finished=true;
      changes.push({before:item,after:prior});
    }
    await api.commit(changes,'Next phase saved');
    api.created(after.id);
  });
}
export function phaseMenu(api,anchor,item){
  const active=phaseStatus(item,api.today)==='current';
  return menu(anchor,[
    {label:'Edit phase',symbol:'roadmapEdit',run:()=>editItem(api,'phase',item)},
    active&&{label:'Finish phase',symbol:'checkMark',run:()=>finishPhase(api,item)},
    active&&{label:'Start next phase',symbol:'openItem',run:()=>handoff(api,item)},
    {separator:true},{label:'Delete phase',symbol:'deletePlan',run:()=>remove(api,item)}
  ],{name:'Phase options'});
}

// This popover shows item details, not a second editing surface.
export function milestoneDetail(api,anchor,item){
  const card=el('div','rm-detail scrollport');
  card.popover='auto';card.setAttribute('role','dialog');card.setAttribute('aria-label','Milestone · '+item.title);
  const close=()=>{if(card.matches(':popover-open'))card.hidePopover();card.remove();};
  function line(label,value){
    const pair=el('div','rm-detail-line');pair.append(el('span','muted',label),el('span','',value));card.append(pair);
  }
  const head=el('div','rm-detail-line');
  head.append(el('span','type-section muted','Milestone'),quietIconCommand('Close milestone','dismissWindow',close));
  card.append(head,el('h3','type-panel',item.title));
  line('Target',formatDate(item.start));
  if(item.achieved)line('Reached',item.achievedDay?formatDate(item.achievedDay):'Date unknown');
  if(item.achievedDay){
    const day=item.achievedDay,entry=api.history.byDay.get(day)?.find(e=>e.kind==='report');
    card.append(button(entry?'View report':'Log progress',()=>{
      close();return entry?api.openEntry(entry):api.log(day);
    },{...quiet,symbol:'panelProgress'}));
  }
  const actions=el('div','rm-detail-line'),edit=button('Edit',()=>{
    close();return editItem(api,'milestone',item);
  },{...quiet,symbol:'roadmapEdit'});
  const toggle=button(item.achieved?'Reopen':'Mark reached',async()=>{
    const after={...item,achieved:!item.achieved};
    if(after.achieved)after.achievedDay=api.today;
    else delete after.achievedDay;
    await api.commit([{before:item,after}],after.achieved?'Milestone reached':'Milestone reopened');
    close();
  },{appearance:'primary',symbol:item.achieved?'roadmapUndo':'checkMark'});
  actions.append(edit,toggle);card.append(actions);
  document.body.append(card);
  const listeners=new AbortController();
  card.addEventListener('beforetoggle',e=>{
    if(e.newState!=='closed')return;
    listeners.abort();anchor.setAttribute('aria-expanded','false');
    queueMicrotask(()=>card.remove());
    if(anchor.isConnected&&card.contains(document.activeElement))anchor.focus({preventScroll:true});
  });
  const locate=()=>{
    if(!anchor.isConnected||anchor.closest('[inert]')||!api.allowed())return close();
    const rect=anchor.getBoundingClientRect(),gap=8;
    const clamp=(at,max)=>Math.max(gap,Math.min(at,max-gap));
    card.style.left=clamp(rect.left,innerWidth-card.offsetWidth)+'px';
    card.style.top=clamp(rect.bottom+card.offsetHeight+gap>innerHeight?rect.top-card.offsetHeight:rect.bottom,innerHeight-card.offsetHeight)+'px';
  };
  anchor.setAttribute('aria-expanded','true');
  card.showPopover({source:anchor});locate();edit.focus({preventScroll:true});
  window.addEventListener('resize',locate,{signal:listeners.signal});
  document.addEventListener('scroll',locate,{signal:listeners.signal,capture:true});
  return card;
}
