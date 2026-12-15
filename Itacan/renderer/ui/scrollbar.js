// SCROLL-01. The browser owns offsets, hit testing, drag and track behavior.
// The measured gutter is solely a layout input. Policy comes from the OS.
function allowance() {
  const box=document.createElement('div'), content=document.createElement('div');
  box.className='scroll-metric';
  box.append(content);
  document.body.append(box);
  const measure=()=>{
    const outer=box.getBoundingClientRect(),inner=content.getBoundingClientRect();
    return [outer.width-inner.width,outer.height-inner.height];
  };
  const [x,y]=measure();
  box.classList.add('styled');
  const [styledX,styledY]=measure();
  box.remove();
  // Overlay configurations have no lane to redistribute. The narrowest
  // qualified internal padding can contribute at most two CSS pixels.
  const extra=styledX-x;
  return x>0 && y>0 && Math.abs(extra)<=2 && Math.abs(styledY-y-extra)<.05 ? {extra,native:x} : null;
}

// Blink can detach the old auto scrollbar without installing its replacement
// when part selectors start or stop matching. Reattach only missing gutters
// during a policy switch. No position writes or visible intermediate frame.
function refreshGutters(nodes=document.querySelectorAll('.scrollport')){
  const affected=[];
  for(const node of nodes){
    if(!node.clientWidth || !node.clientHeight)continue;
    const style=getComputedStyle(node);
    const y=style.overflowY==='auto' && node.scrollHeight>node.clientHeight &&
      node.offsetWidth-node.clientWidth-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth)<2;
    const x=style.overflowX==='auto' && node.scrollWidth>node.clientWidth &&
      node.offsetHeight-node.clientHeight-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth)<2;
    if(x||y)affected.push({node,x,y});
  }
  if(!affected.length)return;
  for(const {node,x,y} of affected){
    if(x)node.classList.add('scroll-refresh-x');
    if(y)node.classList.add('scroll-refresh-y');
  }
  void document.body.offsetWidth;
  for(const {node} of affected)node.classList.remove('scroll-refresh-x','scroll-refresh-y');
}

const excluded='[hidden],[inert],.panel-motion-copy,[data-panel-moving]';
function owner(target) {
  for(let node=target;node instanceof Element;node=node.parentElement){
    if(node.classList.contains('scrollport') || node.scrollHeight>node.clientHeight || node.scrollWidth>node.clientWidth){
      const style=getComputedStyle(node);
      const scrolls=(axis)=>axis==='auto' || axis==='scroll';
      if((node.scrollHeight>node.clientHeight && scrolls(style.overflowY)) ||
         (node.scrollWidth>node.clientWidth && scrolls(style.overflowX))){
        // Native controls and special collections are boundaries too.
        return node.matches('.scrollport:not(.scroll-native)') && !node.closest(excluded) ? node : null;
      }
    }
    if(node.matches('dialog,[popover],.search-results'))break;
  }
  return null;
}

