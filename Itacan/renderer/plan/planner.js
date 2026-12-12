import clock from '../../contracts/plan-time.cjs';
import {el,button,quietIconCommand,report} from '../ui/elements.js';
import {field,offsetOptions} from '../ui/field.js';
import {showDialog,confirmAction} from '../ui/dialog.js';
import {reorderRows,reorderHandle} from '../ui/reorder.js';
import {planCard,planItem,planTime,planInterval,planKey,planDays,plansOnDay} from './plan-card.js';
import {confirmPlanDeletion,planTarget} from './plan-actions.js';
import {planPicker} from './picker.js';
import {taskEditor} from '../tasks/tasks.js';
import {offerAfterFinish} from '../progress/report.js';

const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;
const today=()=>clock.civilDay(Date.now(),zone());
const hourAt=(at,timeZone)=>new Intl.DateTimeFormat('sv-SE',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(at));
const revision=p=>p.revision ?? 0;
const isPopulated=p=>p.note.trim() || p.entries.length;
const identity=p=>['Plan',p.day,planTime(p),p.note?.trim().split('\n')[0]].filter(Boolean).join(' · ');
function dayStep(day,delta) {
  const d=new Date(day+'T12:00:00Z');
  d.setUTCDate(d.getUTCDate()+delta);
  return d.toISOString().slice(0,10);
}

