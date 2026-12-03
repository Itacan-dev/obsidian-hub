(selectors = '', root = document) => {
  const clean = value => (value || '').trim().replace(/\s+/g, ' ');
  const round = n => Math.round(n * 100) / 100;
  const rect = element => {
    const {x,y,width,height} = element.getBoundingClientRect();
    return [x,y,width,height].map(round);
  };
  const id = el => el ? el.localName + (el.id ? '#' + el.id : '') + [...el.classList].map(c => '.'+c).join('') : '';
  const shown = el => el.checkVisibility({visibilityProperty:true}) && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
  const rows = {};
  for (const selector of selectors.split('|').filter(Boolean)) {
    const element = [root,...root.querySelectorAll(selector)].find(e => e.matches?.(selector) && shown(e));
    if (element) rows[selector] = rect(element);
  }
  const modal = root === document ? [...document.querySelectorAll('.modal,dialog[open]')].filter(shown).at(-1) : null;
  const scope = modal || root;
  const controls = [];
  const repeated = new Set();
  for (const el of scope.querySelectorAll('button,[role=button],[role=menuitem],[role=option],[role=tab],.menu-item,.clickable-icon,.modal-close-button,.workspace-tab-header-inner-close-button,.hub-expansion-trigger,summary')) {
    if (!shown(el)) continue;
    const c = getComputedStyle(el), before=getComputedStyle(el,'::before'), group = el.parentElement, g = getComputedStyle(group);
    const label = clean(el.innerText), aria = el.getAttribute('aria-label') || '';
    // A single representative per repeated data series or object list keeps the evidence reviewable.
    const repeatedOwner = el.closest('.heat-day,.heatmap,.file-row,.task-row,.collection-card,.hub-explorer-detail-row,.home-task-row,.hub-calendar-event,.home-recent-row,.tree-row,.agenda-row');
    if (repeatedOwner) {
      const key = id(repeatedOwner.parentElement) + '|' + id(repeatedOwner) + '|' + id(el) + '|' + (el.getAttribute('aria-pressed') || '');
      if (repeated.has(key)) continue;
      repeated.add(key);
    }
    const svg = el.querySelector('svg');
    const textRects = [];
    const walker = document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode;
      if (!node.textContent.trim() || node.parentElement.closest('svg')) continue;
      const range=new Range(); range.selectNodeContents(node);
      for(const r of range.getClientRects()) if(r.width && r.height) textRects.push([r.x,r.y,r.width,r.height].map(round));
    }
    const stack = [];
    for(let n=el;n;n=n.parentElement) {
      const s=getComputedStyle(n);
      stack.push([id(n),s.backgroundColor,s.backgroundImage === 'none' ? '' : 'image',s.opacity]);
      if(s.backgroundImage !== 'none' || /^rgb\(/.test(s.backgroundColor)) break;
    }
    const ancestry = [];
    for(let n=group;n && ancestry.length < 6;n=n.parentElement) ancestry.push(id(n));
    const icons = [...el.querySelectorAll('svg')].map(e=>({rect:rect(e),role:e.dataset.iconRole || '',intent:e.dataset.icon || '',hidden:e.getAttribute('aria-hidden')}));
    controls.push({element:id(el),role:el.getAttribute('role') || (el.tagName==='BUTTON'?'button':''),label,aria,
      labelledBy:el.getAttribute('aria-labelledby'),title:el.title,tooltipPosition:el.dataset.tooltipPosition,
      ancestry,rect:rect(el),minimum:[c.minWidth,c.minHeight],padding:c.padding,gap:c.gap,
      font:c.font,whiteSpace:c.whiteSpace,textRects,
      icons,current:el.getAttribute('aria-current'),destructive:el.hasAttribute('data-destructive'),svg:svg ? {rect:rect(svg),viewBox:svg.getAttribute('viewBox'),hidden:svg.getAttribute('aria-hidden'),class:svg.getAttribute('class')} : null,
      display:c.display,direction:c.flexDirection,align:c.alignItems,group:{rect:rect(group),display:g.display,gap:g.gap,columns:g.gridTemplateColumns,justify:g.justifyContent},
      color:c.color,background:c.backgroundColor,before:{content:before.content,background:before.backgroundColor,width:before.width,height:before.height},stack,border:c.borderTop,borderColor:c.borderTopColor,radius:c.borderRadius,
      outline:c.outline,offset:c.outlineOffset,shadow:c.boxShadow,opacity:c.opacity,disabled:el.matches(':disabled,[aria-disabled=true],.menu-item.is-disabled'),
      pressed:el.getAttribute('aria-pressed'),selected:el.getAttribute('aria-selected'),expanded:el.getAttribute('aria-expanded'),busy:el.getAttribute('aria-busy'),
      hover:el.matches(':hover'),active:el.matches(':active'),focus:el.matches(':focus-visible')});
  }
  return {rows,controls,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,settings:{...document.documentElement.dataset},
    rootPx:getComputedStyle(document.documentElement).fontSize,bodyClass:document.body.className};
}