export function installScrollbars(subscribe) {
  if(typeof subscribe!=='function')return ()=>{};
  const root=document.documentElement;
  const events=new AbortController();
  const listen=(target,type,fn,capture=true)=>target.addEventListener(type,fn,{capture,passive:true,signal:events.signal});
  const contrast=matchMedia('(forced-colors: active), (prefers-contrast: more)');
  const measured=new Set(),dirty=new Set();
  let policy='native',scale,display,frame=0,hold,minimum,expiry;
  let pointer,hover,keyboard,visible,moving,press,source,lastInput=0;

  function show() {
    const next=root.dataset.scrollbars==='auto' && (moving || keyboard || hover);
    if(next===visible)return;
    visible?.classList.remove('scroll-visible');
    visible=next || null;
    visible?.classList.add('scroll-visible');
  }
  function stopMotion(){
    clearTimeout(expiry);
    moving=null;
  }
  function reset(){
    stopMotion();
    pointer=hover=keyboard=press=source=null;
    show();
  }
  function configure(){
    if(scale!==window.devicePixelRatio){
      scale=window.devicePixelRatio;
      display?.removeEventListener('change',configure);
      display=matchMedia('(resolution: '+scale+'dppx)');
      display.addEventListener('change',configure,{once:true,signal:events.signal});
    }
    const mode=contrast.matches?'native':policy;
    const gutter=mode==='native'?null:allowance();
    const wasStyled=!!root.dataset.scrollbars;
    reset();
    if(!gutter){
      delete root.dataset.scrollbars;
      root.style.removeProperty('--scrollbar-extra');
      root.style.removeProperty('--scrollbar-native');
      if(wasStyled){
        unwatch();
        refreshGutters();
      }
      return;
    }
    const style=getComputedStyle(root);
    hold=Number(style.getPropertyValue('--scrollbar-hold-ms'));
    minimum=parseFloat(style.getPropertyValue('--scrollbar-min-length'));
    root.style.setProperty('--scrollbar-extra',gutter.extra+'px');
    root.style.setProperty('--scrollbar-native',gutter.native+'px');
    root.dataset.scrollbars=mode;
    if(!wasStyled){
      refreshGutters();
      discover(document.body);
      changes.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','inert','data-panel-moving']});
    }
    for(const node of measured)dirty.add(node);
    measure();
  }

  // Only regions with conditional layout subscribe to size changes.
  // Read all ranges before changing any class. No scroll or pointermove loop.
  function measure(){
    const ranges=[],switched=[];
    if(root.dataset.scrollbars)for(const node of dirty){
      if(!node.isConnected || !node.clientWidth || !node.clientHeight)continue;
      const style=getComputedStyle(node);
      const x=node.scrollWidth>node.clientWidth && style.overflowX==='auto';
      const y=node.scrollHeight>node.clientHeight && style.overflowY==='auto';
      // A minimum-length thumb with at most one pixel of travel cannot
      // represent useful native motion on a very short track.
      const native=style.getPropertyValue('--scrollbar-safe').trim()==='0' ||
        (x && (node.classList.contains('scroll-vertical') || node.clientWidth<=minimum+1)) ||
        (y && node.clientHeight<=minimum+1);
      ranges.push({node,x,y,native});
    }
    dirty.clear();
    for(const {node,x,y,native} of ranges){
      if(node.classList.contains('scroll-y')!==y || node.classList.contains('scroll-x')!==x){
        for(const child of node.querySelectorAll('.scroll-measure'))dirty.add(child);
      }
      node.classList.toggle('scroll-x',x);
      node.classList.toggle('scroll-y',y);
      if(node.classList.contains('scroll-native')!==native){
        node.classList.toggle('scroll-native',native);
        switched.push(node);
      }
    }
    if(switched.length)refreshGutters(switched);
    if(moving && (moving.matches('.scroll-native') || owner(moving)!==moving)){
      stopMotion();
      show();
    }
    if(pointer && !press && !keyboard)point(pointer);
    else if(keyboard){keyboard=keyboardOwner(document.activeElement);show();}
    if(dirty.size)schedule();
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;measure();});
  }
  const sizes=new ResizeObserver(entries=>{
    for(const {target} of entries)dirty.add(target);
    schedule();
  });
  function register(node){
    if(measured.has(node))return;
    measured.add(node);
    sizes.observe(node);
    dirty.add(node);
  }
  function discover(element){
    if(element.nodeType!==1 || !element.isConnected)return;
    if(element.matches('.scroll-measure'))register(element);
    for(const node of element.querySelectorAll('.scroll-measure'))register(node);
  }
  const changes=new MutationObserver(records=>{
    let removed=false;
    for(const change of records){
      if((change.attributeName==='open' && change.target.matches('dialog:modal') &&
          !change.target.contains(visible)) || (change.target.id==='view' && change.removedNodes.length))reset();
      if(!change.target.closest('.cm-content'))for(const node of change.addedNodes)discover(node);
      if(change.removedNodes.length)removed=true;
      const region=change.target.closest('.scroll-measure');
      if(region)dirty.add(region);
      if(change.target===visible || change.target.contains(pointer) || hover?.contains(change.target)){
        schedule();
      }
    }
    if(removed)for(const node of measured)if(!node.isConnected){
      measured.delete(node);
      dirty.delete(node);
      sizes.unobserve(node);
    }
    if(removed){
      if(source && !source.isConnected)source=null;
      if(press && !press.isConnected)press=null;
      if(pointer && !pointer.isConnected){
        // Replacing a row does not move the pointer out of its list.
        pointer=hover?.isConnected && hover.id!=='view' ? hover : null;
        if(!pointer)hover=null;
      }
    }
    if(visible && (!visible.isConnected || visible.closest(excluded)))reset();
    else if(visible && !hover && !keyboard && !moving)show();
    if(dirty.size)schedule();
  });
  function unwatch(){
    changes.disconnect();
    sizes.disconnect();
    measured.clear();
    dirty.clear();
    cancelAnimationFrame(frame);
    frame=0;
  }
  listen(window,'resize',()=>{
    if(scale!==window.devicePixelRatio)configure();
    else if(root.dataset.scrollbars){
      for(const node of measured)dirty.add(node);
      schedule();
    }
  });
  listen(contrast,'change',configure);

  function intent(target){
    source=target;
    lastInput=performance.now();
  }
  function point(target){
    pointer=target;
    const next=owner(target);
    if(next && next!==hover && next!==moving)stopMotion();
    hover=next;
    keyboard=null;
    show();
  }
  // A stationary pointer can receive pointerover when a route replaces the
  // content beneath it. Only real movement should claim that new region.
  listen(document,'pointermove',e=>{
    if(root.dataset.scrollbars!=='auto' || e.pointerType==='touch' || e.buttons)return;
    if(pointer===e.target && !keyboard && !press)return;
    press=null;
    point(e.target);
  });
  listen(document,'pointerout',e=>{
    if(!e.relatedTarget && !press){pointer=hover=null;show();}
  });
  listen(document,'pointerdown',e=>{
    if(root.dataset.scrollbars!=='auto')return;
    press=e.target;
    intent(press);
    point(e.pointerType==='mouse' ? press : null);
  });
  listen(document,'pointerup',e=>{
    press=null;
    if(root.dataset.scrollbars==='auto' && e.pointerType==='mouse')point(document.elementFromPoint(e.clientX,e.clientY));
  });
  listen(document,'pointercancel',()=>{press=pointer=hover=null;show();});
  listen(document,'wheel',e=>{
    if(root.dataset.scrollbars!=='auto' || e.ctrlKey)return;
    keyboard=null;
    intent(e.target);
    show();
  });
  function keyboardOwner(target){
    const id=target?.getAttribute('aria-activedescendant');
    const option=id && document.getElementById(id);
    return owner(option || target);
  }
  listen(document,'keydown',e=>{
    if(root.dataset.scrollbars!=='auto' || e.altKey)return;
    if(!['Tab','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','PageDown','PageUp','Home','End',' '].includes(e.key))return;
    stopMotion();
    pointer=hover=null;
    intent(e.target);
    keyboard=keyboardOwner(e.target);
    show();
  });
  // An input updates its active option in its own keydown handler. Read it
  // on the way back up, before the next paint or scroll event.
  listen(document,'keydown',e=>{
    if(e.target===source && e.target.hasAttribute('aria-activedescendant')){
      keyboard=keyboardOwner(e.target);
      show();
    }
  },false);
  listen(document,'focusin',e=>{
    if(root.dataset.scrollbars!=='auto' || press || pointer || !e.target.matches(':focus-visible') || e.target.id==='view')return;
    if(performance.now()-lastInput>hold || !source)return;
    keyboard=keyboardOwner(e.target);
    show();
  });
  listen(document,'focusout',()=>{keyboard=null;show();});
  function retain(){
    clearTimeout(expiry);
    expiry=setTimeout(()=>{moving=null;source=null;show();},hold);
  }
  listen(document,'scroll',({target})=>{
    if(root.dataset.scrollbars!=='auto' || !target.matches?.('.scrollport:not(.scroll-native)') || target.closest(excluded))return;
    // Scroll events also follow route restores, content clamps and initial
    // positioning. Only user input in this chain grants a movement lease.
    if(target!==moving && target!==keyboard && !target.contains(press) &&
       (!source || performance.now()-lastInput>hold || !target.contains(source)))return;
    moving=target;
    retain();
    show();
  });
  listen(document,'scrollend',e=>{if(e.target===moving)retain();});
  listen(document,'visibilitychange',()=>{if(document.hidden)reset();});
  listen(window,'blur',e=>{if(e.target===window)reset();});
  const unsubscribe=subscribe(value=>{
    if(!['auto','always','native'].includes(value))value='native';
    policy=value;
    configure();
  });
  return ()=>{
    events.abort();
    unsubscribe?.();
    unwatch();
    reset();
    delete root.dataset.scrollbars;
    root.style.removeProperty('--scrollbar-extra');
    root.style.removeProperty('--scrollbar-native');
  };
}