// One open visit owns all provisional input and each expanded card. Only successful commands change the library.
export async function openPlanner(ctx,{day,selected,create=false,editTime=false}={}) {
  const body=el('div','planner-body');
  body.setAttribute('role','region'); body.setAttribute('aria-label','Plans for selected date');
  const visit=new Set(),drafts=new Map(),notes=new Map(),starts=new Map(),expanded=new Set(),scroll=new Map();
  const receipts=new Map(),noteHeights=new Map();
  const current=()=>ctx.plans.current();
  const scheduled=()=>ctx.plans.scheduled();
  const find=id=>[current(),...scheduled()].find(p=>p?.id===id);
  const isBound=p=>!!ctx.oaths.current() && current()?.id===p.id;
  const isScheduled=p=>scheduled().some(x=>x.id===p.id);
  day ||= (selected?.finished && selected.activeDay) || selected?.day || today();
  if(selected && planDays(selected).includes(day))expanded.add(planKey(selected));
  else if(current()?.day===day) expanded.add(current().id);
  const footer=el('div','planner-footer');
  const nav=el('div','planner-date');
  nav.setAttribute('role','group');nav.setAttribute('aria-label','Planner day');
  const date=el('input','text-input'); date.type='date';date.setAttribute('aria-label','Planner date');
  const newPlan=button('New Plan',()=>run(createForDay),{symbol:'add',appearance:'primary'});
  const previous=quietIconCommand('Previous day','previousPeriod',()=>go(dayStep(day,-1)));
  const next=quietIconCommand('Next day','nextPeriod',()=>go(dayStep(day,1)));
  date.onchange=()=>{if(date.value)go(date.value);else date.value=day;};
  nav.append(previous,date,next);footer.append(nav,newPlan);

  let busy=false,lastSignature='',focusRequested,focusControl='note';
  function go(other) {
    scroll.set(day,body.scrollTop);day=other; draw();
    body.scrollTop=scroll.get(day) || 0;
  }
  async function run(action) {
    if(busy)return;
    busy=true;
    try{await action();}
    finally{busy=false;draw();}
  }
  async function issue(action,data,key) {
    const signature=JSON.stringify(data);
    let receipt=receipts.get(key);
    if(receipt?.signature!==signature) {
      receipt={signature,id:crypto.randomUUID()};
      receipts.set(key,receipt);
    }
    const result=await ctx.plans[action]({...data,operationId:receipt.id});
    receipts.delete(key);
    return result;
  }
  let pendingNew;
  async function createForDay() {
    if(day<today()) throw Error('Choose today or a future date.');
    if(day===today() && !current()) {
      pendingNew??=crypto.randomUUID();
      await issue('start',{newId:pendingNew},'start');
      visit.add(pendingNew);expanded.add(pendingNew);focusRequested=pendingNew;
      pendingNew=undefined;
      return;
    }
    const id=crypto.randomUUID(),timeZone=zone();
    const localTime=hourAt(Date.now(),timeZone), choices=clock.localInstants(day,localTime,timeZone);
    const draft={id,day,visitDay:day,note:'',entries:[],timeZone,localTime,assignedAt:choices.length===1?choices[0]:'',proposed:true,
      predecessor:current() && {...planTarget(current()),name:identity(current())}};
    drafts.set(id,draft);expanded.add(id);focusRequested=id;
  }
  function noteChange(p,value) {
    if(p.proposed) {p.note=value;return;}
    let edit=notes.get(p.id);
    if(!edit){edit={base:revision(p),value};notes.set(p.id,edit);}
    edit.value=value;
    clearTimeout(edit.timer);
    edit.timer=setTimeout(()=>saveNote(p.id).catch(error=>{draw();report(error);}),350);
  }
  async function saveNote(id) {
    const edit=notes.get(id);
    if(!edit)return;
    if(edit.saving){await edit.saving;return saveNote(id);}
    clearTimeout(edit.timer);
    const p=find(id);
    if(!p)throw Error('This Plan ended. Your unsaved note is available in Planner.');
    if(ctx.plans.access(p)!=='full')throw Error('This Plan is outside the active Oath.');
    if(edit.value===p.note) {notes.delete(id);return;}
    if(isScheduled(p) && !p.entries.length && !edit.value.trim()) throw Error('Keep a note or an item, or cancel the scheduled Plan.');
    const sent=edit.value;
    edit.saving=issue('saveNote',{planId:id,expectedRevision:edit.base,note:sent},id+'-note');
    try{
      const state=await edit.saving;
      const saved=[state?.plan,...(state?.scheduledPlans || [])].find(x=>x?.id===id);
      if(edit.value===sent) notes.delete(id);
      else if(saved) edit.base=revision(saved);
    }finally{edit.saving=null;}
  }
  function timeFields(parent,p,values) {
    const lane=el('div','planner-start'),d=field(lane,'Starting date','date',values.day);
    const t=field(lane,'Starting time','time',values.localTime);
    t.dataset.control='start-input';
    const fold=field(lane,'Clock offset','select','',[]);
    function options() {
      const instants=values.day && values.localTime?clock.localInstants(values.day,values.localTime,values.timeZone):[];
      values.assignedAt=offsetOptions(fold,instants,values.timeZone,values.assignedAt);
    }
    function update() {
      values.day=d.value;values.localTime=t.value;values.assignedAt='';
      options();
      const startNow=parent.querySelector('[data-start-now]');
      if(startNow) startNow.hidden=values.day!==today() || !!ctx.oaths.current();
    }
    d.min=today();
    d.oninput=t.oninput=update;
    d.onchange=t.onchange=()=>{if(p.proposed)draw();};
    fold.onchange=()=>{values.assignedAt=fold.value;if(p.proposed)draw();};
    options();
    parent.append(lane);
    if(values.timeZone!==zone())parent.append(el('small','muted','Starting time in '+values.timeZone));
  }
  function assignment(v) {
    if(!v.day || !v.localTime || !v.assignedAt) throw Error('Choose a valid date, local time and applicable clock offset.');
    return {day:v.day,localTime:v.localTime,assignedAt:v.assignedAt,timeZone:v.timeZone};
  }
  function showOn(date,id) {
    expanded.add(id);day=date;focusRequested=id;
  }
  function scheduleData(draft) {
    return {newId:draft.id,note:draft.note,items:draft.entries.map(({kind,ref})=>({kind,ref}))};
  }
  async function commitDraft(p,now) {
    if(!isPopulated(p))throw Error('Add a note or an item before committing this Plan.');
    const data=scheduleData(p);
    if(now) {
      if(p.day!==today())throw Error('Start now is only available for today.');
      const active=current();
      if(active) {
        if(p.predecessor?.planId!==active.id || p.predecessor.expectedRevision!==revision(active)) {
          p.predecessor={...planTarget(active),name:identity(active)};
          throw Error('The active Plan changed. Review the current Plan and choose Start now again.');
        }
        if(!await confirmAction('Replace active Plan?',p.predecessor.name,'Replace active Plan',{destructive:true}))return;
        await issue('replace',{...data,planId:active.id,expectedRevision:p.predecessor.expectedRevision},p.id+'-commit');
      }else{
        if(!await confirmAction('Start this Plan now?','The active slot is empty.','Start now'))return;
        await issue('start',data,p.id+'-commit');
      }
    }else{
      const when=assignment(p);
      if(Date.parse(when.assignedAt)<=Date.now()) throw Error('That start has passed. Choose a future start, or choose Start now for today.');
      await issue('schedule',{...data,...when},p.id+'-commit');
    }
    drafts.delete(p.id);showOn(p.day,p.id);
  }
  function editStart(p) {
    const at=p.assignedAt || p.started;
    const timeZone=p.timeZone || zone();
    starts.set(p.id,{base:revision(p),day:p.day,timeZone,assignedAt:at || '',localTime:at?hourAt(at,timeZone):''});
    expanded.add(p.id);focusRequested=p.id;focusControl='start-input';
  }
  async function moveStart(p,v) {
    const when=assignment(v);
    if(Date.parse(when.assignedAt)>Date.now() && current()?.id===p.id &&
       !await confirmAction('Reschedule active Plan?', 'Its current interval will end. The Plan will start again at the selected time.','Reschedule'))return;
    await issue('reschedule',{planId:p.id,expectedRevision:v.base,...when},p.id+'-time');
    starts.delete(p.id);showOn(when.day,p.id);
  }
  async function removePlan(p) {
    if(!await confirmPlanDeletion(p,isScheduled(p))) return;
    await issue('delete',{planId:p.id,expectedRevision:revision(p)},p.id+'-delete');
    clearTimeout(notes.get(p.id)?.timer);notes.delete(p.id);starts.delete(p.id);
  }

  function itemList(p,editable) {
    const list=el('ol','plan-card-items');
    const folders=new Map();
    async function change(action,data) {
      if(p.proposed) {
        const index=p.entries.findIndex(e=>e.id===data.id);
        if(action==='move')p.entries.splice(data.to,0,p.entries.splice(index,1)[0]);
        else p.entries.splice(index,1);
      }else{
        const captured=revision(p);
        if(notes.has(p.id))throw Error('Save or discard the pending note before changing items.');
        if(action==='remove' && isScheduled(p) && p.entries.length===1 && !p.note.trim())return removePlan(p);
        await issue(action,{planId:p.id,expectedRevision:captured,...data},p.id+'-'+action);
      }
    }
    if(editable)reorderRows(list,'li[data-entry]',(node,to)=>run(()=>change('move',{id:node.dataset.entry,to})));
    for(const entry of p.entries) {
      const row=el('li','plan-entry plan-editor-item');row.dataset.entry=entry.id;
      const presentation=planItem(ctx,entry,{historical:!!p.finished});
      const task=entry.kind==='task' && ctx.tasks.find(entry.ref);
      const allowed=entry.kind==='task'?!!task && ctx.allowsTask?.(task)!==false:ctx.allowsPath?.(entry.ref)!==false;
      const source=button('',async()=>{
        if(task){await taskEditor(ctx,task);draw();return;}
        if(!await close())return;
        const opened=entry.kind==='workspace'?await ctx.openFolder(entry.ref):await ctx.openNote(entry.ref);
        if(opened)body.closest('dialog')?.close();
      },{appearance:'quiet',variant:'type-body'});
      source.disabled=!!entry.missing || !allowed;
      source.setAttribute('aria-label',entry.label);
      source.append(presentation);row.append(source);
      if(editable){
        const actions=el('span','actions');
        if(!p.proposed && ['note','file'].includes(entry.kind)){
          const relink=button('Relink',()=>run(()=>planPicker(ctx,p,entry)));
          actions.append(relink);relink.hidden=!entry.missing;
          if(!entry.missing && allowed){
            const parent=entry.ref.split('/').slice(0,-1).join('/');
            if(ctx.allowsPath?.(parent)!==false){
              if(!folders.has(parent))folders.set(parent,window.itacan.entries(ctx.library.session,parent));
              folders.get(parent).then(entries=>{
                const exists=entries.some(e=>e.path===entry.ref);
                relink.hidden=exists;source.disabled=!exists;
              }).catch(()=>{source.disabled=true;});
            }
          }
        }
        actions.append(reorderHandle('Reorder '+entry.label),quietIconCommand('Remove '+entry.label,'removePlanItem',
          ()=>run(()=>change('remove',{id:entry.id}))));
        row.append(actions);
      }
      list.append(row);
    }
    return list;
  }
  async function addItems(p) {
    await saveNote(p.id);
    const target=p.proposed?p:find(p.id);
    if(!target)throw Error('This Plan ended.');
    await planPicker(ctx,target,null,p.proposed?items=>{
      for(const item of items) if(!p.entries.some(e=>e.kind===item.kind&&e.ref===item.ref))
        p.entries.push({...item,id:crypto.randomUUID()});
    }:undefined);
  }
  function card(p) {
    if(!p.proposed && ctx.plans.access(p)!=='full')return planCard(p,{title:'Scheduled Plan'}).root;
    const id=planKey(p),historical=!!p.finished;
    const active=current()?.id===p.id && !historical;
    const open=expanded.has(id),mutable=!historical && !p.proposed && !isBound(p);
    function revealStart(){
      if(p.proposed || starts.has(id)) {expanded.add(id);focusRequested=id;focusControl='start-input';draw();return;}
      return run(async()=>{
        await saveNote(id);
        const live=find(id);
        if(!live || isBound(live))throw Error('This Plan can no longer be rescheduled.');
        editStart(live);
      });
    }
    const {root:node,body:content}=planCard(p,{expanded:open,
      onToggle:()=>{if(open)expanded.delete(id);else expanded.add(id);draw();},
      onTime:p.proposed || mutable?revealStart:undefined,
      onDelete:mutable?()=>run(()=>removePlan(p)):undefined,
      deleteLabel:isScheduled(p)?'Cancel scheduled Plan':'Delete Plan'
    });
    if(!open)return node;
    if(historical){
      content.append(el('small','muted',planInterval(p)));
      if(p.note)content.append(el('p','multiline',p.note));
    }else{
      const note=field(content,'Plan note','textarea',notes.get(id)?.value ?? p.note);
      note.dataset.control='note';note.oninput=()=>noteChange(p,note.value);
      if(noteHeights.has(id))note.style.height=noteHeights.get(id);
      if(notes.has(id)) {
        const edit=notes.get(id);
        const discard=button('Discard unsaved note',()=>{clearTimeout(edit.timer);notes.delete(id);draw();},{appearance:'quiet'});
        if(!edit.saving && edit.base!==revision(p)){
          content.append(el('p','muted','Saved note changed: '+(p.note || '(empty)')),
            button('Use my note',()=>run(async()=>{
              if(!await confirmAction('Replace saved note?',p.note || 'The saved note is empty.','Use my note'))return;
              edit.base=revision(p);await saveNote(id);
            })));
        }else content.append(button('Save note',()=>run(()=>saveNote(id)),{appearance:'quiet'}));
        content.append(discard);
      }
    }
    content.append(itemList(p,!historical));
    if(historical)return node;
    const actions=el('div','actions planner-actions');
    const add=button('Add to Plan',()=>run(()=>addItems(p)),{symbol:'add'});
    add.dataset.control='add';add.classList.add('plan-add');content.append(add);
    if(p.proposed){
      timeFields(content,p,p);
      actions.append(button('Schedule',()=>run(()=>commitDraft(p,false)),{appearance:'primary'}));
      const startNow=button('Start now',()=>run(()=>commitDraft(p,true)));
      startNow.dataset.startNow='';startNow.hidden=p.day!==today() || !!ctx.oaths.current();actions.append(startNow);
      actions.append(button('Cancel',()=>{drafts.delete(id);draw();},{appearance:'quiet'}));
    }else{
      const v=starts.get(id);
      if(v){
        timeFields(content,p,v);
        actions.append(button('Save starting time',()=>run(()=>moveStart(p,v)),{appearance:'primary'}),
          button('Cancel time change',()=>{starts.delete(id);draw();},{appearance:'quiet'}));
      }
      if(!isBound(p)){
        if(active)content.append(button('Finish Plan',()=>run(async()=>{
          await saveNote(id);
          const target=find(id);
          if(!target || !await confirmAction('Finish this Plan?',identity(target),'Finish Plan'))return;
          await issue('finish',{planId:id,expectedRevision:revision(target)},id+'-finish');
          await offerAfterFinish(ctx);
        }),{appearance:'quiet',variant:'plan-finish'}));
      }
    }
    if(actions.childElementCount)content.append(actions);
    return node;
  }
  function records() {return [current(),...scheduled(),...ctx.plans.history(),...drafts.values()].filter(Boolean);}
  function draw() {
    const focus=document.activeElement,within=body.contains(focus),key=focus?.closest('[data-plan-key]')?.dataset.planKey;
    const selector=focus?.dataset.control,label=focus?.getAttribute('aria-label');
    const offset=focus?.tagName==='TEXTAREA'?[focus.selectionStart,focus.selectionEnd]:null;
    const anchor=body.scrollTop;
    date.value=day;newPlan.disabled=day<today();
    for(const input of body.querySelectorAll('textarea[data-control=note]')) {
      if(input.style.height)noteHeights.set(input.closest('.plan-card').dataset.planKey,input.style.height);
    }
    const items=plansOnDay(records(),day);
    body.replaceChildren(...items.map(card));
    if(!items.length)body.append(el('p','empty','No Plans for this date.'));
    for(const [id,edit] of notes) if(!find(id)) {
      const retained=el('section','plan-card');
      retained.append(el('strong','','Unsaved note from an ended Plan'),el('p','multiline',edit.value),
        button('Copy note',()=>navigator.clipboard.writeText(edit.value)),
        button('Discard note',()=>{notes.delete(id);draw();},{appearance:'quiet'}));body.append(retained);
    }
    body.scrollTop=anchor;
    const requested=focusRequested,requestedControl=focusControl;focusRequested=undefined;focusControl='note';
    const focusKey=requested || (within?key:null);
    if(focusKey){
      const target=body.querySelector('[data-plan-key="'+CSS.escape(focusKey)+'"]');
      const control=target?.querySelector('[data-control="'+CSS.escape(requested?requestedControl:selector || '')+'"]') ||
        (label && target?.querySelector('[aria-label="'+CSS.escape(label)+'"]')) || target?.querySelector('.plan-card-toggle');
      control?.focus({preventScroll:!requested});if(offset && control?.tagName==='TEXTAREA')control.setSelectionRange(...offset);
    }
    lastSignature=signature();
  }
  function signature(){
    return JSON.stringify([current(),scheduled(),ctx.plans.history(),ctx.oaths.current()?.id,
      [current(),...scheduled()].filter(Boolean).map(p=>ctx.plans.access(p))]);
  }
  const changed=()=>{
    if(!busy && ![...notes.values()].some(e=>e.saving) && lastSignature!==signature() &&
       body.closest('dialog')===[...document.querySelectorAll('dialog[open]')].at(-1)) draw();
  };
  async function close() {
    if(busy)return false;
    let failure;
    for(const id of notes.keys()) if(find(id)){
      try {await saveNote(id);} catch(error) {failure=error.message;}
    }
    if([...drafts.values()].some(isPopulated) || starts.size || notes.size){
      const description=[failure,'The saved Plans and their starting times will be kept.'].filter(Boolean).join(' ');
      if(!await showDialog({title:'Discard unsaved Plan changes?',description,actions:[
        {label:'Keep editing',value:false},{label:'Discard changes',appearance:'destructive-confirmation',value:true,primary:true}
      ]})){draw();return false;}
    }
    for(const id of visit) {
      const p=find(id);
      if(p && !isPopulated(p))await issue('discardEmpty',{planId:id,expectedRevision:revision(p)},id+'-abandon');
    }
    return true;
  }
  if(editTime && selected && !selected.finished && find(selected.id) && !isBound(selected))editStart(find(selected.id));
  draw();
  const answer=showDialog({title:'Planner',symbol:'windowPlanner',wide:true,content:body,footerControls:[footer],beforeClose:close});
  if(editTime)body.querySelector('[data-control=start-input]')?.focus();
  else if(selected){
    const card=body.querySelector('[data-plan-key="'+CSS.escape(planKey(selected))+'"]');
    card?.querySelector('.plan-card-toggle')?.focus({preventScroll:true});
    card?.scrollIntoView({block:'start',container:'nearest'});
  }else if(!create && !body.querySelector('.plan-card-toggle[aria-expanded=true]')) (newPlan.disabled?date:newPlan).focus({preventScroll:true});
  document.addEventListener('itacan-work-updated',changed);
  try{
    if(create)await run(createForDay).catch(report);
    return await answer;
  }finally{
    document.removeEventListener('itacan-work-updated',changed);
    for(const edit of notes.values())clearTimeout(edit.timer);
  }
}
