import {choiceGroup} from '../ui/choice.js';
import {panelCreate,panelHeader} from '../ui/panel-header.js';
import {panelExpansion} from '../ui/panel-expansion.js';
import { el, button, icon, dashboardDate, report } from '../ui/elements.js';
import { inSavedOrder } from '../ui/reorder.js';
import {collectionScroll} from './collection-scroll.js';
import {projectReorder} from './project-reorder.js';
import {projectCard} from './project-card.js';
import {createProjectDialog,changeProjectCategory} from './categories.js';
import { askName, showDialog, confirmAction } from '../ui/dialog.js';

import { taskPanel } from '../tasks/tasks.js';
import { progressPanel } from '../progress/panel.js';
import { calendarPanel } from './calendar.js';
import { planPanel } from '../plan/plan.js';
import { addToCurrentPlan } from '../plan/plan-actions.js';
import { resourceImage } from '../workspace/artwork.js';
import { contextSearch } from '../ui/context-search.js';
import { onContext } from '../ui/menu.js';
import { attachFolder } from '../workspace/shared-folders.js';
import { planMarker } from '../plan/marker.js';

const byName=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});

// Measure intrinsic controls and the actual native gutter, never the active
// card as an input to its own size. The dashboard owns the reference width.
function workspacesLayout(panel,header,heading,grid) {
  const title=heading.firstElementChild, group=heading.lastElementChild;
  function fit() {
    const width=heading.getBoundingClientRect().width;
    if(!width)return;
    const flank=title.getBoundingClientRect().width+parseFloat(getComputedStyle(heading).columnGap);
    heading.classList.toggle('stacked',group.getBoundingClientRect().width+2*flank>width);
    const expanded=panel.matches('[data-expanded],[data-continuous-closing]');
    if(!expanded){
      heading.style.removeProperty('margin-block-start');
      grid.style.removeProperty('--gutter-offset');
      return;
    }

    // Align the scrollport origin to a device pixel when switcher text makes
    // the header fractional. Preserve the full end clearance at maximum scroll.
    const height=header.getBoundingClientRect().height, scale=devicePixelRatio;
    heading.style.marginBlockStart=(Math.ceil(height*scale)/scale-height)+'px';
    const style=getComputedStyle(grid);
    const gap=parseFloat(style.columnGap), column=parseFloat(style.gridAutoColumns);
    const gutter=grid.offsetWidth-grid.clientWidth;
    const available=width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    const columns=w=>Math.floor((w+gap+.01)/(column+gap));
    const recover=gutter>0 && gutter<=parseFloat(getComputedStyle(panel).paddingRight)
      && columns(available)>columns(available-gutter);
    grid.style.setProperty('--gutter-offset',recover?-gutter+'px':'0px');
  }
  const observer=new ResizeObserver(fit);
  for(const node of [header,heading,title,group,grid])observer.observe(node);
  return {fit,dispose:()=>observer.disconnect()};
}

function libraryGuide() {
  const body = el('section','settings-fields');
  body.append(el('h3','type-section','Open or create'),el('p','','Choose an empty folder to start, or choose the folder containing itacan-library.json to open existing work. Projects hold your own work. Resources hold material you can reuse in Projects.'),
    el('h3','type-section','Try the Field Library'),el('p','','Choose Try Field Library and select a location for your copy. Open Forest survey → Field notes.md to read a sample note with an image and an equation.'),
    el('h3','type-section','Move and recover'),el('p','','Save your documents, close Itacan, then copy the whole library folder. Choose its new location when you reopen. Keep a separate backup and use one writer when the folder is synchronized.'));
  return showDialog({title:'Library guide',content:body,actions:[{label:'Done',primary:true}]});
}
function resourceFace(name){
  const face=el('span','card-face'),art=el('span','resource-art'),caption=el('span','card-caption');
  const image = resourceImage(name);
  if (image) art.append(image);
  caption.append(el('span','card-title',name));
  face.append(art,caption);
  return face;
}
function card(entry,open,project) {
  const control=project || el('button','collection-card resource-card');
  if (!project) {
    control.setAttribute('aria-label',entry.name);
    control.title=entry.name;
    control.append(resourceFace(entry.name));
  }
  control.dataset.path=entry.path;
  control.onclick = () => open(entry.path).catch(report);
  return control;
}

