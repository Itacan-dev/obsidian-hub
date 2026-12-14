import {button,el} from '../../renderer/ui/elements.js';
import {checkTarget} from '../../renderer/ui/field.js';

import {confirmAction} from '../../renderer/ui/dialog.js';

export function showIcons(host) {
  const section=el('section','lab-icons');
  section.append(el('h2','','Iconography'));
  const overlay=el('input'); overlay.type='checkbox';
  const label=el('label','check-line');
  label.append(checkTarget(overlay,'span'),el('span','check-caption','Show target, content slot and SVG bounds'));
  section.append(label);
  const grid=el('div','icon-specimens');
  const metrics=[];
  const samples=[
    ['add','Add sample',''],['sortFiles','','icon-command'],['closeDocument','','compact-command'],
    ['folder','Folder','type-body'],['note','Note','type-body'],['file','Attachment','type-body'],
    ['discloseClosed','','icon-command'],['discloseOpen','','icon-command'],
    ['createNote','Create sample','','primary'],['createFolder','Folder creation',''],
    ['appendToNote','Append sample',''],['showRail','','icon-button','quiet'],['hideRail','','icon-button','quiet'],
    ['dismissWindow','Dismiss sample',''],['openItem','Open sample',''],['previousPeriod','','compact-command']
  ];
  for (const [intent,text,variant,appearance] of samples) {
    const cell=el('div','icon-example'), output=el('small');
    const control=button(text,()=>{}, {symbol:intent,variant,appearance});
    if(!text)control.setAttribute('aria-label','Sample '+intent);
    if(intent==='sortFiles'){control.classList.add('context-choice');control.setAttribute('aria-pressed','true');}
    if(intent==='previousPeriod')control.disabled=true;
    if(intent==='openItem')control.classList.add('muted');
    cell.append(el('strong','',intent),control,output);
    grid.append(cell);
    metrics.push(()=>{
      const svg=control.querySelector('svg'), g=svg.getBoundingClientRect(),t=control.getBoundingClientRect();
      if(!g.width)return;
      const shape=svg.getBBox(),m=svg.getScreenCTM(), scale=Math.hypot(m.a,m.b);
      const cs=getComputedStyle(control), units=parseFloat(getComputedStyle(svg).strokeWidth);
      const range=new Range(); range.selectNodeContents(control.lastChild);
      const gap=text?' · gap '+(range.getBoundingClientRect().left-g.right).toFixed(1):'';
      output.textContent=svg.dataset.iconRole+' · SVG '+g.width+' · drawing '+(shape.width*scale).toFixed(1)+' × '+(shape.height*scale).toFixed(1)+' · stroke '+units+' → '+(units*scale).toFixed(2)+' px · target '+t.width.toFixed(1)+' × '+t.height.toFixed(1)+gap;
      for(const side of ['Top','Right','Bottom','Left'])control.style.setProperty('--slot-'+side.toLowerCase(),cs['padding'+side]);
    });
  }
  overlay.onchange=()=>section.classList.toggle('measure-icons',overlay.checked);
  section.append(grid,button('Inspect destructive confirmation',()=>confirmAction('Discard sample?', 'Synthetic icon specimen.', 'Discard',{destructive:true})));
  const captures=el('details'), image=el('img');
  image.src='icon-consumers.png';image.alt='Production captures of document tab, file tree, task properties and Quick Add tiles in Classic Dark.';
  captures.append(el('summary','','Historical Phase 4E captures · Classic Dark'),image);
  section.append(captures);host.append(section);
  const observer=new ResizeObserver(()=>metrics.forEach(measure=>measure()));
  for(const control of grid.querySelectorAll('button,svg'))observer.observe(control);
}
