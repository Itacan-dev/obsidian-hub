const {randomUUID} = require('node:crypto');
const {localInstants,partsAt} = require('../contracts/plan-time.cjs');
const {validDay,shiftDay} = require('../contracts/calendar-time.cjs');

const canonicalInstant = value => typeof value==='string' && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString()===value;

function validEvent(event) {
  if (!event || typeof event.id!=='string' || !event.id ||
      !Number.isSafeInteger(event.revision) || event.revision<0 ||
      typeof event.title!=='string' || !event.title.trim() ||
      [event.location,event.description].some(value=>value!==undefined && typeof value!=='string')) return false;
  const {allDay,start,end,timeZone}=event;
  if (allDay===true) return timeZone===undefined && validDay(start) && validDay(end) && start<end;
  if (allDay!==false || !canonicalInstant(start) || !canonicalInstant(end) ||
      Date.parse(start)>=Date.parse(end) || typeof timeZone!=='string' || !timeZone) return false;
  try { partsAt(Date.parse(start),timeZone); return true; }
  catch { return false; }
}

function endpoint(value,zone) {
  const {day,time,instant}=value || {};
  const choices=typeof day==='string' && typeof time==='string' ? localInstants(day,time,zone) : [];
  if (!choices.length) throw Error('Choose a valid local event date and time.');
  if (instant===undefined && choices.length===1) return choices[0];
  if (!choices.includes(instant)) throw Error('Choose the applicable clock offset for this event time.');
  return instant;
}

function eventRange(data,previous) {
  if (data.allDay===true) {
    const {startDay,endDay}=data;
    if (!validDay(startDay) || !validDay(endDay) || endDay<startDay)
      throw Error('Choose a valid first and last day for the event.');
    return {allDay:true,start:startDay,end:shiftDay(endDay,1)};
  }
  if (data.allDay!==false) throw Error('Choose a timed or all-day event.');
  // Edits retain the entry zone, even when the device has moved since creation.
  const timeZone=previous?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (data.timeZone!==undefined && data.timeZone!==timeZone)
    throw Error('The event time zone changed. Review the entered times.');
  const start=endpoint(data.start,timeZone),end=endpoint(data.end,timeZone);
  if (Date.parse(end)<=Date.parse(start)) throw Error('The event must end after it starts.');
  return {allDay:false,start,end,timeZone};
}

function eventAction(state,action,data) {
  if (!['create','edit','delete'].includes(action)) throw Error('Unknown event action.');
  const index=action==='create' ? -1 : state.events.findIndex(event=>event.id===data.id);
  const previous=state.events[index];
  if (action!=='create') {
    if (!previous || previous.revision!==data.expectedRevision)
      throw Error('This event changed or was deleted. Reopen it before retrying.');
    if (action==='delete') {
      state.events.splice(index,1);
      return;
    }
  }
  if (typeof data.title!=='string' || !data.title.trim()) throw Error('Give the event a title.');
  const event={id:previous?.id ?? randomUUID(),revision:previous ? previous.revision+1 : 0,
    title:data.title.trim(),...eventRange(data,previous)};
  for (const key of ['location','description']) {
    if (data[key]===undefined) continue;
    if (typeof data[key]!=='string') throw Error('Enter text for the event '+key+'.');
    if (data[key].trim()) event[key]=data[key];
  }
  if (previous) state.events[index]=event;
  else state.events.push(event);
}

module.exports={eventAction,validEvent};
