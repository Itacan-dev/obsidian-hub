// Timed occurrences carry absolute instants. All-day occurrences carry civil
// dates with an exclusive end. The renderer groups both in the device calendar.
const weekday=new Intl.DateTimeFormat('en-GB',{weekday:'long',timeZone:'UTC'});
const month=new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'});
const alphabet=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
const dayMs=86_400_000;

export function civilDay(date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
const utcDay=day=>Date.parse(day+'T00:00:00Z');
const advance=(day,count)=>new Date(utcDay(day)+count*dayMs).toISOString().slice(0,10);
const validDay=day=>typeof day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(utcDay(day)) && advance(day,0)===day;

export function agendaHeading(day,today) {
  const date=new Date(utcDay(day)),delta=(date.getTime()-utcDay(today))/dayMs;
  if(delta===0)return 'Today';
  if(delta===1)return 'Tomorrow';
  if(delta===-1)return 'Yesterday';
  const name=weekday.format(date);
  if(delta>=2 && delta<=6)return name;
  return name+', '+date.getUTCDate()+' '+month.format(date)+(day.slice(0,4)===today.slice(0,4)?'':' '+day.slice(0,4));
}

function occurrence(event,now,today) {
  if(!event || !event.id || typeof event.title!=='string')return;
  const key=JSON.stringify([event.accountId || '',event.calendarId || '',event.id]);
  if(event.allDay){
    if(!validDay(event.start) || !validDay(event.end) || event.end<=event.start)return;
    return {key,title:event.title,first:event.start,last:advance(event.end,-1),untimed:true,
      upcoming:event.start>today,elapsed:event.end<=today};
  }
  if(![event.start,event.end].every(value=>typeof value==='string' && /(?:Z|[+-]\d\d:\d\d)$/i.test(value)))return;
  const start=Date.parse(event.start),end=Date.parse(event.end);
  if(!Number.isFinite(start) || !Number.isFinite(end) || end<start)return;
  const time=new Date(start),first=civilDay(time),last=civilDay(new Date(end===start?start:end-1));
  return {key,title:event.title,first,last,start,end,untimed:first!==last,upcoming:start>now,elapsed:end<=now,
    time:String(time.getHours()).padStart(2,'0')+':'+String(time.getMinutes()).padStart(2,'0')};
}

export function agendaDays(events,now) {
  const today=civilDay(now),unique=new Map(),groups=new Map();
  const midnight=new Date(now);midnight.setHours(24,0,0,0);
  let nextChange=midnight.getTime();
  for(const event of events){
    const item=occurrence(event,now.getTime(),today);
    if(item)unique.set(item.key,item);
  }
  for(const event of unique.values()){
    for(const boundary of [event.start,event.end])
      if(boundary>now && boundary<nextChange)nextChange=boundary;
    for(let day=event.first;day<=event.last;day=advance(day,1)){
      if(!groups.has(day))groups.set(day,[]);
      groups.get(day).push(event);
      if(day===event.last)break;
    }
  }
  if(groups.size && !groups.has(today))groups.set(today,[]);
  for(const entries of groups.values())entries.sort((a,b)=>Number(a.untimed)-Number(b.untimed) ||
    (a.untimed?0:a.start-b.start) || alphabet.compare(a.title,b.title) || (a.key<b.key?-1:a.key>b.key?1:0));
  // Spanning timed appointments have real start instants even though their
  // display rows sit below the timed section. Date-only starts have no hour.
  const upcoming=[...unique.values()].filter(item=>item.upcoming).sort((a,b)=>a.first.localeCompare(b.first) ||
    (a.start??Infinity)-(b.start??Infinity) || alphabet.compare(a.title,b.title) || (a.key<b.key?-1:a.key>b.key?1:0)).slice(0,2);
  return {today,days:[...groups].sort(([a],[b])=>a.localeCompare(b)),nextChange,upcoming};
}
