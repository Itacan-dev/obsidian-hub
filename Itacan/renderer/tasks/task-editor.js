import {el,button,icon,quietIconCommand} from '../ui/elements.js';
import {showDialog,confirmAction} from '../ui/dialog.js';
import {dateTimeField,field} from '../ui/field.js';
import {choiceGroup} from '../ui/choice.js';
import {reorderRows,reorderHandle} from '../ui/reorder.js';
import {pickPath} from '../ui/forms.js';
import {taskCheck,taskChecklist,taskFace,taskStep} from './task-face.js';

export function chooseTaskLocation(ctx,task,title,apply) {
  const available=[...ctx.library.projects,...ctx.library.resources,...(ctx.library.extraResources || [])]
    .filter(w=>ctx.allowsPath(w.path));
  const owner=available.find(w=>w.path===task.owner) ||
    available.find(w=>task.location && ctx.workspaces.contextFor(task.location,w.path)===w.path);
  return pickPath(ctx,title,'location',owner?.path,{
    current:task.location,confirm:'Select location',description:'Choose where this task belongs.',
    eligible(path,workspace) {
      const proposed={owner:workspace,location:path===workspace?'':path};
      return ctx.allowsTask(proposed) && (!ctx.oaths.current()?.taskIds.includes(task.id) ||
        ctx.oathOwners().some(scope=>ctx.tasks.inWorkspace(scope,proposed)));
    },
    commit:(path,workspace)=>apply({owner:workspace,location:path===workspace?'':path})
  });
}

function taskProperties(task,refresh,expandDue) {
  const root=el('div','task-properties');
  const indicators=[];
  let active,showDue;
  function property(key,symbol,empty,configured) {
    const group=el('div','task-property'),fields=el('div','task-property-fields');
    fields.id='task-property-'+crypto.randomUUID();fields.hidden=true;
    const caption=el('span'),mark=icon('taskConfigured'),arrow=el('span');
    const trigger=button('',()=>fields.hidden?open(true):close(true),{appearance:'quiet'});
    trigger.append(icon(symbol),caption,mark,arrow);
    trigger.setAttribute('aria-controls',fields.id);
    function close(focus) {
      fields.hidden=true;trigger.setAttribute('aria-expanded','false');
      arrow.replaceChildren(icon('discloseClosed'));active=null;
      if(focus)trigger.focus();
    }
    function open(focus) {
      active?.();active=close;
      fields.hidden=false;trigger.setAttribute('aria-expanded','true');
      arrow.replaceChildren(icon('discloseOpen'));
      if(focus)fields.querySelector('input,textarea,select,[aria-pressed=true]')?.focus();
    }
    fields.addEventListener('keydown',e=>{
      if(e.key==='Escape' && !e.isComposing && !fields.querySelector('input:open')){
        e.preventDefault();e.stopPropagation();close(true);
      }
    });
    fields.addEventListener('invalid',e=>{
      if(fields.hidden && e.target===root.closest('form').querySelector(':invalid'))open(false);
    },true);
    trigger.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();open(true);}};
    indicators.push(()=>{
      const set=!!task[key]?.trim();
      mark.style.visibility=set?'visible':'hidden';
      caption.textContent=set?configured:empty;
      trigger.setAttribute('aria-label',caption.textContent+(set?', configured':''));
    });
    close(false);group.append(trigger,fields);root.append(group);
    if(key==='due')showDue=()=>open(false);
    return fields;
  }
  for(const [key,label] of [['start','Start date'],['due','Due date']]) {
    const section=property(key,'setDate','Add '+label.toLowerCase(),'Change '+label.toLowerCase());
    const pair=el('div','task-dates');section.append(pair);
    const {input:date}=dateTimeField(pair,label,'date',task[key]);
    const timeKey=key+'Time';
    const {input:clock,refresh:refreshClock}=dateTimeField(pair,label.replace('date','time'),'time',task[timeKey]);
    function syncClock(){
      clock.disabled=!task[key];
      if(clock.disabled)clock.value='';
      if(clock.validity.valid)task[timeKey]=clock.value;
      refreshClock();
    }
    syncClock();
    const update=()=>{
      // An unfinished native date exposes an empty value. Keep its last
      // valid date in the draft while still accepting an explicit time removal.
      if(date.validity.valid)task[key]=date.value;
      syncClock();
      changed();
    };
    pair.addEventListener('input',update);pair.addEventListener('change',update);
  }
  const options=[{id:'',label:'None'},{id:'Should do'},{id:'Must do'}];
  const importance=choiceGroup('Importance',value=>{
    task.importance=value;
    importance.update(options,value);
    changed();
  });
  importance.update(options,task.importance || '');
  importance.element.classList.add('task-importance-choices');
  for(const [index,option] of options.entries()){
    if(!option.id)continue;
    const mark=el('span','task-importance-mark');
    mark.dataset.importance=option.id;mark.setAttribute('aria-hidden','true');
    importance.element.children[index].prepend(mark);
  }
  property('importance','importance','Set importance','Change importance').append(importance.element);
  const description=field(property('description','description','Add description','Edit description'),
    'Description','textarea',task.description || '');
  description.oninput=()=>{task.description=description.value;changed();};
  function changed() {
    for(const paint of indicators)paint();
    refresh();
  }
  changed();
  if(expandDue)showDue();
  return root;
}

