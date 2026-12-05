import {button,el} from '../ui/elements.js';
import {panelHeader} from '../ui/panel-header.js';
import {agendaDays,agendaHeading} from './agenda-dates.js';
import './event-agenda.css';

// Each snapshot describes the currently available external occurrences. Only an
// explicitly complete, ready snapshot can establish that the calendar is empty.
export function eventAgenda(source) {
  const root=el('section','calendar-panel event-agenda panel bounded-panel');
  const body=el('div','event-agenda-list scroll-body');
  body.tabIndex=0;
  body.setAttribute('role','region');
  body.setAttribute('aria-label','Calendar agenda');
  const todayButton=button('Back to today',goToToday,{appearance:'quiet'});
  const header=panelHeader('Calendar',{center:todayButton});
  const inspection=el('div','agenda-full-title');
  inspection.popover='manual';inspection.setAttribute('aria-hidden','true');
  root.append(header.root,body,inspection);
  let groups=[],rows=[],upcoming=[],todayGroup,tail,clockTimer,disposed=false;
  let defaultTop=0,atDefault=true,anchor=null,lastHeight=0,lastWidth=0,motionPosition;
  let renderedDay,renderedZone,lastClock,nextChange;
  const relativeTop=node=>node.getBoundingClientRect().top-body.getBoundingClientRect().top+body.scrollTop;
  const limit=value=>Math.max(0,Math.min(value,body.scrollHeight-body.clientHeight));

  function defaultPosition(){
    if(!todayGroup)return 0;
    const start=relativeTop(todayGroup),height=body.clientHeight;
    // Let Today reach the top even if there are only earlier events on record.
    const remaining=relativeTop(tail)-start;
    tail.style.blockSize=Math.max(0,height-remaining)+'px';
    const first=upcoming[0],second=upcoming[1];
    if(!first)return limit(start);
    const minimumFor=node=>limit(Math.max(start,relativeTop(node)+node.getBoundingClientRect().height-height));
    if(second){
      const position=Math.max(minimumFor(first),minimumFor(second));
      const visible=[first,second].every(node=>{
        const group=node.parentElement;
        const cover=position>=relativeTop(group) ? group.firstElementChild.getBoundingClientRect().height : 0;
        return relativeTop(node)>=position+cover-.5;
      });
      if(visible)return position;
    }
    return minimumFor(first);
  }
  function readAnchor(){
    const top=body.getBoundingClientRect().top;
    const group=groups.find(n=>n.getBoundingClientRect().bottom>top+1);
    if(!group)return null;
    const visibleTop=Math.max(top,group.firstElementChild.getBoundingClientRect().bottom);
    const row=[...group.querySelectorAll('.agenda-event')].find(n=>n.getBoundingClientRect().bottom>visibleTop+.5);
    const node=row || group;
    return {day:group.dataset.day,key:row?.dataset.occurrence,next:row?.nextElementSibling?.dataset.occurrence,
      previous:row?.previousElementSibling?.dataset.occurrence,offset:relativeTop(node)-body.scrollTop};
  }
  function restoreAnchor(saved){
    if(!saved)return;
    const group=groups.find(n=>n.dataset.day===saved.day);
    const siblings=group?[...group.querySelectorAll('.agenda-event')]:[];
    const same=[saved.key,saved.next,saved.previous].map(key=>siblings.find(row=>row.dataset.occurrence===key)).find(Boolean);
    const nearby=group || groups.find(n=>n.dataset.day>saved.day) || groups.at(-1);
    const node=same || nearby;
    if(node)body.scrollTop=relativeTop(node)-saved.offset;
  }
  function hideInspection(){
    if(inspection.matches(':popover-open'))inspection.hidePopover();
  }
  function inspect(){
    const label=document.activeElement;
    if(!body.contains(label) || !label.matches('.agenda-event-title:focus-visible') || label.scrollWidth<=label.clientWidth){
      hideInspection();return;
    }
    const box=label.getBoundingClientRect(),scroll=body.getBoundingClientRect();
    if(box.bottom<=scroll.top || box.top>=scroll.bottom){hideInspection();return;}
    inspection.textContent=label.textContent;
    if(!inspection.matches(':popover-open'))inspection.showPopover();
    const size=inspection.getBoundingClientRect();
    inspection.style.left=Math.max(0,Math.min(box.left,innerWidth-size.width))+'px';
    inspection.style.top=(box.bottom+size.height<=innerHeight ? box.bottom : Math.max(0,box.top-size.height))+'px';
  }
  function remember(){
    atDefault=Math.abs(body.scrollTop-defaultTop)<=1;
    if(atDefault && document.activeElement===todayButton)body.focus({preventScroll:true});
    todayButton.hidden=atDefault || !todayGroup;
    anchor=readAnchor();
    inspect();
  }
  function layout(follow,saved){
    if(!body.clientHeight)return;
    defaultTop=defaultPosition();
    if(follow)body.scrollTop=defaultTop;
    else restoreAnchor(saved);
    lastHeight=body.clientHeight;lastWidth=body.clientWidth;
    remember();
  }
  function goToToday(){
    if(motionPosition)motionPosition={follow:true};
    // Supersede Chromium's in-flight keyboard scroll. An instant jump alone
    // leaves its compositor animation running and can move away from Today.
    body.scrollTo({top:body.scrollTop,behavior:'smooth'});
    layout(true);
  }
  function setExpanded(){
    // WAAPI changes the available scroller height on every frame. Scroll events
    // from intermediate clamps must not change the destination's positioning rule.
    const position=motionPosition || {follow:atDefault,saved:readAnchor()};
    motionPosition=position;
    return ()=>layout(position.follow,position.saved);
  }
  function updateInspectionTargets(){
    for(const row of rows){
      const title=row.lastElementChild;
      if(title.scrollWidth>title.clientWidth){
        title.tabIndex=0;title.title=title.textContent;
      }else{
        title.removeAttribute('tabindex');title.removeAttribute('title');
      }
    }
  }
  function refresh(){
    if(disposed)return;
    const initial=!groups.length,saved=readAnchor();
    const focus=document.activeElement?.closest('.agenda-event');
    const focusKey=focus?.dataset.occurrence,focusDay=focus?.parentElement.dataset.day;
    const now=new Date(),snapshot=source.snapshot();
    const projection=agendaDays(snapshot.status==='disconnected'?[]:snapshot.events || [],now);
    const content=document.createDocumentFragment();
    groups=[];rows=[];upcoming=[];todayGroup=null;tail=null;
    renderedDay=projection.today;renderedZone=now.getTimezoneOffset();lastClock=now.getTime();nextChange=projection.nextChange;
    let message='';
    if(snapshot.status==='disconnected')message='Connect calendar';
    else if(snapshot.status==='unavailable')message='Unable to load events';
    else if(snapshot.status==='loading')message='Loading events…';
    else if(!projection.days.length && snapshot.complete!==true)message='Calendar data is incomplete';
    else if(projection.days.length && snapshot.complete===false)message='Showing available events';
    else if(!projection.days.length)message='No events';
    if(message){
      const status=el('p','agenda-status type-support muted',message);
      status.setAttribute('role','status');
      content.append(status);
    }
    for(const [day,events] of projection.days){
      const group=el('section','agenda-event-day');
      group.dataset.day=day;
      const heading=el('h3','agenda-heading type-section',agendaHeading(day,projection.today));
      if(day===projection.today){
        todayGroup=group;
        heading.setAttribute('aria-current','date');
      }
      group.append(heading);groups.push(group);
      if(!events.length)group.append(el('p','agenda-empty-day type-support muted','No events'));
      for(const event of events){
        const row=el('div','agenda-event'+(event.elapsed?' elapsed':''));
        row.dataset.occurrence=event.key;
        const time=el('span','agenda-time',event.untimed?'–':event.time);
        const title=el('span','agenda-event-title',event.title);
        row.append(time,title);group.append(row);rows.push(row);
        const priority=day===event.first?projection.upcoming.indexOf(event):-1;
        if(priority>=0)upcoming[priority]=row;
      }
      content.append(group);
    }
    if(groups.length){tail=el('div','agenda-tail');tail.setAttribute('aria-hidden','true');content.append(tail);}
    body.replaceChildren(content);
    updateInspectionTargets();
    if(focus && body.isConnected){
      const replacement=rows.find(row=>row.dataset.occurrence===focusKey && row.parentElement.dataset.day===focusDay);
      (replacement?.lastElementChild.hasAttribute('tabindex')?replacement.lastElementChild:body).focus({preventScroll:true});
    }
    layout(initial,saved);
    clearTimeout(clockTimer);
    // Wakes and system clock/zone changes can cross a local day without firing
    // the previously scheduled event boundary. A minute check catches these too.
    clockTimer=setTimeout(checkClock,Math.min(60_000,Math.max(1,nextChange-Date.now())));
  }
  function checkClock(){
    if(disposed)return;
    const now=new Date();
    if(now.getTime()>=nextChange || now.getTime()<lastClock || renderedZone!==now.getTimezoneOffset() || now.toLocaleDateString('sv-SE')!==renderedDay)refresh();
    else{
      lastClock=now.getTime();
      clearTimeout(clockTimer);
      clockTimer=setTimeout(checkClock,Math.min(60_000,nextChange-now.getTime()));
    }
  }
  body.addEventListener('scroll',()=>{
    if(lastHeight===body.clientHeight && lastWidth===body.clientWidth)remember();
  },{passive:true});
  body.addEventListener('focusin',inspect);
  body.addEventListener('focusout',hideInspection);
  body.addEventListener('keydown',event=>{
    if(event.key==='Escape' && inspection.matches(':popover-open')){
      event.preventDefault();event.stopPropagation();hideInspection();
    }
  });
  function resized(){
    updateInspectionTargets();
    if(motionPosition)layout(motionPosition.follow,motionPosition.saved);
    else layout(atDefault,anchor);
  }
  const motion=new MutationObserver(()=>{
    if(!motionPosition)return;
    layout(motionPosition.follow,motionPosition.saved);
    if(!root.hasAttribute('data-panel-moving'))motionPosition=null;
  });
  motion.observe(root,{attributes:true,attributeFilter:['data-panel-moving','data-expanded','data-continuous-closing']});
  const size=new ResizeObserver(resized);
  size.observe(body);
  document.fonts.addEventListener('loadingdone',resized);
  window.addEventListener('focus',checkClock);
  document.addEventListener('visibilitychange',checkClock);
  const unsubscribe=source.subscribe(refresh);
  todayButton.hidden=true;
  refresh();
  return {root,header,setExpanded,goToToday,refresh:checkClock,dispose(){
    disposed=true;unsubscribe();clearTimeout(clockTimer);size.disconnect();motion.disconnect();header.dispose();hideInspection();
    document.fonts.removeEventListener('loadingdone',resized);
    window.removeEventListener('focus',checkClock);document.removeEventListener('visibilitychange',checkClock);
  }};
}
