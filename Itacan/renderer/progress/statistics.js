import {choiceGroup} from '../ui/choice.js';
import {el} from '../ui/elements.js';
import {showDialog} from '../ui/dialog.js';
import {field} from '../ui/field.js';
import {localDay,workspaces} from './report.js';
import oathScope from '../../contracts/oath-scope.cjs';

function startDate(range,days,end) {
  if(range==='All time')return days.reduce((a,b)=>a<b?a:b,localDay(end));
  const date=new Date(end);
  if(range==='7 days' || range==='30 days')date.setDate(date.getDate()-(range==='7 days'?6:29));
  else {
    const day=date.getDate();date.setDate(1);date.setMonth(date.getMonth()-(range==='1 year'?12:3));
    date.setDate(Math.min(day,new Date(date.getFullYear(),date.getMonth()+1,0).getDate())+1);
  }
  return localDay(date);
}
function chart(host,days,start,end,series){
  const ordinal=day=>Date.parse(day+'T00:00:00Z')/86400000;
  const length=ordinal(end)-ordinal(start)+1,step=length<=100?1:length<=730?7:Math.ceil(length/80);
  const bins=Array.from({length:Math.ceil(length/step)},()=>series.map(()=>0));
  for(const item of days){
    const i=Math.floor((ordinal(item.day)-ordinal(start))/step);
    if(bins[i])bins[i][item.series]++;
  }
  const scale=Math.max(1,...bins.map(values=>values.reduce((a,b)=>a+b,0)));
  const bars=el('div','stat-bars');
  bins.forEach((values,i)=>{
    const bar=el('div','stat-bin');
    bar.title=new Date((ordinal(start)+i*step)*86400000).toISOString().slice(0,10)+' · '+series.map((name,j)=>name+' '+values[j]).join(', ');
    values.forEach((n,j)=>{const segment=el('i','series-'+j);segment.style.height=(100*n/scale)+'%';bar.append(segment);});bars.append(bar);
  });
  host.append(el('small','muted',series.map((name,i)=>name+' '+days.filter(d=>d.series===i).length).join(' · ')),bars,el('small','muted',start+' — '+end));
}
export async function statistics(ctx) {
  const restricted=()=>ctx.oaths.current()?.status==='active';
  if(restricted())throw Error('Library-wide Statistics are unavailable during an active Oath.');
  const body=el('div','statistics'),filters=el('div','statistics-filters');
  const all='All workspaces';
  const owners=workspaces(ctx).map(w=>w.path);
  const scope=field(filters,'Statistics workspace','select',all,[all,...owners]);
  const grid=el('div','statistics-grid scroll-body scrollport scroll-edge');body.append(filters,grid);
  let range='All time',notes;
  const options=['7 days','30 days','3 months','1 year','All time'].map(id=>({id}));
  const ranges=choiceGroup('Statistics range',name=>{if(range!==name){range=name;render();}});
  filters.append(ranges.element);
  ranges.update(options,range);
  const activity=ctx.progress.activity().filter(e=>!e.reopened),reports=ctx.progress.reports(),oaths=ctx.oaths.history();
  function card(title,scopeText,wide=false){
    const node=el('section',wide?'panel content-card stat-card wide':'panel content-card stat-card');
    node.append(el('h3','type-card',title),el('p','muted type-support stat-scope',scopeText));grid.append(node);return node;
  }
  function render(){
    ranges.update(options,range);
    if(!notes)return;
    grid.replaceChildren();
    const end=localDay(),start=startDate(range,[...reports,...activity,...oaths].map(i=>i.day),new Date());
    const period=r=>r.day>=start && r.day<=end;
    const visible=r=>period(r) && (scope.value===all || r.owner===scope.value && !r.removedWorkspace);
    const points=new Map();
    for(const r of reports.filter(visible))points.set(r.owner,(points.get(r.owner)||0)+(r.score || 0));
    const distribution=card('Work distribution','Report rating points · selected workspace and period');
    const sum=[...points.values()].reduce((a,b)=>a+b,0);
    if(!sum)distribution.append(el('p','muted',points.size?'No positive ratings in this selection.':'No reports in this selection.'));
    for(const [name,n] of [...points].filter(([,n])=>n).sort((a,b)=>b[1]-a[1])){
      const meter=el('progress');meter.max=sum;meter.value=n;meter.setAttribute('aria-label',name+' share of report rating points');
      distribution.append(el('p','',name+' · '+n+' pts · '+Math.round(n*100/sum)+'%'),meter);
    }
    const events=activity.filter(visible),work=events.filter(e=>['created','edited','task','step'].includes(e.action));
    chart(card('Activity over time','Recorded file and task events · selected workspace and period'),work.map(e=>({day:e.day,series:Number(e.owner.startsWith('Resources/'))})),start,end,['Projects','Resources']);
    chart(card('Tasks & steps completed','Recorded completions · selected workspace and period',true),work.filter(e=>['task','step'].includes(e.action)).map(e=>({day:e.day,series:Number(e.action==='step')})),start,end,['Tasks','Steps']);
    const noteCard=card('Notes','Created and edited during the period · inventory as of today',true),inventory=notes.filter(n=>scope.value===all || n.owner===scope.value);
    const surviving=new Set(inventory.map(n=>n.path)),created=events.filter(e=>e.action==='created' && /\.md$/i.test(e.path));
    const edited=new Set(events.filter(e=>e.action==='edited' && !e.removed && surviving.has(e.path)).map(e=>e.path));
    chart(noteCard,created.map(n=>({day:n.day,series:0})),start,end,['Notes created']);
    noteCard.append(el('p','',inventory.length+' notes currently in selected workspace scope · '+edited.size+' surviving notes edited in period'));
    const oathCard=card('Oaths','Full committed time of sessions matching the workspace and period'),sessions=oaths.filter(r=>period(r) && (scope.value===all ||
      (!r.removedWorkspace && oathScope.historicalOathOwners(r).includes(scope.value))));
    const totalTime=sessions.reduce((ms,o)=>ms+(o.activeMs || 0),0);
    oathCard.append(el('p','',sessions.filter(o=>o.startedAt).length+' started · '+Math.round(totalTime/60000)+' min committed'),
      el('p','', ['fulfilled','broken','interrupted','missed','cancelled'].map(s=>sessions.filter(o=>o.status===s).length+' '+s).join(' · ')));
    const projects=card('Projects','Current status and last recorded activity · whole library, all time');
    if(!ctx.library.projects.length)projects.append(el('p','muted','No Projects in this library.'));
    for(const w of ctx.library.projects){
      const last=activity.find(e=>!e.removedWorkspace && e.owner===w.path && ['created','edited','task','step'].includes(e.action));
      projects.append(el('p','',w.name+' · '+ctx.workspaces.status(w.path)+' · '+(last?.day || 'No activity')));
    }
    const compare=card('Projects vs Resources','Report rating points · whole library, selected period');
    const totals=['Projects','Resources'].map(kind=>reports.filter(r=>period(r)&&r.owner.startsWith(kind+'/')).reduce((n,r)=>n+(r.score||0),0));
    const total=totals[0]+totals[1];
    if(total){const ring=el('div','stat-ring');ring.style.setProperty('--share',(100*totals[0]/total)+'%');compare.append(ring);}
    compare.append(el('p','','Projects '+totals[0]+' pts · Resources '+totals[1]+' pts'));
  }
  scope.onchange=render;
  grid.append(el('p','muted','Loading Statistics…'));
  const answer=showDialog({title:'Statistics',description:'Explore recorded work and the current library inventory.',symbol:'windowStatistics',wide:true,content:body});
  const guard=()=>{if(restricted())body.closest('dialog')?.close();};
  document.addEventListener('itacan-work-updated',guard);
  window.itacan.statisticsNotes(ctx.library.session).then(rows=>{if(body.isConnected){notes=rows;render();}})
    .catch(error=>{grid.replaceChildren(el('p','form-error',error.message));});
  return answer.finally(()=>document.removeEventListener('itacan-work-updated',guard));
}
