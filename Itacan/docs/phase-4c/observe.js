// Evaluated in a disposable renderer. Coordinates are CSS pixels in the content viewport.
((selectors,root=document)=>{
  const box=e=>Object.fromEntries(['x','y','width','height'].map(k=>[k,Math.round(e.getBoundingClientRect()[k]*100)/100]));
  const rows={};
  for(const selector of selectors.split('|')){
    const e=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)].find(n=>n.checkVisibility() && n.getBoundingClientRect().width);
    if(!e)continue;
    const s=getComputedStyle(e);
    rows[selector]={box:box(e),padding:s.padding,margin:s.margin,gap:s.gap,min:[s.minWidth,s.minHeight],max:[s.maxWidth,s.maxHeight],
      overflow:[s.overflowX,s.overflowY],scroll:[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight],font:s.fontSize,border:s.borderTopWidth};
  }
  return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,rootFont:getComputedStyle(document.documentElement).fontSize,rows};
})
