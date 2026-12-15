import calendarTime from '../../contracts/calendar-time.cjs';
import {mondayIndex} from '../calendar/month.js';

const weekday=new Intl.DateTimeFormat('en-GB',{weekday:'long',timeZone:'UTC'});
const month=new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'});
const dayMs=86_400_000;

export function civilDay(date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
const utcDay=day=>Date.parse(day+'T00:00:00Z');

export function agendaHeading(day,today) {
  const date=new Date(utcDay(day)),delta=(date.getTime()-utcDay(today))/dayMs;
  if(delta===0)return 'Today';
  if(delta===1)return 'Tomorrow';
  if(delta===-1)return 'Yesterday';
  const name=weekday.format(date);
  if(delta>=2 && delta<=6)return name;
  return name+', '+date.getUTCDate()+' '+month.format(date)+(day.slice(0,4)===today.slice(0,4)?'':' '+day.slice(0,4));
}

export function moveMonth(day,amount){
  const date=new Date(utcDay(day)),number=date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth()+amount+1,0);
  if(date.getUTCFullYear()<0 || date.getUTCFullYear()>9999)return null;
  date.setUTCDate(Math.min(number,date.getUTCDate()));
  return date.toISOString().slice(0,10);
}

export function moveDate(day,key,shift){
  if(key==='PageUp' || key==='PageDown')return moveMonth(day,(key==='PageUp'?-1:1)*(shift?12:1));
  const column=mondayIndex(day);
  const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-column,End:6-column}[key];
  if(typeof offset!=='number')return;
  const time=utcDay(day)+offset*dayMs;
  if(time<utcDay('0000-01-01') || time>utcDay('9999-12-31'))return null;
  return calendarTime.shiftDay(day,offset);
}
