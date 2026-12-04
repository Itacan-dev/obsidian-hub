import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const near=(a,b,message)=>assert.ok(Math.abs(a-b)<=1,message+' ('+a+' vs '+b+')');

async function cards(page) {
  return page.evaluate(()=>{
    const rect=node=>node.getBoundingClientRect();
    const round=n=>Math.round(n*100)/100;
    const panel=document.querySelector('.home-section.panel'), grid=panel.querySelector('.project-grid');
    const strip=panel.querySelector('.resource-grid'), hidden=strip.closest('[hidden]')!==null;
    const resources=hidden?[]:[...strip.children].map(card=>{
      const box=rect(card),art=rect(card.querySelector('img')),label=rect(card.querySelector('.card-caption span'));
      return {label:card.title,height:round(box.height),art:[round(art.width),round(art.height)],
        insets:[art.left-box.left,art.top-box.top,box.bottom-art.bottom].map(round),
        labelOffset:round(label.x+label.width/2-(art.right+box.right-parseFloat(getComputedStyle(card).borderRightWidth))/2),
        fits:label.left>=art.right-.5 && label.right<=box.right+.5};
    });
    const buttons=[...grid.querySelectorAll('button')];
    const tiles=buttons.map(e=>{const r=rect(e);return [r.x,r.y,r.width,r.height].map(round);});
    const titlesFit=buttons.every(e=>{
      const card=rect(e),text=rect(e.querySelector('.card-caption span'));
      return text.top>=card.top && text.bottom<=card.bottom && text.right<=card.right;
    });
    const header=rect(panel.firstElementChild),p=rect(grid),resHeader=rect(strip.parentElement.previousElementSibling);
    return {resources,tiles,titlesFit,overflow:!hidden && strip.scrollWidth>strip.clientWidth+1,
      panelOverflow:panel.scrollHeight-panel.clientHeight,scrollTop:panel.scrollTop,
      chrome:{top:round(header.top-rect(panel).top+panel.scrollTop),header:round(header.height),toProject:round(p.top-header.bottom),
        betweenSections:round(resHeader.top-p.bottom),resourceHeading:round(resHeader.height),
        headingToStrip:hidden?null:round(rect(strip).top-resHeader.bottom),projectScrollbar:round(p.height-grid.clientHeight),
        resourceScrollbar:hidden?null:round(rect(strip).height-strip.clientHeight),
        bottom:round(rect(panel).bottom-(hidden?resHeader.bottom:rect(strip).bottom)-panel.scrollTop)}};
  });
}
function checkCards(sample) {
  assert.ok(sample.titlesFit,'Project names fit the fixed card at the active text size');
  for (const card of sample.resources) {
    near(...card.art,'Resource square');
    for (const edge of card.insets) near(edge,(card.height-card.art[0])/2,'Resource '+card.label+' inset');
    near(card.labelOffset,0,'Centered '+card.label);
    assert.ok(card.fits && card.art[0]>=47.99,'Resource label/art protection: '+JSON.stringify(card));
  }
  if (sample.overflow) assert.ok(sample.resources.every(c=>c.art[0]<=49),'Shrink before horizontal scroll');
}
function checkSpans(b) {
  const [upper,lower]=[b.tracks[0],b.tracks.at(-1)];
  const [files,tasks,progress]=b.panels;
  const rows=(u,l)=>u*upper+l*lower+(u+l-1)*b.gap;
  near(files[3],b.cols===3?rows(1,1):b.cols===2?rows(2,2):rows(2,0),'Files span');
  near(tasks[3],b.cols===2?rows(2,0):upper,'Tasks span');
  near(progress[3],b.cols===3?lower:rows(0,2),'Progress span');
  near(tasks[1]+tasks[3]+b.gap,progress[1],'Shared summary seam');
}

