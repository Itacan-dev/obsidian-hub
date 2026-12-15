import {el,button,icon,quietIconCommand} from '../ui/elements.js';
import {planDays,planKey,plansOnDay,planStamp,planTitle} from './plan-card.js';

const dateLabel=(day,options)=>new Date(day+'T12:00:00').toLocaleDateString(undefined,options);

export function planSummary(plan,{date,active,onBrowse,onTime,onDelete,deleteLabel}) {
  const root=el('article','plan-summary'),note=plan.note?.trim();
  root.dataset.planKey=planKey(plan);
  const browse=button('',onBrowse,{appearance:'quiet',variant:'plan-browse'});
  browse.append(el(note?'span':'em','',note || 'No note'));
  browse.title=note || 'No note';
  const title=planTitle(plan),status=el('span','plan-summary-status');
  status.setAttribute('role','img');status.setAttribute('aria-label',title);status.title=title;
  root.classList.toggle('is-active',active);
  const finished=plan.reason==='Finished';
  status.classList.toggle('is-finished',finished);
  status.append(icon(finished?'planFinished':plan.finished?'planHistory':active?'panelPlan':'planScheduled'));
  const tools=el('div','plan-summary-tools');tools.append(status);
  if(onDelete)tools.append(quietIconCommand(deleteLabel,'deletePlan',onDelete));
  const meta=el('div','plan-summary-meta type-meta muted');
  const stamp=plan.finished && date===plan.activeDay && date!==plan.day?{...plan,assignedAt:plan.started}:plan;
  meta.append(dateLabel(date,{month:'short',day:'numeric',year:'numeric'}),' · ',planStamp(stamp,onTime));
  browse.setAttribute('aria-description',title+' · '+meta.textContent);
  root.append(browse,tools,meta);
  return {root};
}

// Only the browsing position belongs to this view. The records come from the same
// current, scheduled and historical collections used by Planner.
export function planBrowser(ctx,renderCard,onBrowse) {
  const root=el('div','plan-columns');
  function column(name) {
    const region=el('section','plan-column'),heading=el('h3','type-section',name);
    const list=el('div','plan-column-list scrollport scroll-edge scroll-measure scroll-vertical');
    region.setAttribute('aria-label',name);
    list.dataset.panelScroll='';list.tabIndex=0;
    list.setAttribute('role','region');list.setAttribute('aria-label',name+' Plans');
    heading.tabIndex=-1;region.append(heading,list);root.append(region);
    return {heading,list};
  }
  const earlier=column('Earlier'),center=column('Selected date'),later=column('Later');
  const records=()=>[ctx.plans.current(),...ctx.plans.scheduled(),...ctx.plans.history()].filter(Boolean);
  let day,selectedKey;
  function refresh(initial) {
    if(!day)reset(initial);
    const dates=new Map();
    for(const plan of records())for(const date of planDays(plan)){
      if(!dates.has(date))dates.set(date,[]);
      dates.get(date).push(plan);
    }
    const days=[...dates.keys()].sort(),timed=date=>plansOnDay(dates.get(date) || [],date);
    function select(date,plan) {
      day=date;selectedKey=planKey(plan);onBrowse();
      const card=center.list.querySelector('[data-plan-key="'+CSS.escape(selectedKey)+'"]');
      center.list.scrollTop=0;
      if(card)center.list.scrollTop+=card.getBoundingClientRect().top-center.list.getBoundingClientRect().top;
      center.heading.focus({preventScroll:true});
    }
    function summaries(side,dates,reverse) {
      const fragment=document.createDocumentFragment();
      for(const date of dates){
        const cards=timed(date);
        for(const plan of reverse?cards.reverse():cards){
          fragment.append(renderCard(plan,{date,onBrowse:()=>select(date,plan)}).root);
        }
      }
      if(!dates.length)fragment.append(el('p','empty','No '+side.heading.textContent.toLowerCase()+' Plans.'));
      side.list.replaceChildren(fragment);
    }
    summaries(earlier,days.filter(d=>d<day).reverse(),true);
    summaries(later,days.filter(d=>d>day),false);
    center.heading.textContent=dateLabel(day,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    const cards=timed(day);
    center.list.replaceChildren(...cards.map(plan=>renderCard(plan).root));
    if(!cards.length)center.list.append(el('p','empty','No Plans for this date.'));
  }
  function reset(compact) {
    day=(compact?.finished && compact.activeDay) || compact?.day || new Date().toLocaleDateString('sv-SE');
    selectedKey=compact && planKey(compact);
  }
  function selection() {
    const cards=plansOnDay(records(),day);
    return {day,selected:cards.find(p=>planKey(p)===selectedKey) || cards.find(p=>p===ctx.plans.current()) || cards[0]};
  }
  return {root,refresh,reset,selection,center:center.list};
}
