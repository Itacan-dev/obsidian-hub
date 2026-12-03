function observe(selectors='', suppliedRoot) {
  const visible = e => e.checkVisibility({visibilityProperty:true}) && e.getBoundingClientRect().width > 0;
  const rows = {};
  for (const selector of selectors.split('|').filter(Boolean)) {
    const scope = suppliedRoot || document;
    if (scope.matches?.(selector) || [...scope.querySelectorAll(selector)].some(visible)) rows[selector]=true;
  }
  const scope=suppliedRoot || [...document.querySelectorAll('dialog[open],.modal')].filter(visible).at(-1) || document;
  const selector='button,[role=button],[role=menuitem],[role=option],.menu-item,.modal-close-button,.clickable-icon,.workspace-tab-header-inner-close-button,.file-row,.collection-card,.home-project-card,.home-resource-card';
  const compact = s=>(s||'').trim().replace(/\s+/g,' ');
  const round = n=>Math.round(n*100)/100;
  const ancestry = e=>[e,e.parentElement,e.parentElement?.parentElement,e.parentElement?.parentElement?.parentElement].filter(Boolean).map(n=>n.id && !n.id.startsWith('dialog-')?'#'+n.id:n.className||n.tagName.toLowerCase()).join(' < ');
  const controls=[],seen=new Map();
  document.querySelectorAll('[data-phase4f-probe]').forEach(n=>n.removeAttribute('data-phase4f-probe'));
  for(const [index,e] of [...scope.querySelectorAll(selector)].entries()){
    if(!visible(e)) continue;
    const c=getComputedStyle(e), r=e.getBoundingClientRect(), parent=e.parentElement;
    const icons=[...e.querySelectorAll('svg')].filter(visible).map(v=>({role:v.dataset.iconRole || v.getAttribute('class'),intent:v.dataset.intent,box:[round(v.getBoundingClientRect().width),round(v.getBoundingClientRect().height)],viewBox:v.getAttribute('viewBox')}));
    const text=compact(e.innerText), label=e.getAttribute('aria-label'), title=e.getAttribute('title');
    const chain=ancestry(e);
    const repeated=e.closest('.heat-day,.heatmap-day,.file-row,.collection-card,.home-project-card,.home-resource-card,.task-row,.agenda-day,.hub-calendar-event,.home-task-row,.hub-explorer-detail-row,.plan-entry,.home-calendar-day,.graph-controls');
    const key=repeated && [e.className, parent.className,icons.map(v=>v.role),e.getAttribute('role'),c.font,text?'text':'',e.matches(':disabled')].join('|');
    if(key && seen.has(key)){seen.get(key).equivalents++;continue;}
    const id=String(index);e.setAttribute('data-phase4f-probe',id);
    const surfaces=[];
    for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.backgroundImage!=='none'||s.backgroundColor!=='rgba(0, 0, 0, 0)'){surfaces.push([s.backgroundColor,s.backgroundImage==='none'?'solid':'image']);if(s.backgroundColor.startsWith('rgb('))break;}}
    const fill=getComputedStyle(e,'::before');
    const range=document.createRange();range.selectNodeContents(e);
    const rects=[...range.getClientRects()].filter(b=>b.height>0);
    const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    const record={id,tag:e.tagName.toLowerCase(),cls:e.className,chain,text,label,title,region:e.closest('section,nav,footer,.modal,.panel,.home-calendar,.project-dashboard,.home-dashboard')?.className,inline:e.getAttribute('style'),tooltipPosition:e.dataset.tooltipPosition,disabled:e.matches(':disabled')||e.getAttribute('aria-disabled')==='true',inert:!!e.closest('[inert]'),pressed:e.getAttribute('aria-pressed'),expanded:e.getAttribute('aria-expanded'),selected:e.getAttribute('aria-selected'),current:e.getAttribute('aria-current'),destructive:e.hasAttribute('data-destructive'),hover:e.matches(':hover'),active:e.matches(':active'),focus:e.matches(':focus-visible'),opacity:c.opacity,rect:[r.x,r.y,r.width,r.height].map(round),centerHit:!!target&&e.contains(target),min:[c.minWidth,c.minHeight],padding:c.padding,gap:c.gap,font:c.font,fontSize:c.fontSize,lineHeight:c.lineHeight,whiteSpace:c.whiteSpace,contentHeight:rects.length?round(Math.max(...rects.map(b=>b.bottom))-Math.min(...rects.map(b=>b.top))):0,icons,display:c.display,direction:c.flexDirection,layout:getComputedStyle(parent).display,peerGap:getComputedStyle(parent).gap,border:c.borderTop,radius:c.borderRadius,background:c.backgroundColor,foreground:c.color,outline:c.outline,offset:c.outlineOffset,shadow:c.boxShadow,surfaces,before:fill.content!=='none'?{size:[fill.width,fill.height],background:fill.backgroundColor}:null,equivalents:1};
    controls.push(record);if(key)seen.set(key,record);
  }
  const root=document.documentElement;
  return {rows,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,prefs:{...root.dataset,rootFont:getComputedStyle(root).fontSize,hostScheme:document.body.classList.contains('theme-dark')?'dark':document.body.classList.contains('theme-light')?'light':null},controls};
}
