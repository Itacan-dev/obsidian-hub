import {icon,quietIconCommand} from '../ui/elements.js';

// Keep an unclamped reading position while the same list gets more room.
// A user who browses the taller list supplies a new anchor for restoration.
function browsingPosition(list) {
  const rows=()=>[...list.querySelectorAll('.tree-line,.task-row,summary')].filter(row=>row.getClientRects().length);
  const key=row=>row.dataset.treePath ? JSON.stringify([row.dataset.treePath,row.dataset.doorway]) :
    row.dataset.id || row.parentElement.dataset.taskGroup;
  let anchor,applied;
  function remember(){
    if (!list.clientHeight || anchor && list.scrollTop===applied) return;
    if (!list.scrollTop) {anchor=null;return;}
    const items=rows(), top=list.getBoundingClientRect().top;
    const index=items.findIndex(row=>row.getBoundingClientRect().bottom>top);
    if (index<0) {anchor=null;return;}
    anchor={key:key(items[index]),index,offset:items[index].getBoundingClientRect().top-top};
    applied=list.scrollTop;
  }
  function restore(){
    if (!anchor || !list.clientHeight) return;
    const items=rows();
    const row=items.find(item=>key(item)===anchor.key) || items[Math.min(anchor.index,items.length-1)];
    if (!row) return;
    list.scrollTop+=row.getBoundingClientRect().top-list.getBoundingClientRect().top-anchor.offset;
    applied=list.scrollTop;
  }
  return {remember,restore,forget(){anchor=null;}};
}

// This affects only the two ordinary desk bodies. No layout or dashboard state.
export function railPanels(host,files,tasks) {
  let expanded;
  const panels=[['Files',files.root,files.tree],['Tasks',tasks.root,tasks.list]].map(([name,root,list])=>{
    const command=quietIconCommand('Expand '+name,'expandVertically',()=>arrange(expanded ? null : name));
    root.querySelector('.panel-actions').append(command);
    return {name,root,command,position:browsingPosition(list)};
  });
  function arrange(next) {
    for(const panel of panels) panel.position.remember();
    expanded=next;
    const chosen=panels.find(p=>p.name===next);
    if (chosen) {
      const other=panels.find(p=>p!==chosen);
      if (other.root.contains(document.activeElement)) chosen.command.focus({preventScroll:true});
      if (other.root===files.root) files.closeCreation();
    }
    host.classList.toggle('one-panel',!!expanded);
    for(const {name,root,command} of panels){
      const full=name===expanded;
      root.hidden=!!expanded && !full;
      const label=full?'Restore both panels from '+name:'Expand '+name+' vertically';
      command.title=label;
      command.setAttribute('aria-label',label);
      command.setAttribute('aria-expanded',String(full));
      command.replaceChildren(icon(full?'restoreVertically':'expandVertically'));
    }
    for(const panel of panels) panel.position.restore();
    // In a short rail the restored lower header may have moved below the fold.
    if (panels.some(p=>p.command===document.activeElement))
      document.activeElement.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  host.replaceChildren(files.root,tasks.root);
  arrange(null);
  return {
    filterChanged(){
      panels[0].position.forget();
      if (expanded==='Tasks') arrange(null);
    },
    forget(){for(const panel of panels)panel.position.forget();}
  };
}
