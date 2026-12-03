import {el,button} from '../ui/elements.js';
import './heatmap.css';

function momentum(scores) {
  const positive=scores.filter(s=>s>0).sort((a,b)=>b-a);
  if (!positive.length) return 0;
  const [best,...rest]=positive;
  return best+(4-best)*0.5*(1-rest.reduce((product,s)=>product*(1-s/4),1));
}

export function createHeatmap(openDay) {
  let renderedYear;
  const heat=el('div','heatmap'),months=el('div','heat-months'),days=el('div','heat-days');
  const weekdays=el('div','heat-weekdays');
  for (const [i,name] of ['Mon','Wed','Fri'].entries()) {
    const label=el('small','',name);
    label.style.gridRow=i*2+1;
    weekdays.append(label);
  }
  heat.append(months,weekdays,days);
  function refresh(year,now,reports){
    const scores=new Map();
    for(const r of reports) {
      if(!scores.has(r.day))scores.set(r.day,[]);
      scores.get(r.day).push(r);
    }
    function paint(cell) {
      const day=cell.dataset.day,reports=scores.get(day) || [];
      cell.dataset.level=Math.round(momentum(reports.map(r=>r.score)));
      cell.title=day+' · '+(reports.length?reports.map(r=>r.owner+' '+(r.score??'Unrated')).join(', '):'No progress recorded');
      cell.setAttribute('aria-label',cell.title);
    }
    if(renderedYear===year && days.dataset.today===now) {
      for(const cell of days.querySelectorAll('.heat-day'))paint(cell);
      return;
    }
    days.dataset.today=now;
    renderedYear=year;
    months.replaceChildren();days.replaceChildren();
    const start=new Date(year,0,1,12),offset=(start.getDay()+6)%7;
    for(let i=0;i<offset;i++)days.append(el('span'));
    const yearDays=new Date(year,1,29).getMonth()===1?366:365;
    months.style.gridTemplateColumns='repeat('+Math.ceil((yearDays+offset)/7)+',minmax(0,1fr))';
    let last, index=offset;
    for(const date=new Date(start);date.getFullYear()===year;date.setDate(date.getDate()+1)){
      const day=date.toLocaleDateString('sv-SE');
      if(date.getDate()===1){
        const month=el('small','',date.toLocaleString(undefined,{month:'short'}));
        month.style.gridColumn=Math.floor(index/7)+1;
        months.append(month);
      }
      index++;
      const cell=button('',()=>openDay(day));
      cell.className='heat-day';cell.dataset.day=day;paint(cell);
      cell.disabled=day>now;cell.tabIndex=-1;
      if(!cell.disabled)last=cell;
      days.append(cell);
    }
    if(last)last.tabIndex=0;
  }
  function focusDay(target) {
    days.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');target.tabIndex=0;
  }
  days.onfocusin=e=>{if(e.target.dataset.day)focusDay(e.target);};
  days.onkeydown=e=>{
    const offsets={ArrowDown:1,ArrowUp:-1,ArrowRight:7,ArrowLeft:-7};
    if(!(e.key in offsets))return;
    e.preventDefault();const cells=[...days.querySelectorAll('button:enabled')];
    cells[Math.max(0,Math.min(cells.length-1,cells.indexOf(e.target)+offsets[e.key]))]?.focus();
  };
  return {root:heat,refresh};
}
