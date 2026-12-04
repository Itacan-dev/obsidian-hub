import {el,icon,quietIconCommand} from './elements.js';

export function panelCreate(label,run){
  return quietIconCommand(label,'add',run);
}

// Feature owners pass live controls. Reflow never replaces a focused button.
export function panelHeader(panel,{title=panel,identity,center,create,expand,expanded=false}={}) {
  const root=el('header','panel-header');
  const row=el('div','panel-header-row');
  const left=identity || el('h2','type-panel');
  if(!identity) left.append(icon('panel'+panel),document.createTextNode(title));
  left.classList.add('panel-identity');
  row.append(left);
  if(center){
    center.classList.add('panel-center');
    row.append(center);
  }
  const actions=el('div','panel-actions');
  if(create) actions.append(create);
  if(expand) actions.append(quietIconCommand((expanded?'Collapse ':'Expand ')+title,expanded?'collapsePanel':'expandPanel',expand));
  if(actions.childElementCount) row.append(actions);
  const rule=el('hr','panel-header-rule');
  rule.setAttribute('aria-hidden','true');
  root.append(row,rule);

  let resize;
  if(center){
    const width=node=>node.getBoundingClientRect().width;
    resize=new ResizeObserver(()=>{
      const gap=parseFloat(getComputedStyle(row).columnGap);
      const required=width(center)+2*(Math.max(width(left),width(actions))+gap);
      row.classList.toggle('stacked',!!width(center) && width(row)<required);
    });
    for(const node of [row,left,center,actions]) if(row.contains(node)) resize.observe(node);
  }
  return {root,dispose:()=>resize?.disconnect()};
}
