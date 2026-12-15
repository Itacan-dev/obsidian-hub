import {showMotion} from './motion.js';
import '../../renderer/ui/shared.css';
import '../../renderer/tasks/tasks.css';
import './lab.css';
import {showIcons} from './icons.js';
import {showChoices} from './choices.js';
import {installScrollbars} from '../../renderer/ui/scrollbar.js';
import {showBoundaries} from './boundaries.js';
import {createHeatmap} from '../../renderer/progress/heatmap.js';
import {projectReports} from '../../renderer/progress/report-projection.js';
import {measureContrast} from './contrast.mjs';
import preferences from '../../contracts/preferences.cjs';
import {bindAppearance} from '../../renderer/ui/appearance.js';
import {el, button} from '../../renderer/ui/elements.js';
import {field} from '../../renderer/ui/field.js';
import {menu, menuTrigger, onContext} from '../../renderer/ui/menu.js';
import {confirmAction, showDialog} from '../../renderer/ui/dialog.js';

const values = {...preferences.defaults};
const apply = bindAppearance(document.documentElement);
const controls = document.querySelector('#preferences');
for (const [key,label] of Object.entries({theme:'Theme',accent:'Accent colour',density:'Density',textSize:'Text size',motion:'Motion'})) {
  const control = field(controls,label,'select',values[key],key==='theme' ? Object.keys(preferences.themes) : preferences.choices[key]);
  control.onchange = () => { values[key]=control.value; apply(values); updateRatios(); refreshBoundaries(); };
}
apply(values);

