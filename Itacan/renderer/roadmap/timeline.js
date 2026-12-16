import {button,el,icon,quietIconCommand,report} from '../ui/elements.js';
import {menu,menuTrigger} from '../ui/menu.js';
import {heatLevel} from '../progress/report-projection.js';
import {formatDate,phaseStatus} from './dates.js';
import {
  adjusted,clamp,dayAt,drill,intervals,markerGroups,monthAt,navigate,ordinal,
  placedBar,viewport
} from './timeline-geometry.js';
import './timeline.css';

const scales=[[0,'Entire project','All'],[84,'12 weeks','12w'],[28,'4 weeks','4w'],[14,'2 weeks','2w'],[-1,'Month','1mo']];
const monthName=new Intl.DateTimeFormat(undefined,{calendar:'gregory',timeZone:'UTC',month:'short'});
const month=n=>monthName.format(new Date(dayAt(n)+'T00:00:00Z'));
const fullRange=(a,b)=>a===b?formatDate(a):formatDate(a)+' – '+formatDate(b);
const phaseRange=p=>p.end?fullRange(p.start,p.end):formatDate(p.start)+' · Open';
const gestureThreshold=5;
const minimumTickSpacing=26;
const percent=n=>n+'%';

function command(label,action,name,key=name,symbol){
  const node=button(label,action,{appearance:'quiet',variant:'rm-'+name,symbol});
  node.dataset.rmFocus=key;
  return node;
}
function describe(node,label){
  node.setAttribute('aria-label',label);
  node.title=label;
  return node;
}
function timeslot(name,label){
  const row=el('div','rm-line rm-'+name),track=el('div','rm-plot');
  label.classList.add('rm-rail');
  row.append(label,track);
  return {row,track};
}
function paintBar(bar,item,view){
  const geometry=placedBar(item,view);
  if(!geometry)return;
  bar.style.left='min('+percent(geometry.left)+', 100% - var(--rm-min-bar))';
  bar.style.width=percent(geometry.width);
  bar.classList.toggle('rm-unbounded',!item.end);
  return geometry;
}

// The axis, markers, duration bars and evidence use the same unreserved plot.
// Only the month captions share their row with the range menu.
function axisLabels(track,grid,view,today,choose){
  const {left,right,days,pos}=view;
  const selector=track.querySelector('.rm-range');
  const width=track.clientWidth;
  const room=width-selector.offsetWidth-parseFloat(getComputedStyle(track).columnGap);
  const title=el('div','rm-months');
  track.append(title);
  const stride=Math.max(1,Math.ceil(days/30/(room/73)));
  const unit=stride>6?12*Math.ceil(stride/12):stride;
  const spans=[];
  for(let n=left;n<right;){
    const end=Math.min(right,monthAt(n,unit));
    const x=pos(n)*width/100;
    const edge=Math.min(room,pos(end)*width/100);
    if(n>left){
      const line=el('i','rm-month-line');
      line.style.left=percent(pos(n));grid.append(line);
    }
    const last=spans.at(-1);
    if(last&&edge-x<56){last.end=end;last.edge=edge}
    else if(last&&last.edge-last.x<56){last.end=end;last.edge=edge}
    else spans.push({start:n,end,x,edge});
    n=end;
  }
  for(const [index,{start,end,x,edge}] of spans.entries()){
    if(edge<=x)continue;
    const a=dayAt(start),b=dayAt(end-1),year=a.slice(0,4);
    const single=a.slice(0,7)===b.slice(0,7);
    let text=month(start);
    if(!single){
      text=end-start>335?year+(year===b.slice(0,4)?'':'–'+b.slice(0,4)):text+'–'+month(end-1);
    }else if(!index||days<100||a.slice(5,7)==='01')text+=' '+year;
    const control=command(text,()=>choose(single?{zoom:-1,center:a}:drill(start,end)),'month','month:'+a);
    describe(control,'Show '+(single?month(start)+' '+year:fullRange(a,b)));
    control.style.left=x+'px';control.style.width=(edge-x)+'px';
    title.append(control);
    if(control.scrollWidth>control.clientWidth){
      control.textContent=single?month(start):year;
    }
  }
  const now=ordinal(today);
  const inside=now>=left&&now<right;
  const step=[1,2,4,7,14,28].find(n=>n*width/days>=minimumTickSpacing&&(days<=32||n>=7));
  function tick(n,current){
    const x=pos(n+.5);
    const label=el('span','rm-tick'+(current?' rm-current-tick':''),String(+dayAt(n).slice(-2)));
    label.style.left=percent(x);track.append(label);
    if(!current&&step>=7){
      const line=el('i','rm-week-line');
      line.style.left=percent(x);grid.append(line);
    }
  }
  const monday=(8-new Date(dayAt(left)+'T00:00:00Z').getUTCDay())%7;
  if(step) {
    for(let n=left+(step>=7?monday:0);n<right;n+=step){
      const x=pos(n+.5)*width/100;
      if(x<9||x>width-9||inside&&Math.abs(now-n)*width/days<minimumTickSpacing)continue;
      tick(n,false);
    }
    if(inside)tick(now,true);
  }else{
    const first=dayAt(left).slice(0,4),last=dayAt(right-1).slice(0,4);
    const years=el('span','rm-tick',first===last?first:first+' – '+last);
    years.style.left='50%';track.append(years);
  }
  if(inside){
    const marker=el('i','rm-today-line');
    marker.style.left=percent(pos(now+.5));
    grid.append(marker);
  }
}

