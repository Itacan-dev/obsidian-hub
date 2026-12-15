import {el,button} from '../ui/elements.js';
import {heatLevel,rollingStart} from './report-projection.js';
import './heatmap.css';

// Both layouts use the same accessible cells, intensity scale and roving keys.
export function createHeatmap(openDay) {
  const heat=el('div','heatmap scroll-measure'),months=el('div','heat-months'),days=el('div','heat-days');
  const weekdays=el('div','heat-weekdays');
  heat.dataset.panelScroll='';
  for (const [i,name] of ['Mon','Wed','Fri'].entries()) {
    const label=el('small','',name);
    label.style.gridRow=i*2+1;
    weekdays.append(label);
  }
  heat.append(months,weekdays,days);
  let dateRange,rows=7,byDay;

  function refresh(year,today,projection,rolling=false,preferredDay) {
    byDay=projection.byDay;
    const first=rolling?rollingStart(today):year+'-01-01',last=rolling?today:year+'-12-31';
    const key=first+'/'+last;
    const wasFocused=days.contains(document.activeElement);
    const selected=preferredDay || days.querySelector('[tabindex="0"]')?.dataset.day;
    if (dateRange!==key) {
      dateRange=key;
      heat.dataset.period=rolling?'rolling':'annual';
      heat.classList.toggle('scrollport',!rolling);
      rows=rolling?5:7;
      months.hidden=weekdays.hidden=rolling;
      months.replaceChildren();
      const fragment=document.createDocumentFragment(),start=new Date(first+'T12:00:00'),end=new Date(last+'T12:00:00');
      let index=rolling?0:(start.getDay()+6)%7;
      for(let i=0;i<index;i++) fragment.append(el('span'));
      for(const date=new Date(start);date<=end;date.setDate(date.getDate()+1)){
        const day=date.toLocaleDateString('sv-SE');
        if(!rolling && date.getDate()===1){
          const month=el('small','',date.toLocaleString(undefined,{month:'short'}));
          month.style.gridColumn=Math.floor(index/7)+1;
          months.append(month);
        }
        index++;
        const cell=button('',()=>byDay.has(day) && openDay(day));
        cell.className='heat-day';cell.dataset.day=day;
        fragment.append(cell);
      }
      heat.style.setProperty('--heat-columns',Math.ceil(index/rows));
      days.replaceChildren(fragment);
    }
    let active,lastAvailable;
    for (const cell of days.querySelectorAll('.heat-day')) {
      const day=cell.dataset.day,records=byDay.get(day) || [];
      cell.dataset.level=heatLevel(records);
      cell.title=day+' · '+(records.length?records.map(r=>r.owner+' '+(r.score??'Unrated')).join(', '):'No progress recorded');
      cell.setAttribute('aria-label',cell.title);
      if (day===today) cell.setAttribute('aria-current','date'); else cell.removeAttribute('aria-current');
      cell.disabled=day>today;
      cell.setAttribute('aria-disabled',String(cell.disabled || !records.length));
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
    const offsets={ArrowDown:1,ArrowUp:-1,ArrowRight:rows,ArrowLeft:-rows};
    if(!(e.key in offsets))return;
    e.preventDefault();
    const cells=[...days.querySelectorAll('button:enabled')];
    cells[Math.max(0,Math.min(cells.length-1,cells.indexOf(e.target)+offsets[e.key]))]?.focus();
  };
  return {root:heat,refresh,activeDay:()=>days.querySelector('[tabindex="0"]')?.dataset.day};
}