function draftSteps(task,focusStepId) {
  const {root,summary,list,count}=taskChecklist();
  root.open=!!task.steps.length;
  function refresh(){
    count(task.steps.filter(step=>step.text.trim()));
    Array.from(list.children).forEach((row,i)=>{
      const step=task.steps[i];
      row.querySelector('input').setAttribute('aria-description',
        ['Step '+(i+1)+' of '+task.steps.length,step.text.trim()].filter(Boolean).join(' · '));
    });
  }
  const add=button('Add step',()=>insert({text:'',done:false},true),{appearance:'quiet',symbol:'add'});
  function insert(step,fresh) {
    const handle=reorderHandle('Reorder step');
    const check=taskCheck('Step complete',step.done);
    const input=el('textarea','text-input task-step-text');
    if(focusStepId && step.id===focusStepId)input.autofocus=true;
    input.rows=1;
    input.value=step.text;input.required=true;input.placeholder='Describe this step…';input.setAttribute('aria-label','Step text');
    const remove=quietIconCommand('Remove step','removeTaskStep',()=>{
      const index=task.steps.indexOf(step);
      task.steps.splice(index,1);row.remove();refresh();
      (list.children[index]?.querySelector('.task-step-text') || add).focus();
    });
    const row=taskStep(check,input,{handle,remove});
    check.onchange=()=>{step.done=check.checked;refresh();};
    input.oninput=()=>{
      step.text=input.value;input.setCustomValidity(step.text.trim()?'':'Describe this step or remove it.');
      refresh();
    };
    row.addEventListener('invalid',()=>{root.open=true;},true);
    list.append(row);
    if(fresh){task.steps.push(step);input.focus();refresh();}
  }
  for(const step of task.steps)insert(step,false);
  reorderRows(list,'.task-step',(row,index,items)=>{
    const from=items.indexOf(row);
    task.steps.splice(index,0,task.steps.splice(from,1)[0]);
    if(index>from)items[index].after(row);else items[index].before(row);
    refresh();
    row.querySelector('[data-reorder]').focus();
  });
  summary.addEventListener('click',e=>{
    if(!task.steps.length && !root.open){e.preventDefault();root.open=true;insert({text:'',done:false},true);}
  });
  root.append(add);refresh();
  return root;
}

export async function taskEditor(ctx,original={},captureId,context=ctx.dashboardWorkspace,{expandDue=false,focusStepId,signal}={}) {
  const session=ctx.library.session;
  if(original.id && !ctx.allowsTask(original)) throw Error('This task is outside the active Oath.');
  const task=structuredClone(original);
  if(!task.id) task.owner ||= [ctx.oaths.current()?.owner,...ctx.oathOwners(),ctx.workspaces.lastWorkspace(),
    ctx.workspaces.lastFolder()?.split('/').slice(0,2).join('/'),...ctx.library.projects.map(w=>w.path),
    ...ctx.library.resources.map(w=>w.path)].find(path=>path && ctx.allowsPath(path));
  task.steps ||= [];
  if(task.id)task.steps.forEach((s,i)=>{if(!s.id)s.originalIndex=i;});
  const body=el('div','task-form'),card=el('section','task-preview panel content-card');
  const title=el('textarea','text-input type-body task-edit-title');
  title.rows=1;title.autofocus=!focusStepId;title.required=true;title.value=task.title || '';
  title.placeholder='What needs doing?';title.setAttribute('aria-label','Title');
  title.oninput=()=>{
    task.title=title.value.replace(/[\r\n]+/g,' ');
    if(task.title!==title.value)title.value=task.title;
    title.setCustomValidity(task.title.trim()?'':'Give the task a title.');
  };
  title.onkeydown=e=>{if(e.key==='Enter' && !e.isComposing){e.preventDefault();title.form.requestSubmit();}};
  const check=taskCheck('Task complete',task.done);
  const face=taskFace(task,{title,check,owner:context,editLocation:()=>chooseTaskLocation(ctx,task,'Task location',source=>{
    Object.assign(task,source);delete task.missingLocation;delete task.missingOwner;face.location();permissions();
  })});
  check.onchange=()=>{task.done=check.checked;face.refresh();};
  face.row.append(draftSteps(task,focusStepId));card.append(face.row);
  body.append(card,taskProperties(task,face.refresh,expandDue));
  function checkSession() {
    if(ctx.library?.session!==session)throw Error('The library changed. Reopen the task in its library.');
  }
  const actions=[{label:'Cancel',value:false}];
  const visit=new AbortController(),lifetime=signal?AbortSignal.any([signal,visit.signal]):visit.signal;
  const protectedTask=()=>ctx.oaths.current()?.taskIds?.includes(task.id);
  if(task.id && !protectedTask())actions.unshift({label:'Delete task',value:true,appearance:'destructive-entry',run:async()=>{
    if(!await confirmAction('Delete task?',original.title,'Delete',{destructive:true,signal:lifetime}))return false;
    checkSession();await ctx.tasks.remove({id:task.id,expected:original});
  }});
  actions.push({label:task.id?'Save':'Add task',primary:true,value:true,run:()=>{
    checkSession();
    return ctx.tasks.save({...task,captureId,...(task.id?{expected:original}:{})});
  }});
  const answer=showDialog({title:task.id?'Edit task':'Add task',symbol:'windowTask',content:body,actions,signal:lifetime});
  function permissions(){
    const form=body.closest('form');
    if(!form)return;
    if(ctx.library?.session!==session || (task.id && !ctx.allowsTask(original))){
      visit.abort();
      return;
    }
    const allowed=ctx.allowsTask(task);
    form.querySelector('[data-submit-action]').disabled=!allowed;
    const remove=form.querySelector('footer .destructive-entry');
    if(remove)remove.disabled=!allowed || protectedTask();
  }
  permissions();document.addEventListener('itacan-work-updated',permissions);
  try {return await answer;} finally {document.removeEventListener('itacan-work-updated',permissions);}
}
