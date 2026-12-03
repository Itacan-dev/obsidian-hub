import {button,el} from '../../renderer/ui/elements.js';
import {field} from '../../renderer/ui/field.js';
import {menu,menuTrigger} from '../../renderer/ui/menu.js';
import {showDialog} from '../../renderer/ui/dialog.js';

export function showBoundaries(host,heatmap) {
  const commands=el('div','actions'), fields=el('div','settings-fields');
  const results=el('dl','boundary-readings');
  const selection=button('Pinned',()=>selection.setAttribute('aria-pressed',String(selection.getAttribute('aria-pressed')!=='true')));
  selection.classList.add('context-choice');selection.setAttribute('aria-pressed','true');
  const compact=button('Inspect',()=>input.focus(),{variant:'compact-command'});
  const icon=button('',()=>input.focus(),{appearance:'quiet', variant:'icon-button',symbol:'note'});
  icon.setAttribute('aria-label','Focus boundary field');
  const disabled=button('Unavailable',()=>{});disabled.disabled=true;
  const input=field(fields,'Observation','text','Canopy');
  const select=field(fields,'Station','select','North',['North','South']);
  const notes=field(fields,'Notes','textarea','Afternoon reading');
  const label=el('label','check-target');
  const check=el('input');check.type='checkbox';check.setAttribute('aria-label','Reviewed');
  label.append(check);commands.append(selection,compact,icon,disabled,label);
  const launches=el('div','actions');
  const menuButton=menuTrigger(button('Inspect menu',()=>{
    menu(menuButton,[{label:'North station',run:()=>{select.value='North';}}]);
    measureFloat('Action menu',document.querySelector('.action-menu:popover-open'));
  }));
  const windowButton=button('Inspect window',()=>{
    const body=el('div','divided-body');field(body,'Sample location','text','Western station');
    const pending=showDialog({title:'Boundary inspection',content:body,actions:[{label:'Done',value:true,primary:true}]});
    const dialog=document.querySelector('dialog[open]');
    measureFloat('Dialog',dialog);
    reading('Dialog footer',getComputedStyle(dialog.querySelector('footer')).borderTop);
    return pending;
  });
  launches.append(menuButton,windowButton);
  const captures=el('details','boundary-captures');
  const corners=el('img');corners.src='./boundary-corners.png';
  corners.alt='Phase 4C and 4D native-scale crops of command, panel, card, dialog, menu, cover and rail corners, with measured radii.';
  captures.append(el('summary','','Compare production corners · Classic Dark'),corners);
  host.append(commands,fields,launches,results,captures);
  const rows=new Map();
  function reading(name,value) {
    if(!rows.has(name)){
      const term=el('dt','',name),description=el('dd');
      results.append(term,description);rows.set(name,description);
    }
    rows.get(name).textContent=value;
  }
  function measureFloat(name,node) {
    const s=getComputedStyle(node);
    reading(name,s.borderRadius+' corner · '+s.borderTopWidth+' frame · '+s.boxShadow);
  }
  function refresh(){
    for(const [name,node] of [['Command',selection],['Compact',compact],['Icon',icon],['Disabled',disabled],
      ['Field',input],['Select',select],['Textarea',notes],['Checkbox',check],['Heatmap cell',heatmap.querySelector('.heat-day')]]){
      const s=getComputedStyle(node);
      reading(name,s.borderTopLeftRadius+' CSS corner · '+s.borderTop+(node===check?' · native paint':''));
    }
  }
  host.addEventListener('focusin',event=>{
    const owner=event.target.closest('.check-target') || event.target;
    const s=getComputedStyle(owner);
    reading('Focused target',s.outline+' · offset '+s.outlineOffset);
  });
  refresh();
  return refresh;
}
