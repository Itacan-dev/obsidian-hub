import { bindAppearance } from '../ui/appearance.js';
import preferences from '../../contracts/preferences.cjs';
import { el, button, report } from '../ui/elements.js';
import { showDialog,confirmAction } from '../ui/dialog.js';
import { checkTarget } from '../ui/field.js';
import { projectCategorySettings } from '../home/categories.js';
import { checkBindings,editBindings,editCovers,editWebsites } from './management.js';
import { hasTaskWorkspaceGroups } from '../tasks/task-presentation.js';
import { historyPage } from './history.js';

const {defaults,choices,shortcuts,coverArt} = preferences;
const applyAppearance = bindAppearance(document.documentElement);
applyAppearance(defaults);
let coverTimer;
let devicePreferences={};
let loadingDevice;
function loadDevice() {
  loadingDevice ||= window.itacan.readDevicePreferences().then(values=>{devicePreferences=values;})
    .catch(error=>{loadingDevice=null;throw error;});
  return loadingDevice;
}
export function applyPreferences(values,session) {
  applyAppearance(values);
  if(session)void loadDevice().catch(report);
  const root = document.documentElement;
  const now = new Date();
  const hour = now.getHours();
  const period = hour < 5 ? 'Night' : hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : hour < 22 ? 'Evening' : 'Night';
  const cover = values?.covers?.[period];
  const art = coverArt.includes(cover?.art) ? cover.art : 'horizon';
  const url = cover?.path && session ? 'itacan://image/'+cover.path.split('/').map(encodeURIComponent).join('/')+'?library='+encodeURIComponent(session) : '/assets/'+art+'.jpg';
  root.style.setProperty('--home-cover',"url("+JSON.stringify(url)+")");
  root.style.setProperty('--cover-position',(cover?.position ?? 47)+'%');
  clearTimeout(coverTimer);
  if (values?.covers) {
    const next = new Date(now);
    next.setHours([5,12,18,22].find(limit=>limit>hour) ?? 29,0,0,0);
    coverTimer=setTimeout(()=>applyPreferences(values,session),next-now);
  }
}

const mac = /Mac/.test(navigator.platform);
function eventBinding(event,portable=true) {
  if (event.isComposing || event.getModifierState?.('AltGraph')) return '';
  const parts = [];
  if ((mac ? event.metaKey : event.ctrlKey) && portable) parts.push('Mod');
  else if (event.ctrlKey && !event.metaKey) parts.push('Ctrl');
  else if (event.metaKey) return '';
  if (event.altKey) parts.push('Alt');
  if (!parts.length) return '';
  if (event.shiftKey) parts.push('Shift');
  const key = event.key === ' ' ? 'Space' : event.key === 'Tab' ? 'Tab' : event.key.toUpperCase();
  if (!/^(Space|Tab|[A-Z0-9,./-])$/.test(key)) return '';
  parts.push(key);
  return parts.join('+');
}

function libraryBinding(name,settings) {
  return settings?.shortcuts?.[name] || shortcuts[name][1];
}

export function shortcutLabel(name,settings) {
  const local=devicePreferences.shortcuts;
  const display=key=>key.replace(/^Mod[+]/,mac?'Cmd+':'Ctrl+');
  const label=display(local?.[name] || libraryBinding(name,settings));
  // A device override can shadow a portable binding from another Library.
  if (!local?.[name] && Object.values(local || {}).some(key=>display(key)===label)) return '';
  return label;
}

export function matchCommand(event, settings) {
  const binding = eventBinding(event);
  const literal = eventBinding(event,false);
  if (!binding && !literal) return null;
  for (const [name,candidate] of Object.entries(devicePreferences.shortcuts || {}))
    if ((binding===candidate || literal===candidate) && name in shortcuts) return name;
  for (const name of Object.keys(shortcuts)) {
    if(devicePreferences.shortcuts?.[name])continue;
    const candidate = libraryBinding(name,settings);
    if (binding === candidate || literal === candidate) return name;
  }
  return null;
}