function pageBody(id) {
  const container = el('div','specimens');
  document.getElementById(id).append(container);
  return container;
}
function specimen(parent,title) {
  const section = el('section','specimen'), examples = el('div','examples');
  section.append(el('h2','',title), examples);
  parent.append(section);
  return examples;
}
const foundations = pageBody('foundations');
const hierarchy = specimen(foundations,'Surface hierarchy');
const canvas = el('div','surface-sample','Canvas'), panel = el('div','panel surface-sample','Panel surface');
const card = el('div','surface-sample','Nested card');
canvas.style.background = 'var(--paper)';
card.style.background = 'var(--card)';
panel.append(card); canvas.append(panel); hierarchy.append(canvas);
const colors = specimen(foundations,'Color pairs');
const chips = el('div','chips');
const readings = [];
for (const [label,bg,fg] of [
  ['Field','field','ink'], ['Floating window','floating','muted'], ['Menu','menu','ink'],
  ['Action','accent-fill','on-accent'], ['Action hover','accent-hover','on-accent'],
  ['Selection','tint','accent-text'], ['Action indicator','panel','accent-indicator'], ['Focus ring','field','focus-ring'],
  ['Destructive action','danger','on-danger'], ['Error','panel','error'], ['Warning','panel','warning'],
  ['Success','panel','success'], ['Should do','panel','priority-should'], ['Must do','panel','priority-must']
]) {
  const chip=el('div','chip'), reading=el('small');
  chip.style.backgroundColor='var(--'+bg+')';
  // The indicator and ring specimens include a stroke against their adjoining surface.
  chip.style.color='var(--'+fg+')';
  if (['accent-indicator','focus-ring'].includes(fg)) chip.style.borderColor='var(--'+fg+')';
  chip.append(el('strong','',label),el('code','','--'+fg+' / --'+bg),reading);
  readings.push({fg,bg,reading}); chips.append(chip);
}
function updateRatios() {
  const {pairs,colors,heat} = measureContrast(document.documentElement);
  for (const {fg,bg,reading} of readings) {
    const sample=pairs.find(pair=>pair.foreground===fg && pair.background===bg);
    reading.textContent=sample.ratio.toFixed(2)+':1';
  }
  const style=getComputedStyle(document.documentElement);
  activityColor.textContent='Activity colour '+colors['heat-4'].toUpperCase();
  for (const [level,row] of paletteRows.entries()) {
    const weight=level===0 ? 'Separate surface' : level===4 ? '100%' : style.getPropertyValue('--heat-opacity-'+level).trim();
    row.weight.textContent=weight;
    row.color.textContent=colors['heat-'+level].toUpperCase();
    row.ratio.textContent=heat[level].toFixed(2)+':1';
  }
}
colors.append(chips);
const data = specimen(foundations,'Progress heatmap');
data.parentElement.id='heatmap-specimen';
const activityColor=el('strong');
const table=el('table','heat-palette'), header=table.createTHead().insertRow();
for (const title of ['Level','Activity opacity','Effective fill','Panel contrast']) header.append(el('th','',title));
const rows=table.createTBody(), paletteRows=[];
for (let level=0;level<=4;level++) {
  const row=rows.insertRow(), name=row.insertCell(), swatch=el('i');
  swatch.style.backgroundColor='var(--heat-'+level+')';
  name.append(swatch,String(level));
  paletteRows.push({weight:row.insertCell(),color:row.insertCell(),ratio:row.insertCell()});
}
const preview=el('div','panel heat-preview'), selectedDay=el('small','muted','Select a day to inspect its report.');
selectedDay.setAttribute('role','status');
const heatmap=createHeatmap(day=>{
  const report=reports.find(report=>report.day===day);
  selectedDay.textContent=day+' · '+(report ? report.score+'/4' : 'No progress recorded');
});
const reports=[];
const weeks=['0001000','0020100','0132020','0024300','0344140','2023030','0031200'];
for (let i=0;i<365;i++) {
  const week=Math.floor(i/7);
  const distribution=weeks[(Math.floor(week/4)+week%3)%weeks.length];
  const score=Number(distribution[i%7]);
  if (score) reports.push({day:new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10),score,owner:'Field station'});
}
heatmap.refresh(2025,'2025-12-31',projectReports(reports));
heatmap.root.addEventListener('focusin',event=>{
  if(event.target.matches('.heat-day[aria-disabled=true]'))selectedDay.textContent=event.target.title;
});
preview.append(el('strong','','Field station · 2025'),heatmap.root,selectedDay);
data.append(activityColor,table,preview);
updateRatios();
const statistics=specimen(foundations,'Statistical series'), ramp=el('div','ramp');
for (const role of ['series-primary','series-secondary']) {
  const cell=el('i');cell.title='--'+role;cell.style.background='var(--'+role+')';ramp.append(cell);
}
statistics.append(ramp);
const type=specimen(foundations,'Typography');
type.parentElement.id='type-specimen';
const sizes=el('div','primitive-sizes');
for (const size of [12,13,14,16,18,22,26]) {
  const sample=el('span','',String(size));
  sample.style.fontSize='var(--size-'+size+')';
  sizes.append(sample);
}
type.append(sizes);
for (const [role,label,example] of [
  ['page','Page title','North transect'], ['window','Window title','Edit observation'],
  ['panel','Panel title','Field observations'], ['card','Card title','Canopy survey'],
  ['section','Section heading','Afternoon readings'], ['body','Body','Western station observations.md'],
  ['control','Control label','Save observation'],
  ['support','Supporting text','No readings scheduled.'], ['meta','Metadata','28 Nov 2026 · 14:05']
]) {
  const line=el('div','sample-type');
  line.append(el('small','muted',label),el('span','type-'+role,example));
  type.append(line);
}
const typeActions=el('div','row'), typeStatus=el('small','muted','Ready');
typeStatus.setAttribute('role','status');
for (const [label,options] of [['Save observation',{appearance:'primary'}],['Next',{variant:'compact-command'}],
  ['Inspect the afternoon readings from the western sampling station',{appearance:'quiet',variant:'type-body'}]]) {
  typeActions.append(button(label,()=>{typeStatus.textContent=label+' activated.';},options));
}
type.append(typeActions);
field(type,'Filename','text','Western station afternoon observations.md');
type.append(typeStatus);
const spacing=specimen(foundations,'Spacing');
for(let i=1;i<=7;i++){
  const row=el('div','space'),bar=el('i'); bar.style.width='var(--s'+i+')';
  row.append(el('code','','--s'+i),bar,el('small','muted')); spacing.append(row);
}
const dimensionActions=el('div','actions');
const dimensionStatus=el('small','muted','Ready');
dimensionStatus.setAttribute('role','status');
for (const [name,options] of [['Record observation',{appearance:'primary'}],['Next year',{variant:'compact-command'}]]) {
  dimensionActions.append(button(name,()=>{dimensionStatus.textContent=name+' activated.';},options));
}
spacing.parentElement.id='spacing-specimen';
const related=el('div','settings-fields');
field(related,'Filename','text','Western sampling station afternoon observations.md');
field(related,'Task','text','Compare the afternoon readings at the western sampling station');
const measuredSize=el('small','muted');
const groups=el('div','settings-fields');
groups.style.gap='var(--form-group-gap)';
groups.append(dimensionActions,related);
const measuredGaps=el('small','muted');
measuredGaps.dataset.spacingGaps='';
spacing.append(groups,measuredGaps,measuredSize,dimensionStatus);
const dimensionObserver=new ResizeObserver(()=>{
  for(const bar of spacing.querySelectorAll('.space i'))
    bar.nextElementSibling.textContent=bar.getBoundingClientRect().width+' px';
  const rect=node=>node.getBoundingClientRect();
  const actionGap=rect(dimensionActions.lastElementChild).left-rect(dimensionActions.firstElementChild).right;
  const fieldGap=rect(related.lastElementChild).top-rect(related.firstElementChild).bottom;
  const groupGap=rect(related).top-rect(dimensionActions).bottom;
  measuredGaps.textContent='Peer actions '+actionGap+' px · Related fields '+fieldGap+' px · Form groups '+groupGap+' px';
  measuredSize.textContent=[...dimensionActions.children].map((control,index)=>{
    const minimum=getComputedStyle(control).minHeight;
    return (index?'Compact':'Ordinary')+' minimum '+minimum+', rendered '+Number(control.getBoundingClientRect().height.toFixed(2))+' px';
  }).join(' · ');
});
for (const item of spacing.querySelectorAll('.space i,.actions button,.settings-fields')) dimensionObserver.observe(item);
const surfaces=specimen(foundations,'Boundary geometry');
surfaces.parentElement.id='boundary-specimen';
const refreshBoundaries=showBoundaries(surfaces,heatmap.root);

