((selectors='',root=document)=>{
  const box=e=>e&&['x','y','width','height'].map(k=>+e.getBoundingClientRect()[k].toFixed(2));
  const visible=e=>e.checkVisibility() && e.getBoundingClientRect().width>0;
  const rows={};
  for(const s of selectors.split('|').filter(Boolean)){
    const e=[...(root.matches?.(s)?[root]:[]),...root.querySelectorAll(s)].find(visible);
    if(e) rows[s]=true;
  }
  const scope=root===document ? [...document.querySelectorAll('dialog[open],.modal')].filter(visible).at(-1)||root : root;
  const controls=[];const counts=new Map();
  for(const e of scope.querySelectorAll('input,textarea,select,[contenteditable=true]')){
    if(!visible(e))continue;
    const label=e.labels?.[0],s=getComputedStyle(e),p=getComputedStyle(e,'::placeholder');
    const id=String(controls.length), name=e.getAttribute('aria-label')||label?.firstChild?.textContent?.trim()||e.placeholder||e.title||'';
    const key=[e.tagName,e.type,e.className,name,e.checked].join('|');
    const count=(counts.get(key)||0)+1;counts.set(key,count);
    if(count>2)continue;
    e.setAttribute('data-input-probe',id);
    const parent=e.parentElement,ps=getComputedStyle(parent);
    let background=e;
    while(background.parentElement&&getComputedStyle(background).backgroundColor==='rgba(0, 0, 0, 0)')background=background.parentElement;
    let outside=e.parentElement;
    while(outside?.parentElement&&getComputedStyle(outside).backgroundColor==='rgba(0, 0, 0, 0)')outside=outside.parentElement;
    const b=box(e),px=k=>parseFloat(s[k])||0;
    controls.push({id,type:e.type||e.tagName.toLowerCase(),tag:e.localName,name,className:e.className,parent:parent.className,box:b,
      contentBox:[e.clientWidth-px('paddingLeft')-px('paddingRight'),e.clientHeight-px('paddingTop')-px('paddingBottom')],
      label:label?.firstChild?.textContent?.trim().slice(0,80),labelBox:box(label),gap:ps.gap,parentGap:getComputedStyle(parent.parentElement||parent).gap,
      font:s.font,fontFamily:s.fontFamily,fontSize:s.fontSize,line:s.lineHeight,labelFont:label&&getComputedStyle(label).font,
      padding:s.padding,minHeight:s.minHeight,minWidth:s.minWidth,border:s.border,borderWidths:s.borderWidth,radius:s.borderRadius,
      ink:s.color,surface:s.backgroundColor,backing:getComputedStyle(background).backgroundColor,outerBacking:outside&&getComputedStyle(outside).backgroundColor,placeholder:e.placeholder,placeholderInk:p.color,
      accent:s.accentColor,appearance:s.appearance,resize:s.resize,caret:s.caretColor,outline:s.outline,offset:s.outlineOffset,focus:e.matches(':focus-visible'),hover:e.matches(':hover'),
      disabled:e.matches(':disabled'),readonly:e.readOnly,checked:e.checked,indeterminate:e.indeterminate,required:e.required,valid:e.validity?.valid,validation:e.validationMessage,
      constraints:[e.min,e.max,e.step,e.maxLength],value:String(e.value??e.textContent).slice(0,120),scroll:[e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight],inert:!!e.closest('[inert]'),
      options:e.options&&[...e.options].map(o=>[o.text,o.disabled]),role:e.getAttribute('role'),expanded:e.getAttribute('aria-expanded'),title:e.title});
  }
  const groups=[];
  for(const g of scope.querySelectorAll('.hub-context-bar,.hub-context-search,.dashboard-context,.context-search')){
    if(!visible(g))continue;
    const piece=e=>{const s=getComputedStyle(e);return {tag:e.localName,name:e.getAttribute('aria-label')||e.className,box:box(e),border:s.border,borderWidths:s.borderWidth,radius:s.borderRadius,padding:s.padding,gap:s.gap,background:s.backgroundColor};};
    groups.push({group:piece(g),children:[...g.children].filter(visible).map(piece)});
  }
  return {rows,controls,groups,viewport:[innerWidth,innerHeight],scale:devicePixelRatio,prefs:{...document.documentElement.dataset},scheme:getComputedStyle(document.body).colorScheme,locale:navigator.language};
})
