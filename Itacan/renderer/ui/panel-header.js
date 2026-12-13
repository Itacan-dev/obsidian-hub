import {el,icon,quietIconCommand} from './elements.js';

export function panelCreate(label,run){
  return quietIconCommand(label,'add',run);
}

// Hosts supply ordered destinations and own expansion, focus and restoration.
export function panelSwitcher(entries,request) {
  const strip=el('nav','panel-switcher');
  strip.setAttribute('aria-label','Expanded panels');
  const switches=new Map();
  for(const entry of entries){
    const control=quietIconCommand(entry.name,'panel'+entry.name,()=>request(entry.name));
    switches.set(entry,control);
    strip.append(control);
  }
  strip.addEventListener('keydown',event=>{
    const buttons=[...switches.values()],index=buttons.indexOf(event.target);
    if(index<0)return;
    const destination={Home:0,End:buttons.length-1,ArrowRight:(index+1)%buttons.length,
      ArrowLeft:(index-1+buttons.length)%buttons.length}[event.key];
    if(destination!==undefined){event.preventDefault();buttons[destination].focus({preventScroll:true});}
  });
  function select(current){
    for (const [entry,control] of switches){
      control.querySelector('span')?.remove();
      if (entry===current){
        control.append(el('span','',entry.name));
        control.setAttribute('aria-current','true');
      } else control.removeAttribute('aria-current');
    }
    return switches.get(current);
  }
  return {strip,select};
}

// Feature owners pass live controls. Reflow never replaces a focused button.
export function panelHeader(panel,{title=panel,identity,center,create,expand,expanded=false}={}) {
  const root=el('header','panel-header');
  const row=el('div','panel-header-row');
  const compactIdentity=identity || el('h2','type-panel');
  if(!identity) compactIdentity.append(icon('panel'+panel),document.createTextNode(title));
  let left=compactIdentity;
  left.classList.add('panel-identity');
  row.append(left);
  if(center){
    center.classList.add('panel-center');
    row.append(center);
  }
  const actions=el('div','panel-actions');
  if(create) actions.append(create);
  if(actions.childElementCount) row.append(actions);
  const rule=el('hr','panel-header-rule');
  rule.setAttribute('aria-hidden','true');
  root.append(row,rule);

  let resize;
  if(center){
    const width=node=>node.getBoundingClientRect().width;
    resize=new ResizeObserver(()=>{
      const gap=parseFloat(getComputedStyle(row).columnGap);
      // The expanded switch strip can already be clipped by its grid track.
      // Measure its full content before deciding whether the center fits.
      const required=width(center)+2*(Math.max(width(left),left.scrollWidth,width(actions))+gap);
      row.classList.toggle('stacked',!!width(center) && width(row)<required);
    });
    for(const node of [row,left,center,actions]) if(row.contains(node)) resize.observe(node);
  }
  let toggle,request;
  function setIdentity(strip){
    const next=strip || compactIdentity;
    if(left!==next){
      resize?.unobserve(left);
      next.classList.add('panel-identity');
      left.replaceWith(next);left=next;
      resize?.observe(left);
    }
  }
  function setExpansion({identity,expanded=false,toggle:callback}){
    setIdentity(identity);
    request=callback;
    if(!toggle){
      toggle=quietIconCommand('Expand '+title,'expandPanel',()=>request());
      actions.append(toggle);
      if(!actions.parentElement){row.append(actions);resize?.observe(actions);}
    }
    const label=(expanded?'Collapse ':'Expand ')+title;
    if(toggle.title!==label){
      toggle.replaceChildren(icon(expanded?'collapsePanel':'expandPanel'));
      toggle.setAttribute('aria-label',label);
      toggle.title=label;
    }
    toggle.setAttribute('aria-expanded',String(expanded));
    return toggle;
  }
  if(expand) setExpansion({identity,expanded,toggle:expand});
  return {root,setIdentity,setExpansion,dispose:()=>resize?.disconnect()};
}
