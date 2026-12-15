import {createHeatmap} from './heatmap.js';
import {isArchivedReport,projectReports,monthlySummary} from './report-projection.js';
import {el,button} from '../ui/elements.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {createProgressReport,dailyReport,progressEditor,localDay,visibleReports} from './report.js';

export function progressPanel(ctx,owner) {
  const root=el('section','panel bounded-panel progress-panel');
  const nav=el('div','actions progress-years'),label=el('strong');
  const prev=button('',()=>changeYear(-1),{variant:'compact-command',symbol:'previousPeriod'});
  const next=button('',()=>changeYear(1),{variant:'compact-command',symbol:'nextPeriod'});
  prev.setAttribute('aria-label','Previous year');next.setAttribute('aria-label','Next year');
  nav.append(prev,label,next);
  const header=panelHeader('Progress',{center:nav,create:panelCreate('Create progress report',()=>createProgressReport(ctx,owner))});
  const body=el('div','progress-body'),plot=el('div','progress-plot'),summary=el('small','progress-summary');
  const list=el('div','progress-reports scroll-body scrollport scroll-edge');
  list.setAttribute('role','region');list.setAttribute('aria-label','Progress reports');
  const heat=createHeatmap((day,hasReports)=>hasReports?dailyReport(ctx,day,owner):createProgressReport(ctx,owner,day));
  plot.append(heat.root);
  root.append(header.root);
  body.append(plot,summary,list);root.append(body);
  let currentYear=new Date().getFullYear(),year=currentYear,expanded=false;
  let annualScroll=0,annualLeft=0,annualDay,monthlyDay,limit=50;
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
        if(isArchivedReport(record))await dailyReport(ctx,record.day,null,record);
        else await progressEditor(ctx,record.day,record.owner);
        if(!root.isConnected || root.inert || document.querySelector('dialog[open]'))return;
        const rows=[...list.querySelectorAll('.progress-row')];
        const target=row.isConnected?row:rows.find(n=>n.dataset.day===record.day && n.dataset.owner===record.owner && n.dataset.created===row.dataset.created)
          || rows[Math.min(index,rows.length-1)];
        (target?.querySelector('button') || header.root.querySelector('.panel-actions button')).focus({preventScroll:true});
      };
      const text=record.summary || 'No reflection',control=button(text,open,{appearance:'quiet',variant:'type-body'});
      const metadata=[record.owner+(isArchivedReport(record)?' (removed)':''),record.day,record.score==null?'Unrated':record.score+'/4'].join(' · ');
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
    if(group && !['progress','oath','workspace','files'].includes(group))return;
    const today=localDay(),nowYear=Number(today.slice(0,4)),monthly=!expanded;
    if(year===currentYear || year>nowYear) year=nowYear;
    currentYear=nowYear;
    const projection=projectReports(visibleReports(ctx),owner);
    body.dataset.presentation=monthly?'monthly':'annual';
    nav.hidden=monthly;list.hidden=monthly;summary.hidden=!monthly;
    heat.refresh(year,today,projection,monthly,preferredDay);
    if(monthly){
      summary.textContent=monthlySummary(projection.reports,today);
    }else{
      label.textContent=String(year);
      prev.disabled=year<=1;
      next.disabled=year>=nowYear;
      const prefix=String(year).padStart(4,'0')+'-';
      const records=projection.reports.filter(r=>r.day.startsWith(prefix));
      reportList(records);
    }
  }
  function setExpanded(value){
    if(expanded===value)return;
    if(expanded){
      annualScroll=list.scrollTop;annualLeft=heat.root.scrollLeft;annualDay=heat.activeDay();
    }
    else monthlyDay=heat.activeDay();
    expanded=value;
    refresh(null,expanded?annualDay || monthlyDay:monthlyDay || annualDay);
    if(expanded)return ()=>{list.scrollTop=annualScroll;heat.root.scrollLeft=annualLeft;};
  }
  refresh();
  return {root,header,replacement:body,setExpanded,refresh,dispose:header.dispose};
}
