(selectors, root = document) => {
  const num = v => Math.round(v * 100) / 100;
  const box = e => {
    const {x,y,width,height} = e.getBoundingClientRect();
    return [x,y,width,height].map(num);
  };
  const visible = e => e.checkVisibility() && e.getBoundingClientRect().width > 0;
  const select = s => [...root.querySelectorAll(s)];
  const rows = {};
  for (const selector of selectors.split('|')) {
    if (!selector) continue;
    const e = [root, ...select(selector)].find(e => e.matches?.(selector) && visible(e));
    if (e) rows[selector] = box(e);
  }
  const compact = s => (s || '').trim().replace(/\s+/g,' ').slice(0,100);
  const identity = e => e && (e.localName + (e.id?'#'+e.id:'') + [...e.classList].map(c=>'.'+c).join(''));
  const all = select('svg,input[type=checkbox],input[type=date],input[type=time],select,summary,button,[role=button],.modal-close-button,.clickable-icon,.collapse-indicator');
  const icons = [], seen = new Set();
  for (const e of all) {
    if (!visible(e) || e.closest('svg') && e.localName !== 'svg') continue;
    const svg = e.localName === 'svg', c = getComputedStyle(e);
    const raw = compact(e.textContent);
    const pseudo = getComputedStyle(e,'::before').content;
    const native = e.matches('select,input,summary');
    if (!svg && !native && (e.querySelector('svg') || !/^[‹›↑↓↕▸▾▶▼×✓+−…⋮☰←→]$/.test(raw) && (!pseudo || /^(normal|none|"")$/.test(pseudo)) && !e.matches('.modal-close-button'))) continue;
    const candidate = e.closest('button,a[href],label,select,input,summary,[role=button],[role=option],[role=treeitem],[role=link],.clickable-icon,.modal-close-button,.menu-item,.tree-item-self,.hub-explorer-detail-row,.hub-explorer-tree-row');
    const control = native && e.matches('input[type=checkbox]') && e.closest('label') || candidate;
    const attr = k => control?.getAttribute(k);
    const title = attr('title') || e.getAttribute('title') || '';
    const nameHint = e.getAttribute('aria-label') || attr('aria-label') || compact(control?.labels?.[0]?.textContent) || compact(control?.textContent) || title;
    const mark = svg && e.querySelector('path,circle,rect,line,polyline,polygon,ellipse,use');
    const ms = mark ? getComputedStyle(mark) : c;
    const ct = mark && mark.getScreenCTM();
    const glyph = svg ? ([...e.classList].find(s=>s.startsWith('lucide-')) || mark?.getAttribute('d') || identity(e)) :
        native ? e.localName + (e.type?' '+e.type:'') : raw || pseudo;
    const parent = identity(e.parentElement), target = identity(control);
    const state = [attr('aria-selected'),attr('aria-pressed'),attr('aria-expanded'),control?.matches(':disabled,[aria-disabled=true]'),control?.matches(':focus-visible'),control?.matches(':checked')];
    const rect=box(e), t=control && box(control);
    const key=JSON.stringify([glyph,parent,target,nameHint,state,rect.slice(2),ms.stroke,ms.color]);
    if (seen.has(key)) continue;
    seen.add(key);
    let pathBounds;
    if(svg && mark){
      const b=e.getBBox(),m=e.getScreenCTM();
      if(m){
        const corners=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(m));
        const xs=corners.map(v=>v.x),ys=corners.map(v=>v.y);
        pathBounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)].map(num);
      }
    }
    const texts=[];
    if(control){
      const walker=document.createTreeWalker(control,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){
        const n=walker.currentNode;if(!n.textContent.trim() || n.parentElement.closest('svg'))continue;
        const range=new Range();range.selectNodeContents(n);const b=box(range);
        if(b[2] && b[3])texts.push(b);
      }
    }
    icons.push({glyph,parent,target,nameHint,title,state,rect,targetRect:t,textRects:texts,pathBounds,
      viewBox:e.getAttribute('viewBox'),authoredWH:[e.getAttribute('width'),e.getAttribute('height')],
      stroke:svg?ms.stroke:null,strokeWidth:svg?ms.strokeWidth:null,cap:svg?ms.strokeLinecap:null,join:svg?ms.strokeLinejoin:null,
      cssStroke:ct?num(parseFloat(ms.strokeWidth)*(ms.vectorEffect==='non-scaling-stroke'?1:Math.hypot(ct.a,ct.b))):null,
      fill:svg?ms.fill:null,color:c.color,targetPaint:control?getComputedStyle(control).backgroundColor:null,
      opacity:[e,control].map(n=>n?getComputedStyle(n).opacity:null),font:svg?null:c.font,cursor:c.cursor,ariaHidden:e.getAttribute('aria-hidden')});
  }
  return {rows,icons,focused:identity(document.activeElement),focusVisible:document.activeElement?.matches(':focus-visible'),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,settings:{...document.documentElement.dataset},bodyClass:document.body.className};
}