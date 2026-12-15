import {button,el,icon,quietIconCommand} from '../ui/elements.js';
import {monthDays,moveMonth,moveDate} from './agenda-dates.js';
import './month-navigator.css';

const format=options=>new Intl.DateTimeFormat(undefined,{calendar:'gregory',timeZone:'UTC',...options});
const title=format({month:'long',year:'numeric'}),full=format({dateStyle:'full'});
const weekday=format({weekday:'short'}),weekdayName=format({weekday:'long'});
const number=format({day:'numeric'});
const date=day=>new Date(day+'T00:00:00Z');

// Only a month being explored independently can override the Agenda's actual anchor.
// The focus stop is local to the grid. It never selects an Agenda day on its own.
export function monthNavigator(jump,changed){
  const root=el('nav','month-navigator scrollport scroll-edge scroll-measure scroll-vertical');
  root.setAttribute('aria-label','Month navigator');
  const bar=el('div','month-bar'),heading=el('h3','type-section');
  const previous=quietIconCommand('Previous month','previousPeriod',()=>browse(-1));
  const next=quietIconCommand('Next month','nextPeriod',()=>browse(1));
  const disclosure=button('',()=>{opened=!opened;arrange();},{appearance:'quiet',variant:'month-disclosure'});
  const grid=el('div','month-grid');
  grid.id='months-'+crypto.randomUUID();
  grid.setAttribute('role','grid');
  disclosure.setAttribute('aria-controls',grid.id);
  const names=el('div','month-week type-meta muted');
  names.setAttribute('role','row');
  for(let i=0;i<7;i++){
    const mondayWeek=new Date(Date.UTC(2024,0,1+i));
    const label=el('span','',weekday.format(mondayWeek));
    label.setAttribute('role','columnheader');
    label.setAttribute('aria-label',weekdayName.format(mondayWeek));
    names.append(label);
  }
  bar.append(previous,heading,disclosure,next);
  root.append(bar,grid);
  let projection,viewed,independent,shown,stop,stacked=false,opened=false;
  const cells=new Map();

  function arrange(){
    const collapsed=stacked && !opened;
    const active=document.activeElement;
    disclosure.hidden=!stacked;heading.hidden=stacked;
    previous.hidden=next.hidden=grid.hidden=collapsed;
    disclosure.setAttribute('aria-expanded',String(!collapsed));
    disclosure.setAttribute('aria-label',(collapsed?'Show':'Hide')+' month navigator, '+heading.textContent);
    disclosure.replaceChildren(icon(collapsed?'discloseClosed':'discloseOpen'),heading.textContent);
    if(collapsed && (grid.contains(active) || active===previous || active===next))disclosure.focus({preventScroll:true});
    else if(!stacked && active===disclosure)cells.get(stop)?.focus({preventScroll:true});
  }
  function fit(content,gutter){
    if(!root.offsetWidth)return;
    const style=getComputedStyle(content);
    // Keep at least 22 body em for the Agenda, plus its actual scrollbar.
    const minimum=22*parseFloat(style.fontSize)+gutter;
    const needed=root.getBoundingClientRect().width+parseFloat(getComputedStyle(root).marginInlineEnd)+2*parseFloat(style.columnGap)+
      parseFloat(style.getPropertyValue('--calendar-rule-width'))+minimum;
    const narrow=content.clientWidth<needed;
    if(stacked!==narrow){
      stacked=narrow;
      content.toggleAttribute('data-stacked',stacked);
      arrange();
    }
    revealFocus();
  }
  function rove(day){
    if(!cells.has(day))return;
    if(stop && cells.has(stop))cells.get(stop).tabIndex=-1;
    stop=day;
    cells.get(day).tabIndex=0;
  }
  function revealFocus(){
    const control=cells.get(stop);
    if(!control || document.activeElement!==control || !control.offsetHeight)return;
    const rect=control.getBoundingClientRect();
    const above=rect.top-bar.getBoundingClientRect().bottom;
    const below=rect.bottom-root.getBoundingClientRect().bottom;
    if(above<0)root.scrollTop+=above;
    else if(below>0)root.scrollTop+=below;
  }
  function build(month){
    root.scrollTop=0;
    const first=month+'-01';
    shown=month;
    heading.textContent=title.format(date(first));
    grid.setAttribute('aria-label',heading.textContent);
    previous.disabled=!moveMonth(first,-1);
    next.disabled=!moveMonth(first,1);
    cells.clear();
    grid.replaceChildren(names);
    for(const week of monthDays(first)){
      const line=el('div','month-week');
      line.setAttribute('role','row');
      for(const day of week){
        const cell=el('div');
        cell.setAttribute('role','gridcell');
        if(day){
          const control=button(number.format(date(day)),()=>jump(day),{appearance:'quiet',variant:'month-date'});
          control.dataset.date=day;
          control.tabIndex=-1;
          cells.set(day,control);
          cell.append(control);
        }else cell.setAttribute('aria-hidden','true');
        line.append(cell);
      }
      grid.append(line);
    }
    arrange();
  }
  function paint(cursor){
    if(!projection || !viewed)return;
    const month=independent || viewed.slice(0,7);
    const focused=grid.contains(document.activeElement);
    const replaced=shown!==month;
    if(replaced)build(month);
    // Always use the authorized day groups, excluding Today when it has no entries.
    for(const [day,control] of cells){
      const today=day===projection.today,current=day===viewed;
      const occupied=projection.days.some(([key,entries])=>day===key && entries.length);
      control.classList.toggle('primary',current);
      control.classList.toggle('quiet',!current);
      control.parentElement.setAttribute('aria-selected',String(current));
      if(today)control.setAttribute('aria-current','date');
      else control.removeAttribute('aria-current');
      control.toggleAttribute('data-occupied',occupied);
      control.setAttribute('aria-label',[full.format(date(day)),today && 'Today',current && 'Viewed in Agenda',
        occupied && 'Has entries'].filter(Boolean).join(', '));
    }
    rove(cursor || ((focused || independent) && cells.has(stop)?stop:cells.has(viewed)?viewed:month+'-01'));
    if(focused && replaced)cells.get(stop).focus({preventScroll:true});
  }
  function explore(day){
    independent=day.slice(0,7);
    paint(day);
    changed();
  }
  function browse(amount){
    const day=moveMonth(stop,amount);
    if(day)explore(day);
  }
  grid.addEventListener('focusin',event=>{
    rove(event.target.dataset.date);
    revealFocus();
  });
  grid.addEventListener('keydown',event=>{
    const day=event.target.dataset.date;
    if(!day || event.altKey || event.metaKey || event.ctrlKey)return;
    const target=moveDate(day,event.key,event.shiftKey);
    if(target===undefined)return;
    event.preventDefault();
    if(!target)return;
    if(target.slice(0,7)!==shown)explore(target);
    cells.get(target).focus({preventScroll:true});
  });
  return {root,fit,
    get browsing(){return !!independent;},
    update(next){
      projection=next;
      root.hidden=!next;
      if(next)paint();
      else {
        cells.clear();grid.replaceChildren();
        shown=viewed=independent=stop=null;
      }
    },
    follow(day,deliberate){
      if(!day || (day===viewed && !(deliberate && independent)))return;
      if(deliberate)independent=null;
      viewed=day;
      paint();
    }
  };
}