const pages={
  Appearance:'Choose the look and spacing of this library.',
  Editing:'Set how documents open, read and save.',
  Workspaces:'Organize Projects and manage their categories.',
  Tasks:'Choose how open tasks are grouped on dashboards.',
  'Files & Data':'Manage the Files preview and the current library.',
  Shortcuts:'Manage keyboard commands and website shortcuts for this library.',
  Music:'Play audio stored in your Projects and Resources.',
  'Device overrides':'Manage keyboard overrides and application launchers on this device.',
  History:'Browse recorded tasks, Plan occurrences, Oaths and activity.'
};
const preferenceRows={
  theme:['Theme','Choose the appearance of the interface.'],
  accent:['Accent colour','Applies to selected controls and principal actions.'],
  textSize:['Text size','Scales interface and document text.'],
  density:['Density','Adjusts the spacing between related controls.'],
  motion:['Motion','Follow your system preference or reduce movement.'],
  editorMode:['Default document mode','Applies to new Markdown views. Open views keep their selected mode.'],
  saveMode:['Saving','Automatic saving writes after a short pause.'],
  readingWidth:['Reading width','Sets the maximum line width of document prose.'],
  projectSort:['Project sorting','Custom preserves order within each status and Plan tier. Drag to browse. Hold '+(navigator.platform.startsWith('Mac')?'Option':'Alt')+' before dragging a Project to reorder it.'],
  homeTaskGrouping:['Home task grouping','Workspace grouping requires open tasks in multiple workspaces.'],
  workspaceTaskGrouping:['Workspace task grouping','Shared by Project and Resource dashboards.'],
  filesPreviewOpen:['Show preview in expanded Files','Each workspace can override this default for the current session.'],
  musicEnabled:['Local music player','Allow playback from the library playlist.']
};
const editorModeLabels={live:'Live Preview',source:'Edit',read:'Read'};
const ordinaryDefaults={...defaults,musicEnabled:false};