export async function exercise({page,btn,dlg,dir,tmp,out,record,screen,settle,bounds,choose}) {
  const db=name=>dlg().getByRole('button',{name,exact:true});
  const item=name=>page.getByRole('menuitem',{name,exact:true});
  const css=async(name,value)=>page.evaluate(([name,value])=>{
    const style=document.documentElement.style;
    if (value) style.setProperty(name,value); else style.removeProperty(name);
  },[name,value]);
  const settings=async(density,text)=>{
    await btn('Settings').click();
    await dlg().getByLabel('Density',{exact:true}).selectOption(density);
    await dlg().getByLabel('Text size',{exact:true}).selectOption(text);
    await db('Save settings').click();
    await dlg().waitFor({state:'hidden'});
  };
  const top=()=>page.locator('#view').evaluate(e=>{e.scrollTop=0;const collection=e.querySelector('.home-section.panel');if(collection)collection.scrollTop=0;});
  const prior=JSON.parse(await fs.readFile(path.join(out,'before.json'),'utf8'));
  assert.deepEqual(record.desk,prior.desk,'Independent rail, panel area, panes and view height');
  for (const [key,b] of Object.entries(record.screens)) {
    const home=record.screens[key.split('-')[0]+'-Home'];
    for (const region of ['cover','nav','heading','search','grid','view','bar']) assert.deepEqual(b[region],home[region],key+' '+region);
    near(b.cover[1],0,'Cover starts at top');
    near(b.search[0],b.grid[0],'Search starts at panel grid');near(b.search[2],b.grid[2],'Search spans panel grid');
    near(b.nav[0]+b.nav[2],b.cover[0]+b.cover[2],'Navigation right edge');
    if (!key.endsWith('Home')) checkSpans(b);
  }

  record.trials=[];
  for (const density of ['Comfortable','Compact']) for (const text of ['Standard','Extra large']) {
    await settings(density,text);
    for (const width of [1920,960,600]) {
      await page.setViewportSize({width,height:900});
      await screen('Home');await top();
      const base=await bounds(), row={width,density,text,base:base.tracks,gap:base.gap};
      const visible=await cards(page);
      checkCards(visible);
      const wide=density==='Comfortable' && text==='Standard' && width===1920;
      const capture=async name=>{
        await page.mouse.move(0,0);
        await page.locator('#view').evaluate(e=>e.focus({preventScroll:true}));
        await page.locator('.home-section.panel').screenshot({path:path.join(out,name+'.png')});
        await top();
      };
      if (wide) await capture('visible-reference');
      if (density==='Compact' && text==='Extra large' && width===600) await capture('constrained-collection');
      row.cards=visible.resources.map(c=>[c.label,c.art[0],c.insets[0]]);
      row.stripScrolls=visible.overflow;
      row.visibleChrome=visible.chrome;row.visiblePanelOverflow=visible.panelOverflow;
      await btn('Hide Resources').click();await top();
      assert.deepEqual((await bounds()).tracks,base.tracks);
      const hidden=await cards(page);
      if (wide) await capture('hidden-reference');
      assert.equal(visible.panelOverflow,0,'Protected visible allocation '+width+'/'+text);
      assert.equal(hidden.panelOverflow,0,'Protected two-row allocation '+width+'/'+text);
      near(hidden.tiles[0][0],hidden.tiles[1][0],'Two-row column-major left edge');
      assert.ok(hidden.tiles[1][1]>hidden.tiles[0][1] && hidden.tiles[2][0]>hidden.tiles[1][0]);
      row.hiddenChrome=hidden.chrome;row.hiddenPanelOverflow=hidden.panelOverflow;
      row.hiddenRowGap=Math.round(hidden.tiles[1][1]-hidden.tiles[0][1]-hidden.tiles[0][3]);
      for (const [family,prop,value,delta] of [['resource','--resource-card-height','130px',12],['project','--project-card-growth','12px',24]]) {
        await css(prop,value);
        const hiddenBounds=await bounds();
        const grownHidden=await cards(page);
        if (wide && family==='project') await capture('hidden-project-plus-12');
        for (let i=0;i<base.tracks.length;i++) near(hiddenBounds.tracks[i]-base.tracks[i],delta,family+' hidden track');
        near(grownHidden.tiles[0][3]-hidden.tiles[0][3],family==='project'?12:0,'Real hidden card');
        near(grownHidden.tiles[1][1]-grownHidden.tiles[0][1]-grownHidden.tiles[0][3],row.hiddenRowGap,'Hidden card gap');
        await btn('Show Resources').click();await top();
        const grown=await cards(page);
        if (wide && family==='resource') await capture('visible-resource-plus-12');
        checkCards(grown);
        near(grown.tiles[0][3]-visible.tiles[0][3],family==='project'?12:0,'Real visible Project');
        near(grown.resources[0].height-visible.resources[0].height,family==='resource'?12:0,'Real Resource');
        for (const key of ['top','header','toProject','betweenSections','resourceHeading','headingToStrip'])
          near(grown.chrome[key],visible.chrome[key],key+' protected clearance');
        assert.deepEqual((await bounds()).tracks,hiddenBounds.tracks);
        const heights={};
        for (const kind of ['Project','Resource']) {
          await screen(kind);
          const b=await bounds();assert.deepEqual(b.tracks,hiddenBounds.tracks);checkSpans(b);
          heights[kind]=b.panels[0][3];
        }
        row[family]={tracks:hiddenBounds.tracks,files:heights,art:grown.resources[0].art[0],inset:grown.resources[0].insets[0]};
        await screen('Home');await btn('Hide Resources').click();await css(prop,null);await top();
        assert.deepEqual(await bounds(),base,'Reversal restores outer rectangles '+width);
      }
      await btn('Show Resources').click();await top();
      assert.deepEqual(await cards(page),visible,'Reversal restores card rectangles and gaps');
      for (const kind of ['Project','Resource']) {
        await screen(kind);
        const reverted=await bounds();assert.deepEqual(reverted.tracks,base.tracks);checkSpans(reverted);
      }
      if (wide) {
        await screen('Home');await css('--resource-art-preferred','74px');
        const artOnly=await cards(page);
        checkCards(artOnly);near(artOnly.resources[0].art[0],74,'Preferred square edit');
        near(artOnly.resources[0].insets[0],22,'Derived inset after square edit');
        assert.deepEqual((await bounds()).tracks,base.tracks);
        await css('--resource-art-preferred',null);await top();assert.deepEqual(await cards(page),visible);
        record.artOnly={side:74,inset:22,tracks:base.tracks};
      }
      record.trials.push(row);
    }
  }
  await settings('Comfortable','Standard');
  await page.setViewportSize({width:1440,height:900});
  await screen('Home');await top();
  const start=await bounds();
  await btn('Future (0)').click();await top();assert.deepEqual(await bounds(),start);
  await btn('Active (6)').click();await btn('New project').click();
  await dlg().getByLabel('Name',{exact:true}).fill('River measurements');
  await db('Create').click();await btn('Active (7)').waitFor();
  await top();assert.deepEqual(await bounds(),start);
  await page.locator('.task-row-steps summary').first().click();await top();
  assert.deepEqual(await bounds(),start);
  await page.locator('.task-row-steps summary').first().click();
  record.content='Empty status, one new Project and opening actual task steps retained all outer rectangles.';

  const commands=page.locator('#capture-bar > button');
  const bar=await commands.evaluateAll(nodes=>nodes.map(n=>({label:n.getAttribute('aria-label'),title:n.title,text:n.innerText.trim(),
    width:n.offsetWidth,height:n.offsetHeight,glyph:n.querySelector('svg').getBoundingClientRect().width,border:getComputedStyle(n).borderTopWidth})));
  assert.deepEqual(bar.map(c=>c.label),['The Oath','Quick Add','Inbox','Log progress','Settings']);
  assert.ok(bar.every(c=>c.label===c.title && !c.text && c.border==='0px'));
  record.bar=bar;
  const nav=page.locator('#routes > button');
  const navSizes=await nav.evaluateAll(nodes=>nodes.map(n=>{
    const s=getComputedStyle(n),r=document.createRange();r.selectNodeContents(n);
    return {width:n.offsetWidth,natural:r.getBoundingClientRect().width+parseFloat(s.paddingLeft)+parseFloat(s.paddingRight)+parseFloat(s.borderLeftWidth)+parseFloat(s.borderRightWidth)};
  }));
  for(const n of navSizes)near(n.width,Math.max(...navSizes.map(n=>n.natural)),'Widest natural peer');
  assert.deepEqual(await nav.allTextContents(),['Home','Workspace','Last File','Presets']);
  assert.equal(await btn('Home').isEnabled(),true);
  await btn('Home').focus();await page.keyboard.press('Enter');
  assert.equal(await btn('Active (7)').count(),1);
  await btn('Presets').focus();await page.keyboard.press('Enter');await page.getByRole('menu',{name:'Presets'}).waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await btn('Presets').evaluate(n=>n===document.activeElement && !n.hasAttribute('aria-current')));
  const search=page.getByRole('combobox',{name:'Search Itacan'});
  assert.equal(await page.locator('.dashboard-context button,.dashboard-context select').count(),0);
  await search.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
  const paint=await search.evaluate(n=>({bg:getComputedStyle(n).backgroundColor,panel:getComputedStyle(document.querySelector('.dashboard-panels .panel')).backgroundColor,
    outline:getComputedStyle(n).outlineStyle,focused:n.matches(':focus-visible')}));
  assert.ok(paint.bg===paint.panel && paint.focused && paint.outline!=='none',JSON.stringify(paint));
  record.navigation={navSizes,paint};
  await top();
  await css('--dashboard-nav-align','start');near((await bounds()).nav[0],start.cover[0],'Navigation alignment edit');
  await css('--dashboard-nav-align',null);assert.deepEqual((await bounds()).nav,start.nav);
  for (const [name,value] of [['--bar-glyph','28px'],['--bar-gap','14px'],['--bar-height','55px']]) {
    await css(name,value);
    const sizes=await commands.evaluateAll(nodes=>{
      const box=nodes[0].getBoundingClientRect();
      return {glyph:nodes[0].querySelector('svg').getBoundingClientRect().width,gap:nodes[1].getBoundingClientRect().left-box.right,
        target:box.width,height:nodes[0].parentElement.offsetHeight};
    });
    assert.deepEqual(sizes,{glyph:name==='--bar-glyph'?28:24,gap:name==='--bar-gap'?14:8,target:36,height:name==='--bar-height'?55:45});
    await css(name,null);
  }
  // Force the bar through its real flex wrap at an ordinary window width.
  await css('--bar-target','150px');await page.setViewportSize({width:520,height:740});
  const wrapped=await bounds();near(wrapped.bar[1],wrapped.view[3],'Wrapped bar/content meet');
  assert.ok(wrapped.bar[3]>300);record.wrapped={height:wrapped.bar[3],view:wrapped.view[3],target:150,width:520};
  await css('--bar-target',null);await page.setViewportSize({width:1440,height:900});
  near((await bounds()).bar[3],45,'Reverted bar');

  const options=page.locator('.search-results');
  async function find(query,yes,no=[]) {
    const field=page.locator('.dashboard-context input');
    await field.fill(query);
    for (const label of yes) await options.getByRole('option').filter({hasText:label}).first().waitFor();
    for (const label of no) assert.equal(await options.getByRole('option').filter({hasText:label}).count(),0,label);
    return field;
  }
  await (await find('Source comparison',['Private reading.md','Shared reading.md','Observations.md'])).press('Escape');
  const tile=btn('Canopy survey');await tile.focus();await page.keyboard.press('Shift+F10');await item('Attach Resource folder').click();
  await dlg().getByLabel('Resource',{exact:true}).selectOption('Literature');await db('Papers').click();await db('Attach folder').click();
  await screen('Project');
  await (await find('Field index',['Resources/Literature/Papers/Field index.md'],['Projects/Soil archive/Field index.md'])).press('Escape');
  const scoped=page.locator('.dashboard-context input');
  await scoped.fill('Private reading');await options.getByText('No matches in this scope.').waitFor();await scoped.press('Escape');
  const field=await find('Source comparison',['Shared reading.md','Observations.md'],['Private reading.md']);
  await field.press('ArrowDown');assert.ok(await field.getAttribute('aria-activedescendant'));await field.press('Enter');
  await page.locator('.desk-rail').waitFor();
  await btn('Workspace').click();await page.locator('.files').waitFor();
  await btn('Last File').click();await page.locator('.desk-rail').waitFor();
  await btn('Home').click();await btn('New project').waitFor();
  await screen('Resource');
  await (await find('Source comparison',['Shared reading.md'],['Observations.md','Private reading.md'])).press('Escape');
  await screen('Home');await tile.click({button:'right'});await item('Detach Resources/Literature/Papers').click();
  await screen('Project');
  await (await find('Source comparison',['Observations.md'],['Shared reading.md','Private reading.md'])).press('Escape');
  await fs.access(path.join(dir,'Resources/Literature/Papers/Shared reading.md'));
  await btn('Settings').click();await db('Editing').click();await dlg().getByLabel('Saving',{exact:true}).selectOption('manual');
  await db('Save settings').click();await dlg().waitFor({state:'hidden'});
  await page.getByRole('option').filter({hasText:'Observations.md'}).dblclick();
  const editor=page.getByRole('textbox',{name:'Markdown source'});
  await page.locator('.desk-rail').waitFor();
  if (!await editor.isVisible()) await btn('Edit').click();
  await editor.fill('Unsaved north transect measurement');
  await btn('Settings').click();await db('Files & Data').click();await db('Switch library').click();
  await dlg().getByRole('heading',{name:'Save your changes?'}).waitFor();await db('Cancel').click();await db('Cancel').click();
  assert.match(await editor.innerText(),/Unsaved north transect/);
  assert.doesNotMatch(await fs.readFile(path.join(dir,'Projects/Canopy survey/Observations.md'),'utf8'),/Unsaved north transect/);
  await btn('Workspace').click();await page.locator('.files').waitFor();
  const dirtyHit=await find('Unsaved north transect',['Observations.md']);
  await dirtyHit.press('ArrowDown');await dirtyHit.press('Enter');
  await editor.waitFor();assert.match(await editor.innerText(),/Unsaved north transect/);
  await btn('Save').click();
  await screen('Home');
  for(const label of ['The Oath','Quick Add','Inbox','Log progress']) {
    await btn(label).focus();await page.keyboard.press('Enter');await dlg().waitFor();
    await db('Close dialog').click();await dlg().waitFor({state:'hidden'});
  }
  await choose(null);await btn('Settings').click();
  await dlg().getByLabel('Text size',{exact:true}).selectOption('Large');
  await db('Files & Data').click();await db('Switch library').click();
  await db('Appearance').click();assert.equal(await dlg().getByLabel('Text size',{exact:true}).inputValue(),'Large');
  const other=path.join(tmp,'Second library');await fs.mkdir(other);await choose(other);await db('Files & Data').click();
  await db('Switch library').click();await dlg().waitFor({state:'hidden'});await btn('Active (0)').waitFor();
  assert.ok(await btn('Workspace').isDisabled() && await btn('Last File').isDisabled());
  assert.equal(await page.locator('html').getAttribute('data-text-size'),'Standard');
  await choose(dir);await btn('Settings').click();await db('Files & Data').click();await db('Switch library').click();
  await btn('Active (7)').waitFor();await dlg().waitFor({state:'hidden'});
  // Use only the disposable second library for a damaged work file.
  const broken='{"version":1,"tasks":BROKEN';
  await fs.writeFile(path.join(other,'itacan-work.json'),broken);
  await choose(other);await btn('Settings').click();await db('Files & Data').click();await db('Switch library').click();
  await page.getByRole('heading',{name:'Library recovery'}).waitFor();
  assert.equal(await page.locator('#capture-bar').isVisible(),false);
  await choose(dir);await btn('Reopen or choose another library').click();await btn('Active (7)').waitFor();
  assert.equal(await fs.readFile(path.join(other,'itacan-work.json'),'utf8'),broken);
  await screen('Project');await page.getByRole('option').filter({hasText:'Observations.md'}).dblclick();
  const grip=page.getByRole('separator',{name:'Workspace rail width'}),desk=page.locator('.desk-grid');
  const positions=()=>desk.locator('.desk-rail,.rail-panels,.panes').evaluateAll(ns=>ns.map(n=>{
    const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];
  }));
  const rail=await page.locator('.desk-rail').boundingBox();
  const divider=await grip.boundingBox();
  await page.mouse.move(divider.x+2,divider.y+50);await page.mouse.down();
  await page.mouse.move(divider.x+2-(rail.width-260),divider.y+50,{steps:10});await page.mouse.up();
  const resized=await positions();near(resized[0][2],260,'Manually narrowed rail');
  await css('--project-card-growth','12px');await css('--resource-card-height','130px');
  assert.deepEqual(await positions(),resized,'Personal desk layout is independent of the dashboard design edit');
  await css('--project-card-growth',null);await css('--resource-card-height',null);
  await btn('Hide workspace rail').click();await btn('Show workspace rail').click();
  assert.deepEqual(await positions(),resized,'Saved narrow rail survives disclosure');
  record.narrowDesk=resized;
  await btn('Settings').click();await dlg().getByLabel('Theme',{exact:true}).selectOption('Classic Dark');await db('Save settings').click();
  await screen('Home');await top();
  record.dark=await page.locator('.dashboard-context input').evaluate(n=>({
    field:getComputedStyle(n).backgroundColor,panel:getComputedStyle(document.querySelector('.dashboard-panels .panel')).backgroundColor,
    current:getComputedStyle(document.querySelector('#routes [aria-current]')).backgroundColor
  }));
  assert.equal(record.dark.field,record.dark.panel);
  assert.notEqual(record.dark.current,record.dark.field);
  record.access='Five idle commands, global and scoped matches including a dirty buffer, attach/detach, dirty-buffer cancellation, cancelled and successful library switches, read-only recovery and return.';
}
