// A day is a Gregorian calendar slot. Use UTC only for arithmetic, never to
// convert the writer's recorded civil date into a new local day.
const DAY=86400000;
export const ordinal=iso=>Date.parse(iso+'T00:00:00Z')/DAY;
const first=ordinal('0001-01-01'),last=ordinal('9999-12-31');
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const dayAt=n=>new Date(clamp(n,first,last)*DAY).toISOString().slice(0,10);

export function monthAt(n,offset=0){
  const value=new Date(n*DAY);
  value.setUTCMonth(value.getUTCMonth()+offset,1);
  return clamp(value.getTime()/DAY,first,last+1);
}

// The exclusive right boundary puts the last civil day fully inside the plot.
export function viewport({items,today,history,state}){
  const {zoom=0,center=today}=state;
  const anchor=ordinal(center);
  let left,right;
  if(zoom===0){
    let a=ordinal(today),b=a;
    for(const item of items){
      a=Math.min(a,ordinal(item.start));
      b=Math.max(b,ordinal(item.end||item.start));
    }
    const rows=history.dated;
    if(rows.length){
      a=Math.min(a,ordinal(rows.at(-1).day));
      b=Math.max(b,ordinal(rows[0].day));
    }
    // Keep an edge diamond clear of the rail even on very long projects.
    const pad=b-a>365?Math.ceil((b-a)*.015):0;
    left=monthAt(Math.max(a-pad,first));
    right=monthAt(Math.min(b+pad,last),1);
  }else if(zoom===-1){
    left=monthAt(anchor);
    right=monthAt(anchor,1);
  }else{
    left=clamp(anchor-Math.floor(zoom/2),first,last+1-zoom);
    right=left+zoom;
  }
  const days=right-left;
  return {left,right,days,pos:n=>100*(n-left)/days};
}

export function navigate(view,zoom,delta){
  const {left,right,days}=view;
  if(!zoom){
    const center=days<84?left+Math.floor(days/2)+delta*42:delta<0?left+42:right-42;
    return {zoom:84,center:dayAt(center)};
  }
  if(zoom===-1)return {zoom,center:dayAt(monthAt(left,delta))};
  return {zoom,center:dayAt(left+Math.floor(days/2)+delta*Math.floor(days/2))};
}

// Keep every selected day reachable, including 29–31 and both ends of a
// multi-year interval. Long overview buckets become a temporary closer view.
export function drill(start,end){
  const length=end-start;
  if(start===monthAt(start)&&end===monthAt(start,1))return {zoom:-1,center:dayAt(start)};
  const zoom=[14,28,84].find(n=>n>=length) || length;
  return {zoom,center:dayAt(start+Math.floor(length/2))};
}

export function intervals(view,width){
  const {left,right,days}=view;
  if(days<=31&&(width/days>=15||days<=14)) {
    return Array.from({length:days},(_,i)=>[left+i,left+i+1]);
  }
  // An aggregate needs room for a day count and the two evidence marks.
  const minimum=Math.ceil(days*(days>3650?46:32)/width);
  const desired=Math.max(minimum,days<=31?2:days<=240?7:28);
  const span=[2,4,7,14,28,56,91,182,365].find(n=>n>=desired) || desired;
  const parts=[];
  for(let n=left;n<right;){
    let end=Math.min(right,n+span);
    if(n===left&&span===7){
      const offset=(new Date(n*DAY).getUTCDay()+6)%7;
      if(7-offset>=minimum)end=Math.min(end,n+7-offset);
    }
    if(right-end<minimum)end=right;
    parts.push([n,end]);
    n=end;
  }
  return parts;
}

// Use stored identity order before sorting by date. Resolve hash collisions
// without changing colours on rename, drag, finish or appending phases.
export function phaseHues(phases){
  const hues=new Map(),uses=Array(8).fill(0);
  for(const {id} of phases){
    let hash=0;
    for(const char of id)hash=Math.imul(hash^char.charCodeAt(0),16777619);
    let slot=(hash>>>0)%uses.length;
    const least=Math.min(...uses);
    while(uses[slot]>least)slot=(slot+1)%uses.length;
    hues.set(id,'var(--rm-phase-'+slot+')');
    uses[slot]++;
  }
  return hues;
}

export function placedBar(item,view){
  const start=ordinal(item.start),end=item.end?ordinal(item.end)+1:Infinity;
  if(start>=view.right||end<=view.left)return null;
  const x=view.pos(Math.max(start,view.left));
  return {left:x,width:view.pos(Math.min(end,view.right))-x,
    startGrip:start>=view.left,endGrip:!item.end||end<=view.right};
}

const captionLanes=3,captionGap=6,markerGap=24,maxCaption=156;
export function markerGroups(items,view,width,textWidth){
  const groups=[],ends=[];
  const clusterWidth=Math.min(width,maxCaption,textWidth('99 milestones')+14);
  for(const item of items.slice().sort((a,b)=>a.start.localeCompare(b.start))){
    const day=ordinal(item.start);
    if(day<view.left||day>=view.right)continue;
    const x=view.pos(day+.5)*width/100;
    const size=Math.min(maxCaption,width,Math.max(clusterWidth,textWidth(item.title)+14));
    const left=clamp(x-size/2,0,width-size);
    let lane=ends.findIndex(right=>right+captionGap<=left);
    if(lane<0)lane=ends.length;
    const previous=groups.at(-1);
    if(previous&&(x-previous.x<markerGap||lane>=captionLanes)){
      previous.items.push(item);
    }else{
      ends[lane]=left+size;
      groups.push({items:[item],x,lane,left,size});
    }
  }
  return groups;
}

// Adjust against the original item so repeated pointer moves never accumulate
// rounding errors. A left or right grip changes only that boundary.
export function adjusted(item,kind,origin,n,today){
  let start=ordinal(item.start),end=item.end?ordinal(item.end):null;
  if(kind==='start')start=clamp(start+n-origin,first,end??last);
  else if(kind==='end')end=clamp(end==null?n:end+n-origin,start,last);
  else{
    const delta=clamp(n-origin,first-start,last-(end??start));
    start+=delta;
    if(end!=null)end+=delta;
  }
  const result={...item,start:dayAt(start)};
  if(end!=null)result.end=dayAt(end);
  if(result.finished&&result.end>today)delete result.finished;
  return result;
}