export async function settingsDialog(ctx,initial='Appearance') {
  // A damaged device file must not prevent use of the portable settings or library switch.
  await loadDevice().catch(()=>{});
  const body=el('div','settings-panel');
  const nav=el('nav','settings-navigation scrollport scroll-measure scroll-vertical');nav.setAttribute('aria-label','Settings sections');
  const panel=el('section','settings-page scrollport');panel.tabIndex=-1;
  body.append(nav,panel);
  const controls=new Map(),fields=new Map(),pending=new Map(),failures=new Map();
  let page,section,switching=false,tail=Promise.resolve();
  const prefs=()=>ctx.settings.preferences();
  const restricted=()=>ctx.oaths.current()?.status==='active';

  // Serialize changes in interaction order. Only the latest request for a field may reconcile its UI.
  function write(changes) {
    const operation=tail.then(()=>ctx.settings.save(changes));
    tail=operation.catch(()=>{});
    return operation;
  }
  function displayValue(key){return pending.get(key)?.value ?? prefs()[key] ?? ordinaryDefaults[key];}
  function refreshField(key){
    const entry=fields.get(key);
    if(!entry)return;
    const value=displayValue(key);
    if(entry.input.type==='checkbox')entry.input.checked=value;
    else entry.input.value=key==='musicEnabled'?(value?'Enabled':'Off'):value;
    const failed=failures.get(key);
    entry.error.hidden=!failed;
    entry.message.textContent=failed?.message || '';
  }
  async function change(key,value){
    const request={value};
    pending.set(key,request);failures.delete(key);refreshField(key);
    try {await write({[key]:value});}
    catch(error){
      if(pending.get(key)===request)failures.set(key,{value,message:preferenceRows[key][0]+' could not be saved. '+error.message});
    } finally {
      if(pending.get(key)===request){pending.delete(key);refreshField(key);}
    }
  }

  function group(title) {
    section=el('section','settings-section');
    section.append(el('h4','type-section',title));panel.append(section);
  }
  function row(label,description,control) {
    const line=el('div','setting-row'),copy=el('div','setting-copy'),title=el('strong','type-control',label);
    copy.append(title);
    if(description){
      const detail=el('p','muted type-support',description);
      detail.id='setting-'+crypto.randomUUID();copy.append(detail);
      if(control.matches('input,select'))control.setAttribute('aria-describedby',detail.id);
    }
    if(control.matches('input,select')){
      const id='input-'+crypto.randomUUID(),labelNode=el('label','type-control',label);
      labelNode.htmlFor=id;control.id=id;title.replaceWith(labelNode);
    }
    line.append(copy,control.type==='checkbox'?checkTarget(control):control);
    section.append(line);
    return line;
  }
  function preference(key,options=choices[key]) {
    const [label,description]=preferenceRows[key];
    const input=el(options?'select':'input',options?'text-input':'');input.setAttribute('aria-label',label);
    if(options)for(const value of options)input.add(new Option(key==='editorMode'?editorModeLabels[value]:value,value));
    else input.type='checkbox';
    input.onchange=()=>void change(key,input.type==='checkbox'?input.checked:key==='musicEnabled'?input.value==='Enabled':input.value);
    const line=row(label,description,input);
    const error=el('div','setting-error'),message=el('span','setting-error-message');
    message.setAttribute('role','alert');
    error.append(message,button('Retry',()=>{input.focus({preventScroll:true});return change(key,failures.get(key).value);}));
    line.append(error);fields.set(key,{input,error,message});refreshField(key);
    return input;
  }
  function resetButton(keys,description,apply){
    const reset=button('Restore defaults',async()=>{
      if(!await confirmAction('Restore '+page+' defaults?',description,'Restore defaults'))return;
      await tail;
      if(apply)await apply();
      else {
        await write(Object.fromEntries(keys.map(key=>[key,ordinaryDefaults[key]])));
        for(const key of keys){failures.delete(key);refreshField(key);}
      }
      const error=body.closest('form')?.querySelector(':scope > .form-error');
      if(error)error.textContent='';
    },{appearance:'quiet'});
    panel.append(reset);
  }
  function keyboard(local){
    group(local?'Keyboard overrides':'Keyboard shortcuts');
    const portable=()=>prefs().shortcuts || {};
    const save=async draft=>{
      await loadDevice();
      checkBindings(local?portable():draft,local?draft:devicePreferences.shortcuts || {});
      if(local)devicePreferences=await window.itacan.saveDevicePreferences({shortcuts:draft});
      else await write({shortcuts:draft});
    };
    const manage=button(local?'Edit overrides':'Edit bindings',async()=>{
      await loadDevice();
      if(await editBindings(local,portable(),devicePreferences.shortcuts || {},eventBinding,save))refresh();
    });
    row(local?'Device bindings':'Library bindings',local?'An override takes precedence over the portable binding.':'Bindings travel with the library.',manage);
    const values=new Map();
    for(const [key,[label]] of Object.entries(shortcuts)){
      const value=el('kbd','binding-value');row(label,'',value);values.set(key,value);
    }
    function refresh(){
      for(const [key,element] of values){
        const portableKey=portable()[key] || shortcuts[key][1];
        if(local && !loadingDevice)element.textContent='Unavailable';
        else element.textContent=local?(devicePreferences.shortcuts?.[key] || 'Library · '+portableKey):portableKey;
      }
    }
    refresh();
    return async()=>{await save({});refresh();};
  }
  function websites(){
    group('Website shortcuts');
    const edit=button('Manage websites',async()=>{if(await editWebsites(ctx,write))draw();});
    row('Saved websites','Open a saved address in the system browser.',edit);
    const links=el('div','settings-websites');section.append(links);
    function draw(){
      links.replaceChildren();
      for(const site of prefs().websites || [])links.append(button(site.label,()=>window.itacan.openWebLink(site.url),{appearance:'quiet'}));
    }
    draw();
  }
  function applications(){
    group('Local applications');
    const list=el('div','settings-apps');
    const choose=button('Choose application',async()=>draw(await window.itacan.chooseDeviceApp()));
    row('Installed applications','Save an application on this device to launch it from here.',choose);section.append(list);
    function draw(apps){
      list.replaceChildren();
      for(const app of apps){
        const line=el('div','section-heading');
        const remove=button('Remove',async()=>{
          if(await confirmAction('Remove application shortcut?',app.label+' will be removed from this device’s launcher list.','Remove',{destructive:true})){
            draw(await window.itacan.removeDeviceApp(app.id));choose.focus();
          }
        },{appearance:'destructive-entry'});
        remove.setAttribute('aria-label','Remove '+app.label);
        line.append(button(app.label,()=>window.itacan.launchDeviceApp(app.id)),remove);list.append(line);
      }
      if(!apps.length)list.append(el('p','muted','No applications configured.'));
    }
    return window.itacan.listDeviceApps().then(draw);
  }
  async function switchLibrary(){
    const dialog=body.closest('dialog'),form=body.closest('form'),trigger=document.activeElement;
    switching=true;form.inert=true;
    try{await tail;if(await ctx.chooseLibrary())dialog.close();}
    finally{switching=false;form.inert=false;if(dialog.open)trigger.focus({preventScroll:true});}
  }
  async function leaveForSource(open){
    await tail;
    const opened=await open();
    if(opened)body.closest('dialog')?.close();
    return opened;
  }
  function show(name){
    page=name;fields.clear();panel.replaceChildren();panel.scrollTop=0;
    for(const [key,control] of controls){
      if(key===page)control.setAttribute('aria-current','page');
      else control.removeAttribute('aria-current');
    }
    const heading=el('h3','type-panel',name);
    heading.id='settings-page-'+crypto.randomUUID();panel.setAttribute('aria-labelledby',heading.id);
    const intro=el('header','settings-page-heading');intro.append(heading,el('p','muted',pages[name]));panel.append(intro);
    if(name==='Appearance'){
      group('Colour');preference('theme');preference('accent');
      group('Type and spacing');row('Interface font','The Classic themes use the platform interface family.',el('span','type-support','System sans serif'));
      preference('textSize');preference('density');preference('motion');
      group('Home covers');row('Time of day','Set the artwork and position for each part of the day.',button('Edit covers',()=>editCovers(ctx,write)));
      resetButton(['theme','accent','textSize','density','motion'],'Restore Classic Light, theme-default accent, Standard text, Comfortable density and System motion. Your Home covers are kept.');
    } else if(name==='Editing'){
      group('Documents');preference('editorMode');preference('saveMode');preference('readingWidth');
      resetButton(['editorMode','saveMode','readingWidth'],'Restore Live Preview, automatic saving and Standard reading width.');
    } else if(name==='Workspaces'){
      group('Project order');preference('projectSort');panel.append(projectCategorySettings(ctx));
      resetButton(['projectSort'],'Restore Custom Project sorting. Categories, folders, artwork and Project order are kept.');
    } else if(name==='Tasks'){
      group('Dashboard grouping');
      const eligible=hasTaskWorkspaceGroups(ctx),saved=displayValue('homeTaskGrouping');
      const home=preference('homeTaskGrouping',eligible || saved==='Workspace'?choices.homeTaskGrouping:choices.workspaceTaskGrouping);
      if(!eligible && saved==='Workspace')home.querySelector('option[value="Workspace"]').disabled=true;
      preference('workspaceTaskGrouping');
      resetButton(['homeTaskGrouping','workspaceTaskGrouping'],'Restore No grouping on Home and all workspace dashboards.');
    } else if(name==='Files & Data'){
      group('Files');preference('filesPreviewOpen');
      group('Library');row('Current library',ctx.library.name,button('Switch library',switchLibrary));
      resetButton(['filesPreviewOpen'],'Show the preview by default in expanded Files. Existing workspace session choices are kept.');
    } else if(name==='Music'){
      group('Playback');preference('musicEnabled',['Off','Enabled']);section.append(ctx.musicControl);
      resetButton(['musicEnabled'],'Turn off the local music player. The playlist and volume are kept.');
    } else if(name==='Shortcuts'){
      const reset=keyboard(false);websites();resetButton([],'Restore the six library keyboard bindings. Websites and device overrides are kept.',reset);
    } else if(name==='Device overrides'){
      const reset=keyboard(true);const loaded=applications();
      resetButton([],'Clear this device’s keyboard overrides. Library bindings and local application launchers are kept.',reset);
      return loaded;
    } else if(name==='History')historyPage(panel,ctx,leaveForSource);
  }
  for(const name of Object.keys(pages)){
    const control=button(name,()=>show(name),{appearance:'quiet'});
    controls.set(name,control);nav.append(control);
  }
  const stats=button('Statistics',async()=>{
    if(restricted())throw Error('Library-wide Statistics are unavailable during an active Oath.');
    const {statistics}=await import('../progress/statistics.js');
    return statistics(ctx);
  },{appearance:'quiet'});
  nav.append(stats);
  nav.onkeydown=event=>{
    const visible=[...nav.children].filter(b=>!b.hidden),at=visible.indexOf(event.target);
    if(at<0)return;
    const index={ArrowDown:(at+1)%visible.length,ArrowUp:(at+visible.length-1)%visible.length,Home:0,End:visible.length-1}[event.key];
    if(index!==undefined){event.preventDefault();visible[index].focus();}
  };
  const scope=()=>restricted()?JSON.stringify(ctx.oathOwners()):'';
  let previous=scope();
  function permissions(){
    stats.hidden=restricted();
    const next=scope();
    if(next!==previous && page==='History')show(page);
    previous=next;
  }
  permissions();await show(Object.hasOwn(pages,initial)?initial:'Appearance');
  controls.get(page).setAttribute('autofocus','');
  document.addEventListener('itacan-work-updated',permissions);
  try{
    return await showDialog({title:'Settings',description:'Customize how Itacan looks and behaves.',symbol:'windowSettings',content:body,
      beforeClose:async()=>{
        if(switching)throw Error('Finish choosing a library first.');
        const saving=[...pending.keys()];
        await tail;
        return !saving.some(key=>failures.has(key));
      }});
  }finally{document.removeEventListener('itacan-work-updated',permissions);}
}
