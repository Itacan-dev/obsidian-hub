import {button,el} from '../ui/elements.js';
import {choiceGroup} from '../ui/choice.js';
import {field} from '../ui/field.js';
import {eventLabel} from '../progress/report.js';
import {taskEditor} from '../tasks/tasks.js';
import {openPlan} from '../plan/plan.js';
import oathScope from '../../contracts/oath-scope.cjs';

const empty={Tasks:'No task progress recorded.',Plans:'No historical plans.',Oaths:'No Oaths recorded for this year.',Activity:'No recent activity.'};

function oathDetails(record,ctx,knownOwners) {
  const details=el('details');
  const pledged = record.pledgedEntries;
  const owners = pledged ? [...new Set(pledged.map(e=>e.owner))].join(' · ') : record.originalOwner || record.owner;
  const routes=oathScope.historicalOathOwners(record).filter(Boolean);
  details.append(el('summary','','Oath '+record.status+' · '+record.day));
  if(owners)details.append(el('p','muted',routes.join(' · ')!==owners?'Pledged in '+owners:owners));
  if(record.pledgePlanNote)details.append(el('p','',record.pledgePlanNote));
  details.append(el('p','',record.minutes?record.minutes+' min pledged':record.condition==='duration'?'Fixed duration':record.condition==='manual'?'Until ended':'Until selected tasks are complete'),
    el('p','',pledged ? pledged.map(e=>e.label).join(' · ') : (record.selected || []).map(task=>task.title).join(' · ')),
    el('small','muted',record.activeMs==null?'Active time unknown':Math.round(record.activeMs/60000)+' min committed'));
  const links=el('div','actions');
  for(const path of new Set(routes)){
    if(!record.removedWorkspace && knownOwners.includes(path) && ctx.allowsPath(path))
      links.append(button('Open '+path,()=>ctx.openFolder(path),{appearance:'quiet'}));
  }
  if(links.childElementCount)details.append(links);
  return details;
}

// Keep source navigation, snapshots and task editing on their existing production paths.
export function historyPage(panel,ctx,leaveForSource) {
  const active=ctx.oaths.current();
  const restricted=active?.status==='active';
  const permitted=restricted ? ctx.oathOwners() : [];
  const categories=(restricted?['Tasks','Oaths','Activity']:['Tasks','Plans','Oaths','Activity']).map(id=>({id}));
  const choices=choiceGroup('History category',next=>{
    if (category===next) return;
    category=next;reset();
  });
  let category='Tasks',limit=50;
  const sources={...ctx,openNote:(...args)=>leaveForSource(()=>ctx.openNote(...args)),openFolder:(...args)=>leaveForSource(()=>ctx.openFolder(...args))};
  const filters=el('div','history-filters');
  const all='All workspaces';
  const owners=[...ctx.library.projects,...ctx.library.resources,...(ctx.library.extraResources || [])].map(w=>w.path);
  const initialScope=owners.includes(ctx.dashboardWorkspace)?ctx.dashboardWorkspace:all;
  const choicesForScope=restricted ? permitted.length ? permitted : ['No workspace in scope'] : [all,...owners];
  const scope=field(filters,'History workspace','select',restricted ? choicesForScope[0] : initialScope,choicesForScope);
  scope.disabled=restricted && choicesForScope.length===1;
  const thisYear=String(new Date().getFullYear());
  const years=[...new Set([thisYear,...ctx.oaths.history().map(r=>r.day?.slice(0,4)).filter(Boolean)])].sort().reverse();
  const year=field(filters,'Oath year','select',thisYear,years);
  const list=el('div','history-records'),records=el('section','settings-section');
  list.setAttribute('aria-label','Historical records');
  records.append(el('h4','type-section','Records'),list);
  panel.append(choices.element,filters,records);
  scope.onchange=year.onchange=reset;
  function reset() {limit=50;panel.scrollTop=0;render();}
  function render() {
    choices.update(categories,category);
    scope.parentElement.hidden=category==='Plans';
    year.parentElement.hidden=category!=='Oaths';
    const fragment=document.createDocumentFragment();
    const matches=r=>scope.value===all || !r.removedWorkspace && (r.pledgedEntries ?
      oathScope.historicalOathOwners(r).includes(scope.value) : r.owner===scope.value);
    let rows;
    if (category==='Plans') rows=ctx.plans.history();
    else if (category==='Oaths') rows=ctx.oaths.history().filter(r=>r.day?.startsWith(year.value+'-') && matches(r));
    else rows=ctx.progress.activity().filter(r=>!r.reopened && matches(r) && (category==='Tasks')===['task','step'].includes(r.action));
    if (category==='Oaths' && rows.length) {
      const taken=rows.filter(r=>r.startedAt || ['fulfilled','broken','interrupted'].includes(r.status));
      const minutes=Math.round(taken.reduce((sum,r)=>sum+(r.activeMs || 0),0)/60000);
      fragment.append(el('small','muted',year.value+' · '+taken.length+' taken · '+taken.filter(r=>r.status==='fulfilled').length+
        ' fulfilled · '+taken.filter(r=>r.status==='broken').length+' broken · '+minutes+' min recorded'));
    }
    for (const [index,r] of rows.slice(0,limit).entries()) {
      const row=el('div','progress-row');
      if (category==='Oaths') row.append(oathDetails(r,sources,owners));
      else if (category==='Plans') {
        row.append(button(r.note || 'Plan · '+r.day,()=>openPlan(sources,r),{appearance:'quiet',variant:'type-body'}),
          el('small','muted',[r.day,new Date(r.finished).toLocaleTimeString(),r.reason,r.entries.length+(r.entries.length===1?' planned item':' planned items')].filter(Boolean).join(' · ')));
      } else {
        const label=eventLabel(r);
        const project=r.action.startsWith('project-');
        const sourceTask=r.taskId && ctx.tasks.find(r.taskId);
        const available=!r.removed && !r.removedWorkspace && (r.taskId?sourceTask && ctx.allowsTask(sourceTask):
          ctx.allowsPath(project?r.owner:r.path) && (project || /\.md$/i.test(r.path)));
        async function open(){
          if (!r.taskId) return project?sources.openFolder(r.owner):sources.openNote(r.path,undefined,'','replace',r.owner);
          const activity=ctx.progress.activity();
          const task=ctx.tasks.find(r.taskId);
          if (task) await taskEditor(ctx,task);
          if (list.isConnected && ctx.progress.activity()!==activity) {
            render();
            (list.querySelectorAll('.progress-row button')[index] || choices.element.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
          }
        }
        row.append(available?button(label,open,{appearance:'quiet',variant:'type-body'}):el('span','',label),
          el('small','muted',[r.owner,r.day,new Date(r.at).toLocaleTimeString()].join(' · ')));
        if(r.recordedPath && r.recordedPath!==r.path)row.append(el('small','muted','Recorded at '+r.recordedPath));
        if(r.removedWorkspace || r.removed)row.append(el('small','history-status',r.removedWorkspace?'Archived workspace':'Removed source'));
      }
      fragment.append(row);
    }
    if (rows.length>limit) fragment.append(button('Show more',()=>{
      const next=limit,top=panel.scrollTop;
      limit+=50;render();panel.scrollTop=top;
      list.querySelectorAll('.progress-row')[next]?.querySelector('button,summary')?.focus({preventScroll:true});
    }));
    if (!rows.length) fragment.append(el('p','empty',empty[category]));
    list.replaceChildren(fragment);
  }
  render();
}
