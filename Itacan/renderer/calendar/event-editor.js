import calendarTime from '../../contracts/calendar-time.cjs';
import clock from '../../contracts/plan-time.cjs';
import {el} from '../ui/elements.js';
import {dateTimeField,field,offsetOptions} from '../ui/field.js';
import {confirmAction,showDialog} from '../ui/dialog.js';

const deviceZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;

function details(body,event,range) {
  body.tabIndex=0;
  body.setAttribute('role','region');
  body.setAttribute('aria-label','Event information');
  const values=el('dl','event-details');
  function row(name,value) {
    values.append(el('dt','type-control muted',name),el('dd','',value));
  }
  function point({day,time,instant}) {
    const offset=new Intl.DateTimeFormat('en-GB',{timeZone:event.timeZone,timeZoneName:'longOffset'})
      .formatToParts(new Date(instant)).find(p=>p.type==='timeZoneName').value;
    return day+' · '+time+' '+offset;
  }
  row('Title',event.title);
  row('All day',event.allDay?'Yes':'No');
  row('Start',event.allDay?range.startDay:point(range.start));
  row(event.allDay?'End (inclusive)':'End',event.allDay?range.endDay:point(range.end));
  if(!event.allDay)row('Time zone',event.timeZone);
  if(event.location)row('Location',event.location);
  if(event.description)row('Description',event.description);
  body.append(values);
}

// The native controls hold the draft, including partial segments. A hidden
// clock survives a mode toggle but has no part in validating a civil range.
function endpoint(body,name,initial,allDay,zone) {
  const pair=el('div','date-time-pair');
  body.append(pair);
  const {input:date}=dateTimeField(pair,name+' date','date',initial.day);
  const {input:time,refresh}=dateTimeField(pair,name+' time','time',initial.time);
  const offset=field(body,name+' offset','select','',[]);
  date.required=true;
  time.required=true;
  let previous;
  function update() {
    const civil=allDay.checked;
    time.closest('.field').hidden=civil;
    time.disabled=civil || !date.value;
    if(!date.value && !date.validity.badInput)time.value='';
    refresh();
    const key=JSON.stringify([civil,date.value,time.value,zone()]);
    if(key===previous)return;
    const choices=!time.disabled && time.value ? clock.localInstants(date.value,time.value,zone()) : [];
    offsetOptions(offset,choices,zone(),previous===undefined?initial.instant:undefined);
    offset.disabled=choices.length<2;
    offset.required=!offset.disabled;
    previous=key;
  }
  pair.addEventListener('input',update);
  pair.addEventListener('change',update);
  update();
  function point() {
    update();
    if(!offset.value) {
      if(!offset.disabled)throw Error('Choose the '+name.toLowerCase()+' offset for this repeated hour.');
      throw Error(name+' time does not exist on this date in '+zone()+'. Choose another time.');
    }
    return {day:date.value,time:time.value,instant:offset.value};
  }
  return {date,update,point};
}

