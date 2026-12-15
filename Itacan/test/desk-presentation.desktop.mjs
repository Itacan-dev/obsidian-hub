import {selectMode} from './document-ui.mjs';
// Run from Itacan after build. --before records the same views on approved DD-2A.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {samplePdf} from './sample-pdf.mjs';

const before=process.argv.includes('--before');
const output=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-chrome-'));
const root=path.join(temp,'Library'),profile=path.join(temp,'Profile');
const project='Projects/Forest survey',resource='Resources/Research';
const field=project+'/Field notes',shared=resource+'/Estuary',site=shared+'/Field notes';
const note=field+'/Boundary conditions.md',other=field+'/Observations.md',log=field+'/Field log.md';
const attached=site+'/Observations.md',pdf=field+'/Sampling.pdf',jpg=field+'/canopy.jpg';
const rootNote=project+'/Overview.md';
const long=field+'/Observations on the boundary of the forest and the changing geometry of the canopy.md';
const tabSet=[note,other,long];
const readings=[note,other,log];
const cases=[
  ['Exact','# Exact\n\nSource remains unchanged.',false],
  ['Different','# Different title',true],
  ['Unheaded','An ordinary note.',true],
  ['Later','Introduction.\n\n# Later',true],
  ['East bank','## **East** *bank*',false],
  ['Fenced','```md\n# Fenced\n```\n',true],
  ['Empty','',true],
  ['Level','#### Level',false],
  ['Capital','# capital',true],
  ['Quotation','> # Quotation',true],
  ['Setext','Setext\n======',false]
];
const shots=[],observations=[],errors=[],external=[];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
let app,page,session;
const loc=s=>page.locator(s);
const button=(name,area=page)=>area.getByRole('button',{name,exact:true});
const click=(name,area)=>button(name,area).click();
const menu=name=>page.getByRole('menuitem',{name,exact:true});
const editor=()=>page.getByRole('textbox',{name:'Markdown source'});
const status=value=>page.waitForFunction(value=>[...document.querySelectorAll('.save-status')].some(n=>value==='Saved'?n.dataset.state==='saved'&&!n.textContent:n.textContent===value),value);
async function ready() {
  await page.waitForFunction(()=>!document.querySelector('#application').inert);
  await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
}
async function size(width,height) {
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  await ready();
}
const full=file=>path.join(root,file);
const pane=i=>loc('.pane').nth(i);
const face=(file,n=0)=>pane(n).locator('.tabs [data-path="'+file+'"]');
const record=(event,data)=>observations.push({event,...data});
async function seed(){
  await fs.mkdir(root);await fs.mkdir(profile);
  const lib=await openLibrary(root,true),work=new LibraryWork(lib);
  const checks=project+'/Examples';
  for(const d of [field,site,checks])await fs.mkdir(full(d),{recursive:true});
  await fs.writeFile(full(note),'# Boundary conditions\n\nA short field note on **energy** and *symmetry*. For a ray of light, $x^2 + y^2 = r^2$.\n\n## Work plan\n\n- Compare water levels at both ends of the transect.\n- Check the reference point against the [observations](Observations.md).\n- Record canopy height.\n\n> Keep the units consistent through each step.\n\n## Survey sites\n\n| Site | Area | Cover |\n| --- | ---: | ---: |\n| North bank | 12 ha | 65% |\n| River bend | 9 ha | 42% |\n');
  await fs.writeFile(full(other),'# Observations\n\nThe eastern edge is cooler in the morning. The river drops below the footbridge before noon.\n\n## Measurements\n\nThe plot spans 12 × 15 metres.\n\n- Check the markers.\n- Take a sample at noon.\n');
  await fs.writeFile(full(log),'## June 12\n\n'+'The last transect runs from the north bank to the foot of the ridge.\n\n'.repeat(65));
  await fs.writeFile(full(attached),'# Observations\n\nThe estuary is shared with the river survey. The new records cover the spring tide and the first nesting pairs.\n\n## Next visit\n\nRepeat the count from the north bank at low water.');
  await fs.writeFile(full(long),'The first row of spruce is exposed to the prevailing wind.');
  await fs.writeFile(full(rootNote),'# Overview\n\nExisting root note.');
  await fs.writeFile(full(pdf),samplePdf());
  await fs.copyFile('examples/Field Library/Projects/Forest survey/canopy.jpg',full(jpg));
  for(const [name,text] of cases)await fs.writeFile(full(checks+'/'+name+'.md'),text);
  const similar=jpg+'.md';
  await fs.writeFile(full(similar),'Notes for the photograph.');
  await work.command('settings','save',{theme:'Classic Light',saveMode:'manual',editorMode:'read'});
  await work.command('workspace','attach',{project,folder:shared});
  function layout(groups,split,active=0,workspace=project){
    return {workspace,folder:workspace,expanded:[field,shared,site].filter(d=>workspace===project||d!==field),
      active,railWidth:split?308:undefined,split,panes:groups.map(([file,...rest],i)=>({
        id:'view'+i,tabs:[file,...rest],file,edit:false,
        views:Object.fromEntries([file,...rest].map(f=>[f,{workspace}]))
      }))};
  }
  const split={axis:'row',share:.52,first:'view0',second:'view1'};
  const stack={axis:'column',share:.5,first:'view1',second:'view2'};
  const one=layout([tabSet]);
  await work.command('layout','remember',{layout:one});
  const presets={
    Reading:one, Pair:layout([readings,[other,note]],split,1),
    Stack:layout([readings,[other,note]],{...split,axis:'column'}),
    Nested:layout([readings,[other],[note]],{...split,second:stack},2),
    Viewers:layout([[pdf,note],[jpg]],split),
    Shared:layout([[attached,other,note]]), Resource:layout([[attached]],undefined,0,resource),
    Examples:layout([cases.map(([name])=>checks+'/'+name+'.md')]),
    Root:layout([[rootNote]]), Types:layout([[similar,jpg]]),
    Scroll:layout([[log],[log]],split)
  };
  for(const [name,value] of Object.entries(presets))await work.command('layout','preset',{name,layout:value});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
}
async function launch(){
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.context().setOffline(true);await button('Expand Plan').waitFor();
  session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
}
async function restore(name){
  const old=await page.evaluateHandle(()=>document.querySelector('.desk'));
  try{
    await click('Presets');await menu('Restore '+name).click();
    await page.waitForFunction(prior=>!prior?.isConnected,old);
    await loc('.document-tools').first().waitFor();await ready();
  }finally{await old.dispose();}
}
async function preferences(theme,textSize="Standard",density="Comfortable",readingWidth="Standard"){
  await page.evaluate(async({session,settings})=>{
    await window.itacan.settings(session,'save',settings);
    window.ddChanged=new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true}));
  },{session,settings:{theme,textSize,density,readingWidth}});
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows()[0].webContents.send('work-changed',id),session);
  await page.evaluate(()=>window.ddChanged);await ready();
  assert.equal(await loc('html').getAttribute('data-theme'),theme);
}
async function shot(key,title,keepPointer=false){
  if(!keepPointer)await page.mouse.move(2,2);
  await ready();
  if(!output)return;
  const bytes=await page.screenshot({type:'png'});
  const name=key+'.png';
  await fs.writeFile(path.join(output,name),bytes);
  const settings=await loc('html').evaluate(n=>({...n.dataset}));
  shots.push({name,title,sha256:hash(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),settings});
}
async function geometry(event){
  const values=await loc('.pane').evaluateAll(nodes=>nodes.map(n=>{
    const rect=node=>{
      const r=node.getBoundingClientRect();
      return [r.left,r.top,r.width,r.height].map(v=>Math.round(v*100)/100);
    };
    const q=s=>n.querySelector(s),strip=q('.tabs'),bar=q('.document-tools'),doc=q('.document-pane');
    const style=getComputedStyle(doc),pick=q('.document-tab:has([aria-pressed=true])');
    return {pane:rect(n),current:n.matches('.selected-pane'),strip:rect(strip),client:[strip.clientWidth,strip.clientHeight],
      selected:rect(pick),close:rect(pick.lastElementChild),widths:[...strip.children].map(c=>rect(c)[2]),
      doc:rect(doc),surface:style.backgroundColor,radius:style.borderRadius,toolbar:rect(bar),location:rect(q('.note-name')),
      overflow:[bar.scrollWidth-bar.clientWidth,bar.scrollHeight-bar.clientHeight],
      controls:[...bar.querySelectorAll('button:not([hidden]),input')].map(c=>[c.getAttribute('aria-label')||c.textContent,rect(c)])};
  }));
  record(event,{values});
  return values;
}
async function reference(){
  await size(1440,930);await click('Last File');await loc('.document-tools').waitFor();
  await shot('desk','Three Markdown tabs');await geometry('desk');
  assert.equal(await loc('.prose .reading-title').count(),before?1:0);
  await restore('Pair');await shot('pair','Side by side · right pane current');await geometry('pair');
  await restore('Stack');await shot('stack','Stacked · upper pane current');await geometry('stack');
  await preferences('Classic Dark');await restore('Nested');
  await shot('nested','Nested · two views of Boundary conditions');await geometry('nested');
  await preferences('Classic Light');await restore('Viewers');
  await mediaReady();
  await shot('viewers','Sampling.pdf and canopy.jpg');await geometry('viewers');
  await restore('Shared');await shot('shared','Observations · Project and attached Resource');await geometry('shared');
}
async function alternative(key,title,css){
  await page.mouse.move(2,2);await ready();
  const capture=async()=>hash(await page.screenshot({type:'png'}));
  // Retain the actual control for this comparison, including the PDF raster
  // on this mount. A previous visit can look the same and have different bytes.
  const bytes=await page.screenshot({type:'png'});
  const baseline=hash(bytes);
  if(output)await fs.writeFile(path.join(output,key+'-baseline.png'),bytes);
  const style=await page.addStyleTag({content:css});
  try {
    await shot(key,title);
    await geometry(key);
    assert.notEqual(await capture(),baseline);
  } finally {await style.evaluate(node=>node.remove());}
  await ready();
  const reverted=await capture();
  assert.equal(reverted,baseline,'Renderer did not return to production after '+key);
  record('Reverted '+key,{baseline,reverted});
}
async function calibrations(){
  await restore('Reading');
  await alternative('width','Equal-width tabs · 15 em trial',
    '.tabs .document-tab {width:min(15em,90%)}');
  await alternative('trailing','Document menu at the far end of the toolbar',
    '.document-location{display:contents}.document-tools .document-menu{order:1}');
  await restore('Pair');
  await alternative('accent','Leading current accent and outlined tab shoulders',
    '.tabs .document-tab:has([aria-pressed=true]){box-shadow:inset 0 1px var(--line),inset -1px 0 var(--line),inset 1px 0 var(--line)}'+
    '.selected-pane .tabs .document-tab:has([aria-pressed=true]){box-shadow:inset 3px 0 var(--accent-indicator),inset 0 1px var(--line),inset -1px 0 var(--line)}');
  await alternative('seam','Higher-contrast separator with the same hit area',
    '.desk-grid .split-divider::before{background:var(--control-line)}');
  await restore('Viewers');await mediaReady();
  await alternative('frames','Individually framed media commands',
    '.media-tools .media-pages .button,.media-tools .media-zoom .button{border-color:var(--line);background:var(--button)}');
}
async function mediaReady(){
  await loc('.media-image').evaluate(n=>n.decode());
  await page.waitForFunction(()=>{
    const c=document.querySelector('.media-paper canvas');
    return c && document.querySelector('.pdf-text-layer')?.textContent.includes('Sampling methods') &&
      c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===0&&v<128);
  });
  await ready();
}
async function headingCases(){
  await restore('Examples');
  for(const [name,text,generated] of cases){
    const file=project+'/Examples/'+name+'.md';
    await face(file).click();await shown(file);
    const actual=await loc('.prose').evaluate(n=>({
      titles:[...n.querySelectorAll('.reading-title')].map(e=>e.innerText),
      headings:[...n.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(e=>[e.tagName,e.textContent])
    }));
    assert.deepEqual(actual.titles,generated?[name]:[],name);
    if(!generated)assert.equal(actual.headings[0][1],name);
    const bytes=await fs.readFile(full(file));
    assert.deepEqual(bytes,Buffer.from(text));
    record('Read title',{name,...actual,unchanged:hash(bytes)});
  }
}
async function shown(file,i=0){
  await page.waitForFunction(([file,i])=>!document.querySelector('#application').inert &&
    document.querySelectorAll('.pane')[i]?.querySelector('.tabs [aria-pressed=true]')?.dataset.path===file,[file,i]);
  await ready();
}
async function tabStates(){
  await restore('Reading');
  const metrics=()=>loc('.document-tab').evaluateAll(tabs=>tabs.map(t=>{
    const rect=node=>{
      const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];
    };
    const close=t.lastElementChild,b=close.getBoundingClientRect(),tab=t.firstElementChild;
    return {path:t.dataset.file,box:rect(t),label:rect(t.querySelector('.tab-label')),close:rect(close),
      opacity:getComputedStyle(close).opacity,hit:close.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),
      visible:t.querySelector('.tab-label').innerText,state:tab.dataset.state,full:tab.title,
      selected:tab.getAttribute('aria-pressed'),current:getComputedStyle(t).boxShadow};
  }));
  const edges=values=>values.map(({box,label,close})=>[box,label,close]);
  await page.mouse.move(2,2);
  const rest=await metrics();
  assert.equal(rest[0].visible,'Boundary conditions');
  assert.equal(rest[0].full,note);
  assert.deepEqual(rest.map(t=>t.opacity),['1','0','0']);
  assert.ok(rest[0].hit && rest.every(t=>t.close[2]>=24 && t.close[3]>=24));
  await face(other).hover();
  const hover=await metrics();
  assert.deepEqual(edges(rest),edges(hover));assert.equal(hover[1].opacity,'1');assert.ok(hover[1].hit);
  await shot('hover','Hovered inactive tab · Close revealed',true);
  await page.mouse.move(2,2);await face(other).press('Tab');await page.keyboard.press('Tab');
  const focused=await metrics();
  assert.ok(await face(long).evaluate(n=>n.matches(':focus-visible')));
  assert.equal(focused[2].opacity,'1');assert.deepEqual(edges(rest),edges(focused));
  await shot('focus','Keyboard focus on a long inactive tab',true);
  await page.keyboard.press('Tab');
  assert.ok(await loc('.tab-close').last().evaluate(n=>n.matches(':focus-visible')));
  await shot('focusclose','Close with keyboard focus',true);
  await page.keyboard.press('Enter');await face(long).waitFor({state:'detached'});await shown(note);
  await face(other).hover();await loc('.tab-close').last().click();await shown(note);
  assert.deepEqual((await metrics()).map(v=>v.path),[note]);
  record('Reserved Close, hover, keyboard disclosure and inactive closure',{rest,hover,focused});
  await restore('Types');const types=await metrics();
  assert.deepEqual(types.map(v=>v.visible),['canopy.jpg','canopy.jpg']);
  assert.equal(new Set(await loc('.tab-folder').allTextContents()).size,2);
  await shot('types','A Markdown name colliding with an image');
  await restore('Shared');
  const qualifiers=await loc('.tab-folder').allTextContents();
  assert.equal(qualifiers.length,2);assert.notEqual(qualifiers[0],qualifiers[1]);
  record('Ambiguity',{types,qualifiers});
  await face(attached).click({button:'right'});
  const commands=await loc('[role=menuitem]').allTextContents();
  assert.ok(commands.includes('Close pane') && commands.includes('Split below') && !commands.includes('Copy path'));
  await shot('arrange','Tab context menu · arrangement',true);await page.keyboard.press('Escape');
  await restore('Reading');
  const original=await metrics();await selectMode(page,'Edit');await editor().press('Control+End');
  await page.keyboard.insertText('Manual observation');await status('Unsaved changes');
  const dirty=await metrics();assert.deepEqual(edges(original),edges(dirty));assert.equal(dirty[0].state,'pending');
  await shot('dirty','Manual draft · title and Close unchanged');
  await face(other).click();await shown(other);await shot('background','Unsaved note in a background tab');
  const active=await metrics();assert.equal(active[0].state,'pending');assert.deepEqual(edges(dirty),edges(active));
  await face(note).click();await shown(note);await click('Save');await status('Saved');
  const saved=await metrics();assert.equal(saved[0].state,'saved');assert.deepEqual(edges(saved),edges(dirty));
  record('Manual status and selection',{dirty,active,saved});
}
async function splitChecks(){
  await restore('Nested');
  const boundaries=await loc('.split-divider').evaluateAll(grips=>grips.map(g=>{
    const b=g.getBoundingClientRect(),stacked=g.getAttribute('aria-orientation')==='horizontal';
    const rule=getComputedStyle(g,'::before');
    // Sample actual device columns at 1x, including the neighboring pixel on both sides.
    const hits=Array.from({length:7},(_,i)=>document.elementFromPoint(
      Math.round(b.x)+(stacked?Math.floor(b.width/2):i-1),Math.round(b.y)+(stacked?i-1:Math.floor(b.height/2)))===g);
    return {box:[b.x,b.y,b.width,b.height],stacked,rule:[rule.width,rule.height],hits,cursor:getComputedStyle(g).cursor};
  }));
  console.log('Divider samples',JSON.stringify(boundaries));
  for(const d of boundaries) {
    assert.equal(d.box[d.stacked?3:2],5);assert.equal(d.rule[d.stacked?1:0],'1px');
    assert.equal(d.hits.filter(Boolean).length,5);
  }
  assert.equal(await loc('.tabs [aria-pressed=true]').count(),3);
  assert.equal(await loc('.selected-pane').count(),1);
  assert.equal(await loc('.tab-folder').count(),0);
  await pane(0).locator('.prose').click();await ready();
  assert.ok(await pane(0).evaluate(n=>n.matches('.selected-pane')));
  await shot('switch','Nested · first pane becomes current');
  const sizes=[];
  for(const vertical of [true,false]){
    const grip=loc('.split-divider[aria-orientation="'+(vertical?'vertical':'horizontal')+'"]');
    const before=await grip.boundingBox(),x=before.x+before.width/2,y=before.y+before.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+(vertical?43:0),y+(vertical?0:38),{steps:6});await page.mouse.up();await ready();
    const after=await grip.boundingBox(),axis=vertical?'x':'y';
    assert.ok(after[axis]-before[axis]>25);
    await grip.press(vertical?'ArrowLeft':'ArrowUp');await ready();
    const key=await grip.boundingBox();assert.ok(key[axis]<after[axis]);
    sizes.push([before[axis],after[axis],key[axis]]);
  }
  record('Resize both axes',{boundaries,sizes});
  await shot('resized','Nested · customized shares and divider focus');
  await restore('Scroll');await pane(0).locator('.prose').evaluate(n=>n.scrollTop=207);
  assert.deepEqual(await loc('.prose').evaluateAll(p=>p.map(n=>n.scrollTop)),[207,0]);
  await restore('Reading');await size(1670,900);
  const widths=[];
  for(const choice of ['Narrow','Standard','Wide']){
    await preferences('Classic Light','Standard','Comfortable',choice);
    widths.push((await loc('.prose > h1').boundingBox()).width);
  }
  assert.deepEqual(widths,[600,700,900]);record('Independent prose scroll and reading measure',{widths});
  await size(1060,742);
  for(const theme of ['Classic Light','Classic Dark'])for(const text of ['Standard','Large','Extra large'])
    for(const density of ['Comfortable','Compact']){
      await preferences(theme,text,density);
      const [m]=await geometry([theme,text,density].join(' · '));
      assert.equal(m.overflow[0],0);assert.equal(m.radius,'0px');
      assert.ok(m.close[2]>=24 && m.close[3]>=24);
      assert.equal(await loc('.panes').evaluate(n=>n.scrollWidth-n.clientWidth),0);
      if(theme==='Classic Dark' && text==='Large' && density==='Comfortable')await shot('dark','Large · Classic Dark · Comfortable');
      if(theme==='Classic Light' && text==='Extra large' && density==='Compact')await shot('xl','Extra large · Classic Light · Compact');
    }
  await preferences('Classic Light');await size(1440,930);
}
const trigger=(i=0)=>pane(i).locator('.document-menu');
async function openMenu(i=0,keyboard=false){
  if(keyboard)await trigger(i).press('Enter');
  else await trigger(i).click();
  await menu('Reveal in Workspace').waitFor();
  const md=await pane(i).locator('.source').count();
  assert.deepEqual(await loc('[role=menuitem]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')||n.textContent)),
    [...(md?['Save']:[]),'Reveal in Workspace','Copy path']);
  assert.deepEqual(await loc('[role=menuitemradio]').allTextContents(),md?['Read','Live Preview','Edit']:[]);
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),md?'Read':'Reveal in Workspace');
  const box=await loc('.action-menu').boundingBox();
  const vp=page.viewportSize();
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=vp.width&&box.y+box.height<=vp.height);
  record('Document actions',{box,vp,keyboard});
}
async function reveal(file,owner,i=0){
  await openMenu(i);
  await menu('Reveal in Workspace').click();
  await loc('.workspace .file-row[aria-selected=true]').waitFor();await ready();
  const selected=await loc('.workspace .file-row[aria-selected=true]').evaluateAll(rows=>rows.map(r=>r.dataset.path));
  assert.deepEqual(selected,[file]);
  const heading=await loc('.workspace .dashboard-heading h1').innerText();
  assert.equal(heading,path.basename(owner));
  const state=JSON.parse(await fs.readFile(full('itacan-work.json'),'utf8'));
  assert.equal(state.lastFolder,path.posix.dirname(file));assert.equal(state.lastWorkspace,owner);
  record('Revealed',{file,heading,folder:state.lastFolder,workspace:state.lastWorkspace});
}
async function returnTo(file,i=0){
  await click('Last File');await shown(file,i);
}
async function commands(){
  await restore('Shared');await openMenu(0,true);
  await shot('menu','Document menu · attached Resource',true);
  await page.keyboard.press('Escape');
  assert.ok(await trigger().evaluate(n=>n===document.activeElement));
  // Capture the existing main operation's text without touching the system clipboard.
  await app.evaluate(({clipboard})=>{clipboard.writeText=text=>{globalThis.copiedPath=text;};});
  await openMenu();await menu('Copy path').click();
  await page.waitForFunction(()=>document.querySelector('.document-menu').getAttribute('aria-expanded')==='false');
  const end=Date.now()+5000;
  let copied;
  while(!copied && Date.now()<end){copied=await app.evaluate(()=>globalThis.copiedPath);await ready();}
  assert.equal(copied,attached);record('Copy path',{copied});
  await reveal(attached,project);await shot('revealed','Physical Resource folder selected through Forest survey');
  await returnTo(attached);await restore('Resource');await reveal(attached,resource);await returnTo(attached);
  await restore('Root');await reveal(rootNote,project);await returnTo(rootNote);
  await restore('Viewers');await mediaReady();
  await reveal(jpg,project,1);await returnTo(jpg,1);await mediaReady();
  await reveal(pdf,project);await returnTo(pdf);
  await restore('Nested');await size(850,620);await openMenu(2);
  await shot('smallmenu','Document menu · narrow split',true);
  await page.keyboard.press('Escape');await size(1440,930);
  await restore('Reading');await selectMode(page,'Edit');
  const original=await fs.readFile(full(note));
  await editor().press('Control+End');await page.keyboard.insertText('Protected text');
  await status('Unsaved changes');await reveal(note,project);
  assert.deepEqual(await fs.readFile(full(note)),original);
  await returnTo(note);assert.ok((await editor().innerText()).includes('Protected text'));
  await click('Save');await status('Saved');
  record('Manual reveal retained draft and left disk untouched',{disk:hash(original)});
  await restore('Examples');
  const old=project+'/Examples/Exact.md',renamed=project+'/Examples/Changed.md';
  await reveal(old,project);
  await loc('.file-row[data-path="'+old+'"]').click({button:'right'});await menu('Rename').click();
  const input=page.getByRole('textbox',{name:'Item name'});
  await input.fill('Changed.md');await input.press('Enter');
  await loc('.file-row[data-path="'+renamed+'"]').waitFor();await ready();
  await returnTo(renamed);
  assert.equal(await loc('.prose .reading-title').innerText(),'Changed');
  assert.equal(await loc('.prose h1').innerText(),'Exact');
  assert.equal(await fs.readFile(full(renamed),'utf8'),cases[0][1]);
  await reveal(renamed,project);await returnTo(renamed);
  record('Renamed Note',{renamed,oldHeading:'Exact'});
  await restore('Root');await openMenu();
  await fs.rename(full(rootNote),full(rootNote+'.missing'));
  await menu('Reveal in Workspace').click();await loc('#message').waitFor();
  assert.equal(await loc('.workspace').count(),0);
  record('Missing target',{notice:await loc('#message').innerText()});await loc('#message').click();
  await fs.rename(full(rootNote+'.missing'),full(rootNote));
  await restore('Shared');await openMenu();
  await page.evaluate(([id,project,folder])=>window.itacan.workspace(id,'detach',{project,folder}),[session,project,shared]);
  await menu('Reveal in Workspace').click();await loc('#message').waitFor();
  assert.equal(await loc('.workspace').count(),0);
  record('Detached while menu open',{notice:await loc('#message').innerText()});
}
async function corrected(){
  await headingCases();await splitChecks();await tabStates();await commands();
}
try{
  if(output)await fs.mkdir(output,{recursive:true});
  await seed();await launch();await reference();
  if(!before)await corrected();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const asset=async file=>hash(await fs.readFile('build/app/public/'+file));
  const results={appHash:await asset('app.js'),cssHash:await asset('app.css'),before,shots,observations,errors,external};
  if(output)await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log('PASS',observations.length,'observations,',shots.length,'captures',results.cssHash);
}catch(error){
  if(page&&!page.isClosed()){
    if(output)await page.screenshot({path:path.join(output,'error.png')}).catch(()=>{});
    console.log((await loc('body').innerText()).slice(0,600),errors);
  }
  throw error;
}finally{
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.destroy());await app.close();
  }
  await fs.rm(temp,{recursive:true,force:true,maxRetries:4});
}
