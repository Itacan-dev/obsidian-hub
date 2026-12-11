// Executed inside the production renderer. Coordinates are CSS pixels at zoom 1.
export function measure(panel){
  const q=s=>panel.querySelector(s), rect=n=>n.getBoundingClientRect();
  const num=n=>Math.round(n*100)/100;
  const box=n=>{const b=rect(n);return [b.x,b.y,b.width,b.height].map(num);};
  const style=n=>getComputedStyle(n);
  const range=n=>{const r=document.createRange();r.selectNodeContents(n);return num(r.getBoundingClientRect().width);};
  const browser=q('.folder-browser'),tree=q('.file-tree'),list=q('.folder-contents'),preview=q('.file-preview-pane');
  const current=q('.tree-line[aria-current]'),rows=q('.file-list'),crumbs=q('.folder-crumbs');
  const first=q('.file-row'),selected=q('.file-row[aria-selected=true]')||first,caption=selected?.querySelector('.file-name > span');
  const head=q('.file-preview-heading'),name=head.firstElementChild,table=q('.file-table');
  const header=q('.panel-header-rule'),b=rect(browser),frame=rect(panel);
  const folderLabels=[...tree.querySelectorAll('.tree-line')].filter(row=>
    row===current || !!row.querySelector('.tree-origin') || row.dataset.treePath.endsWith('/Long-term monitoring at the northern boundary'));
  const visiblePanes=[tree,list,...(preview.hidden?[]:[preview])];
  return {
    viewport:[innerWidth,innerHeight],scheme:document.documentElement.dataset.theme,
    text:document.documentElement.dataset.textSize,density:document.documentElement.dataset.density,
    layout:browser.dataset.layout,tracks:style(panel.parentElement).gridTemplateRows,panel:box(panel),headerRule:box(header),browser:box(browser),
    insets:[b.left-frame.left,frame.right-b.right,frame.bottom-b.bottom].map(num),
    panes:visiblePanes.map(box),treeContent:box(tree.querySelector('.tree-line')),listMin:style(browser).getPropertyValue('--files-contents-min'),
    panesDetail:visiblePanes.map(p=>{
      const heading=p.firstElementChild,body=p.lastElementChild,rule=getComputedStyle(p,'::after');
      return {heading:box(heading),body:box(body),ruleBottom:num(rect(heading).bottom+parseFloat(style(heading).marginBottom)),
        rule:rule.borderBottom,divider:style(p).borderInlineStart,topDivider:style(p).borderTop};
    }),
    sort:[...q('.file-columns').children].map(n=>({key:n.dataset.key,box:box(n),font:style(n).fontWeight,ink:style(n).color})),
    row:selected && {path:selected.dataset.path,box:box(selected),columns:[...selected.children].map(box),label:caption.innerText,
      fullTextWidth:range(caption),availableName:num(rect(selected.firstElementChild).width-rect(selected.querySelector('svg')).width-parseFloat(style(selected.firstElementChild).gap)),
      nameFont:style(caption).fontWeight,glyph:box(selected.querySelector('svg')),objectInk:style(selected.querySelector('svg')).color,
      dateFont:style(selected.lastElementChild).fontSize,modified:selected.children[1].innerText,ink:style(selected).color,
      background:style(selected).backgroundColor,shadow:style(selected).boxShadow,rule:style(selected).borderBottom,radius:style(selected).borderRadius},
    heading:[head.textContent,box(head),head.tabIndex,name.scrollWidth,name.clientWidth],
    breadcrumbs:{text:crumbs.innerText,positions:[crumbs.scrollLeft,crumbs.clientWidth,crumbs.scrollWidth],current:crumbs.querySelector('[aria-current]')?.innerText},
    treeLabels:folderLabels.map(n=>{
      const caption=n.querySelector('.tree-caption'),primary=n.querySelector('.tree-label'),origin=n.querySelector('.tree-origin');
      const button=n.querySelector('.tree-entry');
      return {path:n.dataset.treePath,level:n.getAttribute('aria-level'),
        available:num(rect(button).width-parseFloat(style(button).paddingInlineStart)-rect(button.querySelector('svg')).width-parseFloat(style(button).gap)),
        caption:box(caption)[2],primary:[primary.clientWidth,primary.scrollWidth],origin:origin && [origin.clientWidth,origin.scrollWidth]};
    }),
    tableOverflow:table.scrollWidth-table.clientWidth,gutter:rows.offsetWidth-rows.clientWidth,outerOverflow:document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth
  };
}
