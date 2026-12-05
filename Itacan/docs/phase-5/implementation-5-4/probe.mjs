// Installed only by the verification driver into the mounted production page.
export function installProbe(){
  const grid=()=>document.querySelector('.home .dashboard-panels');
  const box=node=>{
    if(!node || !node.getClientRects().length)return null;
    const r=node.getBoundingClientRect();
    return [r.left,r.top,r.width,r.height].map(n=>Math.round(n*100)/100);
  };
  const rect=selector=>box(document.querySelector(selector));
  function clipped(node){
    const r=box(node);
    if(!r)return null;
    const value=getComputedStyle(node).clipPath.match(/^inset\(([^)]*?)(?: round|\))/);
    if(!value)return r;
    const [t,right=t,bottom=t,left=right]=value[1].split(/\s+/).map(parseFloat);
    return [r[0]+left,r[1]+t,r[2]-left-right,r[3]-t-bottom].map(n=>Math.round(n*100)/100);
  }
  const live=node=>node.isConnected && !node.closest('[inert],[hidden]') && node.checkVisibility({visibilityProperty:true}) && !!node.getClientRects().length;
  function command(name){
    return [...document.querySelectorAll('button')].find(n=>live(n) && (n.getAttribute('aria-label')||n.textContent.trim())===name);
  }
  function press(name){
    const button=command(name);
    if(!button || button.disabled)throw Error('Missing live command '+name);
    button.focus({preventScroll:true});button.click();
  }
  const effects=()=>grid()?.getAnimations({subtree:true}).filter(a=>a.id.startsWith('panel-')) || [];
  function cards(){
    const region=grid(),panel=region.querySelector('.project-grid').closest('.panel');
    const surface=clipped(panel);
    return ['.project-grid','.resource-grid'].map(selector=>{
      const strip=panel.querySelector(selector);
      const s=box(strip),cards=[...strip.querySelectorAll('.collection-card')];
      const visible=cards.filter(n=>{
        const c=box(n);
        if(!c||!s||!surface)return false;
        const intersect=axis=>Math.min(...[c,s,surface].map(b=>b[axis]+b[axis+2]))-Math.max(...[c,s,surface].map(b=>b[axis]));
        return intersect(0)>1 && intersect(1)>1;
      });
      return {visible:visible.length,first:visible[0]?.title,offset:[strip.scrollLeft,strip.scrollTop],surface,strip:s};
    });
  }
  function frame(){
    const region=grid(),moving=region?.querySelector('[data-panel-moving]');
    const clones=[...document.querySelectorAll('.panel-motion-copy')];
    const panel=moving || region?.querySelector('[data-expanded]');
    const css=panel && getComputedStyle(panel);
    const animations=effects().map(a=>{
      const target=a.effect.target,style=getComputedStyle(target),timing=a.effect.getTiming();
      return {id:a.id,target:target.className,ms:timing.duration,delay:timing.delay,easing:timing.easing,
        t:Math.round(a.currentTime||0),opacity:Number(style.opacity),transform:style.transform,clip:style.clipPath};
    });
    const first=region?.querySelector('nav[aria-label="Expanded panels"] button svg');
    const liveHeaderCount=region ? [...region.querySelectorAll('nav[aria-label="Expanded panels"]')].filter(live).length : 0;
    const liveCollapseCount=region ? [...region.querySelectorAll('button[aria-label^="Collapse "]')].filter(live).length : 0;
    const card=region?.querySelector('.project-grid > .collection-card'),row=region?.querySelector('.task-list .task-row-title');
    return {active:region?.dataset.expandedPanel||null,moving:!!region?.hasAttribute('data-panel-moving'),panel:box(panel),visible:clipped(panel),
      clip:css?.clipPath,transform:css?.transform,animations,copies:clones.length,
      overflow:css?[css.overflowX,css.overflowY]:null,
      unsafe:clones.filter(n=>!n.closest('[inert]') || n.getAttribute('aria-hidden')!=='true').length,liveHeaderCount,liveCollapseCount,
      shell:['.dashboard-cover','.dashboard-heading','.dashboard-context','#routes','#capture-bar','.home .dashboard-panels'].map(rect),
      view:[document.querySelector('#view').clientWidth,document.querySelector('#view').scrollHeight,document.querySelector('#view').scrollTop],
      fonts:[card?.querySelector('.card-caption'),row].map(n=>n?getComputedStyle(n).fontSize:null),firstSlot:box(first)};
  }
  async function measure(name){
    const start=performance.now(),samples=[];
    press(name);
    do {
      samples.push({elapsed:Math.round(performance.now()-start),...frame()});
      if(!samples.at(-1).moving)return samples;
      await new Promise(done=>requestAnimationFrame(done));
    }while(performance.now()-start<1800);
    throw Error(name+' did not settle');
  }
  function seek(t){
    const owned=effects();
    if(!owned.length)throw Error('Expected active local production effects');
    for(const a of owned){a.pause();a.currentTime=t;}
    return frame();
  }
  function resume(){for(const a of effects())a.play();}
  window.phase54={press,frame,measure,seek,resume,cards};
}
