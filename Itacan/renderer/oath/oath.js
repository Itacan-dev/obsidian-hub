import {quietIconCommand,button,el,icon,report} from '../ui/elements.js';
import {showDialog} from '../ui/dialog.js';
import { checkTarget, field } from '../ui/field.js';
import {choiceGroup} from '../ui/choice.js';
import {selectablePlanCard} from '../plan/plan-card.js';
import {openPlanner} from '../plan/planner.js';
import './oath.css';

const conditions={duration:'Fixed duration',manual:'Until ended',tasks:'Until selected tasks are complete'};
function taskCandidates(ctx,owner) {
  return ctx.tasks.list().filter(t=>!t.done && ctx.tasks.inWorkspace(owner,t));
}
function eligible(ctx,entry) {
  if (entry.missing) return false;
  const task = entry.kind === 'task' && ctx.tasks.find(entry.ref);
  if (entry.kind === 'task' && (!task || task.done || !task.owner)) return false;
  const owner = task ? task.owner : entry.ref.split('/').slice(0,2).join('/');
  return [...ctx.library.projects,...ctx.library.resources,...(ctx.library.extraResources || [])].some(w=>w.path===owner);
}

async function setup(ctx) {
  const selected = new Set();
  let duration = '25', custom = '', previousId;
  while (true) {
    await ctx.reloadWork();
    const plan = ctx.plans.current();
    if (!plan || !ctx.plans.dated()) {
      const next=await showDialog({title:'Make an Oath',symbol:'windowOath',
        description:'Start a Plan and add at least one task, file or workspace to make an Oath.',
        actions:ctx.plans.dated() ? [{label:'Done',value:false},{label:'Open Planner',value:true,primary:true}] : [{label:'Done',value:false}]});
      if (next) await openPlanner(ctx);
      return;
    }
    if (previousId !== plan.id) selected.clear();
    previousId = plan.id;
    for (const id of selected) if (!plan.entries.some(e=>e.id===id && eligible(ctx,e))) selected.delete(id);
    const body = el('div','oath-form');
    const planCard = selectablePlanCard(ctx,plan,{selected,eligible:e=>eligible(ctx,e),onSelect:e=>{
      if (selected.has(e.id)) selected.delete(e.id); else selected.add(e.id);
      update();
    }});
    const choices = choiceGroup('Commitment duration', id=>{duration=id; update();});
    const options = ['25','50','60','Custom'].map(id=>({id,label:id==='Custom' ? id : id+' min'}));
    body.append(planCard,el('h3','type-section','Duration'),choices.element);
    const minutes = field(body,'Custom minutes','number',custom);
    minutes.min=1; minutes.max=60; minutes.step=1;
    minutes.oninput=()=>{custom=minutes.value;update();};
    const hint = el('p','muted');
    body.append(hint);
    const nextStart = ctx.plans.scheduled()[0]?.assignedAt || null;
    const length = ()=>duration==='Custom' ? minutes.valueAsNumber : Number(duration);
    function update() {
      choices.update(options,duration);
      minutes.parentElement.hidden = duration!=='Custom';
      minutes.disabled = duration!=='Custom';
      const size = length();
      const fits = !nextStart || Date.now()+size*60000<=Date.parse(nextStart);
      const ready = selected.size && Number.isInteger(size) && size>=1 && size<=60 && fits;
      hint.textContent = !plan.entries.some(e=>eligible(ctx,e)) ? 'Add an eligible item to the active Plan.' :
        !selected.size ? 'Select at least one Plan item.' :
        !fits && nextStart ? 'The next Plan starts at '+new Date(nextStart).toLocaleTimeString()+'. Choose a shorter commitment.' : '';
      hint.hidden = !hint.textContent;
      const review = body.closest('dialog')?.querySelector('[data-submit-action]');
      if (review) review.disabled = !ready;
    }
    update();
    const make = showDialog({title:'Make an Oath',symbol:'windowOath',content:body,actions:[
      {label:'Cancel',value:false},{label:'Review your Oath',value:true,primary:true}
    ]});
    update();
    if (!await make) return;
    const review = el('div','oath-form oath-review');
    const selectedPlan = {...plan,entries:plan.entries.filter(e=>selected.has(e.id))};
    const reviewed=ctx.oaths.review(plan,[...selected]);
    const estimate=el('small','muted'),places=el('ul','oath-places');
    for (const {owner,folders} of reviewed.workspaces) {
      const place=el('li','',owner);
      if(folders.length)place.append(el('small','muted','Attached: '+folders.join(', ')));
      places.append(place);
    }
    function section(title,symbol,...contents) {
      const region=el('section','oath-terms'),heading=el('h3','type-section');
      heading.append(icon(symbol),title);region.append(heading,...contents);review.append(region);
    }
    section('Selected work','panelPlan',selectablePlanCard(ctx,selectedPlan,{selected,readonly:true}));
    section('Duration','oathDuration',el('p','',length()+(length()===1?' minute':' minutes')+' from the moment you take the Oath.'),estimate);
    section('During the Oath','oathConditions',
      el('p','','Itacan stays fullscreen. Your work is limited to these workspaces and their attached folders.'),places,
      el('p','type-support muted','External shortcuts and links from Itacan are paused. A Regular Oath leaves websites in your browser and system notifications unrestricted.'));
    section('Ending the Oath','oathEnding',
      el('p','','Time fulfills the Oath. You can then keep working Oathbound or choose End Oath to leave. Leaving early requires a confirmed Break.'));
    const pledge=el('blockquote','oath-pledge'),seal=el('span','oath-seal');
    seal.append(icon('oathDeclaration'));
    pledge.append(seal,el('p','','“I solemnly swear that I will do the work, the whole work, and nothing but the work.”'));
    review.append(pledge);
    const terms = {planId:plan.id,expectedRevision:plan.revision || 0,entryIds:[...selected],review:reviewed,minutes:length(),nextStart,operationId:crypto.randomUUID()};
    const updateEnd=()=>{estimate.textContent='If taken now, ends at '+new Date(Date.now()+terms.minutes*60000).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})+'.';};
    updateEnd();
    const clock=setInterval(updateEnd,1000);
    let answer;
    try {
      answer=await showDialog({title:'Review your Oath',symbol:'windowOath',content:review,actions:[
        {label:'Back',value:'back'},{label:'Take the Oath',value:'taken',primary:true,run:()=>ctx.oaths.start(terms)}
      ]});
    } finally {clearInterval(clock);}
    if (answer !== 'back') return;
  }
}

