import {el,icon} from '../ui/elements.js';

export function planMarker(level,className) {
  const marker=el('span',className);
  marker.dataset.planLevel=level;
  marker.title=level==='direct'?'Explicitly included in the active Plan':'Contains work included in the active Plan';
  marker.setAttribute('aria-hidden','true');
  if(level==='direct') marker.append(icon('panelPlan'));
  return marker;
}

// Keep the physical path, timestamps and existing action hints in the same
// accessible description. Only the supplementary span changes on a Plan update.
export function paintExplorerMarker(row,level,host=row) {
  const previous=host.querySelector(':scope > .explorer-plan-marker');
  if(previous?.dataset.planLevel===level)return;
  const description=previous?.dataset.baseDescription ?? row.getAttribute('aria-description') ?? '';
  previous?.remove();
  if(level){
    const marker=planMarker(level,'explorer-plan-marker');
    marker.dataset.baseDescription=description;
    host.append(marker);
    row.setAttribute('aria-description',[description.replace(/\.$/,''),marker.title].filter(Boolean).join('. '));
  }else if(description)row.setAttribute('aria-description',description);
  else row.removeAttribute('aria-description');
}
