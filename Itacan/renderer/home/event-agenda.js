import {button,el,icon} from '../ui/elements.js';
import {panelHeader} from '../ui/panel-header.js';
import {agendaHeading} from './agenda-dates.js';
import {monthNavigator} from './month-navigator.js';
import './event-agenda.css';

const zone=now=>Intl.DateTimeFormat().resolvedOptions().timeZone+':'+now.getTimezoneOffset();

export function eventAgenda({create,symbols,project,open,canOpen}) {
  const root=el('section','calendar-panel event-agenda panel bounded-panel');
  const body=el('div','calendar-agenda event-agenda-list scroll-body scrollport scroll-edge');
  body.tabIndex=0;
  body.setAttribute('role','region');
  body.setAttribute('aria-label','Calendar agenda');
  const todayButton=button('Back to today',goToToday,{appearance:'quiet'});
  const header=panelHeader('Calendar',{center:todayButton,create});
  const inspection=el('div','agenda-full-title');
  inspection.popover='manual';inspection.setAttribute('aria-hidden','true');
  const content=el('div','calendar-content'),month=monthNavigator(jump,updateReturn);
  const divider=el('div','calendar-divider');
  divider.setAttribute('aria-hidden','true');
  content.append(month.root,divider,body);
  root.append(header.root,content,inspection);
  let temporary,lastTop=0,lastGutter;
  let groups=[],rows=[],upcoming=[],todayGroup,tail,clockTimer,disposed=false;
  let defaultTop=0,atDefault=true,anchor=null,lastHeight=0,lastWidth=0,motionPosition;
  let rendered,renderedZone,lastClock,nextChange;
  const relativeTop=node=>node.getBoundingClientRect().top-body.getBoundingClientRect().top+body.scrollTop;
  const limit=value=>Math.max(0,Math.min(value,body.scrollHeight-body.clientHeight));

  function defaultPosition(){
    if(!todayGroup)return 0;
    const start=relativeTop(todayGroup),height=body.clientHeight;
    // Today can reach the top even with only earlier entries on record.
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
  function identity(row){
    const index=rows.indexOf(row);
    return {key:row.dataset.occurrence,next:rows[index+1]?.dataset.occurrence,previous:rows[index-1]?.dataset.occurrence};
  }
  function findRow(saved){
    for(const key of [saved.key,saved.next,saved.previous]){
      if(!key)continue;
      const row=rows.find(node=>node.dataset.occurrence===key);
      if(row)return row;
    }
  }
  function readAnchor(){
    if(!body.clientHeight)return null;
    const top=body.getBoundingClientRect().top;
    const group=groups.find(n=>n.getBoundingClientRect().bottom>top+1);
    if(!group)return null;
    const visibleTop=Math.max(top,group.firstElementChild.getBoundingClientRect().bottom);
    const row=[...group.querySelectorAll('.agenda-entry')].find(n=>n.getBoundingClientRect().bottom>visibleTop+.5);
    return {day:group.dataset.day,...(row && identity(row)),atHeading:Math.abs(relativeTop(group)-body.scrollTop)<=1,
      offset:relativeTop(row || group)-body.scrollTop};
  }
  function restoreAnchor(saved){
    if(!saved || !tail)return;
    const row=findRow(saved);
    const group=groups.find(n=>n.dataset.day>=saved.day) || groups.at(-1);
    // At a date jump the heading is flush, even if its height changes with type or density.
    // Keep an existing row anchor when records above that row change.
    const aligned=saved.atHeading && (!row || row===group?.querySelector('.agenda-entry'));
    const top=aligned?relativeTop(group):relativeTop(row || group)-saved.offset;
    // A taller viewport can otherwise clamp a late browsing position.
    if(top>body.scrollHeight-body.clientHeight)tail.style.blockSize=Math.max(0,top+body.clientHeight-relativeTop(tail))+'px';
    body.scrollTop=top;
  }
  function hideInspection(){
    if(inspection.matches(':popover-open'))inspection.hidePopover();
    inspection.textContent='';
  }
  function inspect(){
    const row=document.activeElement;
    const label=row?.querySelector('.agenda-title');
    if(!label || !body.contains(row) || !row.matches(':focus-visible') || label.scrollWidth<=label.clientWidth){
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
  function updateReturn(){
    const hidden=!todayGroup || (atDefault && !(root.hasAttribute('data-expanded') && month.browsing));
    if(hidden && document.activeElement===todayButton)body.focus({preventScroll:true});
    todayButton.hidden=hidden;
  }
  function remember(deliberate=false){
    lastTop=body.scrollTop;
    atDefault=Math.abs(lastTop-defaultTop)<=1;
    anchor=readAnchor();
    month.follow(anchor?.day,deliberate);
    updateReturn();
    inspect();
  }
  function layout(follow,saved,deliberate=false){
    if(!content.clientHeight)return;
    // The shared lane borrows panel padding. Count only the width it costs
    // the Agenda, so the 720 px reading measure and stack boundary stay fixed.
    const style=getComputedStyle(body);
    const gutter=Math.round(body.offsetWidth-body.clientWidth+parseFloat(style.paddingInlineEnd)+parseFloat(style.marginInlineEnd));
    if(gutter!==lastGutter){
      lastGutter=gutter;
      content.style.setProperty('--agenda-scrollbar',gutter+'px');
    }
    month.fit(content,gutter);
    if(!body.clientHeight)return;
    defaultTop=defaultPosition();
    if(follow)body.scrollTop=defaultTop;
    else restoreAnchor(saved);
    lastHeight=body.clientHeight;lastWidth=body.clientWidth;
    remember(deliberate);
  }
  function discardEmpty(){
    if(!temporary)return;
    groups.splice(groups.indexOf(temporary),1);
    temporary.remove();
    temporary=null;
  }
  function insertEmpty(day){
    const group=el('section','agenda-day');
    group.dataset.day=day;
    group.append(el('h3','agenda-heading type-section',agendaHeading(day,todayGroup.dataset.day)),
      el('p','agenda-empty-day type-support muted','No entries'));
    const index=groups.findIndex(n=>n.dataset.day>day);
    (groups[index] || tail).before(group);
    groups.splice(index<0?groups.length:index,0,group);
    temporary=group;
  }
  function jump(day){
    if(!todayGroup)return;
    body.scrollTo({top:body.scrollTop,behavior:'smooth'});
    discardEmpty();
    if(!groups.some(group=>group.dataset.day===day))insertEmpty(day);
    const saved={day,offset:0};
    if(motionPosition)motionPosition={follow:false,saved};
    layout(false,saved,true);
  }
  function goToToday(){
    if(motionPosition)motionPosition={follow:true};
    // Supersede Chromium's in-flight keyboard scroll. An instant jump alone
    // leaves its compositor animation running and can move away from Today.
    body.scrollTo({top:body.scrollTop,behavior:'smooth'});
    discardEmpty();
    layout(true,null,true);
  }
  function setExpanded(){
    // WAAPI changes the available scroller height on every frame. Scroll events
    // from intermediate clamps must not change the destination's positioning rule.
    const position=motionPosition || {follow:atDefault,saved:readAnchor() || anchor};
    motionPosition=position;
    return ()=>layout(position.follow,position.saved);
  }
  function entryButton(entry){
    const status=entry.overdue?'Overdue':entry.continuation?'Continued':
      entry.reason || ({active:'Active',due:'Due',deferred:'Deferred'})[entry.status];
    const label=entry.time || (entry.allDay?'All day':'–');
    const permitted=canOpen(entry);
    const description=[{event:'Event',plan:'Plan',task:'Task deadline'}[entry.kind],entry.title,
      entry.time || (entry.allDay?'All day':''),status,entry.elapsed?'Elapsed':'',
      permitted?'':'Details unavailable during this Oath'].filter(Boolean).join(', ');
    const row=button('',async()=>{
      if(!permitted || !row.isConnected)return;
      const saved=identity(row);
      try {await open(entry.kind,entry);}
      finally {
        if(body.isConnected && document.activeElement===document.body && !document.querySelector('dialog[open]'))
          (findRow(saved) || body).focus({preventScroll:true});
      }
    },{appearance:'quiet',variant:'agenda-entry type-body'});
    row.dataset.occurrence=entry.key;
    row.dataset.kind=entry.kind;
    if(entry.elapsed || entry.status==='historical')row.classList.add('elapsed');
    if(entry.overdue)row.classList.add('overdue');
    if(entry.status==='active')row.classList.add('active');
    if(!permitted)row.setAttribute('aria-disabled','true');
    row.setAttribute('aria-label',description);
    row.title=description;
    row.append(el('span','agenda-time',label),icon(symbols[entry.kind]),el('span','agenda-title',entry.title));
    if(status)row.append(el('span','agenda-state type-support',status));
    return row;
  }
  function render(projection){
    const signature=JSON.stringify(projection && [projection.today,projection.days]);
    if(signature===rendered)return;
    rendered=signature;
    const initial=!groups.length,saved=readAnchor() || anchor;
    const extra=temporary?.dataset.day;
    temporary=null;
    month.update(projection);
    const focus=body.contains(document.activeElement) && document.activeElement.closest('.agenda-entry');
    const focused=focus && identity(focus);
    hideInspection();
    const fragment=document.createDocumentFragment();
    if(todayGroup)size.unobserve(todayGroup.firstElementChild);
    groups=[];rows=[];upcoming=[];todayGroup=null;tail=null;
    create.disabled=!projection;
    if(!projection){
      const status=el('p','agenda-status type-support muted','Calendar unavailable');
      status.setAttribute('role','status');
      fragment.append(status);
    }
    for(const [day,entries] of projection?.days || []){
      const group=el('section','agenda-day');
      group.dataset.day=day;
      const heading=el('h3','agenda-heading type-section',agendaHeading(day,projection.today));
      if(day===projection.today){
        todayGroup=group;
        heading.setAttribute('aria-current','date');
        // Density and type can change row geometry without resizing the viewport.
        size.observe(heading,{box:'border-box'});
      }
      group.append(heading);groups.push(group);
      if(!entries.length)group.append(el('p','agenda-empty-day type-support muted','No entries'));
      for(const entry of entries){
        const row=entryButton(entry);
        group.append(row);rows.push(row);
        if(entry.upcoming && upcoming.length<2)upcoming.push(row);
      }
      fragment.append(group);
    }
    if(groups.length){tail=el('div','agenda-tail');tail.setAttribute('aria-hidden','true');fragment.append(tail);}
    body.replaceChildren(fragment);
    if(extra && projection && !groups.some(group=>group.dataset.day===extra))insertEmpty(extra);
    if(focused && body.isConnected)(findRow(focused) || body).focus({preventScroll:true});
    layout(initial,saved);
  }
  function unavailable(){
    clearTimeout(clockTimer);
    nextChange=null;
    render(null);
  }
  function schedule(){
    clearTimeout(clockTimer);
    clockTimer=setTimeout(checkClock,Math.min(60_000,Math.max(1,nextChange-Date.now())));
  }
  function refresh(){
    if(disposed)return;
    const now=new Date(),projection=project(now);
    if(!projection)return unavailable();
    lastClock=+now;renderedZone=zone(now);nextChange=projection.nextChange;
    render(projection);
    schedule();
  }
  // This clock only repaints. Plan transitions and Oath reconciliation remain
  // with the main process, including after a delayed wake.
  function checkClock(){
    if(disposed || !nextChange)return;
    const now=new Date();
    if(+now>=nextChange || +now<lastClock || renderedZone!==zone(now))refresh();
    else {lastClock=+now;schedule();}
  }
  body.addEventListener('scroll',()=>{
    // Layout and refresh write the actual (possibly clamped) offset to lastTop.
    // Only a new scroll in a settled viewport ends independent month browsing.
    if(motionPosition || lastHeight!==body.clientHeight || lastWidth!==body.clientWidth || body.scrollTop===lastTop)return;
    const saved=readAnchor();
    if(temporary && saved && saved.day!==temporary.dataset.day){
      discardEmpty();
      layout(false,saved,true);
    }else remember(true);
  },{passive:true});
  body.addEventListener('focusin',inspect);
  body.addEventListener('focusout',hideInspection);
  body.addEventListener('keydown',event=>{
    if(event.target===body && event.key==='Tab' && !event.shiftKey && root.hasAttribute('data-expanded')){
      const top=body.getBoundingClientRect().top;
      // After the final entry, offer the nearest preceding row instead of wrapping to the first.
      const first=rows.find(row=>row.getBoundingClientRect().top>=Math.max(top,row.parentElement.firstChild.getBoundingClientRect().bottom)-1);
      const target=first || rows.at(-1);
      if(target){event.preventDefault();target.focus();}
    }
    if(event.key==='Escape' && inspection.matches(':popover-open')){
      event.preventDefault();event.stopPropagation();hideInspection();
    }
  });
  function resized(){
    if(motionPosition)layout(motionPosition.follow,motionPosition.saved);
    // Showing Back to today can wrap the header. Inspecting a month must not scroll the list.
    else layout(atDefault && !month.browsing,anchor);
  }
  const motion=new MutationObserver(()=>{
    if(!motionPosition)return;
    layout(motionPosition.follow,motionPosition.saved);
    if(!root.hasAttribute('data-panel-moving'))motionPosition=null;
  });
  motion.observe(root,{attributes:true,attributeFilter:['data-panel-moving','data-expanded','data-continuous-closing']});
  const size=new ResizeObserver(resized);
  size.observe(body);
  size.observe(content);
  size.observe(month.root);
  document.fonts.addEventListener('loadingdone',resized);
  window.addEventListener('focus',checkClock);
  document.addEventListener('visibilitychange',checkClock);
  todayButton.hidden=true;
  return {root,header,setExpanded,goToToday,refresh,unavailable,dispose(){
    disposed=true;clearTimeout(clockTimer);size.disconnect();motion.disconnect();header.dispose();hideInspection();
    document.fonts.removeEventListener('loadingdone',resized);
    window.removeEventListener('focus',checkClock);document.removeEventListener('visibilitychange',checkClock);
  }};
}
