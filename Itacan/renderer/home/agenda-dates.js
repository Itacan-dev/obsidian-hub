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
