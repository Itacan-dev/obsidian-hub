import {createHeatmap} from './heatmap.js';
import {projectReports,rollingStart} from './report-projection.js';
import {el,button} from '../ui/elements.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {dailyReport,progressEditor,localDay} from './report.js';

export function progressPanel(ctx,owner) {
  const root=el('section','panel bounded-panel progress-panel');
  const nav=el('div','actions progress-years'),label=el('strong');
  const prev=button('',()=>changeYear(-1),{variant:'compact-command',symbol:'previousPeriod'});
  const next=button('',()=>changeYear(1),{variant:'compact-command',symbol:'nextPeriod'});
  prev.setAttribute('aria-label','Previous year');next.setAttribute('aria-label','Next year');
  nav.append(prev,label,next);
  const header=panelHeader('Progress',{center:owner?undefined:nav,create:panelCreate('Create progress report',async()=>{
    await ctx.reloadWork();
    return progressEditor(ctx,localDay(),null,{current:owner,chooseDay:true});
  })});
  const body=el('div','progress-body'),plot=el('div','progress-plot'),summary=el('small','progress-summary muted');
  const list=el('div','progress-reports scroll-body');
  list.setAttribute('role','region');list.setAttribute('aria-label','Progress reports');
  const heat=createHeatmap(day=>dailyReport(ctx,day,owner));
  plot.append(heat.root);
  root.append(header.root);
  // Workspace adoption comes later. Keep its annual map, year navigation and
  // report access while Settings provides the formerly embedded history tools.
  if(owner){root.classList.add('workspace-progress');root.append(nav);}
  body.append(plot,summary,list);root.append(body);
  let currentYear=new Date().getFullYear(),year=currentYear,expanded=false;
  let annualScroll=0,annualLeft=0,annualDay,rollingDay,limit=50;
  function changeYear(delta){
    year+=delta;limit=50;annualScroll=0;list.scrollTop=0;annualDay=undefined;
    refresh();
  }
  function reportList(reports){
    const fragment=document.createDocumentFragment(),top=list.scrollTop,focused=document.activeElement;
    const focusIndex=[...list.querySelectorAll('button')].indexOf(focused);
    for(const [index,record] of reports.slice(0,limit).entries()){
      const row=el('div','progress-row');
      row.dataset.day=record.day;row.dataset.owner=record.owner;
      row.dataset.created=record.created || '';
      const open=async()=>{
        if(record.removed)await dailyReport(ctx,record.day,null,record);
        else await progressEditor(ctx,record.day,record.owner);
        if(!root.isConnected || root.inert || document.querySelector('dialog[open]'))return;
        const rows=[...list.querySelectorAll('.progress-row')];
        const target=row.isConnected?row:rows.find(n=>n.dataset.day===record.day && n.dataset.owner===record.owner && n.dataset.created===row.dataset.created)
          || rows[Math.min(index,rows.length-1)];
        (target?.querySelector('button') || header.root.querySelector('.panel-actions button')).focus({preventScroll:true});
      };
      const text=record.summary || 'No reflection',control=button(text,open,{appearance:'quiet',variant:'type-body'});
      const metadata=[record.owner+(record.removed?' (removed)':''),record.day,record.score==null?'Unrated':record.score+'/4'].join(' · ');
      control.setAttribute('aria-description',metadata);
      row.append(control,el('small','muted',metadata));fragment.append(row);
    }
    if(reports.length>limit) fragment.append(button('Show more',()=>{
      const nextRow=limit;limit+=50;reportList(reports);
      list.children[nextRow]?.querySelector('button')?.focus({preventScroll:true});
    }));
    if(!reports.length)fragment.append(el('p','empty',owner?'No progress reports yet.':'No progress reports in '+year+'.'));
    list.replaceChildren(fragment);list.scrollTop=top;
    if(focusIndex>=0)list.querySelectorAll('button')[focusIndex]?.focus({preventScroll:true});
  }
  function refresh(group,preferredDay){
    if(group && group!=='progress')return;
    const today=localDay(),nowYear=Number(today.slice(0,4)),rolling=!owner && !expanded;
    if(year===currentYear || year>nowYear) year=nowYear;
    currentYear=nowYear;
    const projection=projectReports(ctx.progress.reports(),owner);
    body.dataset.presentation=rolling?'rolling':'annual';
    nav.hidden=rolling;list.hidden=rolling;summary.hidden=!rolling;
    heat.refresh(year,today,projection,rolling,preferredDay);
    if(rolling){
      const first=rollingStart(today),count=projection.reports.filter(r=>r.day>=first && r.day<=today).length;
      summary.textContent=count+' report'+(count===1?'':'s')+' in the last 30 days';
    }else{
      label.textContent=String(year);
      const earliest=projection.reports.at(-1)?.day.slice(0,4) || 1900;
      prev.disabled=year<=Math.min(1900,Number(earliest));
      next.disabled=year>=nowYear;
      const records=owner?projection.reports:projection.reports.filter(r=>r.day.startsWith(year+'-'));
      reportList(records);
    }
  }
  function setExpanded(value){
    if(expanded===value)return;
    if(expanded){
      annualScroll=list.scrollTop;annualLeft=heat.root.scrollLeft;annualDay=heat.activeDay();
    }
    else rollingDay=heat.activeDay();
    expanded=value;
    refresh(null,expanded?annualDay || rollingDay:rollingDay || annualDay);
    if(expanded)return ()=>{list.scrollTop=annualScroll;heat.root.scrollLeft=annualLeft;};
  }
  refresh();
  return {root,header,replacement:body,setExpanded,refresh,dispose:header.dispose};
}
