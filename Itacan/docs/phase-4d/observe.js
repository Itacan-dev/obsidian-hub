((selectors,root=document)=>{
  const box=e=>Object.fromEntries(['x','y','width','height'].map(k=>[k,+e.getBoundingClientRect()[k].toFixed(2)]));
  const rows={};
  for(const selector of selectors.split('|')){
    const e=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)].find(n=>n.checkVisibility() && n.getBoundingClientRect().width);
    if(!e)continue;
    const s=getComputedStyle(e);
    const clip=[];
    for(let n=e.parentElement;n;n=n.parentElement){
      const a=getComputedStyle(n);
      if(a.overflowX!=='visible'||a.overflowY!=='visible')clip.push([n.className||n.tagName,a.overflow,box(n)]);
    }
    const pseudo={};
    for(const part of ['::before','::after']){
      const a=getComputedStyle(e,part);
      if(a.content!=='none' && a.content!=='normal')pseudo[part]={content:a.content,radius:a.borderRadius,border:a.border,shadow:a.boxShadow,position:a.position};
    }
    rows[selector]={pseudo,box:box(e),border:['Top','Right','Bottom','Left'].map(k=>[s['border'+k+'Width'],s['border'+k+'Style'],s['border'+k+'Color']].join(' ')),
      radius:[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius],outline:s.outline,offset:s.outlineOffset,
      shadow:s.boxShadow,fill:s.backgroundColor,appearance:s.appearance,overflow:s.overflow,boxSizing:s.boxSizing,padding:s.padding,
      clip:clip.slice(0,2),focused:e.matches(':focus-visible'),pressed:e.getAttribute('aria-pressed'),disabled:e.matches(':disabled')};
  }
  const vars={};
  for(const key of ['radius-s','radius-m','radius-l','radius-xl','button-radius','input-radius','checkbox-radius','modal-radius','input-border-width','shadow-s','shadow-l']){
    const v=getComputedStyle(document.body).getPropertyValue('--'+key).trim();
    if(v)vars[key]=v;
  }
  return {vars,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,scheme:getComputedStyle(document.body).colorScheme,bodyClass:document.body.className,
    rootFont:getComputedStyle(document.documentElement).fontSize,dataset:{...document.documentElement.dataset},rows};
})