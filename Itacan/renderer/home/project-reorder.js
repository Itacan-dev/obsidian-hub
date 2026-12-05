import {report} from '../ui/elements.js';

// Each coordinate is a slot center in the scroller's content space. Crossing a
// center changes the occupied slot; moving back within the same cell does not.
function crossedCenter(centers,origin,position){
  let index=centers.indexOf(origin);
  while(index+1<centers.length && position>=centers[index+1])index++;
  while(index>0 && position<=centers[index-1])index--;
  return centers[index];
}

export function projectReorder(grid,save){
  let drag,pending=false,suppressClick=false;
  const cards=()=>[...grid.querySelectorAll(':scope > .collection-card')];
  const effects=new Map();
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>document.documentElement.dataset.motion==='Reduced' || media.matches;
  function clearEffects(){for(const effect of effects.values())effect.cancel();effects.clear();}
  function onReduction(){if(reduced())clearEffects();}
  const preference=new MutationObserver(onReduction);
  preference.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  media.addEventListener('change',onReduction);

  function slide(item,from,duration){
    if(reduced())return;
    const to=item.getBoundingClientRect(),dx=from.left-to.left,dy=from.top-to.top;
    if(Math.abs(dx)+Math.abs(dy)<0.5)return;
    const effect=item.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],
      {duration,easing:'cubic-bezier(.2,.8,.2,1)'});
    effect.id=duration===150?'project-release':'project-neighbor';
    effects.set(item,effect);
    effect.onfinish=()=>{if(effects.get(item)===effect)effects.delete(item);};
  }
  function move(slot,index){
    const items=cards(),destination=items[index],from=items.indexOf(slot);
    if(destination===slot || !destination)return;
    const before=new Map();
    if(!reduced())for(const item of items)if(item!==slot)before.set(item,item.getBoundingClientRect());
    clearEffects();
    grid.insertBefore(slot,from<index?destination.nextSibling:destination);
    for(const [item,box] of before)slide(item,box,180);
  }
  async function commit(slot,original){
    const order=cards();
    if(order.every((node,i)=>node===original[i]))return;
    pending=true;
    try {await save(slot,order);}
    catch(error){
      if(original.every(node=>node.parentNode===grid)){
        const keepFocus=document.activeElement===slot;
        clearEffects();grid.append(...original);
        if(keepFocus)slot.focus({preventScroll:true});
      }
      report(error);
    }
    finally{pending=false;}
  }
  function place(){
    const {slot,box,slots,cols,rows,original,x,y,downX,downY}=drag;
    const area=grid.getBoundingClientRect();
    const left=box.left+x-downX,top=box.top+y-downY;
    drag.proxy.style.left=left+'px';drag.proxy.style.top=top+'px';
    // Measure against the occupied slots at pickup. The reverse crossing is
    // the same geometric boundary even while neighbors are moving to new slots.
    const center=slots[drag.startIndex];
    const column=crossedCenter(cols,center.x,left+box.width/2-area.left+grid.scrollLeft);
    const row=crossedCenter(rows,center.y,top+box.height/2-area.top+grid.scrollTop);
    const target=slots.findIndex(s=>s.x===column && s.y===row);
    const valid=x>=area.left && x<=area.right && y>=area.top && y<=area.bottom &&
      target>=0 && original[target].dataset.planTier===slot.dataset.planTier;
    slot.classList.toggle('invalid-drop',!valid);
    if(valid && target!==drag.index){move(slot,target);drag.index=target;}
    return valid;
  }
  // Extend a drag through either the compact rail or the expanded vertical grid.
  function scroll(){
    const {x,y}=drag,area=grid.getBoundingClientRect();
    const speed=(v,start,end)=>{
      const zone=Math.min(48,(end-start)*.22),near=v-start,far=end-v;
      if(near>=0 && near<zone)return -16*(1-near/zone)**2;
      if(far>=0 && far<zone)return 16*(1-far/zone)**2;
      return 0;
    };
    const left=grid.scrollLeft,top=grid.scrollTop;
    grid.scrollBy({left:speed(x,area.left,area.right),top:speed(y,area.top,area.bottom),behavior:'instant'});
    drag.frame=null;
    if(grid.scrollLeft===left && grid.scrollTop===top)return;
    place();
    drag.frame=requestAnimationFrame(scroll);
  }
  function pointerMove(event){
    if(!drag || event.pointerId!==drag.id)return;
    if(grid.closest('[inert]') || grid.closest('[data-panel-moving]'))return finish();
    drag.x=event.clientX;drag.y=event.clientY;
    if(!drag.proxy){
      if(Math.hypot(drag.x-drag.downX,drag.y-drag.downY)<7)return;
      const {slot,box,original}=drag,area=grid.getBoundingClientRect();
      drag.slots=original.map(card=>{
        const r=card.getBoundingClientRect();
        return {x:r.left+r.width/2-area.left+grid.scrollLeft,y:r.top+r.height/2-area.top+grid.scrollTop};
      });
      // Fractional grid tracks can differ by a rounding unit. Track centers
      // align exactly within each column and each row.
      drag.cols=[...new Set(drag.slots.map(s=>s.x))].sort((a,b)=>a-b);
      drag.rows=[...new Set(drag.slots.map(s=>s.y))].sort((a,b)=>a-b);
      const proxy=slot.cloneNode(true);
      proxy.inert=true;proxy.setAttribute('aria-hidden','true');
      delete proxy.dataset.path;delete proxy.dataset.reorder;
      proxy.classList.add('project-drag-proxy');
      Object.assign(proxy.style,{width:box.width+'px',height:box.height+'px'});
      grid.parentElement.append(proxy);drag.proxy=proxy;
      slot.classList.add('drop-placeholder');
      grid.setPointerCapture(event.pointerId);
    }
    event.preventDefault();place();
    if(drag.frame==null)drag.frame=requestAnimationFrame(scroll);
  }
  function finish(event){
    if(!drag || event?.pointerId!==undefined && event.pointerId!==drag.id)return;
    const {slot,original,id,proxy,frame}=drag;
    let accepted=false;
    if(proxy && event?.type==='pointerup'){
      drag.x=event.clientX;drag.y=event.clientY;accepted=place();
    }
    drag=null;
    window.removeEventListener('pointermove',pointerMove,true);
    window.removeEventListener('pointerup',finish,true);
    window.removeEventListener('pointercancel',finish,true);
    window.removeEventListener('blur',finish);
    window.removeEventListener('resize',finish);
    window.removeEventListener('keydown',escape,true);
    if(grid.hasPointerCapture(id))grid.releasePointerCapture(id);
    if(!proxy)return;
    const release=proxy.getBoundingClientRect();
    cancelAnimationFrame(frame);proxy.remove();clearEffects();
    slot.classList.remove('invalid-drop','drop-placeholder');
    suppressClick=true;
    if(accepted)void commit(slot,original);else grid.append(...original);
    if(event?.type==='pointerup')slide(slot,release,150);
    if(slot.isConnected && !slot.closest('[inert]'))slot.focus({preventScroll:true});
  }
  function escape(event){if(event.key==='Escape'){event.preventDefault();event.stopPropagation();finish();}}
  grid.addEventListener('pointerdown',event=>{
    suppressClick=false;
    const slot=event.target.closest('.collection-card[data-reorder]');
    if(!slot || event.button!==0 || event.pointerType!=='mouse' || pending || grid.closest('[data-panel-moving]'))return;
    finish();clearEffects();
    const original=cards();
    if(!original.some(card=>card!==slot && card.dataset.planTier===slot.dataset.planTier))return;
    const startIndex=original.indexOf(slot);
    drag={slot,original,id:event.pointerId,startIndex,index:startIndex,box:slot.getBoundingClientRect(),downX:event.clientX,downY:event.clientY};
    window.addEventListener('pointermove',pointerMove,true);window.addEventListener('pointerup',finish,true);
    window.addEventListener('pointercancel',finish,true);window.addEventListener('blur',finish);
    window.addEventListener('resize',finish);
    window.addEventListener('keydown',escape,true);
  });
  grid.addEventListener('lostpointercapture',finish);
  grid.addEventListener('click',event=>{
    if(suppressClick && event.detail){event.preventDefault();event.stopImmediatePropagation();suppressClick=false;}
  },true);
  grid.addEventListener('keydown',event=>{
    const slot=event.target.closest('.collection-card[data-reorder]');
    if(!event.altKey || !slot || pending || drag)return;
    const original=cards(),tier=original.filter(card=>card.dataset.planTier===slot.dataset.planTier);
    const index=tier.indexOf(slot);
    const offsets={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:tier.length-1};
    if(!(event.key in offsets))return;
    event.preventDefault();const destination=tier[offsets[event.key]];
    if(destination){move(slot,original.indexOf(destination));slot.focus({preventScroll:true});void commit(slot,original);}
  });
  return {cancel:finish,dispose(){finish();clearEffects();preference.disconnect();media.removeEventListener('change',onReduction);}};
}
