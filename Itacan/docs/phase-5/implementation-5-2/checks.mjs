import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';

export async function checks({page,btn,screen,settle,geometry,record,out,dir,project}){
  const baseline=JSON.parse(await fs.readFile(path.join(out,'before.json'),'utf8'));
  const near=(a,b)=>assert.ok(Math.abs(a-b)<0.6,a+' vs '+b);
  const focused=node=>node.evaluate(el=>el===document.activeElement);
  const item=name=>page.getByRole('menuitem',{name,exact:true});
  const dialog=()=>page.locator('dialog[open]').last();
  const shot=async(name,node=page)=>{
    await page.mouse.move(0,0);await settle();
    await node.screenshot({path:path.join(out,name+'.png')});
  };
  for(const [view,after] of Object.entries(record.screens)){
    const prior=baseline.screens[view];
    assert.equal(after.tracks,prior.tracks,view);
    assert.equal(after.gap,prior.gap,view);
    assert.deepEqual(after.bar,prior.bar,view);
    for(const [name,panel] of Object.entries(after.panels)) assert.deepEqual(panel.box,prior.panels[name].box,view+' '+name);
  }
  const width=async(w,h=900)=>{await page.setViewportSize({width:w,height:h});await settle();};
  await width(1440,1400);await screen('Home');
  const back=btn('Back to today'),agenda=page.locator('.calendar-agenda');
  assert.equal(await back.isVisible(),false);
  const defaultTop=await agenda.evaluate(el=>el.scrollTop);
  async function away(){
    await agenda.evaluate(el=>{
      const tomorrow=el.querySelector('[aria-current="date"]').parentElement.nextElementSibling;
      el.scrollTop+=tomorrow.getBoundingClientRect().top-el.getBoundingClientRect().top;
    });
    await back.waitFor();await settle();
  }
  await away();
  async function headerMetrics(){
    return page.locator('.calendar-panel .panel-header-row').evaluate(row=>{
      const box=n=>n.getBoundingClientRect();
      const r=box(row),l=box(row.querySelector('.panel-identity')),c=box(row.querySelector('.panel-center'));
      const round=n=>Math.round(n*100)/100;
      return {row:round(r.width),rowHeight:round(r.height),identity:round(l.width),center:round(c.width),
        required:round(c.width+2*(l.width+parseFloat(getComputedStyle(row).columnGap))),
        centerError:round(c.x+c.width/2-r.x-r.width/2),leftError:round(l.left-r.left),
        secondRow:c.top>=l.bottom,stacked:row.classList.contains('stacked')};
    });
  }
  record.align={ordinary:await headerMetrics()};
  near(record.align.ordinary.centerError,0);near(record.align.ordinary.leftError,0);
  assert.equal(record.align.ordinary.secondRow,false);
  await shot('home-ordinary');
  await back.focus();await back.press('Enter');await back.waitFor({state:'hidden'});
  near(await agenda.evaluate(el=>el.scrollTop),defaultTop);assert.ok(await focused(agenda));
  assert.equal(await page.locator('.calendar-panel .panel-header-row').evaluate(n=>getComputedStyle(n).display),'flex');
  const api=await page.locator('.panel-header').evaluateAll(headers=>headers.map(header=>{
    const row=header.firstElementChild,button=row.querySelector('.panel-actions button:not([hidden])');
    const id=row.querySelector('h2'), r=row.getBoundingClientRect(), left=id.getBoundingClientRect();
    const hit=button?.getBoundingClientRect();
    return {title:id.textContent,intent:id.firstElementChild.dataset.intent,decoration:id.firstElementChild.getAttribute('aria-hidden'),
      left:left.left-r.left,right:hit?Math.round((r.right-hit.right)*100)/100:null,hit:hit?[hit.width,hit.height]:null,
      action:button?.getAttribute('aria-label') || null,titleHint:button?.title || null,center:!!row.querySelector('.panel-center'),
      layout:getComputedStyle(row).display,rules:header.querySelectorAll('hr').length};
  }));
  record.identities=api;
  for(const a of api){
    assert.equal(a.intent,'panel'+a.title);assert.equal(a.decoration,'true');assert.equal(a.rules,1);near(a.left,0);
    assert.equal(a.layout,'flex');
    if(a.action){near(a.right,0);assert.ok(a.hit.every(v=>v>=36));assert.equal(a.titleHint,a.action);}
    assert.equal(a.center,a.title==='Calendar');
  }
  assert.equal(await btn('Planner').count(),0);
  assert.equal(await page.locator('.panel-header [data-intent="expandPanel"],.panel-header [data-intent="collapsePanel"]').count(),0);
  assert.equal(await page.locator('.home-section.panel > .panel-header button').count(),0);
  const workspaces=page.locator('.home-section.panel');
  async function strips(){
    return workspaces.evaluate(n=>{
      const r=n.getBoundingClientRect(), strip=n.querySelector('.project-grid').getBoundingClientRect();
      const last=n.querySelector('.resource-grid').getBoundingClientRect();
      return {height:r.height,scrollHeight:n.scrollHeight,inner:n.clientHeight,projectTop:strip.top-r.top,projectHeight:strip.height,
        resourceEnd:last.height?last.bottom-r.top:null,resourceHeading:n.querySelector(':scope > .home-section h3').getBoundingClientRect().top-r.top};
    });
  }
  record.collections={open:await strips()};
  await btn('Hide Resources').click();record.collections.hidden=await strips();
  assert.equal(record.collections.hidden.height,record.collections.open.height);
  assert.ok(record.collections.hidden.projectHeight>record.collections.open.projectHeight*1.7);
  await btn('Show Resources').click();assert.deepEqual(await strips(),record.collections.open);
  await page.locator('#view').evaluate(el=>el.scrollTop=0);
  await away();await back.focus();
  const initialPrefs=await page.evaluate(()=>({...document.documentElement.dataset}));
  const prefs=async(density,textSize)=>{
    await page.evaluate(([d,t])=>Object.assign(document.documentElement.dataset,{density:d,textSize:t}),[density,textSize]);await settle();
  };
  record.align.trials=[];
  for(const density of ['Comfortable','Compact']){
    for(const size of [initialPrefs.textSize,'Large','Extra large']){
      await prefs(density,size);
      const {required}=await headerMetrics();
      for(const delta of [3,-3]){
        // Change just the mounted production Calendar column. Viewport and its peers stay live.
        await page.locator('.home-panels').evaluate((n,w)=>n.style.gridTemplateColumns=(w+30)+'px 1fr 1fr',Math.round(required)+delta);
        await settle();const m=await headerMetrics();
        assert.equal(m.secondRow,delta<0);assert.equal(m.stacked,delta<0);near(m.centerError,0);near(m.leftError,0);
        assert.ok(await focused(back));record.align.trials.push({density,size,delta,...m});
      }
      await page.locator('.home-panels').evaluate(n=>n.style.removeProperty('grid-template-columns'));await settle();
    }
  }
  await prefs('Compact','Extra large');
  await width(500,850);
  const narrow={visible:await strips(),tracks:(await geometry()).tracks};
  await btn('Hide Resources').click();
  await workspaces.evaluate(n=>n.scrollTop=0);
  narrow.hidden=await strips();assert.equal(narrow.hidden.height,narrow.visible.height);
  assert.equal((await geometry()).tracks,narrow.tracks);
  await page.evaluate(()=>document.documentElement.style.setProperty('--project-card-growth','8px'));await settle();
  narrow.editedTracks=(await geometry()).tracks;
  assert.deepEqual(narrow.editedTracks.split(' ').map(parseFloat),narrow.tracks.split(' ').map(v=>parseFloat(v)+16));
  await page.evaluate(()=>document.documentElement.style.removeProperty('--project-card-growth'));await settle();
  assert.equal((await geometry()).tracks,narrow.tracks);
  await btn('Show Resources').click();record.collections.narrow=narrow;
  await page.locator('#view').evaluate(n=>n.scrollTop=0);
  // An actual viewport collision, with no column override.
  for(const w of [1100,1080,745,390,360,330]){
    await width(w,840);
    if((await headerMetrics()).secondRow){record.align.constrained={viewport:w,...await headerMetrics()};break;}
  }
  assert.ok(record.align.constrained);near(record.align.constrained.centerError,0);
  const firstLine=await page.locator('.home-panels > section:nth-child(-n+3) .panel-identity').evaluateAll(nodes=>
    nodes.map(n=>n.getBoundingClientRect().top-n.closest('.panel').getBoundingClientRect().top));
  firstLine.forEach(y=>near(y,firstLine[0]));record.align.constrained.firstLine=firstLine;
  await back.focus();await back.press('Tab');assert.equal(await back.evaluate(n=>document.activeElement!==n),true);
  await page.keyboard.press('Shift+Tab');assert.ok(await focused(back));
  await page.locator('#view').evaluate(n=>n.scrollTop=0);
  await shot('home-constrained');await shot('calendar-second-row',page.locator('.calendar-panel'));
  await prefs(initialPrefs.density,initialPrefs.textSize);await width(1440,1400);
  assert.deepEqual(await headerMetrics(),record.align.ordinary);

  // There is no shipped compact panel with both center and right commands yet.
  // Use the exact source factory and lend it two working controls in this disposable renderer.
  const module=await build({entryPoints:['renderer/ui/panel-header.js'],bundle:true,format:'iife',globalName:'Header',write:false});
  record.align.bothOccupied=await page.evaluate('(async()=>{'+module.outputFiles[0].text+';return ('+mixedSides.toString()+')(Header.panelHeader)})()');

  await btn('New plan').focus();await btn('New plan').press('Enter');
  await dialog().getByLabel('Plan notes').waitFor();
  await dialog().getByRole('button',{name:'Done',exact:true}).click();
  await btn('New plan').waitFor();assert.ok(await focused(btn('New plan')));
  await btn('New plan').click();await dialog().getByLabel('Plan notes').fill('Compare the transects.');
  await dialog().getByRole('button',{name:'Done',exact:true}).click();
  await btn('Edit plan').waitFor();assert.ok(await focused(btn('Edit plan')));assert.equal(await btn('New plan').isVisible(),false);
  await btn('Edit plan').click();assert.equal(await dialog().getByLabel('Plan notes').inputValue(),'Compare the transects.');
  await dialog().getByRole('button',{name:'Done',exact:true}).click();
  assert.ok(await focused(btn('Edit plan')));
  await btn('Statistics').click();await dialog().getByRole('heading',{name:'Statistics',exact:true}).waitFor();await page.keyboard.press('Escape');

  await screen('Project');await shot('project-ordinary');
  const trigger=btn('Create note or folder');
  const files=page.locator('.files'),records=await files.locator('.panel-header').evaluate(n=>{
    const row=n.firstElementChild,r=row.getBoundingClientRect(),b=row.querySelector('button').getBoundingClientRect();
    return {intent:n.querySelector('h2 svg').dataset.intent,center:!!n.querySelector('.panel-center'),layout:getComputedStyle(row).display,
      right:r.right-b.right,target:[b.width,b.height],duplicateSeam:getComputedStyle(n.nextElementSibling).borderTopWidth};
  });
  assert.equal(records.intent,'panelFiles');assert.equal(records.layout,'flex');near(records.right,0);
  assert.equal(records.center,false);assert.equal(records.duplicateSeam,'0px');record.files=records;
  await btn('Add task').focus();await btn('Add task').press('Enter');
  await dialog().getByLabel('Title',{exact:true}).waitFor();
  async function seams(){
    return page.evaluate(()=>{
      const one=s=>document.querySelector(s),box=n=>n.getBoundingClientRect(),xy=n=>{const r=box(n);return [r.x,r.y,r.width,r.height];};
      const file=one('.files'),h=file.firstElementChild,row=h.firstElementChild,rule=h.lastElementChild;
      const win=one('dialog[open]'),footer=win.querySelector('footer');
      return {rule:[box(rule).height,box(rule).left-box(file).left-file.clientLeft,box(file).right-box(rule).right-file.clientLeft,
        box(rule).top-box(row).bottom,box(h.nextElementSibling).top-box(rule).bottom],
        frame:xy(file),tracks:getComputedStyle(one('.dashboard-panels')).gridTemplateRows,bar:xy(one('#capture-bar')),
        internal:[getComputedStyle(one('.task-row')).borderBottomWidth,getComputedStyle(one('.file-row')).borderBottomWidth,
          box(one('.folder-browser > .divider')).width],window:xy(win),footer:xy(footer),footerBorder:getComputedStyle(footer).borderTopWidth};
    });
  }
  const original=await seams();record.separators={original,trials:[]};
  for(const [token,value,indices] of [['thickness',4,[0]],['inset',28,[1,2]],['above',12,[3]],['below',15,[4]]]){
    const property='--panel-rule-'+token;
    await page.evaluate(([k,v])=>document.documentElement.style.setProperty(k,v+'px'),[property,value]);await settle();
    const actual=await seams(),expected={...original,rule:[...original.rule]};
    for(const i of indices) expected.rule[i]=value;
    assert.deepEqual(actual,expected,property);
    record.separators.trials.push({property,value,rule:actual.rule});
    await page.evaluate(k=>document.documentElement.style.removeProperty(k),property);await settle();
    assert.deepEqual(await seams(),original);
  }
  const taskEdge=()=>page.locator('.task-row').first().boundingBox();
  const initialTask=await taskEdge();
  await files.evaluate(n=>n.style.setProperty('--panel-rule-below','13px'));await settle();
  assert.equal((await seams()).rule[4],13);assert.deepEqual(await taskEdge(),initialTask);
  await files.evaluate(n=>n.style.removeProperty('--panel-rule-below'));await settle();assert.deepEqual(await seams(),original);
  record.separators.filesOnly={below:13,taskRow:initialTask};
  await dialog().getByLabel('Title',{exact:true}).fill('Inspect the new header');
  await dialog().getByRole('button',{name:'Add task',exact:true}).click();
  await page.getByText('Inspect the new header',{exact:true}).waitFor();
  await btn('Create progress report').click();
  await dialog().getByLabel('Reflection for '+project).fill('Compared the transects.');
  await dialog().getByRole('button',{name:'Save progress'}).click();
  await page.getByText('Compared the transects.',{exact:true}).waitFor();

  async function menuKey(key='Enter'){
    await trigger.focus();await trigger.press(key);await page.getByRole('menu',{name:'Create in folder'}).waitFor();
    assert.equal(await trigger.getAttribute('aria-expanded'),'true');
  }
  const rename=page.getByRole('textbox',{name:'Item name'});
  async function nameItem(name){
    await rename.waitFor();assert.ok(await focused(rename));
    await rename.fill(name);await rename.press('Enter');
    await rename.waitFor({state:'detached'});
  }
  await menuKey('Space');assert.ok(await item('New note').isDisabled());assert.ok(await focused(item('New folder')));
  await shot('files-root-menu');
  await page.keyboard.press('Escape');assert.ok(await focused(trigger));assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  await menuKey();await page.keyboard.press('Enter');await nameItem('Review');
  const row=name=>page.getByRole('option').filter({hasText:name});
  await row('Review').dblclick();await page.locator('.folder-crumbs').getByRole('button',{name:'Review'}).waitFor();
  await menuKey();assert.ok(await focused(item('New note')));assert.ok(await item('New folder').isEnabled());
  await page.keyboard.press('ArrowDown');assert.ok(await focused(item('New folder')));
  await page.keyboard.press('Home');assert.ok(await focused(item('New note')));
  await page.keyboard.press('Tab');assert.equal(await page.getByRole('menu').count(),0);
  // Temporarily move only this test-created empty folder. The real filesystem rejects creation.
  const folder=path.join(dir,project,'Review'), aside=folder+'-away';
  await fs.rename(folder,aside);
  try{
    await menuKey();await item('New note').press('Enter');await page.locator('#message:not([hidden])').waitFor();
    const failure=await page.locator('#message').innerText();
    assert.match(failure,/ENOENT/);record.files.failedCreation=failure.replace(dir,'<test library>');assert.ok(await focused(trigger));
    assert.deepEqual(await fs.readdir(aside),[]);
  }finally{await fs.rename(aside,folder);}
  await page.locator('#message').click();
  await menuKey();await item('New note').press('Enter');await nameItem('Field record');
  assert.ok((await fs.stat(path.join(folder,'Field record.md'))).isFile());
  await menuKey();await item('New note').press('Enter');await rename.waitFor();await rename.press('Escape');
  await menuKey();await item('New note').press('Enter');await rename.waitFor();assert.equal(await rename.inputValue(),'New note (2)');
  await rename.press('Escape');

  // Sort against distinct real modified times. Created uses the actual Windows birth times.
  for(const [i,file] of ['New note.md','Field record.md','New note (2).md'].entries())
    await fs.utimes(path.join(folder,file),new Date(2026,0,i+1),new Date(2026,0,i+1));
  await screen('Home');await screen('Project');
  const stats=await Promise.all((await fs.readdir(folder)).map(async name=>({name,stat:await fs.stat(path.join(folder,name))})));
  await width(820,850);await settle();
  const columns=page.getByRole('group',{name:'Sort files'});record.files.sort=[];
  async function visibleHeading(column){
    const bounds=await column.evaluate(n=>{
      const c=n.getBoundingClientRect(),table=n.closest('.file-table'),v=table.getBoundingClientRect();
      return {left:c.left,right:c.right,start:v.left,end:v.right,scroll:table.scrollLeft,visible:table.clientWidth,content:table.scrollWidth};
    });
    assert.ok(bounds.left>=bounds.start-1 && bounds.right<=bounds.end+1,JSON.stringify(bounds));
    return bounds;
  }
  record.files.sortViewport=await page.locator('.file-table').evaluate(t=>({width:t.clientWidth,content:t.scrollWidth}));
  assert.ok(record.files.sortViewport.content>record.files.sortViewport.width);
  await columns.getByRole('button',{name:'Name',exact:true}).focus();await page.keyboard.press('Tab');
  for(const key of ['Modified','Created','Name']){
    const column=columns.getByRole('button',{name:key,exact:true});
    if(key==='Created') await page.keyboard.press('Tab');
    if(key==='Name'){await page.keyboard.press('Shift+Tab');await page.keyboard.press('Shift+Tab');}
    assert.ok(await focused(column));
    for(let i=0;i<2;i++){
      await page.keyboard.press('Enter');await settle();
      const direction=(i===0)===(key==='Name')?'ascending':'descending';
      assert.match(await column.getAttribute('aria-description'),new RegExp('Sorted '+direction));
      assert.ok(await focused(column));record.files.sort.push([key,direction]);
      await visibleHeading(column);
      const actual=await page.locator('.file-row .file-name').allTextContents();
      const values=actual.map(name=>stats.find(file=>file.name===name));
      assert.equal(values.length,3);
      for(let j=1;j<values.length;j++){
        const [a,b]=values.slice(j-1,j+1);
        const diff=key==='Name'?a.name.localeCompare(b.name,undefined,{numeric:true}):
          key==='Created'?a.stat.birthtimeMs-b.stat.birthtimeMs:a.stat.mtimeMs-b.stat.mtimeMs;
        assert.ok(direction==='ascending'?diff<=0:diff>=0);
      }
    }
  }
  await width(960,850);
  await page.keyboard.press('Tab');await page.keyboard.press('Tab');
  const created=columns.getByRole('button',{name:'Created',exact:true});assert.ok(await focused(created));
  record.files.revealedAt960=await visibleHeading(created);
  await screen('Home');await screen('Project');
  assert.match(await columns.getByRole('button',{name:'Name',exact:true}).getAttribute('aria-description'),/Sorted descending/);
  await width(560,790);await menuKey('Space');await shot('files-folder-constrained');await page.keyboard.press('Escape');
  await screen('Resource');await menuKey();assert.ok(await item('New note').isDisabled());await page.keyboard.press('Escape');
  await width(1440,1400);await screen('Resource');await shot('resource-ordinary');
  assert.equal(await page.locator('.files .panel-header-rule').count(),1);
  await menuKey();
  const busy=await item('New folder').evaluate(n=>{
    n.click();
    const files=document.querySelector('.files'),button=files.querySelector('[aria-haspopup="menu"]');
    files.dispatchEvent(new KeyboardEvent('keydown',{key:'N',ctrlKey:true,shiftKey:true,bubbles:true}));
    return button.getAttribute('aria-busy');
  });
  assert.equal(busy,'true');await rename.waitFor();await rename.press('Escape');
  assert.equal(await trigger.getAttribute('aria-busy'),null);
  assert.deepEqual((await fs.readdir(path.join(dir,'Resources','Literature'))).filter(name=>name.startsWith('New folder')),['New folder']);
  record.files.overlappingCreation='One folder from menu activation and an overlapping create shortcut.';
}

