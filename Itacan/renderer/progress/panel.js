import {choiceGroup} from '../ui/choice.js';
import {createHeatmap} from './heatmap.js';
import {el,button} from '../ui/elements.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {dailyReport,progressEditor,localDay,eventLabel} from './report.js';
import {taskEditor} from '../tasks/tasks.js';

export function progressPanel(ctx,owner) {
  const root=el('section','panel bounded-panel progress-panel');
  const heading=panelHeader('Progress',{create:panelCreate('Create progress report',async()=>{
    await ctx.reloadWork();
    return progressEditor(ctx,localDay(),null,{current:owner});
  })});
  let year=new Date().getFullYear();
  const nav=el('div','actions progress-years'), label=el('strong');
  function changeYear(delta){year+=delta;calendar();if(tab==='Oaths')renderHistory();}
  const prev=button('',()=>changeYear(-1),{variant:'compact-command',symbol:'previousPeriod'}),next=button('',()=>changeYear(1),{variant:'compact-command',symbol:'nextPeriod'});
  prev.setAttribute('aria-label','Previous year');next.setAttribute('aria-label','Next year');nav.append(prev,label,next);
  const heat=createHeatmap(day=>dailyReport(ctx,day,owner));
  const history=el('header','section-heading'),body=el('div','scroll-body progress-history');
  const key=owner?'workspace-progress':'home-progress';
  let historyLimit=50;
  const categories=['Reports','Activity','Tasks','Oaths'].map(id=>({id}));
  const stored=sessionStorage.getItem(key);
  let tab=categories.some(option=>option.id===stored)?stored:'Reports';
  const choices=choiceGroup('History category',name=>{
    if(tab===name)return;
    tab=name;historyLimit=50;sessionStorage.setItem(key,name);body.scrollTop=0;renderHistory();
  });
  const historyTitle=el('div','actions');
  historyTitle.append(el('h3','type-section','History'));
  if (!owner) historyTitle.append(button('Statistics',async()=>{const {statistics}=await import('./statistics.js');return statistics(ctx);}));
  history.append(historyTitle,choices.element);
  root.append(heading.root,nav,heat.root,history,body);
  const matches=e=>!owner || e.owner===owner && !e.removedWorkspace;
  function calendar(){
    const now=localDay();
    label.textContent=year;
    prev.disabled=year<=1900;next.disabled=year>=Number(now.slice(0,4));
    heat.refresh(year,now,ctx.progress.reports().filter(matches));
  }
  function renderHistory(){
    choices.update(categories,tab);
    const fragment=document.createDocumentFragment();
    const rows=tab==='Oaths'?ctx.oaths.history():tab==='Reports'?[...ctx.progress.reports()].sort((a,b)=>b.day.localeCompare(a.day)||b.updated.localeCompare(a.updated)):
      ctx.progress.activity().filter(e=>!e.reopened && (tab==='Tasks')===['task','step'].includes(e.action));
    const visible=rows.filter(r=>matches(r) && (tab!=='Oaths' || r.day?.startsWith(year+'-')));
    if(tab==='Oaths' && visible.length){
      const sessions=visible.filter(r=>r.startedAt || ['fulfilled','broken','interrupted'].includes(r.status));
      const minutes=Math.round(sessions.reduce((ms,r)=>ms+(r.activeMs || 0),0)/60000);
      fragment.append(el('small','muted',year+' · '+sessions.length+' taken · '+sessions.filter(r=>r.status==='fulfilled').length+
        ' fulfilled · '+sessions.filter(r=>r.status==='broken').length+' broken · '+minutes+' min recorded'));
    }
    for(const r of visible.slice(0,historyLimit)){
      const row=el('div','progress-row');
      if(tab==='Oaths'){
        const details=el('details');
        details.append(el('summary','','Oath '+r.status+' · '+r.day),el('p','muted',r.originalOwner || r.owner),
          el('p','',r.condition==='duration'?'Fixed duration':r.condition==='manual'?'Until ended':'Until selected tasks are complete'),
          el('p','',(r.selected || []).map(t=>t.title).join(' · ')),
          el('small','muted',r.activeMs==null?'Active time unknown':Math.round(r.activeMs/60000)+' min committed'));
        row.append(details);fragment.append(row);continue;
      }
      const text=tab==='Reports'?r.summary || 'No reflection':eventLabel(r);
      const open=tab==='Reports'?()=>r.removed?dailyReport(ctx,r.day):progressEditor(ctx,r.day,r.owner):
        r.taskId?()=>{const task=ctx.tasks.find(r.taskId);return task && taskEditor(ctx,task);}:
        ()=>r.action.startsWith('project-')?ctx.openFolder(r.owner):ctx.openNote(r.path);
      const available=tab==='Reports' || (!r.removed && (r.taskId?!!ctx.tasks.find(r.taskId):r.action.startsWith('project-') || /\.md$/i.test(r.path)));
      row.append(available?button(text,open,{appearance:'quiet', variant:'type-body'}):el('span','',text),el('small','muted',[r.owner,r.day,tab==='Reports'?(r.score==null?'Unrated':r.score+'/4'):new Date(r.at).toLocaleTimeString()].join(' · ')));
      fragment.append(row);
    }
    if(visible.length>historyLimit)fragment.append(button('Show more',()=>{
      const top=body.scrollTop;
      historyLimit+=50;renderHistory();body.scrollTop=top;
      body.children[historyLimit-50]?.querySelector('button')?.focus({preventScroll:true});
    }));
    if(!fragment.childNodes.length)fragment.append(el('p','empty',{Reports:'No progress reports yet.',Activity:'No recent activity.',Tasks:'No task progress recorded.',Oaths:'No Oaths recorded yet.'}[tab]));
    body.replaceChildren(fragment);
  }
  function refresh(group){
    if (!group || group==='progress')calendar();
    if (!group || group==='progress' && tab==='Reports' || group==='task' && ['Tasks','Oaths'].includes(tab) || group==='oath' && tab==='Oaths' || group==='files' && tab==='Activity')renderHistory();
  }
  refresh();return {root,refresh};
}
