import {button,el,icon} from '../ui/elements.js';
import {projectImage,resourceImage} from '../workspace/artwork.js';
import {workspaceName} from '../workspace/context.js';
import {taskEditor} from '../tasks/task-editor.js';

export function eventLabel(event) {
  if (event.action==='step') return event.title+' · '+event.step;
  if (event.action==='task') return event.title;
  const action=event.action.replace('project-','');
  return action[0].toUpperCase()+action.slice(1)+(event.action.startsWith('project-')?' project':'')+
    ' · '+(event.title || workspaceName(event.path));
}

// Live identity comes from the library. An archive must never borrow its replacement's category or artwork.
export function reportCard(ctx,owner,workspace,{editable=false,archive}={}) {
  const card=el(editable?'details':'section','panel content-card report-card');
  card.dataset.owner=owner;
  const heading=el(editable?'summary':'header','report-heading');
  if (editable) heading.append(icon('discloseClosed'));
  const name=workspace?.name || workspaceName(owner),project=owner.startsWith('Projects/');
  const category=archive ? ctx.categories.list().find(c=>c.id===archive.archivedCategory?.id) : project && workspace && ctx.categories.forProject(owner);
  const art=project ? projectImage(category,ctx.library.session) : resourceImage(name);
  const thumb=el('span','report-art'),copy=el('span','report-identity');
  thumb.append(art || icon('folder'));
  const kind=archive?.archivedCategory?.name || category?.name || (project?'Project':'Resource');
  copy.append(el(editable?'strong':'h3','type-card',name),el('small','muted',archive?kind+' · Archived workspace':kind));
  const status=el('span','report-rating type-control');
  heading.append(thumb,copy,status);
  const content=el('div','report-card-content');
  card.append(heading,content);
  function showRating(score) {
    status.textContent=score==null?'Unrated':score+'/4';
    status.classList.toggle('muted',score==null);
  }
  return {card,content,heading,showRating};
}

// Old snapshots lack task IDs and live routes. Link only an unambiguous corresponding activity record.
function sourceFor(ctx,owner,event,day,scope) {
  if (!ctx.allowsPath(owner)) return null;
  function taskSource(id) {
    const task=ctx.tasks.find(id);
    if(!task || !ctx.allowsTask(task))return null;
    if(scope?.startsWith('Projects/')){
      if(task.owner!==scope || task.missingOwner)return null;
      if(event.action==='step' && (!event.stepId || task.steps.filter(step=>step.id===event.stepId).length!==1))return null;
    }
    return {task};
  }
  if(event.taskId)return taskSource(event.taskId);
  const matches=ctx.progress.activity().filter(row=>!row.removedWorkspace && row.owner===owner && row.day===day &&
    row.at===event.at && row.action===event.action && row.title===event.title && row.step===event.step &&
    (!event.stepId || row.stepId===event.stepId));
  if (matches.length!==1 || matches[0].removed) return null;
  const live=matches[0];
  if(live.taskId)return taskSource(live.taskId);
  if(event.action==='task' || event.action==='step')return null;
  if (!ctx.allowsPath(live.path)) return null;
  if (live.action.startsWith('project-')) return {folder:live.owner};
  return /\.md$/i.test(live.path) ? {file:live.path} : null;
}

export function evidence(ctx,day,owner,events,{navigate=false,signal,scope}={}) {
  const box=el('details','report-evidence'),summary=el('summary','type-control');
  summary.append(icon('discloseClosed'),'View work done');
  box.append(summary);
  if (!Array.isArray(events)) {
    box.append(el('p','muted','This report has no saved evidence snapshot.'));
    return box;
  }
  const taskEvent=e=>e.action==='task' || e.action==='step';
  for (const [heading,rows,empty] of [
    ['Task progress',events.filter(taskEvent).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)),'No task progress recorded.'],
    ['File and workspace activity',events.filter(e=>!taskEvent(e)),'No file or workspace activity recorded.']
  ]) {
    const section=el('section','report-evidence-section');
    section.append(el('h4','type-section',heading));
    const list=el('ul','report-events');
    for (const event of rows) {
      const row=el('li','report-event');
      const symbol=taskEvent(event)?'taskConfigured':event.action.startsWith('project-')?'folder':'note';
      const text=eventLabel(event);
      const label=navigate && sourceFor(ctx,owner,event,day,scope) ? button(text,async()=>{
        if(signal?.aborted)return;
        const live=sourceFor(ctx,owner,event,day,scope);
        if (!live) throw Error('This source is no longer available.');
        if (live.task) return taskEditor(ctx,live.task,undefined,owner,{signal,focusStepId:scope?event.stepId:undefined});
        const opened=live.folder ? await ctx.openFolder(live.folder) : await ctx.openNote(live.file,undefined,'','replace',owner);
        if (opened) box.closest('dialog')?.close();
      },{appearance:'quiet',variant:'report-source type-body'}) : el('span','',text);
      row.append(icon(symbol),label);
      const date=new Date(event.at);
      if (Number.isFinite(date.getTime())) {
        const time=el('time','muted type-meta',date.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}));
        time.dateTime=date.toISOString();row.append(time);
      }
      list.append(row);
    }
    section.append(rows.length?list:el('p','muted',empty));
    box.append(section);
  }
  return box;
}