function cardState(tile,tier,ctx){
  const oath=ctx.oaths.current();
  tile.disabled = oath?.status==='active' && !ctx.allowsPath(tile.dataset.path);
  tile.dataset.planTier=String(tier);
  const face=tile.firstElementChild,description=[];
  const category=face.querySelector('.project-category');
  if(category)description.push(category.textContent);
  face.querySelector('.card-plan-marker')?.remove();
  face.querySelector('.card-oath-state')?.remove();
  if(tier<2){
    const marker=planMarker(tier===0?'direct':'indirect','card-plan-marker');
    face.append(marker);description.push(marker.title);
  }
  if(oath && ctx.oathOwners().includes(tile.dataset.path) && ['active','rest'].includes(oath.status)){
    const text=oath.status==='rest'?'Oath rest':'Oathbound';
    face.append(el('small','card-oath-state',text));description.push(text);
  }
  if(description.length)tile.setAttribute('aria-description',description.join('. '));
  else tile.removeAttribute('aria-description');
}

export function homeView(library, ctx) {
  const { chooseLibrary } = ctx;
  const openFolder = async path => {
    const saved = ctx.workspaces.explorer(path)?.folder || path;
    if (await ctx.openFolder(saved,{workspace:path,reveal:false}) === false && saved !== path) {
      await ctx.openFolder(path,{workspace:path});
      report('The last folder is unavailable: '+saved);
    }
  };
  const root = el('section', 'home dashboard view-width');
  const hero = el('header', 'dashboard-heading');
  const now = new Date();
  const cover = el('div','dashboard-cover home-cover');
  root.append(cover);
  const greeting = el('div'), context = el('p','muted');
  greeting.append(el('h1', '', library ? (now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening') : 'Welcome to Itacan'),context);
  hero.append(greeting,dashboardDate(now));
  root.append(hero);
  if (!library) {
    const welcome = el('section', 'welcome panel');
    welcome.append(el('h2', 'type-panel', 'Open your library'), el('p', 'muted', 'Choose your Itacan folder, or select an empty folder to start a library on this device.'),
      button('Choose a folder', chooseLibrary, { appearance: 'primary', symbol: 'folder' }),button('Try Field Library',ctx.chooseSample),button('Library guide',libraryGuide,{appearance:'quiet'}));
    root.append(welcome);
    return { root };
  }

  const projects = el('section', 'home-section panel');
  const projectHeader = el('header', 'section-heading');
  projectHeader.append(el('h3','type-section','Projects'));
  const workspacesHeader=panelHeader('Workspaces',{create:panelCreate('New project',async()=>{
    if (!await createProjectDialog(ctx)) return;
    const updated=(await window.itacan.home()).library;
    if (updated?.session!==library.session) return;
    library.projects=updated.projects;
    renderProjects();
  })});
  projects.append(workspacesHeader.root,projectHeader);
  const projectGrid = el('div', 'project-grid');
  const positions=new Map();
  const statuses = ['Active','Future','Shelved'];
  let status = 'Active';
  const choices = choiceGroup('Project status', value => {
    if (status === value) return;
    status = value;
    for(const position of positions.values()) position.projects=0;
    projectGrid.scrollTo({left:0,top:0,behavior:'instant'});
    renderProjects();
  },{secondary:true});
  let tiers=ctx.plans.workspaceTiers();
  const tier=path=>tiers.get(path) ?? 2;
  function sortedProjects(value){
    let items=inSavedOrder(library.projects.filter(p=>ctx.workspaces.status(p.path)===value),ctx.workspaces.projectOrder(value));
    const mode=ctx.settings.projectSort();
    if(mode==='Recently accessed')items=inSavedOrder(items,ctx.workspaces.recentProjects());
    else if(mode==='Alphabetical')items.sort((a,b)=>byName.compare(a.name,b.name));
    else if(mode==='Category')items.sort((a,b)=>{
      const first=ctx.categories.forProject(a.path)?.name || '',second=ctx.categories.forProject(b.path)?.name || '';
      return Number(!first)-Number(!second) || byName.compare(first,second) || byName.compare(a.name,b.name);
    });
    return items.sort((a,b)=>tier(a.path)-tier(b.path));
  }
  const reorder=projectReorder(projectGrid,async(tile,rows)=>{
    const moved=rows.filter(row=>row.dataset.planTier===tile.dataset.planTier).map(row=>row.dataset.path);
    const members=new Set(moved);
    // Preserve hidden IDs and the relative Custom order of all other Plan tiers.
    const previous=ctx.workspaces.projectOrder(status);
    const saved=[...new Set([...previous,...inSavedOrder(library.projects.filter(p=>ctx.workspaces.status(p.path)===status),previous).map(p=>p.path)])];
    let i=0;
    const order=saved.map(path=>members.has(path)?moved[i++]:path);
    await ctx.workspaces.orderProjects({path:tile.dataset.path,status,order});
  });
  const projectScroll=collectionScroll(projectGrid,reorder);
  const cardActions = entry => {
    const target = ctx.plans.current() || null;
    return [
    {label:'Open',run:()=>openFolder(entry.path)},
    {label:'Add to plan',run:()=>addToCurrentPlan(ctx,{kind:'workspace',ref:entry.path},target)}
    ];
  };
  function renderProjects() {
    reorder.cancel();
    const focused=projectGrid.contains(document.activeElement)?document.activeElement.dataset.path:null;
    projectGrid.replaceChildren();
    const matches = value => library.projects.filter(p => ctx.workspaces.status(p.path) === value);
    choices.update(statuses.map(id => ({id, label: id+' ('+matches(id).length+')'})), status);
    const matching = sortedProjects(status);
    for (const p of matching) {
      const tile=card(p,openFolder,projectCard(p.name,ctx.categories.forProject(p.path),library.session));
      cardState(tile,tier(p.path),ctx);
      tile.dataset.status=status;
      if(ctx.settings.projectSort()==='Custom')tile.dataset.reorder='';
      onContext(tile, () => [...cardActions(p),
        {label:'Change category',run:async()=>{
          if (await changeProjectCategory(ctx,p))
            projectGrid.querySelector('[data-path="'+CSS.escape(p.path)+'"]')?.focus({preventScroll:true});
        }},
        {label:'Attach Resource folder',run:()=>attachFolder(ctx,p.path)},
        ...ctx.workspaces.attachments(p.path).map(folder=>({
          label:'Detach '+folder,run:()=>ctx.workspaces.detachFolder({project:p.path,folder})
        })),...statuses.filter(s => s !== status).map(s => ({
        label:'Move to '+s, run:async () => { await ctx.workspaces.setStatus({path:p.path,status:s}); renderProjects();choices.element.querySelector('[aria-pressed=true]').focus({preventScroll:true}); }
      })),{label:'Rename',run:async()=>{
        const name=await askName('Rename workspace',p.name,'Rename');
        if(name && name!==p.name && await ctx.changeFile(p.path,'Projects',name)) await ctx.refresh();
      }},{label:'Delete',run:async()=>{
        if(await confirmAction('Delete workspace?',p.name,'Delete',{destructive:true}) && await ctx.changeFile(p.path,'Projects',p.name,true)) await ctx.refresh();
      }}],{name:p.name+' actions',resolveFocus:()=>projectGrid.querySelector('[data-path="'+CSS.escape(p.path)+'"]'),fallback:()=>choices.element.querySelector('[aria-pressed=true]')});
      projectGrid.append(tile);
    }
    if (!matching.length) projectGrid.append(el('p','empty','No '+status.toLowerCase()+' projects.'));
    projectScroll.refresh();
    if(focused)projectGrid.querySelector('[data-path="'+CSS.escape(focused)+'"]')?.focus({preventScroll:true});
  }
  renderProjects(); projectHeader.append(choices.element); projects.append(projectGrid);
  const layout=workspacesLayout(projects,workspacesHeader.root,projectHeader,projectGrid);
  const resources = el('section', 'home-section');
  const resourceHeading = el('header','section-heading');
  const collection = el('div');
  collection.id='home-resources';
  const disclosure=button('',()=>{
    reorder.cancel();
    projectScroll.cancel();
    resourceScroll.cancel();
    collection.hidden=!collection.hidden;
    projects.classList.toggle('resources-hidden',collection.hidden);
    updateDisclosure();
  },{appearance:'quiet',variant:'compact-command'});
  function updateDisclosure() {
    const label=collection.hidden?'Show Resources':'Hide Resources';
    disclosure.setAttribute('aria-expanded',String(!collection.hidden));
    disclosure.setAttribute('aria-label',label);
    disclosure.title=label;
    disclosure.replaceChildren(icon(collection.hidden?'discloseClosed':'discloseOpen'));
  }
  disclosure.setAttribute('aria-controls',collection.id);
  updateDisclosure();
  resourceHeading.append(el('h3','type-section','Resources'),disclosure);
  resources.append(resourceHeading,collection);
  const grid = el('div', 'resource-grid');
  for (const resource of library.resources) {
    const tile=card(resource,openFolder);
    cardState(tile,tier(resource.path),ctx);
    onContext(tile,()=>cardActions(resource),{name:resource.name+' actions',fallback:()=>choices.element.querySelector('[aria-pressed=true]')});grid.append(tile);
  }
  collection.append(grid);
  const resourceScroll=collectionScroll(grid);
  resourceScroll.refresh();
  // Give every art lane the space left by the widest actual label, including
  // after font loading or a text-size change. CSS owns the square and insets.
  const resourceLabels=[...grid.querySelectorAll('.card-title')];
  const labelObserver=new ResizeObserver(()=>{
    const widest=Math.max(0,...resourceLabels.map(label=>label.getBoundingClientRect().width));
    if(widest)grid.style.setProperty('--resource-label-width',widest+'px');
  });
  for(const label of resourceLabels)labelObserver.observe(label);
  if (library.resourceNotice) collection.append(el('p','muted',library.resourceNotice));
  const extraButtons=[];
  if (library.extraResources?.length) {
    const others = el('details');
    others.append(el('summary','','Other folders in Resources'));
    for (const entry of library.extraResources) {
      const control=button(entry.name,()=>openFolder(entry.path),{variant:'type-body',symbol:'folder'});
      control.dataset.path=entry.path;
      control.disabled=!ctx.allowsPath(entry.path);
      extraButtons.push(control);
      others.append(control);
    }
    collection.append(others);
  }
  const tasks = taskPanel(ctx,undefined,undefined,()=>statuses.flatMap(s=>sortedProjects(s).map(p=>p.path)));
  const plan = planPanel(ctx);
  const calendar=calendarPanel(ctx);
  const panels=el('div','home-panels dashboard-panels');
  projects.append(resources);
  const progress=progressPanel(ctx);
  panels.append(calendar.root,plan.root,tasks.root,projects,progress.root);
  root.append(contextSearch(ctx),panels);
  function workspacesExpanded(expanded){
    reorder.cancel();
    projectScroll.cancel();
    resourceScroll.cancel();
    const previous=expanded?'compact':'expanded',next=expanded?'expanded':'compact';
    const bounds=projectGrid.getBoundingClientRect();
    let anchor;
    if(bounds.width){
      positions.set(previous,{projects:expanded?projectGrid.scrollLeft:projectGrid.scrollTop,resources:grid.scrollLeft,panel:projects.scrollTop});
      if(!positions.has(next) && (projectGrid.scrollLeft || projectGrid.scrollTop)){
        anchor=[...projectGrid.children].find(card=>{
          const box=card.getBoundingClientRect();
          return expanded ? box.right>bounds.left : box.bottom>bounds.top;
        });
      }
    }
    // The host briefly measures the compact endpoint before animating a continuous close.
    // Restore the outgoing expanded scrollers after that measurement and before paint.
    return (outgoing=false)=>{
      const mode=outgoing?previous:next;
      layout.fit();
      const saved=positions.get(mode);
      const position=saved?.projects ?? 0;
      projectGrid.scrollTo({left:mode==='compact'?position:0,top:mode==='expanded'?position:0,behavior:'instant'});
      if(anchor && !outgoing){
        const box=anchor.getBoundingClientRect(),area=projectGrid.getBoundingClientRect();
        if(expanded) projectGrid.scrollTop+=box.top-area.top;
        else projectGrid.scrollLeft+=box.left-area.left;
      }
      grid.scrollLeft=saved?.resources ?? 0;
      projects.scrollTop=saved?.panel ?? 0;
    };
  }
  const expansion=panelExpansion(panels,[
    {name:'Calendar',root:calendar.root,header:calendar.header,setExpanded:calendar.setExpanded},
    {name:'Plan',root:plan.root,header:plan.header,replacement:plan.replacement,setExpanded:plan.setExpanded},
    {name:'Tasks',root:tasks.root,header:tasks.header,replacement:tasks.list,setExpanded:tasks.setExpanded},
    {name:'Workspaces',root:projects,header:workspacesHeader,pinnedEnd:resources,setExpanded:workspacesExpanded},
    {name:'Progress',root:progress.root,header:progress.header,replacement:progress.replacement,setExpanded:progress.setExpanded}
  ]);
  function refreshContext() {
    const today = new Date().toLocaleDateString('sv-SE');
    const count = ctx.tasks.list().filter(t=>!t.done && !(t.start>today) && ctx.workspaces.status(t.owner)==='Active').length;
    context.textContent = count ? 'You have '+count+' task'+(count===1?'':'s')+' to do.' : 'Your task list is empty — add something to work on.';
  }
  refreshContext();
  return { root, mounted:calendar.goToToday, planNeedsRead:plan.needsRead,
    workUnavailable(){calendar.unavailable();plan.unavailable();},
    dispose(){projectScroll.dispose();resourceScroll.dispose();layout.dispose();labelObserver.disconnect();reorder.dispose();expansion.dispose();calendar.dispose();progress.dispose();tasks.dispose();plan.dispose?.();}, refresh(group, action, id) {
    calendar.refresh();
    progress.refresh(group);
    if (!group || ['task','oath','plan','settings','category'].includes(group) || group==='workspace' && action==='status'){
      tiers=ctx.plans.workspaceTiers();
      renderProjects();
      for(const tile of grid.children)cardState(tile,tier(tile.dataset.path),ctx);
      resourceScroll.refresh();
      for(const control of extraButtons)control.disabled=!ctx.allowsPath(control.dataset.path);
    }
    if (['oath','plan','settings','category'].includes(group) ||
        group==='workspace' && ['project-order','attach','detach','relink-document'].includes(action))tasks.refresh();
    if (!group || group === 'task' || group === 'workspace' && action === 'status') {
      tasks.refresh(); refreshContext();
    }
    if (!group || plan.needsRead() || ['plan','oath','task','category','settings','files','workspace'].includes(group)) plan.refresh(group==='task'?id:undefined);
  } };
}
