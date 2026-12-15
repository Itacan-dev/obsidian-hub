// Disposable notes for the compiled renderer review. The archived specimen stays unchanged.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import electron from 'electron';
import {selectMode} from './document-ui.mjs';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';

const historical=(await fs.readFile('docs/document-desk-refinement/investigation/evidence/standalone/fixture.md','utf8')).replace(/\r\n/g,'\n');
const aligned=historical.slice(historical.indexOf('$$'),historical.lastIndexOf('$$')+2);
assert.match(aligned,/\\begin\{aligned\}/);
const prose=`# River corridor

The afternoon **canopy survey** covers *three stations* at the floodplain edge. Mark the ***first reading*** and keep **all *original* entries** for comparison.

## Collecting observations

1. Measure the east bank at noon.
2. Repeat the reading at sunset.
   - Return to the same marker.
   - Compare the two water lines.
3. Save the [field notes](Boundary%20conditions.md).

> Deep pools respond slowly to changes in the channel.
> Keep both observations even when they look identical.
>
> > The station marker sits above the drift line.

Interpreting the transect
-------------------------

Keep ~~last season's~~ this season's estimates. Visit the [work plan](Boundary%20conditions.md#Work-plan) for details.
`;
const lists=`# Survey checklist

For the second visit, use **the same sampling points** in every transect.

- [x] Record the station coordinates.
- [ ] Inspect each depth gauge.
  - [X] East bank
  - [ ] West bank
  - The north bank has no gauge.
- [ ] Transcribe the paper log.

## Calibration

4. Follow the marked path from the weir.
5. Average the readings taken on the sheltered bank.
   Keep the unrounded values in the field book.
6. Replace the sample bottles.

> - [x] Collect the staff gauge.
> - [ ] Return the key.
`;
const technical=`# Discharge records

Estimate the rate at each location before averaging. A small reference implementation follows.

~~~js
// Keep the raw sample in the field book.
const rate = (area, velocity) => area * velocity;

const sample = "$x$ and [label](notes.md)";
~~~

## Field measurements

| Station | Velocity | Area | Notes |
| :--- | ---: | :---: | --- |
| **North** | 0.48 | 3.2 | sheltered |
| *South* | 1.12 | 2.8 | near weir |
| East | 0.72 | 4.1 | repeat \\| verify |

The \`rate\` function uses SI units.

~~~
station    date       depth
north      12 June    0.96
~~~
`;
const science=String.raw`# Basin model

For $\alpha > 0$ we compare $u_i^2$, $\vec v = \nabla u$, and $\frac{\beta}{\alpha+1}$. The observed **mean $\bar{x}$** is taken over $\sum_{i=1}^{n} w_i$ observations.

## Integrated response

`+aligned+String.raw`

The boundary conditions can be written as a matrix.

$$
\begin{bmatrix} u_0 \\ u_1 \end{bmatrix}
= \begin{bmatrix} 1 & 0 \\ 1 & \Delta t \end{bmatrix}
\begin{bmatrix} a \\ b \end{bmatrix}
$$

## Flow profile

$$
q(x) = \begin{cases}
\int_0^x t^2\,dt & x \ge 0 \\
0 & x < 0
\end{cases}
$$
`;
const images=`# Field photographs

The west-bank transect follows the **edge of the forest**. Use the high branch as a reference point.

![Canopy in June](<Plates/West bank.jpg>)

Compare the [**June** survey](River%20corridor.md) with the [observations](Boundary%20conditions.md#Work-plan). A [missing entry](Missing.md) remains in the notebook.

## Secondary camera

![Second camera](Plates/West%20bank.jpg)
`;
const literal=String.raw`---
title: "Unresolved notes"
tags: [observations, survey]
---

# Pending annotations

Use [[River corridor|the field guide]], ![[Canopy.jpg]] and ![[Notebook#Sample]] as plain text.

> [!warning] Unsupported callout
> Leave the citation [[Field notes]] intact.

Escaped \*stars\*, \$7, a stray **marker, [unfinished]( and ![no path](.

| Station | Rate |
| ? | :--- |
| East | 0.72 |

Missing brace $x^{2$. Pending $z + 1

~~~
# Example, [label](path), $e$, ![photo](path)
~~~

The **next entry** is still ordinary Markdown.
`;
const journal=Array.from({length:48},(_,i)=>'## Station '+(i+1)+' · depth log\n\n'+
  'Wind fell after noon. Compare the **mean** over $n = '+(i+3)+'$ samples with the [reference](Boundary%20conditions.md).\n\n'+
  '- [x] Check the float.\n- [ ] Validate the reading.\n\n'+
  '> Keep the field book dry.\n\n| Site | Depth |\n| --- | ---: |\n| River | 0.'+String(i+10)+' |\n\n'+
  (i%6===0?aligned+'\n\n':'')).join('');