function milestones(track,view,api){
  const width=track.clientWidth;
  const measure=document.createElement('canvas').getContext('2d');
  measure.font=getComputedStyle(track).font;
  const clusters=markerGroups(api.milestones,view,width,text=>measure.measureText(text).width);
  const create=describe(command('',()=>api.newMilestone(),'set-target'),'Set a milestone on the timeline');
  create.dataset.gesture='target';
  track.append(create);
  let lanes=1;
  for(const group of clusters){
    const {items,x,lane,left,size}=group;
    const item=items[0],many=items.length>1,done=items.every(m=>m.achieved);
    const caption=many?items.length+' milestones':item.title;
    const detail=m=>m.title+' · '+formatDate(m.start)+(m.achieved?' · Reached'+(m.achievedDay?' '+formatDate(m.achievedDay):''):' · Pending');
    const control=command('',()=>{
      if(!many)return api.milestone(control,item);
      menu(control,items.map(m=>({label:detail(m),run:()=>api.milestone(control,m)})),{name:'Milestones'});
    },'marker','target:'+item.id);
    if(many)menuTrigger(control);
    else {control.dataset.gesture='milestone';control.dataset.id=item.id}
    describe(control,many?caption+' · '+items.map(detail).join(' · '):detail(item));
    control.style.left=x+'px';
    control.style.setProperty('--lane',lane);
    control.classList.toggle('rm-reached',done);
    const label=el('span','rm-caption',caption);
    label.style.left='calc(50% + '+(left-x)+'px)';
    label.style.width=size+'px';
    control.append(el('span','rm-diamond'),label);
    track.append(control);
    lanes=Math.max(lanes,lane+1);
  }
  track.style.setProperty('--lanes',lanes);
  if(!clusters.length)track.append(command('Set a milestone',()=>api.newMilestone(),'add-target','new-milestone','roadmapAdd'));
}

