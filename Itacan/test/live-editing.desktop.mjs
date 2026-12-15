// From Itacan after npm run build. Optional --evidence <temporary-directory>.
// Real keyboard and pointer input in Live Preview. Only clipboard events are
// synthetic, using an in-memory DataTransfer to leave the OS clipboard alone.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {contextualSave,waitSaved} from './document-ui.mjs';

const beforeBuild=process.argv.includes('--before');
const output=process.argv.includes('--evidence')?process.argv[process.argv.indexOf('--evidence')+1]:null;
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-live-edits-'));
const root=path.join(temp,'Library'),profile=path.join(temp,'Profile'),project='Projects/River study';
const full=file=>path.join(root,file);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const images='Field photographs';
const initial='Early readings',revised='Late readings';
const integral='\\begin{aligned}\nE(x) &= \\int_0^x t^2\\,dt \\\\\n     &= \\frac{x^3}{3}\n\\end{aligned}';
const table='| Reach | July | August |\n| :--- | ---: | ---: |\n| **Upper** | 2.4 | 2.7 |\n| Lower | 4.5 | 4.8 |';
const image='![Morning light](<Field photographs/Canopy.jpg>)';
const notes={
  table:['River levels',table,'Depth in metres. July and August values are medians across six morning visits.'],
  link:['Station log','See the [early readings](<Early readings.md>) before calibrating the gauge.','Photograph the waterline from the same point on the bank each morning.'],
  inline:['Surface area','A circular cross section has area $A = \\pi r^2$.','Use r for the radius and d for the diameter. Round only the final measurement.'],
  display:['Integrated flow','$$\n'+integral+'\n$$','The lower limit is the riverbed. The running integral gives cumulative flow.'],
  image:['Survey photographs',image,'A visual reference for the sampling route above the east bank.'],
  heading:['Canopy cover','Daylight records from the north ridge.'],
  emphasis:['Visibility','The water was **clear** at every sampling point.'],
  list:['Field protocol','- Record the time\n- Check the gauge\n- Take a photograph'],
  checklist:['Morning checks','- [ ] Read the gauge\n- [x] Record air temperature\n  - [ ] Repeat at noon'],
  quote:['Field diary','> The western bank is dry.\n> The channel has moved since June.'],
  code:['Units','```python\n# Convert from millimetres\nlevel = 37 / 1000\n\n# $x$ and [scale](unit.md) are examples here\n```'],
  literal:['Loose references','[[Survey index]] and ![[Station map]] remain field notes.']
};
const files=Object.fromEntries(Object.entries(notes).map(([id,[title]])=>[id,project+'/'+title+'.md']));
const original=Object.fromEntries(Object.entries(notes).map(([id,[title,...body]])=>[id,['# '+title,...body].join('\n\n')+'\n']));
const expected={...original};
// Two independent LF/CRLF and BOM cases pass through the actual save route.
const bytes=(id,body)=>Buffer.from(['display','table'].includes(id)?'\uFEFF'+body.replaceAll('\n','\r\n'):body);
const shots=[],observations=[],errors=[],external=[];
let app,page,session,active;
const loc=s=>page.locator(s);
const editor=()=>loc('.source.is-live .cm-content');
const face=id=>loc('.tabs [data-path="'+files[id]+'"]');
const press=key=>page.keyboard.press(key);
const record=(event,data={})=>observations.push({id:active,event,...data});
async function ready() {
  await page.waitForFunction(()=>!document.querySelector('#application').inert);
  await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
}
async function seed(){
  await fs.mkdir(root);await fs.mkdir(profile);
  const library=await openLibrary(root,true),work=new LibraryWork(library);
  await fs.mkdir(full(project+'/'+images),{recursive:true});
  await fs.copyFile('examples/Field Library/Projects/Forest survey/canopy.jpg',full(project+'/'+images+'/Canopy.jpg'));
  await fs.copyFile('assets/horizon.jpg',full(project+'/'+images+'/Horizon.jpg'));
  for(const name of [initial,revised])await fs.writeFile(full(project+'/'+name+'.md'),'# '+name+'\n');
  for(const [id,file] of Object.entries(files))await fs.writeFile(full(file),bytes(id,original[id]));
  await work.command('settings','save',{theme:'Classic Light',saveMode:'manual',editorMode:'read'});
  const views=Object.fromEntries(Object.values(files).map(file=>[file,{workspace:project,editing:'live'}]));
  await work.command('layout','remember',{layout:{workspace:project,folder:project,active:0,railWidth:292,
    panes:[{id:'study',tabs:Object.values(files),file:files.table,edit:'live',views}]}});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
}
async function launch(){
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
  page=await app.firstWindow();page.setDefaultTimeout(6400);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.context().setOffline(true);
  await page.getByRole('button',{name:'Expand Plan',exact:true}).waitFor();
  session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  await page.setViewportSize({width:1280,height:840});
  await page.getByRole('button',{name:'Last File',exact:true}).click();
  await editor().waitFor();await ready();
}
async function stop(){
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));
  await app.close();app=null;
}
async function open(id){
  active=id;
  await face(id).click();
  await page.waitForFunction(file=>document.querySelector('.tabs [aria-pressed=true]')?.dataset.path===file,files[id]);
  await ready();
  assert.equal(await face(id).getAttribute('aria-pressed'),'true');
  await editor().press('Control+End');await ready();
}
async function capture(phase,description){
  await page.mouse.move(2,2);await ready();
  if(!output)return;
  const png=await page.screenshot({type:'png'});
  const name=active+'-'+phase+'.png';
  await fs.writeFile(path.join(output,name),png);
  const settings=await loc('html').evaluate(n=>({...n.dataset}));
  shots.push({name,title:notes[active][0]+' · '+description,sha256:hash(png),width:png.readUInt32BE(16),height:png.readUInt32BE(20),settings});
}
async function copy(){
  await ready();
  return editor().evaluate(n=>{
    const data=new DataTransfer();
    n.dispatchEvent(new ClipboardEvent('copy',{clipboardData:data,bubbles:true,cancelable:true}));
    return data.getData('text/plain').replaceAll('\r\n','\n');
  });
}
async function exact(label,value){
  await press('Control+a');assert.equal(await copy(),value,label);
  await press('Control+End');
  record(label,{editorHash:hash(value)});
}
async function draft(value){
  await ready();
  const pair=[session,files[active]];
  await page.waitForFunction(async ([id,file,text])=>((await window.itacan.getDraft(id,file))?.text??null)===text,[...pair,value]);
  const actual=await page.evaluate(async ([id,file])=>window.itacan.getDraft(id,file),pair);
  assert.equal(actual?.text??null,value);
}
async function checkDisk(body){
  const disk=await fs.readFile(full(files[active]));
  assert.deepEqual(disk,bytes(active,body));
  return hash(disk);
}
async function commit(body){
  assert.equal(await face(active).getAttribute('data-state'),'pending');
  await draft(body);await checkDisk(expected[active]);
  if(active==='table')await contextualSave(page);
  else await press('Control+s');
  await waitSaved(page);await draft(null);
  expected[active]=body;
  record('Exact bytes after Manual Save',{diskHash:await checkDisk(body),route:active==='table'?'contextual':'keyboard'});
}
async function repeat(key,count){for(let i=0;i<count;i++)await press(key);}
async function startOfBody(){
  await press('Control+Home');await repeat('ArrowDown',2);await press('Home');
}
async function replace(text,replacement){
  await repeat('Shift+ArrowRight',text.length);
  assert.equal(await copy(),text,'selected replacement source');
  if(replacement==='x')await press('x');
  else if(replacement)await page.keyboard.insertText(replacement);
  else await press('Delete');
}