function eventFields(body,event,range) {
  const title=field(body,'Title','text',event?.title);
  title.autofocus=true;
  title.required=true;
  title.oninput=()=>title.setCustomValidity(title.value.trim()?'':'Give the event a title.');
  const allDay=field(body,'All day','checkbox');
  allDay.checked=range.allDay;
  allDay.closest('.field').classList.add('event-all-day','check-line');
  const hint=el('p','muted');
  body.append(hint);
  let zone=event?.timeZone || deviceZone();
  const start=endpoint(body,'Start',range.start || {day:range.startDay},allDay,()=>zone);
  const end=endpoint(body,'End',range.end || {day:range.endDay},allDay,()=>zone);
  const location=field(body,'Location','text',event?.location);
  const description=field(body,'Description','textarea',event?.description);
  description.rows=3;
  function update() {
    const device=deviceZone();
    hint.hidden=!allDay.checked && zone===device;
    hint.textContent=allDay.checked?'The end date is included.':'Times in '+zone+' · Device time zone is '+device;
    start.update();end.update();
  }
  allDay.onchange=update;
  update();
  for(const input of [title,location])input.onkeydown=e=>{
    if(e.key==='Enter' && !e.isComposing){e.preventDefault();input.form.requestSubmit();}
  };
  body.oninput=()=>{title.form.querySelector('.form-error').textContent='';};
  function read() {
    const text={title:title.value,location:location.value,description:description.value};
    if(allDay.checked) {
      if(end.date.value<start.date.value)throw Error('End date must be on or after the start date.');
      return {...text,allDay:true,startDay:start.date.value,endDay:end.date.value};
    }
    if(!event?.timeZone && zone!==deviceZone()) {
      zone=deviceZone();update();
      throw Error('Your time zone changed to '+zone+'. Review both times before saving.');
    }
    const first=start.point(),last=end.point();
    if(Date.parse(last.instant)<=Date.parse(first.instant))throw Error('End time must be after the start of the event.');
    return {...text,allDay:false,timeZone:zone,start:first,end:last};
  }
  return {read,update};
}

export async function eventEditor(ctx,id,stillHere=()=>true) {
  const session=ctx.library?.session;
  function checkSession() {
    if(!session || ctx.library?.session!==session)throw Error('The library changed. Reopen the event in its library.');
  }
  checkSession();
  await ctx.reloadWork();
  checkSession();
  if(!stillHere())return;
  const event=id===undefined?null:ctx.events.find(id);
  if(id!==undefined && !event)throw Error('This event was deleted. Reopen Calendar.');
  const editable=ctx.events.canChange();
  if(!editable && !event)throw Error('Events are read-only during an active Oath.');
  const today=clock.civilDay(Date.now(),deviceZone());
  const range=event?calendarTime.eventRangeInput(event):{allDay:false,startDay:today,endDay:today};
  const body=el('div','event-form');
  const visit=new AbortController();
  const {signal}=visit;
  const actions=[];
  const target=event && {id:event.id,expectedRevision:event.revision};
  const attempts=new Map();
  async function submit(action,data) {
    checkSession();
    await ctx.reloadWork();
    checkSession();
    if(signal.aborted || !ctx.events.canChange())throw Error('Events are read-only during an active Oath.');
    // Preserve the exact terms through a lost acknowledgement. The library
    // checks the receipt before the original revision on a committed retry.
    const signature=JSON.stringify([action,data]);
    if(!attempts.has(signature))attempts.set(signature,crypto.randomUUID());
    await ctx.events[action]({...data,operationId:attempts.get(signature)});
    checkSession();
  }
  let draft;
  if(editable) {
    draft=eventFields(body,event,range);
    if(event)actions.push({label:'Delete',appearance:'destructive-entry',value:true,run:async()=>{
      if(!await confirmAction('Delete event?','“'+event.title+'” will be deleted from every date.',
        'Delete',{destructive:true,signal}))return false;
      await submit('remove',target);
    }});
    actions.push({label:'Cancel',value:false},{label:event?'Save':'Add event',value:true,primary:true,
      run:()=>submit(event?'edit':'create',{...target,...draft.read()})});
  } else {
    details(body,event,range);
    actions.push({label:'Close',value:false});
  }
  function checkScope() {
    if(ctx.library?.session!==session || (editable && !ctx.events.canChange()))visit.abort();
    else draft?.update();
  }
  document.addEventListener('itacan-work-updated',checkScope);
  if(draft)window.addEventListener('focus',draft.update);
  try {
    return await showDialog({title:editable?(event?'Edit event':'Add event'):'Event details',
      symbol:'windowEvent',content:body,actions,signal});
  } finally {
    document.removeEventListener('itacan-work-updated',checkScope);
    if(draft)window.removeEventListener('focus',draft.update);
    visit.abort();
  }
}