function phaseRow(item,view,api,choose){
  const status=phaseStatus(item,api.today);
  const word=item.finished?'Finished':{past:'Past',current:'Current',future:'Upcoming'}[status];
  const text=item.title+' · '+word+' · '+phaseRange(item);
  const open=()=>api.openHistory({phaseId:item.id});
  const name=describe(command('',open,'phase-name','phase:'+item.id),text);
  const label=el('span','rm-name-text');
  label.append(el('span','rm-name-title',item.title),el('small','',word+(!item.end?' · Open':'')));
  name.append(el('span','rm-phase-dot'),label);
  const more=menuTrigger(quietIconCommand('Manage '+item.title,'roadmapOptions',()=>api.phaseMenu(more,item)));
  more.dataset.rmFocus='options:'+item.id;
  const cap=el('div','rm-cap');
  cap.append(name,more);
  const {row,track}=timeslot('phase-row',cap);
  row.dataset.status=status;
  row.style.setProperty('--hue',api.hues.get(item.id));
  const bar=describe(command('',open,'phase-bar','bar:'+item.id),text);
  const geometry=paintBar(bar,item,view);
  if(geometry){
    bar.dataset.gesture='phase';bar.dataset.id=item.id;
    bar.append(el('span','rm-paint'));
    for(const edge of ['start','end']){
      if(!geometry[edge+'Grip'])continue;
      const grip=el('span','rm-grip');
      grip.dataset.edge=edge;
      bar.append(grip);
    }
    track.append(bar);
  }else{
    const later=ordinal(item.start)>=view.right;
    const locate=quietIconCommand('Show '+text,later?'nextPeriod':'previousPeriod',
      ()=>choose({center:later?item.start:item.end},'phase:'+item.id));
    locate.classList.add('rm-locate');
    locate.classList.toggle('rm-later',later);
    locate.dataset.rmFocus='locate:'+item.id;
    track.append(locate);
  }
  return row;
}

function historyStrip(track,view,api,choose){
  const {history,state,today}=api;
  const bins=intervals(view,track.clientWidth);
  const buttons=[];
  for(const [a,end] of bins){
    const first=dayAt(a),last=dayAt(end-1),single=first===last;
    const entries=single?history.byDay.get(first)||[]:history.between(first,last);
    const count=new Set(entries.map(e=>e.day)).size;
    const saved=entries.find(e=>e.kind==='report')?.report;
    const other=entries.some(e=>e.kind!=='report');
    const cell=command('',()=>{
      if(!single)return choose(drill(a,end),'range');
      if(!entries.length)return api.log(first);
      api.openHistory({day:first});
    },'bin','bin:'+first);
    cell.dataset.day=first;
    cell.dataset.through=last;
    cell.disabled=first>today;
    if(single&&first===today)cell.setAttribute('aria-current','date');
    const target=el('span','rm-cell');
    let meaning;
    if(single){
      if(saved){
        const level=heatLevel([saved]);
        target.dataset.level=level;
        target.style.backgroundColor='var(--heat-'+level+')';
        target.append(icon('logProgress'));
        if(!level)target.dataset.badge=saved.score===0?'zero':'unrated';
      }
      if(other)target.append(el('span','rm-work-dot'));
      meaning=saved?'Report · '+(saved.score==null?'Unrated':'Rating '+saved.score)+(other?' and other work':''):
        other?'Recorded work':'Log progress';
    }else{
      meaning=count+' recorded '+(count===1?'day':'days')+(saved?' · Includes a report':'');
      if(count){
        target.append(String(count));
        const marks=el('span','rm-marks');
        if(saved)marks.append(el('i','rm-report-mark'));
        if(other)marks.append(el('i','rm-work-dot'));
        target.append(marks);
      }
    }
    describe(cell,fullRange(first,last)+' · '+(cell.disabled?'Future':meaning));
    cell.style.flexBasis=percent(view.pos(end)-view.pos(a));
    cell.classList.toggle('rm-dense',(end-a)*track.clientWidth/view.days<32);
    cell.tabIndex=-1;
    cell.append(target);track.append(cell);
    if(!cell.disabled)buttons.push(cell);
  }
  const active=buttons.find(c=>c.dataset.day===state.selectedDay)||buttons.at(-1);
  if(active)active.tabIndex=0;
  track.onfocusin=e=>{
    for(const cell of buttons)cell.tabIndex=cell===e.target?0:-1;
    state.selectedDay=e.target.dataset.day;
  };
  track.onkeydown=e=>{
    const i=buttons.indexOf(e.target);
    const n={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:buttons.length-1}[e.key];
    if(n===undefined)return;
    e.preventDefault();
    buttons[clamp(n,0,buttons.length-1)]?.focus();
  };
}