// Runs entirely inside the renderer. Restore the original nodes, listeners, and widths.
async function mixedSides(makeHeader){
  const panel=document.querySelector('.calendar-panel'), original=panel.firstElementChild;
  const center=original.querySelector('.panel-center'), add=document.querySelector('.task-list').previousElementSibling.querySelector('.panel-actions button');
  const sourceRow=center.parentElement,sourceActions=add.parentElement;
  const trial=makeHeader('Calendar',{center,create:add});
  const row=trial.root.firstElementChild,left=row.firstElementChild,actions=row.lastElementChild;
  const settle=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const modes=[];
  try{
    original.replaceWith(trial.root);
    for(const [width,right] of [[400,36],[400,128],[330,128]]){
      row.style.inlineSize=width+'px';add.style.minInlineSize=right+'px';await settle();
      const r=row.getBoundingClientRect(), l=left.getBoundingClientRect(), c=center.getBoundingClientRect(), a=actions.getBoundingClientRect();
      const error=(c.left+c.width/2)-(r.left+r.width/2), stacked=c.top>=l.bottom;
      if(Math.abs(error)>.1 || Math.abs(a.right-r.right)>.1 || a.top>=c.bottom || stacked!==(width===330))
        throw Error('Occupied header geometry '+JSON.stringify({error,stacked,width,right}));
      modes.push({width,left:l.width,center:c.width,right:a.width,error,stacked});
    }
    if(!(center.compareDocumentPosition(add)&Node.DOCUMENT_POSITION_FOLLOWING)) throw Error('Panel command order');
    return modes;
  }finally{
    add.style.removeProperty('min-inline-size');
    sourceActions.append(add);sourceRow.append(center);trial.root.replaceWith(original);trial.dispose();
  }
}
