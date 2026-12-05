import {el,quietIconCommand} from './elements.js';

// WAAPI reports the translated border box; its visible extent also includes the current clip.
function visibleBox(panel) {
  const box=panel.getBoundingClientRect();
  const clip=getComputedStyle(panel).clipPath.match(/^inset\(([^)]*?)(?: round|\))/);
  if (!clip) return box;
  const [top,right=top,bottom=top,left=right]=clip[1].split(/\s+/).map(parseFloat);
  return new DOMRect(box.x+left,box.y+top,box.width-left-right,box.height-top-bottom);
}

// Keep the outgoing pixels for the first half, while the feature commits its real destination.
// Only header and replacing body are copied. The collection cards stay mounted throughout.
function snapshot(node, origin) {
  const rect=node.getBoundingClientRect(), opacity=getComputedStyle(node).opacity;
  if (!rect.width || !rect.height || Number(opacity)===0) return null;
  const copy=node.cloneNode(true);
  copy.inert=true;
  copy.setAttribute('aria-hidden','true');
  copy.classList.add('panel-motion-copy');
  for (const n of [copy,...copy.querySelectorAll('[id]')]) n.removeAttribute('id');
  Object.assign(copy.style,{
    left:rect.x-origin.x+'px',top:rect.y-origin.y+'px',
    width:rect.width+'px',height:rect.height+'px',opacity
  });
  // cloneNode copies markup but drops the list and annual map's scroll positions.
  const selector='.scroll-body, .panel-switcher, [data-panel-scroll]';
  const originals=node.querySelectorAll(selector),nested=copy.querySelectorAll(selector);
  const offsets=[node,...originals].map((source,i)=>({node:i?nested[i-1]:copy,left:source.scrollLeft,top:source.scrollTop}))
    .filter(offset=>offset.left || offset.top);
  return {copy,offsets,opacity};
}