const components=pageBody('components');
const buttons=specimen(components,'Buttons');
const status=el('p','muted','Ready');status.setAttribute('role','status');
const row=el('div','row');
for (const [label, options] of [['Save note',{appearance:'primary'}],['New folder',{symbol:'createFolder'}],['Dismiss',{appearance:'quiet'}]]) {
  row.append(button(label,()=>{status.textContent=label+' activated.';},options));
}
const disabled=button('Restore draft',()=>{});disabled.disabled=true;
const pressed=button('Pin note',()=>pressed.setAttribute('aria-pressed',String(pressed.getAttribute('aria-pressed')!=='true')));
pressed.classList.add('context-choice');pressed.setAttribute('aria-pressed','true');
const add=button('',()=>{status.textContent='Add note activated.';},{symbol:'createNote',appearance:'quiet', variant:'icon-button'});
add.setAttribute('aria-label','Add note');add.title='Add note';
const secondary=el('div','row');secondary.append(add,pressed,disabled);
buttons.parentElement.id='button-specimen';
const discard=button('Discard draft',async()=>{
  if(await confirmAction('Discard sample draft?', 'Remove this laboratory draft.', 'Discard',{destructive:true})) status.textContent='Sample discarded.';
},{appearance:'destructive-entry'});
const confirmSample=button('Confirm discard',()=>{status.textContent='Confirmed sample discard.';},{appearance:'destructive-confirmation'});
row.append(discard,confirmSample);
const compact=button('Next sample',()=>{status.textContent='Advanced one sample.';},{symbol:'nextPeriod',variant:'compact-command'});
secondary.append(compact);
function inspectFooter(){
  const body=el('div','lab-form'), label=el('label','field','Available footer width');
  const width=el('input'); width.type='range';width.min='130';width.max='510';width.value='510';
  const reading=el('output');label.append(width,reading);body.append(label);
  const answer=showDialog({title:'Responsive footer',wide:true,content:body,actions:[
    {label:'Delete sample',appearance:'destructive-entry',value:'delete'},
    {label:'Cancel',value:null},{label:'Save',value:'save',primary:true}
  ]});
  const footer=body.closest('form').querySelector('footer');
  footer.style.marginInlineStart='auto';
  const update=()=>{footer.style.width=width.value+'px';footer.style.maxWidth='100%';};
  const observer=new ResizeObserver(()=>{
    const peers=[...footer.children].map(c=>c.getBoundingClientRect());
    reading.value=Math.round(footer.getBoundingClientRect().width)+' px available · '+peers.map(r=>Math.round(r.width)).join(' / ')+' px · '+new Set(peers.map(r=>r.y)).size+' row(s)';
  });
  for(const control of footer.children)observer.observe(control);
  observer.observe(footer);width.oninput=update;update();
  return answer.finally(()=>observer.disconnect());
}
const inspect=el('output','muted','Focus or point to a command to inspect it.');
function inspectButton(event){
  const control=event.target.closest('button');
  if(!control)return;
  requestAnimationFrame(()=>{
    const s=getComputedStyle(control),r=control.getBoundingClientRect();
    const state=control.disabled?'disabled':control.matches(':active')?'momentarily pressed':control.matches(':hover')?'hover':'rest';
    inspect.value=(control.getAttribute('aria-label')||control.textContent)+' · '+state+(control.matches(':focus-visible')?' · keyboard focus':'')+
      (control.getAttribute('aria-pressed')==='true'?' · selected':'')+' · '+Math.round(r.width)+' × '+Math.round(r.height)+' px · padding '+s.padding+' · gap '+s.gap;
  });
}
for(const type of ['pointerover','pointerout','pointerdown','pointerup','focusin','keydown','keyup'])buttons.addEventListener(type,inspectButton);
const consumers=el('details'), screenshot=el('img');screenshot.src='button-consumers.png';
screenshot.alt='Classic Dark production details of the Task footer, Break Oath decision, Quick Add, file toolbar, document rail and narrow command bar.';
consumers.append(el('summary','','Production command groups · Classic Dark'),screenshot);
buttons.append(row,secondary,status,inspect,button('Inspect responsive footer',inspectFooter),consumers);
const selection=specimen(components,'Selection');
selection.id='selection-specimen';showChoices(selection);
const fields=specimen(components,'Fields');
field(fields,'Note title','text','North transect observations');
field(fields,'Author','text');
field(fields,'Destination','select','Field notes',['Field notes','Research','Archive']);
field(fields,'Reflection','textarea','Paired readings are ready for review.');
const locked=field(fields,'Archived identifier','text','FS-012');locked.disabled=true;