function gestures(root,api,view){
  let drag,suppress=false;
  const itemById=new Map(api.items.map(item=>[item.id,item]));
  const day=e=>{
    const bounds=drag.track.getBoundingClientRect();
    return view.left+clamp(Math.floor((e.clientX-bounds.left)*view.days/bounds.width),0,view.days-1);
  };
  function cancel(){
    const t=drag;
    if(!t)return;
    drag=null;suppress=true;
    t.life.abort();
    t.control.classList.remove('rm-moving');
    if(t.control.hasPointerCapture(t.id))t.control.releasePointerCapture(t.id);
    t.preview?.remove();t.tip?.remove();
  }
  function preview(e){
    const t=drag;
    if(!t||e.pointerId!==t.id)return;
    if(!t.moved&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<gestureThreshold)return;
    t.moved=true;
    const n=day(e);
    const point=t.kind==='target'||t.kind==='milestone';
    if(!t.preview){
      t.control.classList.add('rm-moving');
      t.preview=el('span',point?'rm-trial-target':'rm-trial-phase');
      t.tip=el('span','rm-drag-tip');
      t.track.append(t.preview,t.tip);
    }
    t.next=t.item?adjusted(t.item,t.kind,t.origin,n,api.today):
      {start:dayAt(Math.min(n,t.origin)),end:dayAt(Math.max(n,t.origin))};
    const item=t.next;
    let message;
    if(point){
      const target=t.item?ordinal(item.start):n;
      t.preview.style.left=percent(view.pos(target+.5));
      message=formatDate(dayAt(target));
    }else{
      paintBar(t.preview,item,view);
      const rows=api.history.between(item.start,item.end);
      message=phaseRange(item)+' · '+(rows.some(row=>row.uncertain)?'at least ':'')+
        rows.length+(rows.length===1?' entry':' entries');
    }
    t.tip.textContent=message;
    t.tip.style.left=clamp(e.clientX-t.track.getBoundingClientRect().left-t.tip.offsetWidth/2,0,
      t.track.clientWidth-t.tip.offsetWidth)+'px';
  }
  function release(e){
    const t=drag;
    if(!t||t.id!==e.pointerId)return;
    preview(e);
    const target=dayAt(day(e));
    cancel();
    if(!api.allowed()||!root.isConnected)return;
    if(t.kind==='target')return api.newMilestone(target);
    if(t.kind==='draw')return api.newPhase(t.next?.start??dayAt(t.origin),t.next?.end);
    if(!t.moved){suppress=false;return}
    if(t.item.start!==t.next.start||t.item.end!==t.next.end)api.move(t.item,t.next).catch(report);
  }
  root.onpointerdown=e=>{
    if(drag||!e.isPrimary||e.button!==0)return;
    suppress=false;
    const control=e.target.closest('[data-gesture]');
    if(!control||!api.allowed())return;
    const kind=e.target.dataset.edge||control.dataset.gesture;
    const track=control.closest('.rm-plot');
    const life=new AbortController(),listen={signal:life.signal};
    drag={kind,control,track,id:e.pointerId,x:e.clientX,y:e.clientY,item:itemById.get(control.dataset.id),life};
    drag.origin=day(e);
    control.setPointerCapture(e.pointerId);
    control.addEventListener('pointermove',preview,listen);
    control.addEventListener('pointerup',release,listen);
    control.addEventListener('lostpointercapture',cancel,listen);
    control.addEventListener('pointercancel',cancel,listen);
    window.addEventListener('blur',cancel,listen);
    window.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel()}
    },{...listen,capture:true});
  };
  const block=e=>{
    if(suppress&&e.detail&&e.target.closest('[data-gesture]')){
      e.preventDefault();e.stopPropagation();
    }
  };
  root.addEventListener('click',block,true);
  return ()=>{cancel();root.onpointerdown=null;root.removeEventListener('click',block,true)};
}