export function panelExpansion(grid,entries) {
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const view=()=>grid.closest('#view');
  const reduced=()=>document.documentElement.dataset.motion==='Reduced' || media.matches;
  const strip=el('nav','panel-switcher');
  strip.setAttribute('aria-label','Expanded panels');
  const switches=new Map();
  let active=null, motion=null, disposed=false, compactScroll=0;
  grid.classList.add('panel-expansion');

  function header(entry,expanded) {
    return entry.header.setExpansion({identity:expanded?strip:null,expanded,
      toggle:()=>request(active===entry?null:entry.name)});
  }
  for(const entry of entries){
    const control=quietIconCommand(entry.name,'panel'+entry.name,()=>request(entry.name));
    switches.set(entry,control);
    strip.append(control);
    header(entry,false);
  }
  strip.addEventListener('keydown',event=>{
    const buttons=[...switches.values()],index=buttons.indexOf(event.target);
    if(index<0)return;
    const destination={Home:0,End:buttons.length-1,ArrowRight:(index+1)%buttons.length,
      ArrowLeft:(index-1+buttons.length)%buttons.length}[event.key];
    if(destination!==undefined){event.preventDefault();buttons[destination].focus({preventScroll:true});}
  });
  function updateStrip(current){
    for (const [entry,control] of switches){
      control.querySelector('span')?.remove();
      if (entry===current){
        control.append(el('span','',entry.name));
        control.setAttribute('aria-current','true');
      } else control.removeAttribute('aria-current');
    }
  }
  function settle() {
    if (!motion) return;
    const {effects,copies,panel,pinned,release}=motion;
    motion=null;
    for (const effect of effects) effect.cancel();
    for (const {copy} of copies) copy.remove();
    for (const node of pinned) {
      node.classList.remove('panel-motion-sized');
      node.style.removeProperty('--motion-content-width');
      node.style.removeProperty('--motion-content-height');
    }
    panel.style.removeProperty('--motion-frame-width');
    panel.style.removeProperty('--motion-frame-height');
    delete panel.dataset.panelMoving;
    delete grid.dataset.panelMoving;
    release?.();
  }
  function focusWithinView(control,offset=0) {
    control?.focus({preventScroll:true});
    const viewport=view();
    if (!control || !viewport) return;
    const box=control.getBoundingClientRect(),bounds=viewport.getBoundingClientRect();
    const nav=grid.parentElement.querySelector(':scope > .app-bar');
    const top=bounds.top+(nav?.offsetHeight || 0);
    if(box.top+offset<top) viewport.scrollTop+=box.top+offset-top;
    else if(box.bottom+offset>bounds.bottom) viewport.scrollTop+=box.bottom+offset-bounds.bottom;
  }
  function request(name){
    const next=entries.find(entry=>entry.name===name) || null;
    if(disposed || (name && !next) || active===next) return;
    const previous=active, target=next || previous, panel=target.root;
    const fromCompact=!previous && !motion;
    const outgoing=motion?.panel || previous?.root || panel;
    const from=visibleBox(outgoing);
    const surface=outgoing.getBoundingClientRect();
    const outgoingEntry=entries.find(entry=>entry.root===outgoing);
    const pinnedEnd=target.pinnedEnd;
    const fromGap=pinnedEnd && outgoing===panel ? from.bottom-pinnedEnd.getBoundingClientRect().bottom : null;
    const style=getComputedStyle(grid);
    const duration=reduced()?0:parseFloat(style.getPropertyValue('--panel-motion-ms'));
    // A settled direct switch shares its frame and needs no travel.
    const animate=duration>0 && (!previous || !next || motion);
    const continuousClose=animate && !next && !target.replacement;
    const sources=[outgoingEntry.header.root,outgoingEntry.replacement,
      ...(motion?.copies.map(item=>item.copy) || [])].filter(Boolean);
    const copies=animate?sources.map(node=>snapshot(node,from)).filter(Boolean):[];
    const viewport=view();
    if (!active && !motion && viewport) compactScroll=viewport.scrollTop;
    settle();
    active=next;
    const restore=[];
    let slot,release,toGap;
    let focus;
    if(previous){
      restore.push(previous.setExpanded?.(false));
      delete previous.root.dataset.expanded;
      focus=header(previous,false);
      if(continuousClose){
        delete grid.dataset.expandedPanel;
        if(pinnedEnd) toGap=panel.getBoundingClientRect().bottom-pinnedEnd.getBoundingClientRect().bottom;
        // Keep the live expanded card surface intact until the last clipped frame.
        // An empty grid item measures its compact destination at the actual current width.
        slot=document.createElement(panel.localName);
        slot.className=panel.className+' panel-motion-slot';
        slot.inert=true;
        slot.setAttribute('aria-hidden','true');
        panel.before(slot);
        panel.dataset.continuousClosing='';
        panel.style.setProperty('--motion-frame-width',surface.width+'px');
        panel.style.setProperty('--motion-frame-height',surface.height+'px');
        // The compact measurement can clamp an expanded scroller. Put back the feature's
        // outgoing offsets before painting any frame; the final callback restores compact ones.
        restore[0]?.(true);
        release=()=>{
          slot.remove();delete panel.dataset.continuousClosing;
          panel.style.removeProperty('--motion-frame-width');
          panel.style.removeProperty('--motion-frame-height');
          for(const apply of restore) apply?.();
        };
      }
    }
    if(next){
      restore.push(next.setExpanded?.(true,{fromCompact}));
      next.root.dataset.expanded='';
      grid.dataset.expandedPanel=next.name;
      updateStrip(next);
      header(next,true);
      focus=switches.get(next);
    }else delete grid.dataset.expandedPanel;
    for(const child of grid.children) child.inert=child===slot || (!!next && child!==next.root);
    if(!slot) for(const restoreScroll of restore) restoreScroll?.();
    if(!next && viewport) viewport.scrollTop=compactScroll;
    focusWithinView(focus,slot?slot.getBoundingClientRect().top-panel.getBoundingClientRect().top:0);
    const to=(slot || panel).getBoundingClientRect();
    if(!animate || !from.width || !to.width) {release?.();return;}

    // Keep endpoint typography and scroll contents at natural scale. The surface only translates
    // and clips. During collapse pin the incoming content widths to their compact allocations.
    const width=Math.max(slot?surface.width:0,from.width,to.width);
    const height=Math.max(slot?surface.height:0,from.height,to.height);
    const pinned=slot?[target.header.root]:width>to.width+0.5 || height>to.height+0.5?[...panel.children]:[];
    for (const node of pinned) {
      const box=node.getBoundingClientRect();
      node.classList.add('panel-motion-sized');
      node.style.setProperty('--motion-content-width',(slot?box.width-(panel.getBoundingClientRect().width-to.width):box.width)+'px');
      node.style.setProperty('--motion-content-height',box.height+'px');
    }
    panel.style.setProperty('--motion-frame-width',width+'px');
    panel.style.setProperty('--motion-frame-height',height+'px');
    panel.dataset.panelMoving='';
    grid.dataset.panelMoving='';
    const base=panel.getBoundingClientRect(),surfaceStyle=getComputedStyle(panel),radius=surfaceStyle.borderRadius;
    const inlineEnd=parseFloat(surfaceStyle.paddingInlineEnd),blockEnd=parseFloat(surfaceStyle.paddingBlockEnd);
    const naturalGap=pinnedEnd ? base.bottom-pinnedEnd.getBoundingClientRect().bottom : 0;
    function frame(box,gap=naturalGap){
      const right=width-box.width,bottom=height-box.height;
      const keyframe={transform:'translate('+(box.left-base.left)+'px,'+(box.top-base.top)+'px)',
        clipPath:'inset(0px '+right+'px '+bottom+'px 0px round '+radius+')'};
      // The collection's flex column ends at the *visible* bottom edge on every frame.
      // Let the Project scroller yield this space so the Resource row stays inside the clip.
      if(!target.replacement){
        keyframe.paddingInlineEnd=inlineEnd+right+'px';
        keyframe.paddingBlockEnd=Math.max(0,blockEnd+bottom+gap-naturalGap)+'px';
      }
      return keyframe;
    }
    const bounds=panel.animate([frame(from,fromGap??naturalGap),frame(to,toGap)],{duration,easing:style.getPropertyValue('--panel-motion-curve').trim(),fill:'both'});
    bounds.id='panel-frame';
    const effects=[bounds], half=duration/2;
    function fade(node,start,end,delay,id){
      const effect=node.animate([{opacity:start},{opacity:end}],{duration:half,delay,easing:'linear',fill:'both'});
      effect.id=id;
      effects.push(effect);
    }
    for (const item of copies) {
      panel.append(item.copy);
      for(const {node,left,top} of item.offsets)node.scrollTo(left,top);
      fade(item.copy,item.opacity,0,0,'panel-out');
    }
    for (const node of [target.header.root,target.replacement].filter(Boolean)) fade(node,0,1,half,'panel-in');
    motion={panel,copies,pinned,effects,release,gridWidth:grid.clientWidth,gridHeight:grid.clientHeight};
    bounds.onfinish=bounds.oncancel=()=>{if(motion?.effects[0]===bounds) settle();};
  }
  function preferenceChanged(){if(reduced())settle();}
  const preferences=new MutationObserver(preferenceChanged);
  preferences.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  media.addEventListener('change',preferenceChanged);
  const size=new ResizeObserver(()=>{
    if(motion && (grid.clientWidth!==motion.gridWidth || grid.clientHeight!==motion.gridHeight)) settle();
  });
  size.observe(grid);
  window.addEventListener('resize',settle);
  function keydown(event){
    if(event.key==='Escape' && active && !event.defaultPrevented && !event.isComposing &&
       !event.target.closest('input,textarea,select,[contenteditable=true]') && !document.querySelector('dialog[open],:popover-open')){
      event.preventDefault();
      request(null);
    }
  }
  grid.addEventListener('keydown',keydown);
  function dispose(){
    disposed=true;
    settle();
    preferences.disconnect();
    media.removeEventListener('change',preferenceChanged);
    size.disconnect();
    window.removeEventListener('resize',settle);
    grid.removeEventListener('keydown',keydown);
    if(active) {
      const restore=active.setExpanded?.(false);
      delete active.root.dataset.expanded;
      header(active,false);
      delete grid.dataset.expandedPanel;
      for (const child of grid.children) child.inert=false;
      restore?.();
      active=null;
    }
    strip.remove();
    grid.classList.remove('panel-expansion');
  }
  return {request,dispose};
}
