import {createHeatmap} from './heatmap.js';
import {el,button} from '../ui/elements.js';
import {dailyReport,progressEditor,localDay,eventLabel} from './report.js';
import {taskEditor} from '../tasks/tasks.js';
import './progress.css';

export function progressPanel(ctx,owner) {
  const root=el('section','panel bounded-panel progress-panel');
  const heading=el('header','section-heading');
  heading.append(el('h2','','Progress'));
  if (!owner) heading.append(button('Statistics',async()=>{const {statistics}=await import('./statistics.js');return statistics(ctx);}));
  let year=new Date().getFullYear();
  const nav=el('div','actions progress-years'), label=el('strong');
  function changeYear(delta){year+=delta;calendar();if(tab==='Oaths')renderHistory();}
  const prev=button('‹',()=>changeYear(-1)),next=button('›',()=>changeYear(1));
  prev.setAttribute('aria-label','Previous year');next.setAttribute('aria-label','Next year');nav.append(prev,label,next);
  const heat=createHeatmap(day=>dailyReport(ctx,day,owner));
  const selectors=el('div','segmented-controls'),history=el('header','section-heading progress-history-heading'),body=el('div','scroll-body progress-history');
  history.append(el('h3','','History'),selectors);
  const key=owner?'workspace-progress':'home-progress';
  let historyLimit=50;
  let tab=sessionStorage.getItem(key) || 'Reports';
  for (const name of ['Reports','Activity','Tasks','Oaths']) selectors.append(button(name,()=>{
    if(tab===name)return;
    tab=name;historyLimit=50;sessionStorage.setItem(key,name);body.scrollTop=0;renderHistory();
  }));
  root.append(heading,nav,heat.root,history,body);
  const matches=e=>!owner || e.owner===owner && !e.removedWorkspace;
  function calendar(){
    const now=localDay();
    label.textContent=year;
    prev.disabled=year<=1900;next.disabled=year>=Number(now.slice(0,4));
    heat.refresh(year,now,ctx.progress.reports().filter(matches));
  }
  function historyRows() {
    if (tab === 'Oaths') return ctx.oaths.history();
    if (tab === 'Reports') {
      return [...ctx.progress.reports()].sort((a, b) =>
        b.day.localeCompare(a.day) || b.updated.localeCompare(a.updated));
    }
    return ctx.progress.activity().filter(event => {
      const isTask = event.action === 'task' || event.action === 'step';
      return !event.reopened && isTask === (tab === 'Tasks');
    });
  }

  function openHistoryItem(record) {
    if (tab === 'Reports') {
      return record.removed ? dailyReport(ctx, record.day) : progressEditor(ctx, record.day, record.owner);
    }
    if (record.taskId) {
      const task = ctx.tasks.find(record.taskId);
      if (task) return taskEditor(ctx, task);
    } else if (record.action.startsWith('project-')) {
      return ctx.openFolder(record.owner);
    } else {
      return ctx.openNote(record.path);
    }
  }

  function renderHistory() {
    for (const control of selectors.children) {
      control.setAttribute('aria-pressed', String(control.textContent === tab));
    }
    const fragment = document.createDocumentFragment();
    const rows = historyRows();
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
      const available = tab === 'Reports' || (!r.removed && (r.taskId
        ? !!ctx.tasks.find(r.taskId) : r.action.startsWith('project-') || /\.md$/i.test(r.path)));
      const label = available ? button(text, () => openHistoryItem(r), { variant: 'quiet' }) : el('span', '', text);
      const metadata = el('small', 'progress-metadata muted');
      const detail = tab === 'Reports'
        ? (r.score == null ? 'Unrated' : r.score + '/4')
        : new Date(r.at).toLocaleTimeString();
      metadata.append(el('span', 'progress-workspace', r.owner), ' ',
        el('span', 'progress-day', r.day), ' ',
        el('span', tab === 'Reports' ? 'progress-rating' : 'progress-time', detail));
      row.append(label, metadata);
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
    if (!group || group === 'progress') calendar();
    const changedTab = (group === 'progress' && tab === 'Reports')
      || (group === 'task' && ['Tasks', 'Oaths'].includes(tab))
      || (group === 'files' && tab === 'Activity');
    if (!group || group === 'oath' || changedTab) renderHistory();
  }
  refresh();return {root,refresh};
}