export async function confirmBreak(ctx,{closing=false}={}) {
  const oath=ctx.oaths.current();
  if (!oath) return true;
  const operationId=crypto.randomUUID();
  if (oath.model==='plan-time' && oath.fulfilledAt) {
    if (closing) return true;
    return showDialog({title:'End your Oath?',description:'Your time commitment is fulfilled.',actions:[
      {label:'Continue Oathbound',value:false},{label:'End Oath',value:true,primary:true,run:()=>ctx.oaths.end({id:oath.id,operationId})}
    ]});
  }
  let elapsed=false;
  async function breakNow() {
    try { await ctx.oaths.break({id:oath.id,operationId}); }
    catch(error) {
      await ctx.reloadWork();
      const current=ctx.oaths.current();
      if (current?.id===oath.id && current.fulfilledAt) elapsed=true;
      else if (current || !ctx.oaths.history().some(row=>row.id===oath.id && row.status==='broken')) throw error;
    }
  }
  const answer=await showDialog({title:'Break your Oath?',description:'Ending this commitment early records a broken Oath in your history.',actions:[
    {label:'Break Oath',value:true,appearance:'destructive-entry',run:breakNow},
    {label:'Keep Oath',value:false,primary:true}
  ]});
  if (answer && elapsed && !closing) return confirmBreak(ctx);
  return answer;
}

