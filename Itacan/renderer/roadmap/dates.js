// Civil keys carry no time zone. UTC here is just arithmetic and formatting.
const short = new Intl.DateTimeFormat(undefined,{timeZone:'UTC',calendar:'gregory',day:'numeric',month:'short'});
const full = new Intl.DateTimeFormat(undefined,{timeZone:'UTC',calendar:'gregory',day:'numeric',month:'short',year:'numeric'});
const instant=day=>new Date(day+'T00:00:00Z');
export const formatDay=day=>short.format(instant(day));
export const formatDate=day=>full.format(instant(day));
export function previousDay(day){
  const value=instant(day);
  value.setUTCDate(value.getUTCDate()-1);
  return value.toISOString().slice(0,10);
}
export function rangeText({start,end}){
  if(!end)return formatDay(start)+' →';
  if(start===end)return formatDay(start);
  return (start.slice(0,4)===end.slice(0,4)?short:full).formatRange(instant(start),instant(end));
}
export function phaseStatus(phase,today){
  if(phase.finished || phase.end && phase.end<today)return 'past';
  return phase.start>today?'future':'current';
}
