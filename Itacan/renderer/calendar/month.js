import calendarTime from '../../contracts/calendar-time.cjs';

// Calendar and Progress both lay out local civil dates in Monday-first weeks.
// UTC is only the calculator, so even a day with a clock change has one slot.
const weekday=width=>new Intl.DateTimeFormat(undefined,{calendar:'gregory',timeZone:'UTC',weekday:width});
const short=weekday('short'),long=weekday('long');
export const weekdayLabels=Array.from({length:7},(_,i)=>{
  const date=new Date(Date.UTC(2024,0,1+i));
  return {short:short.format(date),long:long.format(date)};
});

export const mondayIndex=day=>(new Date(day+'T00:00:00Z').getUTCDay()+6)%7;
export function monthDays(first){
  const end=new Date(first+'T00:00:00Z');
  end.setUTCMonth(end.getUTCMonth()+1,0);
  const count=end.getUTCDate(),skip=mondayIndex(first);
  return Array.from({length:Math.ceil((skip+count)/7)},(_,week)=>
    Array.from({length:7},(_,column)=>{
      const offset=week*7+column-skip;
      return offset<0 || offset>=count ? null : calendarTime.shiftDay(first,offset);
    }));
}