async function activeDialog(ctx,oath) {
  const body=el('div','oath-form');
  const heading=el('strong','',conditions[oath.condition]);
  const status=el('p','muted');
  const list=el('div','oath-tasks scrollport scroll-measure scroll-vertical');
  const actions=el('div','actions');
  body.append(heading,status,list,actions);
  function changed(operation,data={}) { return operation({id:oath.id,...data}); }
  let rendered='';
  function render() {
    const current=ctx.oaths.current();
    if (current?.id!==oath.id) {
      const finished=ctx.oaths.history().find(r=>r.id===oath.id);
      heading.textContent=finished?'Oath '+finished.status:'This Oath has ended';
      status.textContent=oath.owner;
      list.replaceChildren(); actions.replaceChildren();
      return;
    }
    const deadline=current.restUntil || (current.status==='scheduled' ? current.startsAt : current.endsAt);
    status.textContent=[current.owner,current.status,deadline && new Date(deadline).toLocaleString()].filter(Boolean).join(' · ');
    const tasks=current.taskIds.map(id=>ctx.tasks.find(id));
    const key=JSON.stringify([current.status,tasks.map(t=>[t?.title,t?.done]),ctx.tasks.list().map(t=>t.id)]);
    if(key===rendered)return;
    rendered=key;
    list.replaceChildren();
    for(const t of tasks) {
      const row=el('label','check-line'),check=el('input');
      check.type='checkbox';check.checked=!!t?.done;check.disabled=!t || current.status==='scheduled';
      check.onchange=async()=>{
        check.disabled=true;
        try {await ctx.tasks.setCompleted({id:t.id,done:check.checked});render();}
        catch(error){check.checked=t.done;check.disabled=false;report(error);}
      };
      row.append(checkTarget(check,'span'),el('span','check-caption',t?.title || 'Task unavailable'));list.append(row);
    }
    actions.replaceChildren();
    const candidates=taskCandidates(ctx,current.owner).filter(t=>!current.taskIds.includes(t.id));
    if(candidates.length) {
      const select=el('select','text-input'); select.setAttribute('aria-label','Additional task');
      for(const t of candidates) select.add(new Option(t.title,t.id));
      actions.append(select,button('Add task to Oath',async()=>{await changed(ctx.oaths.addTask,{taskId:select.value});render();}));
    }
    if(current.status==='active' && current.condition==='manual') actions.append(button('End Oath',async()=>{
      const answer=await showDialog({title:'Did you complete the work you swore to do?',actions:[
        {label:'Keep working',value:null},{label:'No',value:false},{label:'Yes',value:true,primary:true}
      ]});
      if(answer===true)await changed(ctx.oaths.end,{fulfilled:true});
      if(answer===false)await confirmBreak(ctx);
      render();
    }));
    if(current.status==='active' && current.condition!=='duration') {
      const minutes=field(actions,'Rest minutes','number',5);minutes.min=1;minutes.max=60;
      actions.append(button('Start rest',async()=>{await changed(ctx.oaths.rest,{minutes:minutes.valueAsNumber});render();}));
    }
    if(current.status==='rest') actions.append(button('Resume now',async()=>{await changed(ctx.oaths.resume);render();}));
    const day=new Intl.DateTimeFormat('sv-SE',{timeZone:current.timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    if(current.status==='scheduled' && day < current.day) actions.append(button('Cancel scheduled Oath',async()=>{await changed(ctx.oaths.cancelScheduled);render();}));
    else actions.append(button('Break Oath',async()=>{await confirmBreak(ctx);render();}));
  }
  render();
  const interval=setInterval(render,1000);
  try {return await showDialog({title:'The Oath',content:body,actions:[{label:'Done',value:true}]});}
  finally {clearInterval(interval);}
}

function dueChoices(ctx) {
  const root=el('section','oath-due scrollport scroll-measure scroll-vertical');
  root.setAttribute('aria-label','Scheduled Plans ready');
  let displayed;
  function refresh() {
    const oath=ctx.oaths.current();
    const due = oath?.fulfilledAt ? ctx.plans.scheduled().filter(p=>Date.parse(p.assignedAt)<=Date.now() && p.deferredOathId!==oath.id) : [];
    root.hidden=!due.length;
    const key=JSON.stringify([oath?.id,due.map(p=>[p.id,p.revision,ctx.plans.access(p)])]);
    if (key===displayed) return;
    displayed=key;
    const fragment=document.createDocumentFragment();
    if(due.length)fragment.append(el('h3','type-section',due.length===1?'A scheduled Plan is ready':'Scheduled Plans are ready'),
      el('p','type-support','Your Oath time is fulfilled. Update to work within the scheduled Plan’s scope, or continue with your current Plan.'));
    for (const plan of due) {
      const line=el('div','oath-due-row');
      line.dataset.planId=plan.id;
      const name=(ctx.plans.access(plan)==='full' && plan.note?.trim()) || 'Scheduled Plan';
      line.append(el('strong','',name+' · '+new Date(plan.assignedAt).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})));
      for (const [label,operation] of [['Update Plan',ctx.oaths.update],['Continue current Plan',ctx.oaths.continue]]) {
        const request={id:oath.id,planId:plan.id,expectedRevision:plan.revision || 0,operationId:crypto.randomUUID()};
        line.append(button(label,async()=>{await operation(request);refresh();}));
      }
      fragment.append(line);
    }
    root.replaceChildren(fragment);
  }
  refresh();
  return {root,refresh};
}

function timeLabel(oath) {
  return oath.fulfilledAt ? 'Fulfilled' : Math.max(0, Math.ceil((Date.parse(oath.endsAt)-Date.now())/60000))+'m';
}