const specimens={historical,prose,lists,technical,science,images,literal,journal};
const titles={historical:'Boundary conditions',prose:'River corridor',lists:'Survey checklist',technical:'Discharge records',
  science:'Basin model',images:'Field photographs',literal:'Pending annotations',journal:'Longitudinal survey'};
const arg=process.argv.indexOf('--evidence'),output=arg>0?process.argv[arg+1]:null;
const temp=await fs.mkdtemp(path.join(await fs.realpath(tmpdir()),'itacan-live-'));
const root=path.join(temp,'Library'),profile=path.join(temp,'Profile');
const project='Projects/River observatory';
const file=k=>project+'/'+titles[k]+'.md';
const hash=data=>createHash('sha256').update(data).digest('hex');
const shots=[],observations=[],errors=[],external=[];
const log=(event,data)=>observations.push({event,...data});
let app,page,session;
const loc=s=>page.locator(s);
const editor=(i=0)=>loc('.pane').nth(i).locator('.cm-content');
async function seed(){
  await fs.mkdir(root);await fs.mkdir(profile);
  const lib=await openLibrary(root,true),work=new LibraryWork(lib);
  await fs.mkdir(path.join(root,project,'Plates'),{recursive:true});
  await fs.copyFile('examples/Field Library/Projects/Forest survey/canopy.jpg',path.join(root,project,'Plates/West bank.jpg'));
  for(const [k,text] of Object.entries(specimens))await fs.writeFile(path.join(root,file(k)),text);
  await work.command('settings','save',{theme:'Classic Light',saveMode:'manual',editorMode:'read'});
  async function preset(name,views,railWidth=278){
    const layout={workspace:project,folder:project,active:0,expanded:[],railWidth,
      panes:views.map(([k,edit='live'],i)=>{
        const id='group'+i,f=file(k),pos=specimens[k].indexOf('\n')+1;
        return {id,tabs:[f],file:f,edit,views:{[f]:{workspace:project,editing:edit,selection:{anchor:pos,head:pos}}}};
      })};
    if(views.length===3)layout.split={axis:'row',share:.53,first:'group0',second:{axis:'column',share:.5,first:'group1',second:'group2'}};
    await work.command('layout','preset',{name,layout});
  }
  for(const k of Object.keys(specimens))await preset(k,[[k]]);
  await preset('read',[['historical',false]]);
  await preset('edit',[['historical',true]]);
  await preset('nested',[['technical'],['science'],['images']]);
  await preset('pair',[['historical'],['historical',false]]);
  await preset('twins',[['journal'],['journal']]);
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:root}));
}
async function ready(){
  await page.waitForFunction(()=>!document.querySelector('#application').inert);
  await page.evaluate(async()=>{
    await Promise.all([...document.querySelectorAll('.source img')].map(img=>img.decode().catch(()=>{})));
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))));
  });
}
async function settings(values){
  await page.evaluate(async({session,values})=>{
    await window.itacan.settings(session,'save',values);
    window.ddChanged=new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true}));
  },{session,values});
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows()[0].webContents.send('work-changed',id),session);
  await page.evaluate(()=>window.ddChanged);await ready();
}
async function restore(name){
  const old=await page.evaluateHandle(()=>document.querySelector('.desk'));
  try{
    await page.getByRole('button',{name:'Presets',exact:true}).click();
    const start=performance.now();
    await page.getByRole('menuitem',{name:'Restore '+name,exact:true}).click();
    await page.waitForFunction(prior=>!prior?.isConnected,old);
    await loc('.document-tools').first().waitFor();await ready();
    log('Preset mount',{name,ms:Math.round(performance.now()-start)});
  }finally{await old.dispose();}
}
async function shot(key,title){
  await page.mouse.move(2,2);await ready();
  const panes=await loc('.pane').evaluateAll(nodes=>nodes.map(n=>{
    const q=s=>n.querySelector(s),all=s=>[...n.querySelectorAll(s)];
    const scroller=q('.cm-scroller')||q('article'),body=q('.cm-content')||q('article');
    const width=e=>Math.round(e.getBoundingClientRect().width);
    const diff=e=>e.scrollWidth-e.clientWidth;
    const geometry=e=>({width:width(e),height:e.clientHeight,overflow:diff(e)});
    const syntax={};
    const rgb=c=>c.match(/[\d.]+/g).slice(0,3).map(Number);
    const luminance=c=>rgb(c).reduce((sum,v,i)=>{
      const x=v/255;return sum+(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)*[.2126,.7152,.0722][i];
    },0);
    for(const node of all('.cm-line,.cm-line span,.cm-line a,.cm-content th,.cm-content td,.cm-content [class*="katex"]')){
      if(!node.getClientRects().length||!node.textContent.trim())continue;
      const color=getComputedStyle(node).color;
      let background='rgb(255, 255, 255)';
      for(let el=node;el;el=el.parentElement){
        const c=getComputedStyle(el).backgroundColor;
        if(c.startsWith('rgb(')){background=c;break;}
      }
      const a=luminance(color),b=luminance(background);
      const ratio=Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*100)/100;
      syntax[color+' / '+background]??={ratio,sample:node.textContent.trim().slice(0,42)};
    }
    const source=q('.source');
    return {file:q('.tabs [aria-pressed=true]').dataset.path,
      mode:source.hidden?'Read':source.matches('.is-live')?'Live Preview':'Edit',
      pane:geometry(n),scroller:geometry(scroller),body:geometry(body),scrollTop:Math.round(scroller.scrollTop),
      headings:all('.live-heading').map(h=>getComputedStyle(h).fontSize),
      inline:all('.live-math').map(el=>[el.clientWidth,el.clientHeight,diff(el),el.scrollHeight-el.clientHeight]),
      displays:all('.live-display').map(geometry),
      math:all('.katex').length,invalid:all('.katex-error').length,links:all('.live-link').length,
      tables:all('table').map(t=>({rows:t.rows.length,...geometry(t),wrapper:geometry(t.parentNode)})),
      images:all('.live-image').map(i=>({natural:[i.naturalWidth,i.naturalHeight],...geometry(i)})),
      ink:getComputedStyle(body).color,caret:getComputedStyle(body).caretColor,
      selection:getComputedStyle(q('.cm-line')||body,'::selection').backgroundColor,
      sourceMarkers:[...new Set(all('.live-syntax').map(e=>e.textContent))].slice(0,20),
      tasks:all('.live-task').length,syntax};
  }));
  const settings=await loc('html').evaluate(n=>({...n.dataset}));
  log('Presentation',{key,settings,panes});
  if(output&&title){
    const name=key+'.png',bytes=await page.screenshot({path:path.join(output,name)});
    shots.push({name,title,sha256:hash(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),settings});
  }
}
async function capture(k,name=k,title=titles[k]){
  await restore(name);await shot(k,title);
}
async function waitDraft(k,expected){
  const limit=Date.now()+6500;
  let actual;
  do{
    actual=await page.evaluate(async ([id,f])=>(await window.itacan.getDraft(id,f))?.text??null,[session,file(k)]);
    if(actual===expected)return;
    await ready();
  }while(Date.now()<limit);
  assert.equal(actual&&hash(actual),expected&&hash(expected),k+' recovery draft');
}
async function views(){
  await page.setViewportSize({width:1440,height:1010});
  await capture('historical');
  await capture('read','read','Boundary conditions · Read');
  await capture('edit','edit','Boundary conditions · Edit');
  for(const key of ['prose','lists','technical','science','images','literal'])await capture(key);
  await settings({theme:'Classic Dark'});
  await capture('dark','historical','Boundary conditions · Dark');
  await capture('darkTechnical','technical','Discharge records · Dark');
  await capture('darkScience','science','Basin model · Dark');
  await editor().press('Control+Home');await editor().press('ArrowDown');await editor().press('ArrowDown');
  await editor().press('Shift+End');
  await shot('source','Basin model · selection across inline source');
  await settings({theme:'Classic Light',readingWidth:'Narrow'});
  await capture('narrow','prose','River corridor · Narrow');
  await settings({readingWidth:'Wide'});await shot('wide','River corridor · Wide');
  await settings({textSize:'Large',readingWidth:'Standard'});await capture('pair','pair','One note · Live Preview and Read');
  await settings({theme:'Classic Dark',density:'Compact',textSize:'Extra large'});
  await page.setViewportSize({width:1080,height:785});
  await capture('nested','nested','Three nested panes · Extra large');
  await settings({theme:'Classic Light',density:'Comfortable',textSize:'Standard'});
  await page.setViewportSize({width:1440,height:1010});
  await capture('journal');await restore('twins');
  const scrollers=loc('.cm-scroller');
  await scrollers.nth(1).evaluate(n=>{n.scrollTop=Math.floor(n.scrollHeight*.61);});
  // After jumping well beyond the initial parsed viewport, wait for the
  // second station list to render before collecting its geometry.
  if(!process.argv.includes('--before')){
    await page.waitForFunction(()=>{
      const body=document.querySelectorAll('.cm-content')[1];
      return body.querySelector('.live-table')&&
        [...body.querySelectorAll('.live-heading')].some(h=>/Station [234]\d/.test(h.textContent));
    });
    await ready();
  }
  await shot('twins','Two editors · independent scroll');
  await editor().press('Control+Home');
  await editor().press('End');
  const scroll=()=>scrollers.evaluateAll(a=>a.map(e=>Math.round(e.scrollTop)));
  const before=await scroll(),latencies=[];
  for(const key of 'Survey'){
    const start=performance.now();
    await page.keyboard.press(key.toLowerCase());
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(true))));
    latencies.push(Math.round(performance.now()-start));
  }
  await ready();
  const after=await scroll();
  const expected=specimens.journal.replace('\n','survey\n');
  await waitDraft('journal',expected);
  log('Manual typing in twins',{characters:specimens.journal.length,lines:specimens.journal.split('\n').length,
    before,after,latencies,draftHash:hash(expected)});
  // The shared history can record each key separately. Wait for the buffer as
  // well as the backup file, which can disappear briefly during replacement.
  let undos=0;
  while(await loc('.tabs [data-state="pending"]').count()&&undos<latencies.length){
    await page.keyboard.press('Control+z');await ready();undos++;
  }
  assert.equal(await loc('.tabs [data-state="saved"]').count(),2);
  assert.equal((await editor().locator('.cm-line').first().textContent()),specimens.journal.split('\n')[0]);
  await waitDraft('journal',null);
  log('Undo in twins',{undos,scroll:await scroll()});
  for(const [key,text] of Object.entries(specimens)){
    assert.equal(await fs.readFile(path.join(root,file(key)),'utf8'),text);
    log('Exact source',{key,bytes:Buffer.byteLength(text),sha256:hash(text)});
  }
}
// Run the same 19 captures on both builds. Post-change checks also exercise the
// approved cross-view shortcuts and all theme, text size and density combinations.
function checkFidelity(){
  const view=name=>observations.find(o=>o.key===name).panes[0];
  assert.equal(view('historical').math,3);
  assert.equal(view('historical').tasks,2);
  assert.equal(view('lists').tasks,7);
  assert.equal(view('science').math,9);
  assert.ok(view('source').math<view('science').math);
  assert.equal(view('historical').tables[0].rows,3);
  assert.equal(view('technical').tables[0].rows,4);
  assert.equal(view('historical').links,1);
  assert.equal(view('literal').invalid,0);
  assert.equal(view('literal').links,0);
  assert.equal(view('images').images.length,2);
  assert.ok(view('narrow').body.width<view('prose').body.width);
  assert.ok(view('wide').body.width>view('prose').body.width);
  for(const sample of observations.filter(o=>o.event==='Presentation')){
    for(const p of sample.panes.filter(p=>p.mode==='Live Preview')){
      assert.equal(p.scroller.overflow,0,sample.key);
      assert.equal(p.pane.overflow,0,sample.key);
      for(const img of p.images){
        assert.ok(img.natural[0]&&img.width<=p.body.width);
        assert.ok(Math.abs(img.width*img.natural[1]/img.natural[0]-img.height)<=1.5);
      }
    }
  }
}
async function verifyViews(){
  await restore('pair');
  const second=loc('.pane').nth(1);
  await editor().press('Control+Home');await editor().press('End');
  await page.keyboard.press('2');
  const draft=expected=>waitDraft('historical',expected);
  const changed=historical.replace('\n','2\n');
  await draft(changed);
  const title='Boundary conditions2';
  await second.locator('article h1').filter({hasText:title}).waitFor();
  await selectMode(page,'Edit',second);
  assert.ok((await editor(1).innerText()).includes(title));
  await editor(1).press('Control+z');await draft(null);
  assert.ok(!(await editor().innerText()).includes(title));
  await editor().press('Control+y');await draft(changed);
  assert.ok((await editor(1).innerText()).includes(title));
  await editor(1).press('Control+z');await draft(null);
  assert.equal(await fs.readFile(path.join(root,file('historical')),'utf8'),historical);
  log('Live → Read mirror, Edit undo, Live redo and Edit undo',{title,
    changedDraft:hash(changed),exactDisk:hash(historical),modes:await loc('.source').evaluateAll(nodes=>nodes.map(n=>n.className))});
  await restore('nested');await page.setViewportSize({width:980,height:700});
  for(const theme of ['Classic Light','Classic Dark'])for(const textSize of ['Standard','Large','Extra large'])
    for(const density of ['Comfortable','Compact']){
      await settings({theme,textSize,density});
      const panes=await loc('.pane').evaluateAll(nodes=>nodes.map(n=>{
        const measure=e=>({client:e.clientWidth,overflow:e.scrollWidth-e.clientWidth});
        const body=n.querySelector('.cm-content'),img=n.querySelector('.live-image');
        return {pane:measure(n),scroller:measure(n.querySelector('.cm-scroller')),body:measure(body),
          table:n.querySelector('table')?.clientWidth,image:img?.clientWidth,math:n.querySelectorAll('.katex').length,
          inline:[...n.querySelectorAll('.live-math')].map(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]),
          text:getComputedStyle(body).fontSize,tools:n.querySelector('header').clientHeight};
      }));
      log('Nested widths',{theme,textSize,density,panes});
      assert.equal(panes.length,3);
      assert.ok(panes.every(p=>!p.pane.overflow&&!p.scroller.overflow));
      assert.ok(panes[1].math>0&&panes[2].image>0);
      if(!process.argv.includes('--before')){
        assert.ok(panes[0].table>0);
        assert.equal(panes[1].inline.length,6);
        for(const excess of panes[1].inline)assert.deepEqual(excess,[0,0]);
      }
    }
}
async function boundaries(){
  const input=editor();
  const prior=async name=>(await fs.readFile('docs/document-desk-refinement/investigation/evidence/standalone/'+name+'.md','utf8')).replace(/\r\n/g,'\n');
  const incomplete='Review\n\n\\# Plain text\n\n- [q] not a checklist\n\n~~~js\n# Literal heading\n$e$ and [literal](other.md)\n![field](Plates/West.jpg)\n';
  const adjacency='Survey\n\n3. [x] Record the depth\n\n- context\n\n  [ ] second paragraph\n\nAdjacent terms $x$$y$.\n';
  for(const [name,value] of [['math',await prior('math')],['mixed',await prior('mixed')],['unfinished fence',incomplete],['adjacent markers',adjacency]]){
    await input.press('Control+a');await page.keyboard.insertText(value);
    await waitDraft('historical',value);await input.press('Control+Home');await ready();
    const inspected=await input.evaluate(n=>({
      expressions:[...n.querySelectorAll('.katex annotation')].map(a=>a.textContent),
      text:n.innerText,links:n.querySelectorAll('.live-link').length,
      tasks:n.querySelectorAll('.live-task').length,headings:n.querySelectorAll('.live-heading').length
    }));
    if(name==='math'){
      for(const token of ['x_i^2','y_j','a=b'])assert.ok(inspected.expressions.includes(token));
      assert.ok(inspected.expressions.some(s=>s.includes('aligned')));
      assert.ok(inspected.text.includes('$5 and $10') && inspected.text.includes('notARealCommand'));
      assert.ok(inspected.text.includes('code $x$'));
    }else if(name==='mixed'){
      assert.ok(inspected.text.includes('[field, model]')&&inspected.text.includes('![[Observations]]'));
      assert.equal(inspected.links,1);assert.equal(inspected.expressions.length,2);
    }else if(name==='adjacent markers'){
      assert.equal(inspected.tasks,1);
      assert.ok(inspected.text.includes('3.')&&inspected.text.includes('Record the depth'));
      assert.ok(inspected.text.includes('context')&&inspected.text.includes('[ ] second paragraph'));
      assert.deepEqual(inspected.expressions,['x','y']);
      if(output)await page.screenshot({path:path.join(output,'adjacent.png')});
      assert.deepEqual(errors,[]);
    }else{
      assert.deepEqual([inspected.headings,inspected.tasks,inspected.links,inspected.expressions.length],[0,0,0,0]);
      assert.ok(inspected.text.includes('~~~js') && inspected.text.includes('[q]'));
    }
    await input.press('Control+z');await waitDraft('historical',null);
    assert.equal(await fs.readFile(path.join(root,file('historical')),'utf8'),historical);
    log('Source boundaries · '+name,{sha256:hash(value),inspected,undo:hash(historical)});
  }
  const levels=['Heading inventory','','# Section #','## Section','### Section','#### Section','##### Section','###### Section',
    '','Setext one','===','','Setext two','---','','~~~','    # example $x$ [label](other.md)','~~~','',
    '| Item | Reading |','| --- | --- |','| ![Nested](Plates/West%20bank.jpg) | 3 |'].join('\n');
  await input.press('Control+a');await page.keyboard.insertText(levels);
  await waitDraft('historical',levels);await input.press('Control+Home');await ready();
  const hierarchy=await input.evaluate(n=>({
    headings:[...n.querySelectorAll('.live-heading')].map(h=>[h.className.match(/live-h(\d)/)[1],getComputedStyle(h).fontSize,h.textContent]),
    example:n.querySelectorAll('.live-image,.live-table,.live-link,.katex').length,
    code:n.innerText.includes('    # example $x$ [label](other.md)'),
    table:n.innerText.includes('![Nested](Plates/West%20bank.jpg)')
  }));
  assert.deepEqual(hierarchy.headings.map(h=>h[0]),['1','2','3','4','5','6','1','2']);
  assert.ok(hierarchy.headings.every(h=>!h[2].includes('#')));
  assert.ok(hierarchy.code&&hierarchy.table&&!hierarchy.example);
  await input.press('Control+z');await waitDraft('historical',null);
  assert.equal(await fs.readFile(path.join(root,file('historical')),'utf8'),historical);
  log('Heading levels, indented code example and nested image table',{source:levels,hierarchy,undo:hash(historical)});
}
async function verifyEquations(){
  const table=editor(0).locator('.live-table').first();
  const local=await table.evaluate(el=>{
    el.scrollLeft=el.scrollWidth;
    const scroller=el.closest('.cm-scroller');
    return [el.clientWidth,el.scrollWidth,el.scrollLeft,scroller.scrollWidth-scroller.clientWidth];
  });
  assert.ok(local[1]>local[0]&&local[2]>0&&!local[3]);
  log('Constrained table · local horizontal browsing',{local});
  // Insert a wide expression by one Playwright insertText, not by simulating
  // a stream of keystrokes or editing the file outside the editor.
  const input=editor(1);
  const formula=String.raw`\mathcal{L}(\theta) = \sum_{i=1}^{n} \left( y_i - \beta_0 - \sum_{j=1}^p X_{ij}\beta_j\right)^2 + \lambda \sum_{j=1}^p |\beta_j|`;
  const insertion='\n$$\n'+formula+'\n$$\n\n';
  await input.press('Control+Home');await input.press('ArrowDown');
  await page.keyboard.insertText(insertion);
  await waitDraft('science',science.replace('\n',()=> '\n'+insertion));
  const result=input.locator('.live-display').first();
  await result.waitFor();await ready();
  const geometry=await result.evaluate(el=>{
    const scroller=el.closest('.cm-scroller');
    el.scrollLeft=el.scrollWidth;
    return {width:el.clientWidth,content:el.scrollWidth,right:el.scrollLeft,
      height:el.clientHeight,vertical:el.scrollHeight-el.clientHeight,outer:scroller.scrollWidth-scroller.clientWidth};
  });
  assert.equal(geometry.outer,0);
  assert.equal(geometry.vertical,0);
  assert.ok(geometry.right>0&&geometry.width<geometry.content);
  await input.press('Control+z');await waitDraft('science',null);
  log('Constrained display math · local scroll and undo',{formula,geometry});
  await page.setViewportSize({width:1440,height:1010});
  await restore('historical');
  for(const theme of ['Classic Light','Classic Dark']){
    await settings({theme,textSize:'Standard',density:'Comfortable'});
    await editor().press('Control+a');await shot('Source · '+theme);
    const source=observations.at(-1).panes[0];
    assert.ok(source.sourceMarkers.includes('# ')&&source.sourceMarkers.includes('**'));
    assert.equal(source.math,0);assert.equal(source.tables.length,0);
    await editor().press('Control+Home');await shot('Heading · '+theme);
  }
}
try{
  if(output)await fs.mkdir(output,{recursive:true});
  await seed();
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+profile,path.resolve('build/app')]});
  page=await app.firstWindow();page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url());});
  await page.context().setOffline(true);await page.getByRole('button',{name:'Expand Plan',exact:true}).waitFor();
  session=await page.evaluate(async()=>(await window.itacan.home()).library.session);
  await views();
  if(!process.argv.includes('--before'))checkFidelity();
  await verifyViews();
  if(!process.argv.includes('--before')){await verifyEquations();await boundaries();}
  const asset=async file=>hash(await fs.readFile('build/app/public/'+file));
  const results={appHash:await asset('app.js'),cssHash:await asset('app.css'),shots,observations,specimens,errors,external};
  if(output)await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS',observations.length,'observations,',shots.length,'captures',results.appHash);
}catch(error){
  console.log('Last capture',shots.at(-1)?.name,'last event',observations.at(-1)?.event,errors);
  if(page&&!page.isClosed()&&output)await page.screenshot({path:path.join(output,'error.png')}).catch(()=>{});
  throw error;
}finally{
  if(app){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));
    await app.close();
  }
  await fs.rm(temp,{recursive:true,force:true,maxRetries:4});
}
