// Review-only DOM surgery after the real draw. This file is never imported by the application.
import {icon as sampleIcon} from '../ui/elements.js';
import times from '../../contracts/plan-time.cjs';
function sample({root,compact,compactList:list,footer,ctx,create,compactRecord}) {
  const panel=compactRecord(),current=ctx.plans.current();
  list.classList.remove('demo-overflow');
  delete compact.dataset.demo;
  root.classList.toggle('cp-test',window.tryLook);
  if(!window.tryLook || panel?.finished || !ctx.plans.dated())return;
  const session=ctx.library.session;
  if(current){
    compact.dataset.demo='active';
    const old=list.querySelector('.plan-card-heading');
    old?.remove();
    const rows=list.querySelector('ol');
    if(!rows?.childElementCount) rows?.remove();
    for(const li of list.querySelectorAll('.plan-entry')){
      const e=current.entries.find(a=>a.id===li.dataset.entry),identity=li.querySelector('.plan-item-identity');
      if(!identity || e.kind==='task')continue;
      identity.firstChild.replaceWith(sampleIcon(e.kind==='workspace'?'panelWorkspaces':'note'));
      if(e.kind!=='workspace'&&!e.missing && !identity.parentElement.disabled){
        identity.querySelector('small').textContent=e.ref.split('/').slice(0,-1).join(' › ');
        identity.parentElement.setAttribute('aria-description',e.ref);
      }
    }
    const edit=button('Edit plan',async()=>{
      await ctx.reloadWork();
      const p=ctx.plans.current();
      if(session!==ctx.library.session || !root.isConnected || !root.querySelector('.plan-compact') ||
         !p || p.id!==current.id || p.started!==current.started || p.revision!==current.revision)return;
      await openPlanner(ctx,{selected:p});
      if(document.activeElement===document.body)(footer.querySelector('.demo-edit') || create).focus({preventScroll:true});
    },{appearance:'quiet',variant:'demo-edit',symbol:'editPlan'});
    footer.prepend(edit);
    footer.querySelector('.plan-finish')?.prepend(sampleIcon('panelProgress'));
    requestAnimationFrame(()=>list.classList.toggle('demo-overflow',list.scrollHeight>list.clientHeight));
    return;
  }
  // Controlled, known readable fixtures only. No fallback for unavailable states is under test here.
  compact.dataset.demo='idle';
  const date=t=>times.civilDay(t,Intl.DateTimeFormat().resolvedOptions().timeZone);
  const today=date(Date.now());
  const future=()=>ctx.plans.scheduled().filter(p=>Date.parse(p.assignedAt)>Date.now() && ctx.plans.access(p)==='full')
    .sort((a,b)=>Date.parse(a.assignedAt)-Date.parse(b.assignedAt))[0];
  const next=future(),soon=next && date(Date.parse(next.assignedAt))===today;
  const earlier=ctx.plans.history().some(p=>date(Date.parse(p.started || p.assignedAt))===today);
  const center=el('div','demo-center');
  const stamp=soon && new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',
    ...(next.timeZone!==Intl.DateTimeFormat().resolvedOptions().timeZone?{timeZoneName:'short'}:{})}).format(new Date(next.assignedAt));
  center.append(sampleIcon(soon?'timePicker':'panelPlan'),el('p','',soon?'Next plan at '+stamp:earlier?'Nothing else scheduled today':'What will you work on today?'));
  if(!soon && !earlier)center.append(button('Create plan',()=>create.click(),{appearance:'primary'}));
  list.replaceChildren(center);
  footer.replaceChildren();footer.hidden=!next;
  if(next)footer.append(button('See upcoming plans',async()=>{
    await ctx.reloadWork();
    const p=future();
    if(session!==ctx.library.session || !root.querySelector('.plan-compact') || !root.isConnected ||
      !p || ctx.plans.current() || p.id!==next.id || p.revision!==next.revision || p.assignedAt!==next.assignedAt)return;
    await openPlanner(ctx,{day:p.day,selected:p});
    if(document.activeElement===document.body)(footer.querySelector('button') || create).focus({preventScroll:true});
  },{appearance:'quiet'}));
}