export function openPlanHandoff(ctx,plan) {
  const oath=ctx.oaths.current();
  if(oath?.model==='plan-time' && ctx.plans.scheduled().includes(plan))return timedDialog(ctx,oath,plan.id);
}

async function timedDialog(ctx,oath,selectedId) {
  const body=el('div','oath-form');
  const status=el('p','type-section'), work=el('ul'), controls=el('div','actions');
  const choices=dueChoices(ctx),pending=el('p','type-support muted');
  body.append(status,work,pending,choices.root,controls);
  let last;
  function refresh() {
    const current=ctx.oaths.current();
    if (current?.id!==oath.id) {
      status.textContent='Oath '+(ctx.oaths.history().find(r=>r.id===oath.id)?.status || 'ended');
      work.replaceChildren();controls.replaceChildren();choices.root.replaceChildren();pending.hidden=true;
      return;
    }
    status.textContent=current.fulfilledAt ? 'Fulfilled · continuing Oathbound' : timeLabel(current)+' remaining';
    choices.refresh();
    const selected=selectedId && ctx.plans.scheduled().find(p=>p.id===selectedId);
    const deferred=selected?.deferredOathId===current.id;
    pending.hidden=!selected || (!!current.fulfilledAt && !deferred);
    if(!pending.hidden)pending.textContent='Scheduled Plan · '+new Date(selected.assignedAt).toLocaleString()+
      (deferred?' · Deferred until release':' · Awaiting Oath fulfillment');
    const key=JSON.stringify([current.fulfilledAt,current.focusEntries]);
    if (key===last) return;
    last=key;
    work.replaceChildren(...current.focusEntries.map(e=>el('li',e.missing?'muted':'',e.label+(e.missing?' · Source unavailable':''))));
    if (!current.owners.length) work.append(el('li','muted',current.fulfilledAt ?
      'There are no available focus items. You can return Home or end the Oath.' :
      'There are no available focus items. You can return Home or break the Oath.'));
    const operationId=crypto.randomUUID();
    controls.replaceChildren(current.fulfilledAt ?
      button('End Oath',async()=>{await ctx.oaths.end({id:oath.id,operationId});refresh();},{appearance:'primary'}) :
      button('Break Oath',async()=>{await confirmBreak(ctx);refresh();},{appearance:'destructive-entry'}));
  }
  refresh();
  const timer=setInterval(refresh,1000);
  document.addEventListener('itacan-work-updated',refresh);
  try {
    const answer=showDialog({title:'The Oath',symbol:'windowOath',content:body,actions:[{label:'Done',value:true}]});
    if(selectedId)choices.root.querySelector('[data-plan-id="'+CSS.escape(selectedId)+'"] button')?.focus();
    return await answer;
  }finally {
    clearInterval(timer);
    document.removeEventListener('itacan-work-updated',refresh);
  }
}

export function oathControl(ctx) {
  const root=quietIconCommand('The Oath','oath',async()=>{
    await ctx.reloadWork();
    const oath=ctx.oaths.current();
    if(oath?.model==='plan-time') await timedDialog(ctx,oath);
    else if(oath) await activeDialog(ctx,oath);
    else await setup(ctx);
  });
  root.classList.add('oath-control');
  const status=el('span');
  root.append(status);
  const choices=dueChoices(ctx);
  let timer;
  function refresh() {
    root.hidden=!ctx.library;
    const oath=ctx.oaths.current();
    const timed=oath?.model==='plan-time';
    const value=timed ? timeLabel(oath) : oath?.status || '';
    const label=oath?'The Oath · '+value:'The Oath';
    root.title=label;
    root.setAttribute('aria-label',label);
    status.hidden=!oath;
    status.textContent=value;
    const active = !!oath && oath.status!=='scheduled';
    root.classList.toggle('active',active);
    if (root.parentNode && !choices.root.isConnected) root.after(choices.root);
    choices.refresh();
    clearTimeout(timer);
    if (timed) {
      const now=Date.now();
      const nextStart=ctx.plans.scheduled().map(plan=>Date.parse(plan.assignedAt)).find(at=>at>now);
      const until=Date.parse(oath.endsAt)-now;
      const nextTick=oath.fulfilledAt ? Infinity : now+Math.max(1000,(until%60000)+10);
      const boundary=Math.min(nextStart || Infinity,nextTick);
      if (Number.isFinite(boundary)) timer=setTimeout(()=>{
        if (!oath.fulfilledAt && Date.now()>=Date.parse(oath.endsAt)) ctx.reloadWork().catch(report);
        refresh();
      },Math.min(2147483647,Math.max(20,boundary-Date.now()+10)));
    }
  }
  return {root,refresh};
}
