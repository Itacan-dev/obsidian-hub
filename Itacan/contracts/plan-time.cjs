// A local appointment may have zero, one or two instants. Keep the chosen
// instant alongside its entry zone so travel never moves the appointment.
const formats = new Map();
function partsAt(time, timeZone) {
  let format=formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', {
      timeZone, year:'numeric', month:'2-digit', day:'2-digit',
      hour:'2-digit', minute:'2-digit', hourCycle:'h23'
    });
    formats.set(timeZone,format);
  }
  return Object.fromEntries(format.formatToParts(time).map(part => [part.type,part.value]));
}
function civilDay(time, zone) {
  const p = partsAt(time, zone);
  return `${p.year}-${p.month}-${p.day}`;
}
function localInstants(day, clock, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(clock)) return [];
  const wall = Date.parse(day+'T'+clock+':00Z');
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0,10) !== day) return [];
  const offsets = new Set();
  for (const delta of [-86400000, 0, 86400000]) {
    const instant = wall + delta, p = partsAt(instant,timeZone);
    offsets.add(Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - instant);
  }
  const instants = [];
  for (const offset of offsets) {
    const instant = wall - offset, p = partsAt(instant,timeZone);
    if (`${p.year}-${p.month}-${p.day}` === day && `${p.hour}:${p.minute}` === clock) {
      instants.push(new Date(instant).toISOString());
    }
  }
  return instants.sort();
}
// A rescheduled Plan can have a live assignment and independent historical intervals.
const planKey=p=>p.occurrenceId || (p.finished?p.id+'@'+p.finished:p.id);
module.exports = {civilDay, localInstants, partsAt, planKey};
