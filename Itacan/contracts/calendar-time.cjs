const {partsAt}=require('./plan-time.cjs');

function validDay(day) {
  if (typeof day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const value=new Date(day+'T00:00:00Z');
  return Number.isFinite(+value) && value.toISOString().slice(0,10)===day;
}

// UTC components here are a civil calendar calculator, never an appointment.
function shiftDay(day,amount) {
  const value=new Date(day+'T00:00:00Z');
  value.setUTCDate(value.getUTCDate()+amount);
  if (value.getUTCFullYear()>9999 || value.getUTCFullYear()<0) throw Error('Event date is outside the supported range.');
  return value.toISOString().slice(0,10);
}

// Return the editor's inclusive final date, or both exact offset choices for a
// timed record. A repeated hour survives a round trip without a new guess.
function eventRangeInput({allDay,start,end,timeZone}) {
  if (allDay) return {allDay,startDay:start,endDay:shiftDay(end,-1)};
  function point(instant) {
    const p=partsAt(Date.parse(instant),timeZone);
    return {day:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute,instant};
  }
  return {allDay,timeZone,start:point(start),end:point(end)};
}
module.exports={validDay,shiftDay,eventRangeInput};
