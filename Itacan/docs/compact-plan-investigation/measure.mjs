export function measure(n){
  const q=(s,r=n)=>r.querySelector(s),box=e=>e?.getBoundingClientRect(),origin=box(n);
  const C=e=>getComputedStyle(e),num=x=>+x.toFixed(2);
  const rect=e=>{const b=box(e);return b&&[num(b.left-origin.x),num(b.top-origin.y),num(b.width),num(b.height)]};
  const textBox=e=>{
    if(!e)return;
    const node=document.createTreeWalker(e,NodeFilter.SHOW_TEXT).nextNode();
    if(!node)return;
    const range=document.createRange();range.selectNodeContents(node);
    const b=range.getClientRects()[0];
    if(!b)return;
    return {x:num(b.left-origin.x),y:num(b.top-origin.y),line:num(parseFloat(C(e).lineHeight)),firstCenter:num((b.top+b.bottom)/2-origin.y)};
  };
  const list=q('.plan-compact-list'),area=box(list);
  const rows=[...list.querySelectorAll('.plan-entry')].map(li=>{
    const lead=q('.check-face,.plan-item-identity > :first-child',li);
    const title=q('.task-heading-text button,.plan-item-caption > span',li);
    const meta=q('.task-row-location,.plan-item-caption small',li);
    const b=box(li),t=textBox(title);
    return {label:title?.textContent,row:rect(li),lead:rect(lead),target:rect(q('.check-target input, :scope > button',li)),title:t,meta:textBox(meta),
      delta:t&&lead?num(box(lead).top+box(lead).height/2-origin.y-t.firstCenter):null,visible:b.bottom<=area.bottom+.1&&b.top>=area.top-.1};
  });
  const commands=[...n.querySelectorAll('.panel-header button,.plan-footer button,.demo-center button')].filter(e=>e.getClientRects().length).map(e=>{
    const r=box(e);
    return {name:e.getAttribute('aria-label')||e.textContent,box:rect(e),disabled:e.disabled,hits:[2,r.width/2,r.width-2].map(x=>e.contains(document.elementFromPoint(r.left+x,r.top+r.height/2)))};
  });
  return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,density:document.documentElement.dataset.density,text:document.documentElement.dataset.textSize,
    panel:rect(n),body:rect(list),footer:rect(q('.plan-footer')),frame:rect(q('.plan-card-items')),note:rect(q('.plan-card-note')),scroll:[list.scrollTop,list.clientHeight,list.scrollHeight,list.scrollWidth-list.clientWidth],
    visible:rows.filter(r=>r.visible).length,commands,rows};
}