const filter=field(fields,'Filter notes','search');filter.placeholder='Search by name';
const minutes=field(fields,'Custom minutes','number','1');minutes.min=1;minutes.max=60;minutes.step=1;
const pair=el('div','task-dates');fields.append(pair);
const date=field(pair,'Start date','date');
const time=field(pair,'Start time','time');time.disabled=true;
date.onchange=()=>{time.disabled=!date.value;if(time.disabled)time.value='';};
field(fields,'Unreviewed','checkbox');
field(fields,'Reviewed note','checkbox').checked=true;
const identifier=field(fields,'Reference identifier','text','FS-012');identifier.readOnly=true;

const inputCaptures=el('details','input-captures');
inputCaptures.append(el('summary','','Compare production fields'));
for(const scheme of ['light','dark']){
  for(const sheet of ['classic','specialized']){
    const image=el('img');image.dataset.scheme=scheme;image.src='./input-'+sheet+'-'+scheme+'.png';
    image.alt=sheet==='classic'?'Before and after field, checkbox, workspace search and Roadmap crops.':'Quick Add, Progress Report and Plan textareas at native scale.';
    inputCaptures.append(image);
  }
}
fields.append(inputCaptures);

const menus=specimen(components,'Menus');
const menuStatus=el('p','muted','No destination selected.');menuStatus.setAttribute('role','status');
const choose=menuTrigger(button('Choose destination',()=>menu(choose,[
  {label:'Field notes',run:()=>{menuStatus.textContent='Field notes selected.';},
    context:()=>[{label:'Pin destination',run:()=>{menuStatus.textContent='Field notes pinned.';}}]},
  {label:'Project folders',items:[{label:'Northern transect reference observations',run:()=>{menuStatus.textContent='Northern transect selected.';}}]},
  {label:'Archived',disabled:true}
],{name:'Choose destination'})));
const example=button('Field notebook',()=>{menuStatus.textContent='Field notebook opened.';});
onContext(example,()=>[
  {label:'Open the field notebook in the adjacent workspace for comparison',run:()=>example.click()},
  {label:'Survey'+'0123456789'.repeat(16),run:()=>example.click()},
  ...Array.from({length:12},(_,i)=>({label:'Open section '+(i+1),run:()=>{menuStatus.textContent='Opened section '+(i+1);}}))
],{name:'Field notebook actions'});
let order='Name';
const sortMenu=menuTrigger(button('',()=>menu(sortMenu,['Name','Modified'].map(label=>({
  label,checked:order===label,run:()=>{order=label;menuStatus.textContent='Sorted by '+label+'.';}
})),{name:'Notebook sort order'}),{variant:'icon-command',symbol:'sortFiles'}));
sortMenu.setAttribute('aria-label','Sort notebooks');
sortMenu.title='Sort notebooks';
menus.append(choose,example,sortMenu,menuStatus);
showMotion(specimen(components,'Motion policy'), selection, menus);
const dialogs=specimen(components,'Dialogs');
function editNote(wide = false){
  const form=el('div','lab-form');
  const name=field(form,'Note name');name.required=true;
  const notes=field(form,'Observations','textarea','Twelve plots sampled.\n'.repeat(10).trim());
  return showDialog({title:'Save field note',description:'Enter a name for the synthetic note. “Field notes” already exists.',content:form,wide,actions:[
    {label:'Cancel',value:null},
    {label:'Save',primary:true,value:true,run(){
      if(name.value.trim()==='Field notes')throw Error('A note with this name already exists.');
      status.textContent='Saved '+name.value+' ('+notes.value.length+' characters).';
    }}
  ]});
}
const dialogButtons=el('div','row');
dialogButtons.append(button('Open note dialog',editNote),button('Open wide dialog',()=>editNote(true)),
  button('Delete draft',async()=>{
    if (await confirmAction('Delete draft?', 'North transect observations', 'Delete',{destructive:true}))
      status.textContent='Draft deleted.';
  }));
