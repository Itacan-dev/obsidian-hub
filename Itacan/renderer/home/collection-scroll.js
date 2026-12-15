// Home's horizontal strips share pointer arbitration, wheel routing and edge
// feedback. Project reordering owns only a modified pickup and its persistence.
export const pickupDistance=7;

function handoff(grid,remaining) {
  for(let parent=grid.parentElement;parent && remaining;parent=parent.parentElement){
    const style=getComputedStyle(parent);
    if(/^(auto|scroll)$/.test(style.overflowY) && parent.scrollHeight>parent.clientHeight){
      const start=parent.scrollTop;
      parent.scrollTop+=remaining;
      remaining-=parent.scrollTop-start;
      if(style.overscrollBehaviorY!=='auto')break;
    }
    if(parent.matches('dialog,[aria-modal=true]'))break;
  }
}

export function collectionScroll(grid,reorder) {
  const events=new AbortController(), {signal}=events;
  let pan,blockedPointer,carry=0,lastPosition;
  const extent=()=>getComputedStyle(grid).overflowX==='auto'?grid.scrollWidth-grid.clientWidth:0;

  function shade(){
    const end=extent();
    grid.toggleAttribute('data-more-left',end>0 && grid.scrollLeft>.5);
    grid.toggleAttribute('data-more-right',grid.scrollLeft<end-.5);
    return end;
  }
  function update(){
    const end=shade();
    if(end>0)grid.addEventListener('wheel',wheel,{passive:false,signal});
    else grid.removeEventListener('wheel',wheel);
    // Disabled Oath cards cannot receive Tab. Keep their off-screen labels reachable.
    if(end>0 && grid.querySelector('button:disabled')){
      grid.tabIndex=0;
      grid.setAttribute('role','group');
      grid.setAttribute('aria-label',reorder?'Projects':'Resources');
    }else{
      grid.removeAttribute('tabindex');
      grid.removeAttribute('role');
      grid.removeAttribute('aria-label');
    }
  }
  grid.addEventListener('scroll',shade,{passive:true,signal});
  grid.addEventListener('focusin',({target})=>{
    if(target===grid || !target.matches(':focus-visible'))return;
    const area=grid.getBoundingClientRect(),box=target.getBoundingClientRect();
    const inset=parseFloat(getComputedStyle(grid).paddingLeft);
    const reveal=(start,end,size)=>Math.min(0,start-inset)+Math.max(0,end+inset-size);
    grid.scrollBy({left:reveal(box.left-area.left,box.right-area.left,grid.clientWidth),
      top:reveal(box.top-area.top,box.bottom-area.top,grid.clientHeight),behavior:'instant'});
  },{signal});

  function wheel(event){
    if(!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
       event.altKey || event.shiftKey || event.deltaX || !event.deltaY || pan)return;
    const end=extent(),start=grid.scrollLeft;
    const unit=event.deltaMode===1?parseFloat(getComputedStyle(grid).lineHeight):
      event.deltaMode===2?grid.clientWidth:1;
    const delta=event.deltaY*unit;
    if(end<=0 || !delta || (delta<0?start<=.5:start>=end-.5)){carry=0;return;}
    event.preventDefault();
    // Blink can round scroll offsets to device pixels. Retain the fraction
    // inside the strip and forward only distance beyond its actual range.
    const wanted=start+delta+(start===lastPosition?carry:0);
    const target=Math.max(0,Math.min(wanted,end));
    grid.scrollLeft=target;
    lastPosition=grid.scrollLeft;
    carry=target-lastPosition;
    if(wanted!==target)handoff(grid,wanted-target);
  }

  function cancel(event){
    if(!pan || (event?.pointerId!=null && event.pointerId!==pan.id))return;
    const {id,listeners}=pan;
    if(event?.type!=='pointerup')blockedPointer=id;
    pan=null;
    listeners.abort();
    grid.removeAttribute('data-panning');
    if(grid.hasPointerCapture(id))grid.releasePointerCapture(id);
  }
  function move(event){
    if(event.pointerId!==pan.id)return;
    if(grid.closest('[inert],[data-panel-moving]'))return cancel();
    const dx=event.clientX-pan.x,dy=event.clientY-pan.y;
    if(!pan.active){
      if(Math.hypot(dx,dy)<pickupDistance)return;
      blockedPointer=pan.id;
      if(Math.abs(dx)<=Math.abs(dy) || !pan.canPan)return cancel();
      pan.active=true;
      grid.setPointerCapture(pan.id);
      grid.setAttribute('data-panning','');
    }
    event.preventDefault();
    grid.scrollLeft=pan.start-dx;
  }
  grid.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    cancel();
    blockedPointer=undefined;
    if(event.pointerType!=='mouse')return;
    const conflict=event.ctrlKey || event.shiftKey || event.metaKey;
    if(event.altKey || conflict){
      if(reorder){
        blockedPointer=event.pointerId;
        if(event.altKey && !conflict)reorder.begin(event);
      }
      return;
    }
    if(grid.closest('[inert],[data-panel-moving]'))return;
    const listeners=new AbortController(),options={capture:true,signal:listeners.signal};
    pan={id:event.pointerId,x:event.clientX,y:event.clientY,start:grid.scrollLeft,canPan:extent()>0,listeners};
    window.addEventListener('pointermove',move,options);
    for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,cancel,options);
    for(const name of ['blur','resize'])window.addEventListener(name,cancel,{signal:listeners.signal});
    window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel();},options);
  },{signal});
  grid.addEventListener('click',event=>{
    if(event.detail && event.pointerId===blockedPointer){
      event.preventDefault();
      event.stopImmediatePropagation();
      blockedPointer=undefined;
    }
  },{capture:true,signal});

  const observer=new ResizeObserver(()=>{cancel();update();});
  function refresh(){
    cancel();
    carry=0;
    observer.disconnect();
    observer.observe(grid);
    if(grid.firstElementChild)observer.observe(grid.firstElementChild);
    update();
  }
  return {refresh,cancel,dispose(){cancel();observer.disconnect();events.abort();}};
}