// Move with the keyboard while the hidden markers, checklists and code change.
async function general(){
  for(const [id,before,after] of [
    ['heading','# ','## '],['emphasis','clear','turbid'],['list','- Record','1. Record'],
    ['checklist',' ','x'],['quote','> The','> > The'],['code','python','text'],['literal','index','logbook']
  ]){
    await open(id);
    const value=original[id],changed=id==='checklist'?value.replace('[ ]','[x]'):value.replace(before,after);
    await exact('Original Markdown',value);
    if(id==='heading')await press('Control+Home');
    else await startOfBody();
    await repeat('ArrowRight',id==='heading'?0:id==='checklist'?3:notes[id][1].indexOf(before));
    await replace(before,after);
    await draft(changed);await exact('Replaced '+before,changed);await ready();await inspectChange(id);
    await press('Control+z');await draft(null);await exact('Undo',value);
    await press('Control+y');await draft(changed);await exact('Redo',changed);
    await commit(changed);
  }
}

async function listEditing(){
  await open('list');
  const source=original.list,body=notes.list[1],second=body.indexOf('- Check');
  await enter(second);await page.keyboard.insertText('  ');
  const nested=source.replace('- Check','  - Check');
  await draft(nested);await exact('Indented with two spaces',nested);
  await press('Control+z');await draft(null);await exact('Indent undone',source);
  await enter(body.length);
  const added='\n- Seal the sample';
  await page.keyboard.insertText(added);await draft(source.replace(body,body+added));
  await exact('Added list item',source.replace(body,body+added));
  await enter(body.length);await replace(added,'');
  await draft(null);await exact('Removed list item',source);
  await press('Control+z');await draft(source.replace(body,body+added));
  await exact('Delete undone',source.replace(body,body+added));
  await press('Control+z');await draft(null);await exact('Insertion undone',source);
}
async function paste(){
  await open('literal');
  const data=' **Unresolved** ![[Index]]';
  await enter(notes.literal[1].length);
  await editor().evaluate((node,text)=>{
    const clipboardData=new DataTransfer();
    clipboardData.setData('text/plain',text);
    node.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));
  },data);
  const source=original.literal,changed=source.replace(notes.literal[1],notes.literal[1]+data);
  await draft(changed);await exact('Synthetic plaintext paste',changed);
  await press('Control+z');await draft(null);await exact('Paste undone',source);
}
// Optional historical check against DD-3. Record what the UI actually exposes.
async function baseline(){
  for(const [id,selector,token] of [
    ['table','table','| :---'],['image','img.live-image','Canopy.jpg'],
    ['display','.katex','\\begin{aligned}'],['inline','.katex','\\pi r^2'],
    ['link','.live-link','Early readings.md'],['literal','.live-link','[[Survey index]]']
  ]){
    await open(id);
    const widget=loc(selector);
    const count=await widget.count();
    record('Inactive baseline',{count,selector,visible:(await editor().textContent()).includes(token)});
    if(count){
      await pointer(widget.first());
      record('Source at click',{visible:(await editor().textContent()).includes(token)});
    }
    await editor().press('Control+End');await exact('No presentation write',original[id]);await checkDisk(original[id]);
    if(id==='link'||id==='inline'){
      const find=id==='link'?')':'\\pi',bad=id==='link'?'':'\\unknownCommand';
      await enter(notes[id][1].indexOf(find));await replace(find,bad);
      await draft(original[id].replace(find,bad));await press('Control+End');await ready();
      record('Incomplete syntax',{links:await loc('.live-link').count(),mathErrors:await loc('.katex-error').count(),
        visibleText:await editor().textContent()});
      await press('Control+z');await draft(null);await exact('Undo baseline edit',original[id]);
    }
  }
}
async function markerEntry(id,selector,source){
  await open(id);
  const marker=loc(selector).first();
  await marker.waitFor();
  await pointer(marker);
  assert.ok((await editor().textContent()).includes(source),'raw marker exposed');
  await exact('Pointer opened marker without editing',original[id]);
  await draft(null);await waitSaved(page);
}
async function inspectChange(id){
  const n=editor();
  if(id==='checklist'){
    assert.equal(await n.locator('input').count(),0);
    assert.equal(await n.locator('.live-task.checked').count(),2);
  }
  if(id==='literal'){
    assert.ok((await n.textContent()).includes('[[Survey logbook]] and ![[Station map]]'));
    assert.equal(await n.locator('.live-link,.live-image').count(),0);
  }
  if(id==='code'){
    assert.ok((await n.textContent()).includes('# $x$ and [scale](unit.md)'));
    assert.equal(await n.locator('.live-link,.katex').count(),0);
  }
  if(id==='emphasis')assert.equal(await n.locator('strong').innerText(),'turbid');
  if(id==='heading')assert.equal(await n.locator('.live-heading.live-h2').count(),1);
  if(id==='quote')assert.ok(await n.locator('.live-quote').count()>=2);
  if(id==='list')assert.equal(await n.locator('.live-marker').first().textContent(),'1.');
}
async function pointer(widget){
  const area=await widget.boundingBox();
  assert.ok(area?.width && area?.height);
  const x=area.x+area.width/2,y=area.y+area.height/2;
  const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName,[x,y]);
  assert.ok(hit,'widget midpoint on screen');
  await page.mouse.click(x,y);
  await ready();
  record('Pointer entry at widget midpoint',{x,y,hit});
}