export function timelineView(api){
  const {state,today}=api;
  const root=el('div','rm-timeline scrollport scroll-measure');
  root.setAttribute('role','region');root.dataset.panelScroll='';
  let width,disposeGestures,dead=false;
  const activeKey=()=>root.contains(document.activeElement)?document.activeElement.dataset.rmFocus:null;
  function paint(focus){
    if(dead||!root.isConnected||!root.clientWidth)return;
    disposeGestures?.();
    const view=viewport(api);
    const {zoom=0,center=today}=state;
    const description=fullRange(dayAt(view.left),dayAt(view.right-1));
    root.setAttribute('aria-label','Project timeline · '+description);
    function choose(patch,key='range'){
      if(dead||!root.isConnected||!api.allowed())return;
      Object.assign(state,patch);
      paint(key);
    }
    const sheet=el('div','rm-sheet'),grid=el('div','rm-grid');
    grid.setAttribute('aria-hidden','true');
    const nav=el('div','rm-nav');
    nav.setAttribute('role','group');nav.setAttribute('aria-label','Timeline navigation');
    for(const direction of [-1,0,1]){
      const key=['earlier','today','later'][direction+1];
      const jump=()=>choose(direction?navigate(view,zoom,direction):{center:today,zoom:zoom||28},key);
      const control=direction?quietIconCommand(direction<0?'Earlier dates':'Later dates',
        direction<0?'previousPeriod':'nextPeriod',jump):command('Today',jump,'today');
      control.dataset.rmFocus=key;
      nav.append(control);
    }
    const axis=timeslot('axis',nav);
    const [,label,short]=scales.find(([value])=>value===zoom)||[zoom,zoom+' days','Range'];
    const range=menuTrigger(command('',()=>menu(range,scales.map(([value,name])=>({
      label:name,checked:value===zoom,run:()=>choose({zoom:value,center:value?center:today})
    })),{name:'Time range'}),'range'));
    describe(range,'Time range · '+label);
    range.append(el('span','rm-long',label),el('span','rm-short',short),icon('discloseOpen'));
    axis.track.append(range);
    const marks=timeslot('milestones',el('h3','type-section','Milestones'));
    const draw=timeslot('drawing',command('New phase',()=>api.newPhase(),'new-phase','new-phase','roadmapAdd'));
    const brush=describe(command('',()=>api.newPhase(),'draw'),'Select phase dates');
    brush.dataset.gesture='draw';draw.track.append(brush);
    const all=command('All history',()=>api.openHistory(),'all');
    all.append(icon('discloseClosed'));
    const history=timeslot('activity',all);
    sheet.append(grid,axis.row,marks.row,el('h3','rm-phases type-section','Phases'));
    for(const item of api.phases)sheet.append(phaseRow(item,view,api,choose));
    sheet.append(draw.row,history.row);
    root.replaceChildren(sheet);
    width=root.clientWidth;
    axisLabels(axis.track,grid,view,today,choose);
    milestones(marks.track,view,api);
    historyStrip(history.track,view,api,choose);
    disposeGestures=gestures(root,api,view);
    root.scrollTop=state.top||0;root.scrollLeft=state.left||0;
    if(focus){
      const target=[...root.querySelectorAll('[data-rm-focus]')].find(node=>node.dataset.rmFocus===focus&&!node.disabled);
      (target||range).focus({preventScroll:true});
    }
  }
  root.onscroll=()=>{state.top=root.scrollTop;state.left=root.scrollLeft};
  const observer=new ResizeObserver(()=>{if(width!==root.clientWidth)paint(activeKey())});
  root.restore=()=>{paint(activeKey());observer.observe(root)};
  root.dispose=()=>{dead=true;observer.disconnect();disposeGestures?.();root.onscroll=null};
  return root;
}
