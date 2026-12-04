import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

export async function checks({app,page,btn,top,open,close,snap,settle,results,out,dir}){
  const near=(a,b)=>assert.ok(Math.abs(a-b)<0.6,a+' vs '+b);
  const focused=n=>n.evaluate(e=>document.activeElement===e);
  const dlgButton=name=>btn(name,top());
  const dialogs=page.locator('dialog[open]');
  const base=JSON.parse(await fs.readFile(path.join(out,'before.json'),'utf8'));
  async function display(width,height,density='Comfortable',textSize='Standard'){
    await page.setViewportSize({width,height});
    await page.evaluate(([d,t])=>Object.assign(document.documentElement.dataset,{density:d,textSize:t}),[density,textSize]);
    await settle();
  }
  async function shot(name,whole=false){
    await page.mouse.move(0,0);await settle();
    await (whole?page:top()).screenshot({path:path.join(out,name+'.png')});
  }
  const iconFor={'New project':'windowName',Inbox:'windowInbox',picker:'windowLocation',Statistics:'windowStatistics',
    'Quick Add':'windowQuickAdd',Settings:'windowSettings'};
  for(const [key,w] of Object.entries(results.windows)){
    const [viewport,name]=key.split('-'), gap=viewport==='1440'?16:12;
    assert.equal(w.icon,iconFor[name],key);
    assert.equal(w.radius,'12px');assert.ok(w.close[2]>=28 && w.close[3]>=28);
    assert.equal(w.bodyBorder,'0px');near(w.rule[2],w.contentWidth);near(w.rule[3],1);
    near(w.headerAbove,gap);near(w.headerBelow,gap);
    assert.equal(w.footerPresent,name!=='Statistics');
    if(w.footer){
      near(w.footer[0],w.rule[0]);near(w.footer[2],w.rule[2]);
      near(w.footerAbove,gap);near(w.footerBelow,gap);near(w.footerStroke,1);
      assert.ok(w.footer[1]+w.footer[3]<w.frame[1]+w.frame[3]);
    }
    if(name==='picker') assert.equal(w.returnFocus,'Create note…');
    if(name==='New project') assert.equal(w.focus,'Name');
    if(name==='Inbox') near(w.frame[3],base.windows[key].frame[3]);
  }
  await display(1440,1000);
  await open('New project');
  const name=top().getByLabel('Name',{exact:true});
  assert.ok(await focused(name));
  await name.press('Enter');
  assert.equal(await dialogs.count(),1);
  assert.equal(await name.evaluate(n=>n.validity.valueMissing),true);
  await page.keyboard.press('Shift+Tab');assert.ok(await focused(dlgButton('Close dialog')));
  for(const control of [name,dlgButton('Cancel'),dlgButton('Create')]){
    await page.keyboard.press('Tab');assert.ok(await focused(control));
  }
  await name.fill('West transect');await shot('name-content');
  const nameBox=(await snap()).frame;near(nameBox[2],415);assert.ok(nameBox[3]<300);
  await close();assert.ok(await focused(btn('New project')));
  await open('New project');assert.equal(await top().getByLabel('Name',{exact:true}).inputValue(),'');
  await name.fill('West transect');await name.press('Enter');
  await btn('West transect').waitFor();

  await open('Inbox');await dlgButton('Field notes').click();
  const identity=await top().evaluate(d=>({
    name:document.getElementById(d.getAttribute('aria-labelledby')).textContent,
    description:document.getElementById(d.getAttribute('aria-describedby')).textContent,
    decorative:d.querySelector('.dialog-identity svg').getAttribute('aria-hidden'),
    close:d.querySelector('.dialog-header button').getAttribute('aria-label')
  }));
  assert.deepEqual(identity,{name:'Inbox',description:'Saved items awaiting organisation',decorative:'true',close:'Close dialog'});
  results.accessibleHeader=identity;
  await shot('inbox-allocated',true);
  const ordinary=await snap(),shell=await protectedGeometry(page);
  const priorPanels=JSON.parse(await fs.readFile(path.join(out,'../implementation-5-2/results.json'),'utf8'));
  const prior=priorPanels.separators.original;
  assert.equal(shell.tracks,prior.tracks);near(shell.barHeight,prior.bar[3]);near(shell.panelRule[1],prior.rule[0]);
  assert.equal(shell.panelRule[2],prior.rule[3]+'px '+prior.rule[1]+'px');
  assert.ok(ordinary.footerWidths[0]<ordinary.footer[2]/4);
  const scroll=async(sel)=>{
    const before=await snap(),n=top().locator(sel);
    const extent=await n.evaluate(e=>{e.scrollTop=e.scrollHeight;return {height:e.clientHeight,content:e.scrollHeight,top:e.scrollTop};});
    assert.ok(extent.top>0,sel+' '+JSON.stringify(extent));
    const after=await snap();assert.deepEqual(after.header,before.header);assert.deepEqual(after.footer,before.footer);
    return extent;
  };
  results.scrolling={inboxList:await scroll('.inbox-list')};
  await dlgButton('Files (0)').click();await top().getByText('No captures to show.').waitFor();
  assert.deepEqual((await snap()).frame,ordinary.frame);
  await dlgButton('All (33)').click();

  const metrics=w=>[w.rule[3],w.headerAbove,w.headerBelow,w.footerStroke,w.footerAbove,w.footerBelow];
  results.ruleTrials=[];
  const keys=['header-rule-thickness','header-rule-above','header-rule-below','footer-rule-thickness','footer-rule-above','footer-rule-below'];
  for(const [i,n] of [4,27,22,3,25,29].entries()){
    const key='--dialog-'+keys[i];
    await page.evaluate(([k,v])=>document.documentElement.style.setProperty(k,v+'px'),[key,n]);await settle();
    const w=await snap(), expected=metrics(ordinary);expected[i]=n;
    metrics(w).forEach((value,j)=>near(value,expected[j]));
    assert.deepEqual(w.frame,ordinary.frame);assert.deepEqual(await protectedGeometry(page),shell);
    results.ruleTrials.push({property:key,value:n,edges:metrics(w)});
    await page.evaluate(k=>document.documentElement.style.removeProperty(k),key);await settle();
    metrics(await snap()).forEach((value,j)=>near(value,metrics(ordinary)[j]));
  }
  async function override(el,props){
    await el.evaluate((n,values)=>{for(const [k,v] of Object.entries(values)){
      if(v===null)n.style.removeProperty(k);else n.style.setProperty(k,v);
    }},props);await settle();
  }
  await override(top(),{'--dialog-inline-inset':'28px'});
  const inset=await snap();near(inset.rule[0]-ordinary.rule[0],12);near(inset.footer[2],ordinary.footer[2]-24);
  await override(top(),{'--dialog-inline-inset':null,'--dialog-width':'828px','--dialog-height':'570px'});
  const edited=await snap();near(edited.frame[2],828);near(edited.frame[3],570);
  await override(top(),{'--dialog-width':null,'--dialog-height':null});
  assert.deepEqual((await snap()).frame,ordinary.frame);
  results.adjusted={inset:inset.rule,allocated:edited.frame,protected:shell};
  const glyph=top().locator('.dialog-identity svg');
  await override(top(),{'--dialog-identity-icon-size':'40px'});
  near((await glyph.boundingBox()).width,40);assert.deepEqual(await protectedGeometry(page),shell);
  await override(top(),{'--dialog-identity-icon-size':null});near((await glyph.boundingBox()).width,32);

  await display(600,520,'Compact','Extra large');await dlgButton('Field notes').click();
  await shot('inbox-constrained',true);
  results.scrolling.constrainedList=await scroll('.inbox-list');
  await dlgButton('Field notes').click();
  const capture=top().getByLabel('Captured text');
  await capture.fill('Field notes\nThe eastern canopy was sampled twice.');
  await dlgButton('Create note…').press('Enter');
  await page.getByRole('dialog',{name:'Create note',exact:true}).waitFor();await close();
  assert.ok(await focused(dlgButton('Create note…')));
  assert.match(await top().getByLabel('Captured text').inputValue(),/sampled twice/);
  const row=dlgButton('Field notes');
  await row.press('Shift+F10');await top().getByRole('menuitem',{name:'Create note…',exact:true}).press('Enter');
  await page.getByRole('dialog',{name:'Create note',exact:true}).waitFor();await close();
  assert.ok(await focused(row));
  await dlgButton('Delete').press('Enter');
  await page.getByRole('dialog',{name:'Remove captures?',exact:true}).waitFor();
  assert.equal(await top().locator('.dialog-header-rule').count(),0);
  assert.equal(await top().locator('footer').count(),1);assert.ok(await focused(dlgButton('Cancel')));
  assert.ok(await dlgButton('Remove').evaluate(b=>b.classList.contains('destructive-confirmation')));
  await close();assert.ok(await focused(dlgButton('Delete')));

  await display(960,740);
  await dlgButton('Create note…').press('Enter');await page.getByRole('dialog',{name:'Create note',exact:true}).waitFor();
  const picker=await snap();
  await dlgButton('Canopy survey').click();await dlgButton('Measurements').click();
  await top().getByText('Projects/Canopy survey/Measurements',{exact:true}).waitFor();
  assert.deepEqual((await snap()).frame,picker.frame);
  const chosen=top().getByLabel('Name',{exact:true}),create=dlgButton('Create note');
  assert.equal(await chosen.inputValue(),'Field notes');await create.press('Enter');
  const alert=top().getByRole('alert');await alert.waitFor();
  assert.ok((await alert.innerText()).trim());assert.equal(await dialogs.count(),2);
  assert.equal(await chosen.inputValue(),'Field notes');assert.equal(await top().locator('form').evaluate(f=>f.inert),false);
  assert.equal(await fs.readFile(path.join(dir,'Projects/Canopy survey/Measurements/Field notes.md'),'utf8'),'# Field notes');
  const failed=await snap();assert.deepEqual(failed.frame,picker.frame);assert.deepEqual(failed.footer,picker.footer);
  await shot('nested-filing-error',true);
  await chosen.fill('Paired readings');await create.press('Enter');await page.waitForFunction(()=>document.querySelectorAll('dialog[open]').length===1);
  await dlgButton('All (32)').waitFor();
  assert.match(await fs.readFile(path.join(dir,'Projects/Canopy survey/Measurements/Paired readings.md'),'utf8'),/sampled twice/);
  assert.ok(await top().locator('.inbox-row[aria-pressed=true]').evaluate(n=>n===document.activeElement));
  results.nested={cancelFocus:'Create note…',contextMenuCancel:'Field notes row',destructiveCancel:'Delete',beforeError:picker.body,afterError:failed.body,
    alert:failed.alert,stationaryFooter:failed.footer,successFocus:'current Inbox row',persisted:'Paired readings.md'};
  await close();assert.ok(await focused(btn('Inbox')));

  await display(720,580,'Compact','Extra large');await open('Statistics');
  await top().getByRole('heading',{name:'Notes',exact:true}).waitFor();
  const filters=top().locator('.statistics-filters');
  const filterBox=await filters.boundingBox();
  assert.equal(await top().locator('footer').count(),0);
  results.scrolling.statistics=await scroll('.statistics-grid');
  assert.deepEqual(await filters.boundingBox(),filterBox);
  await dlgButton('7 days').press('Enter');assert.equal(await dlgButton('7 days').getAttribute('aria-pressed'),'true');
  await top().getByLabel('Statistics workspace').selectOption('Projects/Canopy survey');
  await shot('statistics-footerless');await dlgButton('Close dialog').press('Enter');
  await dialogs.waitFor({state:'detached'});assert.ok(await focused(btn('Statistics')));

  await display(1440,1000);await open('Log progress');
  async function reportHeader(){
    const date=top().locator('time[datetime="2026-12-05"]');
    await date.waitFor();
    const b=await date.boundingBox(),title=await top().locator('h2').boundingBox(),line=await top().locator('.dialog-title-line').boundingBox();
    near(b.x+b.width,line.x+line.width);assert.ok(b.x>=title.x+title.width && b.y>=title.y && b.y+b.height<=title.y+title.height+1);
    return {title,date:b};
  }
  results.reportHeaders={edit:await reportHeader()};
  const short=await snap();
  for(const owner of ['Canopy survey','Knowledge','Literature','Explorations','Inspiration']){
    await dlgButton('Add workspace').click();await page.getByRole('dialog',{name:'Add workspace',exact:true}).waitFor();
    await dlgButton(owner).click();await page.waitForFunction(()=>document.querySelectorAll('dialog[open]').length===1);
  }
  await settle();const long=await snap();
  assert.ok(short.frame[3]<long.frame[3]);near(long.frame[3],850);
  results.scrolling.report=await scroll('.report-body');
  await display(600,520,'Compact','Extra large');const capped=await snap();
  near(capped.frame[3],442);assert.ok(capped.footer[1]+capped.footer[3]<520);
  await top().locator('.report-body').evaluate(n=>n.scrollTop=0);await shot('report-metadata');
  results.reportHeaders.constrained=await reportHeader();
  results.contentGrowth={short:short.frame,long:long.frame,constrained:capped.frame};
  await top().getByLabel('Reflection for Projects/Canopy survey').fill('Paired measurements recorded');
  await dlgButton('Save progress').press('Enter');await dialogs.waitFor({state:'detached'});
  await display(1440,1000);await page.locator('.home .progress-panel [data-day="2026-12-05"]').click();
  await top().getByText('Paired measurements recorded',{exact:true}).waitFor();
  results.reportHeaders.view=await reportHeader();
  await dlgButton('Edit progress').press('Enter');await dlgButton('Save progress').waitFor();
  assert.equal(await top().getByLabel('Reflection for Projects/Canopy survey').inputValue(),'Paired measurements recorded');await close();

  await display(1440,1000);await open('Settings');
  const settings=await snap();await dlgButton('Editing').click();assert.deepEqual((await snap()).frame,settings.frame);
  await dlgButton('Files & Data').click();assert.deepEqual((await snap()).frame,settings.frame);
  results.footerModes=await footerModes(top(),settle);await close();
  await open('Quick Add');
  const attach=path.join(dir,'..','Survey log.txt');await fs.writeFile(attach,'Field measurements');
  await app.evaluate(({dialog},p)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[p]});},attach);
  await dlgButton('Choose files').click();await dlgButton('Add files to…').waitFor();await settle();
  const buttons=top().locator('footer button:visible');
  assert.equal(await buttons.count(),3);
  assert.deepEqual(await buttons.allTextContents(),['Clear','Add files to…','Send to Inbox']);
  const sizes=(await snap()).footerWidths;near(sizes[1],sizes[2]);assert.ok(sizes[0]<sizes[1]);
  await shot('quick-add-leading');results.leading={labels:await buttons.allTextContents(),widths:sizes};
  await dlgButton('Clear').click();await dlgButton('Choose files').waitFor();await close();
  await display(390,480,'Comfortable','Extra large');await open('New project');
  const small=await snap();near(small.frame[2],358);assert.ok(small.frame[3]<480 && small.frame[3]>200);
  await close();
  await display(390,480,'Compact','Extra large');await open('Statistics');
  const smallStats=await snap();
  assert.ok(smallStats.body[3]>60);near(smallStats.frame[2],358);
  assert.ok(await top().locator('header').evaluate(n=>n.scrollWidth<=n.clientWidth));
  await dlgButton('Close dialog').press('Enter');await dialogs.waitFor({state:'detached'});
  results.smallViewport={name:small.frame,statistics:smallStats.frame,statisticsBody:smallStats.body};
  results.preservation={dashboardTracks:shell.tracks,panelRule:shell.panelRule,barHeight:shell.barHeight};
}

