import { bindAppearance } from '../ui/appearance.js';
import preferences from '../../contracts/preferences.cjs';
import { el, button, report } from '../ui/elements.js';
import { showDialog,confirmAction } from '../ui/dialog.js';
import { field } from '../ui/field.js';
import { projectCategorySettings } from '../home/categories.js';
import { pickPath } from '../ui/forms.js';
import { hasTaskWorkspaceGroups } from '../tasks/task-presentation.js';
import { historyPage } from './history.js';

const {defaults,choices,shortcuts,periods,coverArt} = preferences;
const appearance = {theme:'Theme',accent:'Accent colour',textSize:'Text size',density:'Density',motion:'Motion',readingWidth:'Reading width',
  editorMode:'Default document mode',saveMode:'Saving'};
const applyAppearance = bindAppearance(document.documentElement);
applyAppearance(defaults);
let coverTimer;
let devicePreferences={};
let loadingDevice;
function loadDevice() {
  loadingDevice ||= window.itacan.readDevicePreferences().then(values=>{devicePreferences=values;})
    .catch(error=>{loadingDevice=null;report(error);});
  return loadingDevice;
}
export function applyPreferences(values,session) {
  applyAppearance(values);
  if(session)void loadDevice();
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

export function matchCommand(event, settings) {
  const binding = eventBinding(event);
  const literal = eventBinding(event,false);
  if (!binding && !literal) return null;
  for (const [name,candidate] of Object.entries(devicePreferences.shortcuts || {}))
    if ((binding===candidate || literal===candidate) && name in shortcuts) return name;
  for (const [name,[,standard]] of Object.entries(shortcuts)) {
    if(devicePreferences.shortcuts?.[name])continue;
    const candidate = settings?.shortcuts?.[name] || standard;
    if (binding === candidate || literal === candidate) return name;
  }
  return null;
}

export async function settingsDialog(ctx,initial='Appearance') {
  await loadDevice();
  const localBindings={...devicePreferences.shortcuts};
  const values = structuredClone({...defaults,...ctx.settings.preferences()});
  const body = el('div','settings-panel');
  const sections = el('nav','actions'); sections.setAttribute('aria-label','Settings sections');
  const panel = el('section','settings-fields');
  body.append(sections,panel);
  const tabs = ['Appearance','Editing','Workspaces','Tasks','Files & Data','Shortcuts','Music','Device overrides','History'];
  const controls = new Map();
  let page = initial;
  let switching = false;
  let displayWrite;
  for (const name of tabs) {
    const control = button(name,()=>show(name),{appearance:'quiet'});
    controls.set(name,control); sections.append(control);
  }
  const stats=button('Statistics',async()=>{
    if(ctx.oaths.current()?.status==='active')throw Error('Library-wide Statistics are unavailable during an active Oath.');
    const {statistics}=await import('../progress/statistics.js');
    return statistics(ctx);
  },{appearance:'quiet'});
  stats.hidden=ctx.oaths.current()?.status==='active';
  sections.append(stats);
  const draft=()=>JSON.stringify([values,localBindings]);
  const initialDraft=draft();
  async function leaveForSource(open) {
    if (draft()!==initialDraft && !await confirmAction('Discard unsaved Settings edits?','Opening this history source closes Settings.','Discard and open',{destructive:true})) return false;
    const opened=await open();
    if (opened) body.closest('dialog')?.close();
    return opened;
  }
  function preference(key) {
    const input = field(panel,appearance[key],'select',values[key],choices[key]);
    input.onchange = () => { values[key] = input.value; };
  }
  async function saveDisplay(changes) {
    if (displayWrite) await displayWrite;
    body.inert = true;
    try {
      displayWrite = ctx.settings.save(changes);
      await displayWrite;
      const error = body.closest('form')?.querySelector('.form-error');
      if (error) error.textContent = '';
    } finally {
      displayWrite = null;
      body.inert = false;
    }
  }
  function displayChoice(key,label,options=choices[key]) {
    const saved=()=>ctx.settings.preferences()[key] ?? defaults[key];
    const selected=()=>options.includes(saved()) ? saved() : defaults[key];
    const input=field(panel,label,'select',selected(),options);
    input.onchange=async()=>{
      try { await saveDisplay({[key]:input.value}); }
      catch(error){ input.value=selected(); report(error); }
      if (input.isConnected && !body.closest('form').inert) input.focus({preventScroll:true});
    };
    return input;
  }
  function covers() {
    const host = el('details');
    host.append(el('summary','','Home covers'));
    for (const period of periods) {
      const cover = values.covers?.[period] || {art:'horizon',path:'',position:47};
      const edit=changes=>{(values.covers ||= {})[period]=Object.assign(cover,changes);};
      const group = el('fieldset','settings-cover');
      group.append(el('legend','',period));
      const art = field(group,'Bundled image','select',cover.art,coverArt);
      art.onchange = () => edit({art:art.value});
      const file = el('span','muted',cover.path || 'Using bundled image');
      const choose = button('Choose library image',async()=>{
        const path = await pickPath(ctx,'Choose library image','image','');
        if (!path) return;
        if (!/\.(png|jpe?g|webp|gif|avif)$/i.test(path)) throw Error('Choose a PNG, JPEG, WebP, GIF or AVIF image.');
        edit({path});file.textContent=path;
      });
      group.append(file,choose,button('Use bundled image',()=>{edit({path:''});file.textContent='Using bundled image';}));
      const position = field(group,'Vertical position (%)','number',cover.position);
      position.min='0'; position.max='100';
      position.oninput = () => edit({position:Number(position.value)});
      host.append(group);
    }
    panel.append(host);
  }
  function bindings(local=false) {
    const help=el('p','muted',local?'An override takes precedence on this device. Press Backspace to use the library binding again.':'Select a binding and press its new key combination.');
    help.id='binding-help-'+crypto.randomUUID();
    panel.append(el('h3','type-section',local?'Device keyboard overrides':'Keyboard shortcuts'),help);
    for (const [name,[label,standard]] of Object.entries(shortcuts)) {
      const input = field(panel,local?label+' override':label,'text',local?localBindings[name] || '':values.shortcuts?.[name] || standard);
      if (local)input.placeholder=values.shortcuts?.[name] || standard;
      input.readOnly = true;
      input.setAttribute('aria-describedby',help.id);
      input.onkeydown = event => {
        if (event.key === 'Escape' || event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) return;
        event.preventDefault();
        if(local && event.key==='Backspace'){delete localBindings[name];input.value='';return;}
        const binding = eventBinding(event);
        if (binding) { (local ? localBindings : (values.shortcuts ||= {}))[name] = binding; input.value = binding; }
      };
    }
  }
  function websites() {
    const sites = values.websites || [];
    panel.append(el('h3','type-section','Website shortcuts'));
    const list = el('div','settings-fields');
    panel.append(list,button('Add website',()=>{values.websites=sites;sites.push({label:'',url:''});render();list.lastElementChild.querySelector('input').focus();}));
    function render() {
      list.replaceChildren();
      for (const [i,site] of sites.entries()) {
        const row=el('div','settings-link');
        const label=field(row,'Name','text',site.label), address=field(row,'Address','url',site.url);
        label.oninput=()=>{site.label=label.value;};address.oninput=()=>{site.url=address.value;};
        const saved=ctx.settings.preferences()?.websites?.find(item=>item.url===site.url);
        if (saved) row.append(button('Open '+saved.label,()=>window.itacan.openWebLink(saved.url)));
        row.append(button('Remove',()=>{sites.splice(i,1);render();}));list.append(row);
      }
    }
    render();
  }
  async function show(name) {
    page = name;
    restore.hidden=name==='History';
    for (const [key,control] of controls) control.setAttribute('aria-pressed',String(key===page));
    panel.replaceChildren();
    if (name === 'Appearance') {
      panel.append(el('h3','type-section','Library appearance'));
      for (const key of ['theme','accent','textSize','density','motion']) preference(key);
      covers();
    } else if (name === 'Editing') {
      for (const key of ['editorMode','saveMode','readingWidth']) preference(key);
      panel.append(el('p','muted','Automatic saving writes after a short pause. If a file changes outside Itacan, recover your draft or save a copy.'));
    } else if (name === 'Workspaces') {
      displayChoice('projectSort','Project sorting');
      panel.append(el('p','muted','Saved immediately in this library. Custom keeps your order within each Project status.'));
      panel.append(projectCategorySettings(ctx));
    } else if (name === 'Tasks') {
      const eligible=hasTaskWorkspaceGroups(ctx);
      const savedWorkspace=ctx.settings.taskGrouping() === 'Workspace';
      const homeModes=eligible || savedWorkspace ? choices.homeTaskGrouping : choices.workspaceTaskGrouping;
      const homeGrouping=displayChoice('homeTaskGrouping','Home task grouping',homeModes);
      if (!eligible) {
        if (savedWorkspace) homeGrouping.querySelector('option[value="Workspace"]').disabled=true;
        panel.append(el('p','muted','Workspace grouping applies when Home has open tasks in multiple workspaces.'));
      }
      displayChoice('workspaceTaskGrouping','Workspace task grouping');
      panel.append(el('p','muted','All Project and Resource dashboards share this setting. Both choices save immediately in this library.'));
    } else if (name === 'Files & Data') {
      const preview = field(panel,'Show preview in expanded Files','checkbox');
      const saved = () => ctx.settings.preferences().filesPreviewOpen ?? defaults.filesPreviewOpen;
      preview.checked = saved();
      preview.onchange = async () => {
        try { await saveDisplay({filesPreviewOpen:preview.checked}); }
        catch(error) { preview.checked=saved(); report(error); }
        if (preview.isConnected && !body.closest('form').inert) preview.focus({preventScroll:true});
      };
      panel.append(el('p','muted','Saved immediately for this library. A choice in the Files menu applies to that workspace for this session.'));
      const change = button('Switch library',async()=>{
        const dialog = body.closest('dialog'), form = body.closest('form');
        switching = true;
        form.inert = true;
        try {
          if (await ctx.chooseLibrary()) dialog.close();
        } finally {
          switching = false;
          form.inert = false;
          if (dialog.open) change.focus();
        }
      });
      panel.append(el('p','',ctx.library.name),change);
    } else if (name === 'Shortcuts') {
      bindings(); websites();
    } else if (name === 'Music') {
      const enabled=field(panel,'Local music player','select',values.musicEnabled?'Enabled':'Off',['Off','Enabled']);
      enabled.onchange=()=>{values.musicEnabled=enabled.value==='Enabled';};
      panel.append(el('p','muted','Enable Music to play local audio from Projects and Resources.'),ctx.musicControl);
    } else if (name === 'History') {
      historyPage(panel,ctx,leaveForSource);
    } else if (name === 'Device overrides') {
      bindings(true);
      panel.append(el('h3','type-section','Local applications'),el('p','muted','Application bindings are saved immediately on this device.'));
      const list = el('div','settings-fields');
      panel.append(list,button('Choose application',async()=>render(await window.itacan.chooseDeviceApp())));
      function render(rows) {
        list.replaceChildren();
        for (const app of rows) {
          const row=el('div','section-heading');
          row.append(button(app.label,()=>window.itacan.launchDeviceApp(app.id)),button('Remove',async()=>render(await window.itacan.removeDeviceApp(app.id))));list.append(row);
        }
        if (!rows.length) list.append(el('p','empty','No applications configured.'));
      }
      render(await window.itacan.listDeviceApps());
    }
  }
  const restore=button('Restore defaults',async()=>{
      if (page==='Workspaces') {
        await saveDisplay({projectSort:defaults.projectSort});
      } else if (page==='Tasks') {
        await saveDisplay({homeTaskGrouping:defaults.homeTaskGrouping,workspaceTaskGrouping:defaults.workspaceTaskGrouping});
      } else if (page==='Files & Data') {
        await saveDisplay({filesPreviewOpen:defaults.filesPreviewOpen});
      } else if (page==='Device overrides') {
        for (const key of Object.keys(localBindings)) delete localBindings[key];
      } else Object.assign(values,defaults,{shortcuts:{},covers:{},websites:[],musicEnabled:false});
      await show(page);
    },{appearance:'quiet'});
  await show(initial);
  return showDialog({title:'Settings',symbol:'windowSettings',content:body,beforeClose:async()=>{
    if (switching) throw Error('Finish choosing a library first.');
    await displayWrite;
  },footerControls:[restore],actions:[{label:'Cancel',value:null},{label:'Save settings',primary:true,run:async()=>{
    const used=new Set();
    for(const [name,[,standard]] of Object.entries(shortcuts)){
      const binding=localBindings[name] || values.shortcuts?.[name] || standard;
      const normalized=binding.replace(/^Mod\+/,mac?'Cmd+':'Ctrl+');
      if(used.has(normalized))throw Error('Shortcut already assigned: '+binding+'. Review library and device shortcuts.');
      used.add(normalized);
    }
    // Dashboard controls commit individually. A later form submission must retain their current values.
    const otherPreferences={...values};
    for (const key of ['projectSort','homeTaskGrouping','workspaceTaskGrouping','filesPreviewOpen']) delete otherPreferences[key];
    await ctx.settings.save(otherPreferences);
    if (JSON.stringify(localBindings)!==JSON.stringify(devicePreferences.shortcuts || {}))
      devicePreferences=await window.itacan.saveDevicePreferences({shortcuts:localBindings});
    applyPreferences(ctx.settings.preferences(),ctx.library.session);
  }}]});
}
