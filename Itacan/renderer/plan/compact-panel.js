import {el,button,icon} from '../ui/elements.js';
import {panelCreate} from '../ui/panel-header.js';
import {offerAfterFinish} from '../progress/report.js';
import {openPlanner} from './planner.js';
import {confirmPlanFinish,planTarget} from './plan-actions.js';
import {planKey} from './plan-card.js';
import {sameCompactView} from './compact-state.js';

export function compactPanel(ctx,{entryList,dashboardCard,editor}) {
  const session=ctx.library.session;
  const root=el('div','plan-compact'),list=el('div','plan-compact-list scroll-body');
  const footer=el('footer','plan-footer');
  list.setAttribute('role','region');
  list.setAttribute('aria-label','Plan contents');
  root.append(list,footer);
  const create=panelCreate('New plan',()=>run('new',create));
  let view,failed=false,busy=false,expanded=false;
  const mounted=()=>ctx.library?.session===session && create.isConnected && !create.closest('[inert]');
  const read=()=>failed?{kind:'unavailable'}:ctx.plans.compact();
  const needsRead=()=>failed || !expanded && view?.kind==='loading';

  // The header survives refreshes. The invitation and the other body triggers
  // are replaced, so keep the lock and return destination with this visit.
  async function run(action,trigger) {
    if(busy || !mounted() || !trigger.isConnected || trigger.hidden || trigger.disabled || document.querySelector('dialog[open]'))return;
    const origin=view,wasExpanded=expanded;
    const here=()=>mounted() && expanded===wasExpanded && !document.querySelector('dialog[open]');
    const target=action==='finish' && planTarget(origin.plan);
    async function revalidate(){
      if(!await ctx.reloadWork() || !here() || create.disabled)return;
      const live=read();
      if(action==='new')return live;
      if(!sameCompactView(origin,live) || origin.day!==live.day ||
          origin.plan?.revision!==live.plan?.revision)return;
      if(action==='edit' && !live.edit || action==='finish' && !live.finish)return;
      return live;
    }
    busy=true;
    try {
      const current=await revalidate();
      if(!current || !here())return;
      if(action==='new' || action==='invite'){
        if(ctx.plans.dated())await openPlanner(ctx,{create:true});
        else if(!ctx.plans.current()){
          await ctx.plans.start({expectEmpty:true});
          if(here() && ctx.plans.current())await editor(ctx);
        }
      }else if(action==='finish'){
        if(!await confirmPlanFinish() || !here())return;
        if(!await revalidate() || !here())return;
        await ctx.plans.finish(target);
        // A late wake can finish an assignment whose stored preview day has passed.
        if(here() && view.kind==='loading')await ctx.reloadWork();
        if(here())await offerAfterFinish(ctx);
      }else if(action==='hide'){
        await ctx.plans.hidePreview({planId:current.plan.id});
      }else if(ctx.plans.dated()){
        await openPlanner(ctx,{day:current.plan.day,selected:current.plan});
      }else await editor(ctx);
    }finally{
      busy=false;
      if(here() && document.activeElement===document.body){
        const equivalent=!expanded && sameCompactView(origin,view) &&
          root.querySelector('[data-action="'+action+'"]:enabled');
        (equivalent || create).focus({preventScroll:true});
      }
    }
  }

  function command(action,label,symbol) {
    const control=button(label,()=>run(action,control),{appearance:action==='invite'?'primary':'quiet',symbol});
    control.dataset.action=action;
    return control;
  }
  function active(plan){
    const card=el('article','plan-card plan-compact-card'),body=el('div','plan-card-body');
    card.dataset.planKey=planKey(plan);
    if(plan.note)body.append(el('p','plan-card-note multiline',plan.note));
    if(plan.entries.length)body.append(entryList(ctx,plan,{card:true,compactPlan:true}));
    card.append(body);
    const edit=command('edit','Edit plan','editPlan'),finish=command('finish','Finish plan','finishPlan');
    edit.disabled=!view.edit;
    finish.disabled=!view.finish;
    footer.append(edit,finish);
    return card;
  }
  function content(){
    if(view.kind==='active')return active(view.plan);
    if(view.kind==='preview'){
      const card=dashboardCard(view.plan).root;
      card.classList.add('plan-compact-card');
      footer.append(command('hide','Hide'));
      return card;
    }
    const group=el('div','plan-center');
    if(view.kind==='open'){
      group.append(icon('panelPlan'),el('p','','What will you work on today?'),command('invite','Create plan'));
    }else if(view.kind==='upcoming'){
      group.append(icon('planClock'),el('p','','Next plan at '+view.time));
      footer.append(command('browse','See upcoming plans'));
    }else{
      const text={past:'Nothing else scheduled today',loading:'Loading plan…',creating:'Creating plan…',unavailable:'Plan unavailable'};
      group.append(el('p','',text[view.kind]));
    }
    return group;
  }

  // Reserve matching gutters only while the whole note and list overflow.
  const resize=new ResizeObserver(()=>{
    const overflow=list.scrollHeight>list.clientHeight;
    list.classList.toggle('has-overflow',overflow);
    if(overflow)list.tabIndex=0;
    else list.removeAttribute('tabindex');
  });
  function syncHeader(value){
    expanded=value;
    create.hidden=!ctx.plans.dated() && !!ctx.plans.current();
    create.disabled=failed || !expanded && ['unavailable','loading','creating'].includes(view?.kind);
  }
  function draw(next=read()){
    const same=sameCompactView(view,next);
    view=next;
    syncHeader(false);
    resize.disconnect();
    root.dataset.state=view.kind;
    footer.replaceChildren();
    list.replaceChildren(content());
    footer.hidden=!footer.childElementCount;
    if(view.kind==='active'){
      resize.observe(list);
      resize.observe(list.firstElementChild);
    }else{
      list.classList.remove('has-overflow');
      list.removeAttribute('tabindex');
    }
    return same;
  }
  return {root,create,list,draw,read,syncHeader,needsRead,
    canReplaceTask:next=>sameCompactView(view,next) && view.plan.revision===next.plan.revision &&
      view.edit===next.edit && view.finish===next.finish,
    setFailed(value){failed=value;},
    dispose(){resize.disconnect();}};
}