function protectedGeometry(page){
  return page.evaluate(()=>{
    const one=s=>document.querySelector(s),style=s=>getComputedStyle(one(s));
    const rule=one('.panel-header-rule'),box=rule.getBoundingClientRect();
    return {tracks:style('.dashboard-panels').gridTemplateRows,panelRule:[box.width,box.height,style('.panel-header-rule').margin],
      panelGlyph:one('.panel-identity svg').getBoundingClientRect().width,barHeight:one('#capture-bar').getBoundingClientRect().height,
      barGlyph:one('#capture-bar svg').getBoundingClientRect().width,taskLine:style('.task-row').borderBottomWidth,
      inboxRow:style('.inbox-row').borderBottomWidth,detail:style('.inbox-detail').borderLeftWidth};
  });
}

async function footerModes(dialog,settle){
  const footer=dialog.locator('footer');
  const natural=await footer.evaluate(f=>{
    const peers=[...f.children],gap=parseFloat(getComputedStyle(f).columnGap);
    for(const n of peers)n.style.inlineSize='max-content';
    const widths=peers.map(n=>n.getBoundingClientRect().width);
    for(const n of peers)n.style.removeProperty('inline-size');
    const shell=f.closest('dialog').getBoundingClientRect().width-f.getBoundingClientRect().width;
    return {widths,equal:shell+gap*(peers.length-1)+Math.max(...widths)*peers.length,
      intrinsic:shell+gap*(peers.length-1)+widths.reduce((a,b)=>a+b,0)};
  });
  const modes=[];
  for(const [mode,width] of [['equal',Math.ceil(natural.equal+8)],['intrinsic',Math.round((natural.equal+natural.intrinsic)/2)],['wrap',Math.floor(natural.intrinsic-12)]]){
    await dialog.evaluate((d,w)=>d.style.setProperty('--dialog-width',w+'px'),width);await settle();
    const peers=await footer.locator(':scope > button').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return [r.y,r.width];}));
    assert.equal(new Set(peers.map(b=>b[0])).size>1,mode==='wrap');
    if(mode==='intrinsic')peers.forEach((b,i)=>assert.ok(Math.abs(b[1]-natural.widths[i])<0.6));
    else assert.equal(new Set(peers.map(b=>b[1])).size,1);
    modes.push({mode,width,peers});
  }
  await dialog.evaluate(d=>d.style.removeProperty('--dialog-width'));await settle();return modes;
}
