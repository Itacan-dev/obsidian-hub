((selectors='',root=document)=>{
  const visible=e=>e.checkVisibility() && e.getBoundingClientRect().width>0;
  const rows={};
  for(const s of selectors.split('|').filter(Boolean))
    if([...(root.matches?.(s)?[root]:[]),...root.querySelectorAll(s)].some(visible))rows[s]=true;
  const scope=root===document ? [...document.querySelectorAll('.modal,dialog[open]')].filter(visible).at(-1)||root:root;
  const box=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>+v.toFixed(2));};
  const get=(e,keys)=>Object.fromEntries(keys.map(k=>[k,e.getAttribute(k)]).filter(([,v])=>v!==null));
  const controls=[],seen=new Map();
  const selector='button,summary,input,select,[role=option],[role=tab],[role=switch],[role=radio],[aria-current],[aria-pressed],[aria-selected],[aria-expanded],[aria-checked],.hub-explorer-detail-row,.hub-explorer-tree-row,.workspace-tab-header.is-active,.checkbox-container,.clickable-icon,.is-selected';
  for(const e of scope.querySelectorAll(selector)){
    if(!visible(e))continue;
    const s=getComputedStyle(e),p=e.parentElement,ps=getComputedStyle(p),attrs=get(e,['aria-label','role','aria-pressed','aria-selected','aria-current','aria-expanded','aria-checked','aria-disabled','aria-controls','aria-activedescendant']);
    const name=e.getAttribute('aria-label')||e.title||e.labels?.[0]?.textContent||e.textContent.trim().slice(0,90);
    const group=p.className?.toString()||p.tagName;
    const key=[e.tagName,e.className,group,e.type,attrs['aria-pressed'],attrs['aria-selected'],!!e.disabled].join('|');
    const count=seen.get(key)||0;if(count>=6)continue;seen.set(key,count+1);
    let backing=e;while(backing.parentElement&&getComputedStyle(backing).backgroundColor==='rgba(0, 0, 0, 0)')backing=backing.parentElement;
    const id=String(controls.length);e.setAttribute('data-phase4f-probe',id);
    controls.push({id,name,tag:e.tagName,type:e.type,classes:e.className?.toString(),group,attrs,tab:e.tabIndex,checked:e.checked,disabled:e.disabled,inert:!!e.closest('[inert]'),focus:e.matches(':focus-visible'),box:box(e),groupBox:box(p),gap:ps.gap,scroll:[p.clientWidth,p.scrollWidth],padding:s.padding,min:[s.minWidth,s.minHeight],radius:s.borderRadius,border:s.borderWidth,edge:s.borderColor,shadow:s.boxShadow,outline:s.outline,offset:s.outlineOffset,font:s.font,ink:s.color,background:s.backgroundColor,backing:getComputedStyle(backing).backgroundColor,icon:e.querySelector('svg')?box(e.querySelector('svg')).slice(2):null});
  }
  return {rows,controls,viewport:[innerWidth,innerHeight],scale:devicePixelRatio,prefs:{...document.documentElement.dataset},bodyClass:document.body.className};
})