dialogs.append(dialogButtons,el('p','muted','Try an empty or duplicate name to inspect validation and error feedback.'));
showIcons(components);

// Use the production owner without giving the laboratory access to app services.
const stopScrollbars=installScrollbars(receive=>{receive('auto');return ()=>{};});
window.addEventListener('pagehide',stopScrollbars,{once:true});
const scrollbars=specimen(components,'Scrollbars');
scrollbars.id='scrollbar-specimen';
function sampleList(name,axis,items){
  const list=el('ol','panel scrollport scroll-measure '+axis);
  list.setAttribute('aria-label',name);
  list.tabIndex=0;
  for(const item of items)list.append(el('li','',item));
  return list;
}
const readingsList=sampleList('Field observations','observations',
  ['North bank','Footbridge','Mill pond','Floodplain','Reed bed','East bank','Marsh','River mouth']);
const datesList=sampleList('Survey dates','survey-dates',Array.from({length:16},(_,i)=>(i+1)+' May'));
const toggleList=button('Show one observation',()=>{
  const shorten=!readingsList.lastElementChild.hidden;
  for(const row of readingsList.children)row.hidden=shorten && row!==readingsList.firstElementChild;
  toggleList.textContent=shorten?'Show all observations':'Show one observation';
});
const survey=el('section','panel scrollport scroll-measure survey');
survey.tabIndex=0;
survey.setAttribute('aria-label','Survey schedule');
survey.append(el('strong','','Survey schedule'),datesList);
for(const name of ['Morning observations','Afternoon observations','Evening observations']){
  survey.append(el('p','',name+' · North bank, footbridge, mill pond, reed bed and river mouth'));
}
scrollbars.append(el('p','muted','Hover, scroll or tab into a list. Try the arrow keys and drag the thumb.'),
  readingsList,toggleList,survey);

function navigate(){
  const id=location.hash==='#components'?'components':'foundations';
  for(const section of document.querySelectorAll('main > section'))section.hidden=section.id!==id;
  for(const link of document.querySelectorAll('nav a')){
    if(link.hash==='#'+id)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',navigate);
navigate();
