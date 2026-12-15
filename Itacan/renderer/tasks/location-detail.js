import {button,el} from '../ui/elements.js';
import {showDialog} from '../ui/dialog.js';
import {associationKey} from './association.js';

// One ephemeral preview per Tasks collection. Its text supplements the complete
// description already on the trigger. Keep the route itself clear for activation.
function place(preview,anchor){
  const box=anchor.getBoundingClientRect(),size=preview.getBoundingClientRect();
  const gap=6;
  const clamp=(at,max)=>Math.max(gap,Math.min(at,max-gap));
  let left=box.right+gap,top=(box.top+box.bottom-size.height)/2;
  if(left+size.width+gap>innerWidth){
    if(box.left>=size.width+2*gap)left=box.left-gap-size.width;
    else{
      left=box.left;
      const below=innerHeight-box.bottom-2*gap,above=box.top-2*gap;
      const down=below>=size.height || below>=above;
      const room=down?below:above;
      if(room<Math.min(48,size.height))return false;
      preview.style.maxHeight=Math.min(room,size.height)+'px';
      top=down?box.bottom+gap:box.top-Math.min(room,size.height)-gap;
    }
  }
  preview.style.left=clamp(left,innerWidth-size.width)+'px';
  preview.style.top=clamp(top,innerHeight-preview.offsetHeight)+'px';
  return true;
}

export function panelLocations(ctx,list,lookup){
  const session=ctx.library.session;
  const lifetime=new AbortController(),listen={signal:lifetime.signal};
  const coarse=matchMedia('(any-pointer: coarse)');
  let anchor,preview,dwell,leave,visit,detail;
  function dismiss(){
    clearTimeout(dwell);clearTimeout(leave);
    visit?.abort();preview?.remove();
    anchor=preview=visit=undefined;
  }
  function itemAt(node){
    const row=node?.closest('.task-row'),item=row && lookup(row.dataset.id);
    return item?.row===row && row?.isConnected ? item : undefined;
  }
  function exit(){
    clearTimeout(leave);
    leave=setTimeout(()=>{
      if(!anchor?.matches(':hover,:focus-visible') && !preview?.matches(':hover'))dismiss();
    },120);
  }
  function enter(node,keyboard){
    const item=itemAt(node);
    if(!item?.route.preview.length || detail)return;
    if(node===anchor){
      clearTimeout(leave);
      if(!keyboard || preview)return;
    }
    dismiss();
    anchor=node;
    visit=new AbortController();
    const active={capture:true,signal:visit.signal};
    function show(){
      if(active.signal.aborted)return;
      if(!node.isConnected || !node.matches(':hover,:focus-visible') ||
          !node.getClientRects().length || itemAt(node)!==item ||
          document.querySelector('dialog[open],.action-menu:popover-open'))return dismiss();
      preview=el('div','task-location-preview multiline');
      preview.popover='manual';
      preview.setAttribute('aria-hidden','true');
      for(const name of item.route.preview){
        if(preview.childNodes.length)preview.append(' › ');
        preview.append(el('bdi','',name??'…'));
      }
      preview.addEventListener('pointerenter',()=>clearTimeout(leave));
      preview.addEventListener('pointerleave',exit);
      document.body.append(preview);preview.showPopover();
      if(!place(preview,node))dismiss();
    }
    window.addEventListener('keydown',event=>{
      if(event.key==='Escape' && preview){
        event.preventDefault();event.stopPropagation();
      }
      dismiss();
    },active);
    for(const type of ['scroll','resize','blur','pointerdown','contextmenu','itacan-work-updated']){
      window.addEventListener(type,event=>{
        if(type==='scroll' && (event.target===preview || keyboard && !preview))return;
        if(type==='blur' && event.target!==window)return;
        dismiss();
      },active);
    }
    // Focus can return during a native menu's own popover transition.
    // Wait for that transition and focus scrolling to settle before paint.
    if(keyboard)requestAnimationFrame(show);
    else dwell=setTimeout(show,350);
  }
  const route=event=>event.target.closest('.task-panel-route');
  list.addEventListener('pointerover',event=>{
    const node=route(event);
    if(event.pointerType==='mouse' && node && !node.contains(event.relatedTarget))enter(node,false);
  },listen);
  list.addEventListener('pointerout',event=>{
    if(anchor && anchor===route(event) && !anchor.contains(event.relatedTarget))exit();
  },listen);
  list.addEventListener('focusin',event=>{
    const node=route(event);
    if(node?.matches(':focus-visible'))enter(node,true);
  },listen);
  list.addEventListener('focusout',event=>{if(anchor===event.target)dismiss();},listen);
  async function inspect(item){
    dismiss();
    const valid=()=>{
      if(session!==ctx.library?.session || itemAt(item.row)!==item || !item.route.full)return false;
      const task=ctx.tasks.find(item.row.dataset.id);
      return task && ctx.allowsTask(task) && associationKey(task)===item.association;
    };
    if(detail || !valid())return;
    const full=item.route.full,body=el('div','task-full-location multiline type-body',full);
    body.tabIndex=0;
    detail=new AbortController();
    document.addEventListener('itacan-work-updated',()=>{
      if(!valid() || item.route.full!==full)detail.abort();
    },{signal:detail.signal});
    try{
      await showDialog({title:'Full location',symbol:'windowLocation',content:body,signal:detail.signal});
    }finally{
      detail.abort();detail=undefined;
    }
  }
  function touch(item){
    if(coarse.matches && !item.touch){
      item.touch=button('Show full location',()=>inspect(item),{appearance:'quiet',variant:'type-meta task-inspect'});
      item.touch.setAttribute('aria-haspopup','dialog');
      item.row.querySelector('.task-row-meta').append(item.touch);
    }else if(!coarse.matches && item.touch){
      if(document.activeElement===item.touch)item.title.focus({preventScroll:true});
      item.touch.remove();item.touch=undefined;
    }
  }
  coarse.addEventListener('change',()=>{
    for(const row of list.querySelectorAll('.task-row'))touch(lookup(row.dataset.id));
  },listen);
  return {dismiss,inspect,touch,dispose(){dismiss();detail?.abort();lifetime.abort();}};
}
