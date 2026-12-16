import {el,button} from '../ui/elements.js';
import {mondayIndex,monthDays,weekdayLabels} from '../calendar/month.js';
import {heatLevel} from './report-projection.js';
import './heatmap.css';

const monthName=new Intl.DateTimeFormat(undefined,{calendar:'gregory',timeZone:'UTC',month:'short'});

// Both layouts use the same accessible cells, intensity scale and roving keys.
export function createHeatmap(openDay,{month,contains,decorateDay,localizeYear=false}={}) {
  const heat=el('div','heatmap scroll-measure'),months=el('div','heat-months'),days=el('div','heat-days');
  const weekdays=el('div','heat-weekdays');
  heat.dataset.panelScroll='';
  heat.append(months,weekdays,days);
  let dateRange,byDay;

  function dayCell(day) {
    if(!day){
      const gap=el('span');
      gap.setAttribute('aria-hidden','true');
      return gap;
    }
    const cell=button('',()=>openDay(day,byDay.has(day)));
    cell.className='heat-day';cell.dataset.day=day;
    return cell;
  }
  function buildMonth(first) {
    heat.style.removeProperty('--heat-columns');
    for(const name of weekdayLabels){
      const label=el('span','',name.short);
      label.setAttribute('aria-label',name.long);
      weekdays.append(label);
    }
    days.replaceChildren(...monthDays(first).flat().map(dayCell));
  }
  function buildYear(first) {
    for (const [i,name] of ['Mon','Wed','Fri'].entries()) {
      const label=el('small','',localizeYear?weekdayLabels[i*2].short:name);
      if(localizeYear)label.setAttribute('aria-label',weekdayLabels[i*2].long);
      label.style.gridRow=i*2+1;
      weekdays.append(label);
    }
    const fragment=document.createDocumentFragment(),date=new Date(first+'T00:00:00Z');
    let index=mondayIndex(first);
    for(let i=0;i<index;i++) fragment.append(dayCell(null));
    const year=date.getUTCFullYear();
    for(;date.getUTCFullYear()===year;date.setUTCDate(date.getUTCDate()+1)){
      if(date.getUTCDate()===1){
        const month=el('small','',monthName.format(date));
        month.style.gridColumn=Math.floor(index/7)+1;
        months.append(month);
      }
      index++;
      fragment.append(dayCell(date.toISOString().slice(0,10)));
    }
    heat.style.setProperty('--heat-columns',Math.ceil(index/7));
    days.replaceChildren(fragment);
  }
  function refresh(year,today,projection,monthly=false,preferredDay) {
    byDay=projection.byDay;
    const key=monthly?(month || today.slice(0,7)):String(year).padStart(4,'0');
    const wasFocused=days.contains(document.activeElement);
    const selected=preferredDay || days.querySelector('[tabindex="0"]')?.dataset.day;
    if (dateRange!==key) {
      dateRange=key;
      heat.dataset.period=monthly?'monthly':'annual';
      heat.classList.toggle('scrollport',!monthly);
      months.hidden=monthly;
      months.replaceChildren();weekdays.replaceChildren();
      if(monthly)buildMonth(key+'-01');
      else buildYear(key+'-01-01');
    }
    let active,lastAvailable;
    for (const cell of days.querySelectorAll('.heat-day')) {
      const day=cell.dataset.day,records=byDay.get(day) || [];
      cell.dataset.level=heatLevel(records);
      cell.disabled=day>today || !!contains && !contains(day);
      const description=day>today?'Future date · Reporting unavailable':cell.disabled?'Outside this phase':records.length?
        'View progress report'+(records.length>1?'s':'')+' · '+records.map(r=>r.owner+' '+(r.score??'Unrated')).join(', '):'Create progress report';
      cell.title=day+' · '+description;
      cell.setAttribute('aria-label',cell.title);
      if (day===today) cell.setAttribute('aria-current','date'); else cell.removeAttribute('aria-current');
      cell.setAttribute('aria-disabled',String(cell.disabled));
      decorateDay?.(cell,day,records);
      cell.tabIndex=-1;
      if(!cell.disabled){
        lastAvailable=cell;
        if(day===selected) active=cell;
      }
    }
    active||=lastAvailable;
    if(active) {
      active.tabIndex=0;
      if(wasFocused && !days.contains(document.activeElement)) active.focus({preventScroll:true});
    }
  }
  days.addEventListener('focusin',e=>{
    if(!e.target.dataset.day)return;
    days.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');
    e.target.tabIndex=0;
  });
  days.onkeydown=e=>{
    const monthly=heat.dataset.period==='monthly';
    const offsets=monthly?{ArrowDown:7,ArrowUp:-7,ArrowRight:1,ArrowLeft:-1}:{ArrowDown:1,ArrowUp:-1,ArrowRight:7,ArrowLeft:-7};
    if(!(e.key in offsets))return;
    e.preventDefault();
    const cells=[...days.querySelectorAll('button:enabled')];
    const index=cells.indexOf(e.target)+offsets[e.key];
    cells[monthly?index:Math.max(0,Math.min(cells.length-1,index))]?.focus();
  };
  return {root:heat,refresh,activeDay:()=>days.querySelector('[tabindex="0"]')?.dataset.day};
}
