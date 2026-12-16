import {el,button} from '../ui/elements.js';
import {field} from '../ui/field.js';
import {choiceGroup} from '../ui/choice.js';
import {showDialog,confirmAction} from '../ui/dialog.js';
import {reportCard,evidence} from './report-card.js';
import {isArchivedReport,projectReports} from './report-projection.js';
import reporting from '../../contracts/report-evidence.cjs';

export {eventLabel} from './report-card.js';
export const localDay = (date=new Date()) => date.toLocaleDateString('sv-SE');
function reportDate(day) {
  const full=new Date(day+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
  const date=el('time','report-date',full);
  date.dateTime=day;
  return date;
}
export const workspaces = ctx => [...ctx.library.projects,...ctx.library.resources,...(ctx.library.extraResources || [])].filter(w=>ctx.allowsPath(w.path));
// Visits inform the offer at close or Finish Plan. They never enter the evidence collection.
const sessions=new WeakMap();
export function startReportSession(documents) {
  sessions.set(documents,{start:new Date().toISOString(),visits:new Map()});
}
export function observeWorkspace(ctx,path) {
  const session=sessions.get(ctx.documents);
  if (!path || !session) return;
  const owner=path.split('/').slice(0,2).join('/');
  session.visits.set(owner,new Date().toISOString());
}
export function pendingWorkspaces(ctx,day) {
  const session=sessions.get(ctx.documents);
  if (!session) return [];
  const latest=new Map(session.visits);
  for (const event of ctx.progress.activity()) {
    if (event.day!==day || event.at<session.start || event.removedWorkspace) continue;
    if (!latest.has(event.owner) || latest.get(event.owner)<event.at) latest.set(event.owner,event.at);
  }
  const available=new Set(workspaces(ctx).map(w=>w.path));
  return [...latest].filter(([owner,at])=>available.has(owner) && localDay(new Date(at))===day &&
    !ctx.progress.reports().some(r=>!isArchivedReport(r) && r.owner===owner && r.day===day && r.updated>=at))
    .sort((a,b)=>b[1].localeCompare(a[1])).map(([owner])=>owner);
}

export async function offerAfterFinish(ctx) {
  const day=localDay();
  if (pendingWorkspaces(ctx,day).length) await progressEditor(ctx,day);
}

export function visibleReports(ctx) {
  const restricted=ctx.oaths.current()?.status==='active';
  return ctx.progress.reports().filter(r=>ctx.allowsPath(r.owner) && !(restricted && isArchivedReport(r)));
}

function reportWindow(ctx,body,options) {
  const permission=()=>ctx.oaths.current()?.status==='active' ? JSON.stringify([ctx.oathRoots(),ctx.oaths.current().files]) : null;
  let scope=permission();
  function checkScope() {
    const next=permission();
    if (next!==null && next!==scope) body.closest('dialog')?.close();
    scope=next;
  }
  document.addEventListener('itacan-work-updated',checkScope);
  return showDialog({title:'Progress Report',symbol:'windowReport',content:body,...options})
    .finally(()=>document.removeEventListener('itacan-work-updated',checkScope));
}

const ratingTitles={
  Projects:['No work','Showed up','Clearly advanced','A few substantive advances','Many substantive advances or one major advance'],
  Resources:['No work','Showed up','Meaningful engagement','Substantial engagement','Major engagement']
};

// Only an explicit creation command can start a card without activity or a
// previous report. Finish Plan and exit retain their existing offers.
export async function createProgressReport(ctx,scope,day,signal) {
  if(!day)await ctx.reloadWork();
  return progressEditor(ctx,day || localDay(),scope,{manual:true,chooseDay:!day,signal});
}

// A historical link cannot silently open a replacement at a reused owner/day.
function checkOccurrence(ctx,day,scope,expected) {
  if(!expected)return;
  const live=reporting.liveReport(visibleReports(ctx),scope,day);
  if(!live || (live.created || live.updated)!==(expected.created || expected.updated)){
    throw Error('This report is no longer available. Reopen its history.');
  }
}

export async function progressEditor(ctx,day=localDay(),scope=null,options={}) {
  if(options.signal?.aborted)return;
  checkOccurrence(ctx,day,scope,options.expectedReport);
  const body=el('div','report-body'),cards=el('div','report-cards'),rows=new Map();
  body.append(cards);
  const recorded=()=>reporting.recordedWork(ctx.progress.activity(),day);
  function changed(r){return r.reviewed || r.score!== (r.initial?.score ?? null) || r.note.value.trim()!==(r.initial?.summary || '');}
  function update(){
    const save=body.closest('dialog')?.querySelector('footer [data-submit-action]');
    if (save) save.disabled=![...rows.values()].some(changed);
  }
  function add(workspace,initial){
    const owner=workspace.path;
    const {card,content,heading,showRating}=reportCard(ctx,owner,workspace,{editable:true});
    card.open=!rows.size;
    if (!rows.size) heading.setAttribute('autofocus','');
    const titles=ratingTitles[owner.split('/')[0]];
    const choices=titles.map((title,id)=>({id,label:String(id)}));
    const controls=choiceGroup('Rating for '+owner,score=>{
      row.reviewed=true;
      rate(row.score===score?null:score);
    },{allowUnset:true});
    controls.element.classList.add('report-scores');
    const note=el('textarea','text-input report-reflection-input');
    note.maxLength=1000;note.placeholder='Optional reflection';note.setAttribute('aria-label','Reflection for '+owner);
    const row={owner,initial,score:null,note,card,reviewed:false};
    function rate(value){
      row.score=value; showRating(value);
      controls.update(choices,value);
      update();
    }
    const work=el('div','report-work');
    row.refreshEvidence=items=>{
      const events=day!==localDay() && row.initial ? row.initial.evidence : items.filter(e=>e.owner===owner);
      const signature=JSON.stringify(events);
      if (work.childElementCount && row.signature===signature) return;
      row.signature=signature;
      const previous=work.firstElementChild,next=evidence(ctx,day,owner,events);
      next.open=previous?.open || false;
      const focused=previous?.contains(document.activeElement);
      work.replaceChildren(next);
      if (focused) next.firstElementChild.focus({preventScroll:true});
    };
    row.useSaved=latest=>{
      note.value=latest?.summary || '';
      row.reviewed=false;rate(latest?.score ?? null);
    };
    rows.set(owner,row);row.useSaved(initial);
    for(const [index,b] of [...controls.element.children].entries()) {
      b.title=titles[index];b.dataset.score=index;
      b.setAttribute('aria-description',titles[index]+'. Select the active rating again to clear it.');
    }
    note.oninput=update;
    content.append(controls.element,note,work);cards.append(card);
  }
  let picker,selection='';
  function chooseWorkspace(available,initial) {
    if(!picker){
      selection=initial || '';
      picker=field(body,'Workspace','select','',[]);
      body.prepend(picker.parentElement);
      picker.onchange=async()=>{
        const previous=rows.get(selection),next=picker.value;
        if(previous && changed(previous) && !await confirmAction('Discard report edits?',
          'The unsaved changes for '+selection+' will be discarded.','Discard edits',{destructive:true})){
          picker.value=selection;
          return;
        }
        if(previous){rows.delete(selection);previous.card.remove();}
        selection=next;
        refreshRows();
      };
    }
    const owners=[...available.keys()];
    if(picker.length!==owners.length+1 || owners.some((owner,i)=>picker.options[i+1].value!==owner)){
      const prompt=new Option('Choose a workspace','');
      prompt.disabled=true;
      picker.replaceChildren(prompt,...owners.map(owner=>new Option(owner,owner)));
      picker.value=available.has(selection)?selection:'';
    }
    picker.parentElement.hidden=false;
  }
  function refreshRows() {
    const available=new Map(workspaces(ctx)
      .filter(w=>(!scope || w.path===scope) && (!options.pending || options.pending.includes(w.path)))
      .map(w=>[w.path,w]));
    const events=recorded().filter(e=>available.has(e.owner));
    const reports=projectReports(visibleReports(ctx),scope).byDay.get(day) || [];
    const live=new Map();
    for(const r of reports){
      if(!isArchivedReport(r) && available.has(r.owner) && !live.has(r.owner))live.set(r.owner,r);
    }
    // On a quiet day the Home creation field switches a single card. Edit
    // still opens all eligible saved reports together.
    const choose=options.manual && !scope && !events.length && available.size>0;
    const eligible=new Set();
    if(choose){
      chooseWorkspace(available,live.keys().next().value);
      if(available.has(selection))eligible.add(selection);
    }else{
      if(picker)picker.parentElement.hidden=true;
      if(options.manual && available.has(scope))eligible.add(scope);
      for(const owner of live.keys())eligible.add(owner);
      for(const event of events)eligible.add(event.owner);
    }
    for (const owner of eligible) {
      if (!rows.has(owner)) add(available.get(owner),live.get(owner));
    }
    for (const row of rows.values()) {
      if (!eligible.has(row.owner) && !changed(row)) {
        rows.delete(row.owner);row.card.remove();
      } else row.refreshEvidence(events);
    }
    empty.hidden=choose || rows.size>0;
    update();
  }
  const empty=el('p','empty',options.manual?'No workspace is available.':'No recorded work or saved progress reports for this date.');
  body.append(empty);refreshRows();
  const actions=options.pending?[{label:'Keep working',value:false},{label:'Close without reporting',value:true}]:[{label:'Cancel',value:false}];
  actions.push({label:options.pending?'Save and close':'Save progress',primary:true,value:true,run:async()=>{
    const drafts=[...rows.values()].filter(changed);
    if (!drafts.length) return false;
    try {
      await ctx.progress.saveReport({day,entries:drafts.map(r=>({
        owner:r.owner,score:r.score,summary:r.note.value,expected:r.initial?.updated || null
      }))});
    } catch(error) {
      if (!error.message.includes('This report changed.')) throw error;
      await ctx.reloadWork();
      for (const row of drafts) {
          const latest=reporting.liveReport(ctx.progress.reports(),row.owner,day);
        if (latest?.updated===row.initial?.updated) continue;
        if (row.initial && ctx.progress.reports().some(r=>isArchivedReport(r) && r.day===day && r.owner===row.owner &&
          (r.created || r.updated)===(row.initial.created || row.initial.updated))) {
          throw Error('This workspace was archived. Reopen the report to view its saved record.');
        }
        const saved=el('div','multiline');
        saved.append(el('p','',latest?'Saved rating · '+(latest.score ?? 'Unrated'):'Report removed'),el('p','',latest?.summary || 'No saved reflection'));
          const choice=await showDialog({title:'Review changed report',description:row.owner,content:saved,signal:options.signal,actions:[
          {label:'Use saved version',value:'saved'},{label:'Keep my draft',value:'draft'}
        ]});
        if (!choice) throw error;
        row.initial=latest;
        if (choice==='saved') row.useSaved(latest);
        else row.reviewed=true;
        row.refreshEvidence(recorded());
      }
      update();
      throw Error('Review your entries before saving.');
    }
  }});
  let nextDay,metadata=reportDate(day);
  if(options.chooseDay){
    const change=button('',async()=>{
      const chooser=el('div','settings-fields');
      const date=field(chooser,'Report date','date',day);date.required=true;date.max=localDay();
      const use=await showDialog({title:'Choose report date',symbol:'windowReport',content:chooser,signal:options.signal,
        actions:[{label:'Cancel',value:false},{label:'Use date',value:true,primary:true}]});
      if(!use || date.value===day)return;
      if([...rows.values()].some(changed) && !await confirmAction('Discard report edits?',
          'The unsaved changes for '+day+' will be discarded.','Discard edits',{destructive:true,signal:options.signal}))return;
      nextDay=date.value;body.closest('dialog').close();
    },{appearance:'quiet',variant:'compact-command',symbol:'setDate'});
    change.setAttribute('aria-label','Choose report date');change.setAttribute('aria-description',metadata.textContent);
    change.title='Choose report date';change.append(metadata);metadata=change;
  }

  const result=reportWindow(ctx,body,{description:'Reflect on your progress.',metadata,actions,signal:options.signal});
  document.addEventListener('itacan-work-updated',refreshRows);
  update();
  let saved;
  try {saved=await result;}
  finally {document.removeEventListener('itacan-work-updated',refreshRows);}
  return nextDay?progressEditor(ctx,nextDay,scope,options):saved;
}

export async function dailyReport(ctx,day,scope=null,archivedRecord=null,options={}) {
  const session=ctx.library.session;
  const {renderPreview}=await import('../document/preview.js');
  if (ctx.library?.session!==session || options.signal?.aborted) return;
  checkOccurrence(ctx,day,scope,options.expectedReport);
  const visible=visibleReports(ctx);
  const reports=archivedRecord ? visible.filter(r=>isArchivedReport(r) && r.day===day && r.owner===archivedRecord.owner &&
    (r.created || r.updated)===(archivedRecord.created || archivedRecord.updated)) :
    scope ? [reporting.liveReport(visible,scope,day)].filter(Boolean) : projectReports(visible).byDay.get(day) || [];
  if (!reports.length) return;
  const body=el('div','report-body'),cards=el('div','report-cards');
  body.append(cards);
  const available=workspaces(ctx);
  let editable=false;
  for (const r of reports) {
    const archived=isArchivedReport(r);
    const workspace=!archived && available.find(w=>w.path===r.owner);
    editable ||= !!workspace;
    const {card,content,showRating}=reportCard(ctx,r.owner,workspace,{archive:archived?r:undefined});
    showRating(r.score);
    const reflection=el('div','report-reflection');
    if (!r.summary) reflection.append(el('p','muted','No reflection recorded.'));
    else {
      renderPreview(reflection,r.summary,workspace?r.owner+'/':null,ctx.library.session,async (path,editing,anchor)=>{
        if(await ctx.openNote(path,editing,anchor,'replace',r.owner)) body.closest('dialog')?.close();
      },ctx.report);
      // An archive keeps web links but cannot use its replacement's relative source paths.
      if (!workspace) for (const link of reflection.querySelectorAll('a[href]')) {
        if (!/^https?:\/\//i.test(link.getAttribute('href'))) link.replaceWith(...link.childNodes);
      }
    }
    content.append(reflection,evidence(ctx,day,r.owner,r.evidence,{navigate:!!workspace,signal:options.signal,scope}));cards.append(card);
  }
  const actions=editable?[{label:'Edit progress',value:true},{label:'Close'}]:[{label:'Close'}];
  const edit=await reportWindow(ctx,body,{description:'A summary of your work and progress for the day.',metadata:reportDate(day),actions,signal:options.signal});
  if(edit) return progressEditor(ctx,day,scope,options);
}
