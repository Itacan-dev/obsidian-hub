export function inspect(region,{detailed}){
  const round=x=>Math.round(x*100)/100;
  const origin=region.getBoundingClientRect();
  function box(n){
    if(!n)return null;
    const b=n.getBoundingClientRect();return [b.x-origin.x,b.y-origin.y,b.width,b.height].map(round);
  }
  function style(n){
    if(!n)return;
    const s=getComputedStyle(n);
    return {box:box(n),font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,leading:s.lineHeight,
      color:s.color,background:s.backgroundColor,decoration:s.textDecorationLine,padding:s.padding,
      gap:s.gap,radius:s.borderRadius,border:s.borderTop,outline:s.outline,accent:s.accentColor,appearance:s.appearance,
      overflow:s.overflow,scrollRange:[n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]};
  }
  const selectors={title:'.task-row-title .type-body',nameBox:'.task-heading-text',target:'.task-row-title .check-target',
    check:'.task-row-title input',importance:'.task-necessity',location:'.task-row-location',crumb:'.task-row-location svg',
    due:'.task-row-date',dateText:'.task-row-date span',info:'.task-description-toggle',description:'.task-description:not([hidden])',
    summary:'.task-row-steps > summary',steps:'.task-row-steps[open] .task-step-list',stepTarget:'.task-step-list .check-target',
    stepCheck:'.task-step-list input',firstStep:'.task-step-list .task-step-text',secondStep:'.task-step-list > :nth-child(2) .task-step-text',
    relevance:'.task-relevance'};
  const components={header:'header',rule:'.panel-header-rule',list:'.task-list',group:'.task-partition + .task-partition',
    groupTitle:'.task-partition h3',card:'.task-preview',properties:'.task-properties',property:'.task-property > button',
    propertyIcon:'.task-property > button svg',body:'.task-form',field:'.task-property-fields:not([hidden])',footer:'footer'};
  const details=(node,keys)=>Object.fromEntries(Object.entries(keys).map(([k,s])=>[k,style(node.querySelector(s))]));
  const rows=region.matches('.task-row')?[region]:[...region.querySelectorAll('.task-row')];
  return {viewport:[innerWidth,innerHeight],surface:style(region),theme:document.documentElement.dataset.theme,
    text:document.documentElement.dataset.textSize,density:document.documentElement.dataset.density,parts:details(region,components),
    groups:[...region.querySelectorAll('[data-task-group]')].map(n=>({label:n.dataset.taskGroup,box:box(n),open:n.open})),
    tasks:rows.map((n,i)=>{
      const step=n.querySelector('.task-step-list');
      return {name:n.querySelector('.type-body')?.value || n.querySelector('.type-body')?.textContent,
        box:box(n),priority:n.querySelector('.task-necessity')?.dataset.importance,disclosed:!n.closest('details:not([open])'),
        checked:n.querySelector('.task-row-title input')?.checked,path:n.querySelector('.task-row-location')?.title,
        date:n.querySelector('.task-row-date')?.innerText,count:n.querySelector('summary')?.textContent,
        ...(detailed && (i<2 || rows.length===1)?{row:style(n),...details(n,selectors),guide:step?getComputedStyle(step).borderInlineStart:null}:{})};
    })};
}
