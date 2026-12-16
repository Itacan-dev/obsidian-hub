import {button,el,quietIconCommand} from '../ui/elements.js';
import {panelHeader,panelCreate} from '../ui/panel-header.js';
import {menu,menuTrigger} from '../ui/menu.js';
import {createProgressReport,localDay} from '../progress/report.js';
import {compactView} from './compact.js';
import {historyView,openEntry} from './history.js';
import {timelineView} from './timeline.js';
import {phaseHues} from './timeline-geometry.js';
import {editItem,milestoneDetail,phaseMenu} from './editors.js';

// The visit owns presentation only. All evidence comes from the current library revision.
export function roadmapPanel(ctx,owner,request,returning){
  const root=el('section','panel bounded-panel roadmap-panel'),body=el('div','rm-body');
  const create=menuTrigger(panelCreate('Add to Roadmap',()=>showMenu()));
  const header=panelHeader('Roadmap',{create});
  root.append(header.root,body);
  const session=ctx.library.session;
  let scope=ctx.roadmaps.scope(),lifetime=new AbortController();
  const saved=returning?.session===session&&returning.owner===owner&&returning.scope===scope?returning:null;
  let compact=saved?.compact||{},timeline=saved?.timeline||{},history=saved?.history;
  let origin=saved?.origin,expanded=false,disposed=false,unavailable=false,writing=false;
  let content,api,popup,notice,timer,revision,day;
  const allowed=()=>!disposed&&session===ctx.library?.session&&scope===ctx.roadmaps.scope()&&ctx.allowsPath(owner);
  function closePopup(){
    if(popup?.matches(':popover-open'))popup.hidePopover();
    popup?.remove();popup=null;
  }
  function clearNotice(){
    clearTimeout(timer);notice?.remove();notice=null;
  }
  function withdraw(){
    lifetime.abort();lifetime=new AbortController();
    closePopup();clearNotice();
    history=origin=undefined;compact={};timeline={};
    // An outgoing crossfade must never outlive a permission change.
    for(const node of root.querySelectorAll('.panel-motion-copy'))node.remove();
  }
  function check(){
    if(!allowed()||unavailable)throw Error('Refresh this Project before changing its roadmap.');
  }
  function restore(key){
    if(!allowed()||root.inert||!root.isConnected||document.querySelector('dialog[open]'))return;
    const match=key&&[...body.querySelectorAll('[data-rm-focus]')].find(n=>n.dataset.rmFocus===key&&!n.closest('[inert]'));
    (match||create).focus({preventScroll:true});
  }
  function undoNotice(label,inverse){
    clearNotice();
    const box=notice=el('div','rm-undo');
    const text=el('span','',label);text.setAttribute('role','status');
    const undo=button('Undo',async()=>{
      await commit(inverse);
      clearNotice();restore();
    },{symbol:'roadmapUndo'});
    box.append(text,undo,quietIconCommand('Dismiss undo','dismissWindow',()=>{clearNotice();restore();}));
    document.body.append(box);
    function expire(){
      if(box.matches(':focus-within,:hover'))timer=setTimeout(expire,2000);
      else clearNotice();
    }
    timer=setTimeout(expire,12000);
  }
  async function commit(changes,label){
    const signal=lifetime.signal;
    if(unavailable&&allowed())await ctx.reloadWork();
    if(signal.aborted)throw Error('This view has closed.');
    check();
    if(writing)throw Error('A roadmap change is still saving.');
    writing=true;
    try{
      await ctx.roadmaps.change(owner,changes);
      if(!allowed()||signal.aborted)return;
      if(label){
        // A later refresh must never supply the expected values for this inverse.
        undoNotice(label,changes.map(({before,after})=>({before:after,after:before})));
      }
    }catch(error){
      if(!signal.aborted)await ctx.reloadWork().catch(()=>{});
      throw error;
    }finally{writing=false;}
  }
  function log(day){
    check();
    return createProgressReport(ctx,owner,day&&day<=localDay()?day:undefined,lifetime.signal);
  }
  function selectedDay(){return expanded?history?.day:undefined;}
  function showMenu(){
    check();
    const target=selectedDay();
    popup=menu(create,[
      {label:'New phase',symbol:'roadmapPhase',run:()=>api.newPhase(target)},
      {label:'New milestone',symbol:'roadmapMark',run:()=>api.newMilestone(target)},
      {label:'Log progress',symbol:'panelProgress',run:()=>log(target)}
    ],{name:'Add to Roadmap'});
  }
  function openHistory(options={}){
    check();
    origin={compact:!expanded,key:document.activeElement?.dataset.rmFocus};
    history={...options};
    if(expanded)paint();
    else request('Roadmap');
    body.querySelector('[aria-label="Back to Roadmap"]')?.focus({preventScroll:true});
  }
  function back(){
    const prior=origin;
    history=origin=undefined;
    if(prior?.compact)request(null);
    else paint();
    restore(prior?.key);
  }
  function paint(defer=false){
    if(disposed)return;
    const key=body.contains(document.activeElement)?document.activeElement.dataset.rmFocus:null;
    closePopup();content?.dispose?.();
    content=undefined;
    const next=ctx.roadmaps.scope();
    if(scope!==next||!allowed()){withdraw();scope=next;}
    revision=ctx.roadmaps.revision();day=localDay();
    if(!allowed()){body.replaceChildren();return;}
    if(unavailable){
      body.replaceChildren(el('p','muted','Project history could not be loaded.'),button('Retry',()=>ctx.reloadWork()));
      return;
    }
    const items=ctx.roadmaps.entries(owner),phases=items.filter(i=>i.kind==='phase');
    const hues=phaseHues(phases);
    phases.sort((a,b)=>a.start.localeCompare(b.start));
    if(history?.phaseId&&!phases.some(p=>p.id===history.phaseId))history={};
    const signal=lifetime.signal;
    const viewApi={
      ctx,owner,items,phases,hues,milestones:items.filter(i=>i.kind==='milestone'),
      today:day,history:ctx.roadmaps.history(owner),state:expanded?(history||timeline):compact,
      allowed:()=>!signal.aborted&&allowed()&&!unavailable,signal,
      refresh:()=>paint(),openHistory,back,log,
      commit:(changes,label)=>{if(signal.aborted)throw Error('This view has closed.');return commit(changes,label);},
      created:id=>{
        if(!signal.aborted&&expanded&&history){history={phaseId:id};paint();}
      },
      newPhase:(a,b)=>editItem(viewApi,'phase',null,a,b),
      newMilestone:a=>editItem(viewApi,'milestone',null,a),
      openEntry:entry=>openEntry(viewApi,entry),
      phaseMenu:(anchor,item)=>{check();popup=phaseMenu(viewApi,anchor,item);},
      milestone:(anchor,item)=>{check();popup=milestoneDetail(viewApi,anchor,item);},
      move:async(before,after)=>{
        await viewApi.commit([{before,after}],before.kind==='phase'?'Phase dates changed':'Target changed');
        return true;
      }
    };
    api=viewApi;
    content=!expanded?compactView(api):history?historyView(api):timelineView(api);
    body.replaceChildren(content);
    const ready=()=>{content?.restore?.();if(key&&!history)restore(key);};
    if(defer)return ready;
    ready();
  }
  function refresh(){
    if(disposed)return;
    if(!unavailable&&revision===ctx.roadmaps.revision()&&day===localDay()&&scope===ctx.roadmaps.scope()&&allowed()
        &&api?.history===ctx.roadmaps.history(owner))return;
    unavailable=false;paint();
  }
  function setExpanded(value,{switching}={}){
    expanded=value;
    if(!value&&!switching)history=origin=undefined;
    return paint(true);
  }
  function visit(){
    if(!allowed()||unavailable)return;
    // Scroll and focus are captured by content.dispose() on departure.
    return {owner,session,scope,compact,timeline,history,expanded,origin};
  }
  function mounted(){
    if(saved?.expanded){
      request('Roadmap');
      if(history){history.restoreFocus=true;content?.restore?.();}
    }else if(saved?.compact?.source)restore(saved.compact.source);
  }
  function workUnavailable(){
    unavailable=true;
    // Hide the projection on read errors. A failed write may keep its own
    // form for retry. A successful reread must validate scope before retrying.
    if(writing&&document.querySelector('dialog[open] .rm-editor'))clearNotice();
    else withdraw();
    paint();
  }
  function dispose(){
    disposed=true;content?.dispose?.();withdraw();header.dispose();
  }
  paint();
  return {root,header,replacement:body,refresh,setExpanded,visit,mounted,workUnavailable,selectedDay,dispose};
}