// Move into a rendered block via the preceding blank line. The final ArrowRight
// crosses the source boundary. Leaving with Control+End restores the rendering.
async function enter(from){
  await press('Control+Home');await press('ArrowDown');await press('End');await press('ArrowRight');
  await repeat('ArrowRight',from);
}
const cases={
  table:['.live-table table','2.4','3.9','| :--- | ---: | ---: |','| :--- | ---: | ---: |','| broken | ---: | ---: |'],
  link:['.live-link','early readings](<Early','late readings](<Late','Early readings.md',')',''],
  inline:['.live-math .katex','A = \\pi r^2','A = \\frac{\\pi d^2}{4}','\\pi r^2','$',''],
  display:['.live-display .katex','t^2\\,dt \\\\\n     &= \\frac{x^3}{3}','t^3\\,dt \\\\\n     &= \\frac{x^4}{4}','\\begin{aligned}','$$',''],
  image:['img.live-image','Canopy','Horizon','Canopy.jpg',')','']
};
async function rendered(modified){
  const [selector]=cases[active];
  const target=loc(selector);
  await target.waitFor();await ready();
  if(active==='table'){
    const cells=target.locator('tbody tr').first().locator('td');
    assert.equal(await target.locator('thead th').count(),3);
    assert.equal(await target.locator('tbody tr').count(),2);
    assert.equal(await cells.nth(1).innerText(),modified?'3.9':'2.4');
    assert.equal(await cells.first().locator('strong').innerText(),'Upper');
    assert.equal(await cells.nth(1).evaluate(n=>getComputedStyle(n).textAlign),'right');
  }else if(active==='link'){
    assert.equal(await target.innerText(),modified?'late readings':'early readings');
    assert.equal(decodeURIComponent(await target.getAttribute('data-href')),modified?'Late readings.md':'Early readings.md');
  }else if(active==='image'){
    await page.waitForFunction(()=>document.querySelector('img.live-image')?.naturalWidth>0);
    const url=await target.getAttribute('src');
    assert.ok(decodeURI(url).includes(modified?'Horizon.jpg':'Canopy.jpg'));
  }else{
    const annotation=await target.locator('annotation').textContent();
    assert.equal(annotation,active==='display'
      ? modified?integral.replace(cases.display[1],cases.display[2]):integral
      : cases.inline[modified?2:1]);
  }
  return target;
}
async function malformed(find,bad){
  const source=original[active],body=notes[active][1];
  await enter(body.indexOf(find));await replace(find,bad);
  await draft(source.replace(find,bad));await press('Control+End');await ready();
  assert.equal(await loc(cases[active][0]).count(),0,'invalidated presentation');
  await exact('Temporary invalidation',source.replace(find,bad));
  await press('Control+z');await draft(null);await press('Control+End');await rendered(false);
  record('Valid after undo',{replaced:find,replacement:bad});
}
// Check the logical caret through selection to the start, not guessed DOM
// offsets. A block can span several Markdown lines with a single visible node.
async function vertical(){
  const source=original[active],body=notes[active][1],selector=cases[active][0];
  const start=source.indexOf(body),end=start+body.length;
  for(const down of [true,false]){
    const key=down?'ArrowDown':'ArrowUp';
    await press(down?'Control+Home':'Control+End');
    await repeat(key,down?1:2);await press('Home');
    await press(key);await ready();
    const revealed=await loc(selector).count()===0;
    await press('Control+Shift+Home');
    const prefix=await copy();
    assert.equal(prefix,source.slice(0,prefix.length));
    assert.ok(revealed,'vertical entry into rendered source');
    assert.equal(prefix.length,down?start:start+body.lastIndexOf('\n')+1);
    record('Vertical movement',{key,revealed,offset:prefix.length,start,end});
  }
  await press('Control+Home');await press('ArrowDown');await press('Home');
  await press('Shift+ArrowDown');
  const selected=await copy();
  assert.equal(selected,'\n'+body+'\n');
  assert.equal(await loc(selector).count(),0);
  record('Keyboard range across rendered block',{selectionHash:hash(selected),length:selected.length});
  await press('Control+End');await rendered(false);
}
async function blockEdits(){
  await vertical();
  const source=original[active],body=notes[active][1];
  await enter(0);await replace(body,'');
  await draft(source.replace(body,''));await exact('Copied and deleted full block',source.replace(body,''));
  await press('Control+z');await draft(null);await press('Control+End');await rendered(false);
  if(active==='table'){
    const row='\n| Delta | 8.0 | 8.4 |';
    await enter(body.length);await page.keyboard.insertText(row);
    await draft(source.replace(body,body+row));await press('Control+End');
    await loc('.live-table tbody tr').nth(2).waitFor();
    assert.equal(await loc('.live-table tbody tr').last().locator('td').first().innerText(),'Delta');
    await press('Control+z');await draft(null);await press('Control+End');await rendered(false);
    const delimiter=':---';
    await enter(body.indexOf(delimiter));await replace(delimiter,':---:');
    await draft(source.replace(delimiter,':---:'));await press('Control+End');
    assert.equal(await loc('.live-table tbody td').first().evaluate(n=>getComputedStyle(n).textAlign),'center');
    await press('Control+z');await draft(null);await press('Control+End');await rendered(false);
    record('Added row and changed alignment, then reverted');
  }
}
async function featured(id){
  const [selector,before,after,sourceToken,delimiter,broken]=cases[id];
  await open(id);
  const source=original[id],body=notes[id][1],changed=source.replace(before,after);
  await exact('Original Markdown',source);
  const widget=await rendered(false);
  await capture('rendered','inactive');
  await pointer(widget);
  if(id!=='link')assert.equal(await loc(selector).count(),0,'source after pointer entry');
  assert.ok((await editor().textContent()).includes(sourceToken),'actual source exposed');
  assert.ok(await editor().evaluate(n=>n===document.activeElement));
  await capture('source','pointer entry');
  await press('Control+End');await rendered(false);await waitSaved(page);
  await checkDisk(source);await draft(null);
  record('Pointer entry and exit without edits',{selector,sourceToken});
  await malformed(delimiter,broken);
  if(id==='display'||id==='table')await blockEdits();
  if(id==='display'||id==='inline')await malformed('\\'+(id==='display'?'int':'pi'),'\\unknownCommand');
  await enter(body.indexOf(before));await ready();
  assert.ok((await editor().textContent()).includes(sourceToken),'keyboard entry');
  await replace(before,after);await draft(changed);await press('Control+End');
  await rendered(true);await capture('edited','modified Markdown');
  await exact('Changed with keyboard',changed);
  await press('Control+z');await draft(null);await press('Control+Home');
  await rendered(false);await capture('undo','undo with caret at title');
  await exact('Undo',source);
  await press('Control+y');await draft(changed);await press('Control+End');
  await rendered(true);await exact('Redo',changed);
  await commit(changed);
}
async function exercise(){
  for(const id of Object.keys(cases))await featured(id);
  await markerEntry('checklist','.live-task','- [ ]');
  await markerEntry('list','.live-marker','- Record');
  await listEditing();await paste();await general();
  await stop();await launch();
  for(const id of Object.keys(notes)){
    await open(id);
    if(cases[id])await rendered(true);
    await exact('Reopened in Live Preview',expected[id]);
    await waitSaved(page);await draft(null);
    record('Exact bytes after restart',{diskHash:await checkDisk(expected[id])});
  }
}

try{
  if(output)await fs.mkdir(output,{recursive:true});
  const asset=async file=>hash(await fs.readFile('build/app/public/'+file));
  const appHash=await asset('app.js'),cssHash=await asset('app.css');
  await seed();await launch();
  if(beforeBuild)await baseline();else await exercise();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  assert.deepEqual([appHash,cssHash],[await asset('app.js'),await asset('app.css')]);
  const results={beforeBuild,appHash,cssHash,
    original,expected,shots,observations,errors,external};
  if(output)await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
  console.log('PASS',observations.length,'observations,',shots.length,'captures',results.appHash);
}catch(error){
  console.log('Document',active,'last step',observations.at(-1),errors);
  if(page&&!page.isClosed()){
    console.log('Selection',await page.evaluate(()=>getSelection().toString()).catch(()=>null));
    if(output)await page.screenshot({path:path.join(output,'error.png')}).catch(()=>{});
  }
  throw error;
}finally{
  if(app)await stop();
  await fs.rm(temp,{recursive:true,force:true,maxRetries:8});
}
