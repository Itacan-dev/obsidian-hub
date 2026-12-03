import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';

const densities=['Comfortable','Compact'], sizes=['Standard','Large','Extra large'];
const tolerance=1;
function near(actual,expected,label) {
  assert.ok(Math.abs(actual-expected)<=tolerance,label+' measured '+actual+' expected '+expected);
}

// Use rendered border boxes for distances. Include actual overflow and scroll movement.
function geometry() {
  const one=s=>document.querySelector(s);
  const box=e=>{
    const r=e.getBoundingClientRect();
    return [r.left,r.top,r.right,r.bottom].map(n=>+n.toFixed(3));
  };
  const regions=Object.fromEntries(Object.entries({
    canvas:'.dashboard',cover:'.dashboard-cover',nav:'.dashboard > .app-bar',title:'.dashboard-heading',
    h1:'.dashboard-heading h1',subtitle:'.dashboard-heading p',date:'.dashboard-date',search:'.dashboard-context',
    input:'.dashboard-context input',panels:'.dashboard-panels'
  }).map(([k,s])=>[k,box(one(s))]));
  const {cover,nav,title,h1,subtitle,search,panels}=regions;
  const grid=one('.dashboard-panels'), parts=[...grid.querySelectorAll('section.panel')];
  const boxes=parts.map(box), gaps={horizontal:[],vertical:[]};
  for (const [x,y,r,b] of boxes) {
    const right=boxes.filter(q=>q[0]>=r && q[1]<b && q[3]>y);
    // Count adjacent rows. At two columns Home intentionally leaves a slot vacant beside Tasks.
    const nextRow=Math.min(...boxes.filter(q=>q[1]>=b).map(q=>q[1]));
    const below=boxes.filter(q=>q[1]===nextRow && q[0]<r && q[2]>x);
    if(right.length) gaps.horizontal.push(Math.min(...right.map(q=>q[0]))-r);
    if(below.length) gaps.vertical.push(Math.min(...below.map(q=>q[1]))-b);
  }
  const headers=parts.map(panel=>{
    const header=panel.querySelector(':scope > header'),r=box(panel),h=box(header),text=box(header.querySelector('h2'));
    const next=[...panel.children].find(e=>e!==header && e.checkVisibility());
    return {name:header.querySelector('h2').textContent,inset:h[0]-r[0],top:h[1]-r[1],titleTop:text[1]-r[1],
      height:h[3]-h[1],below:box(next)[1]-h[3]};
  });
  const outer=one('#view');
  const scroll=[...grid.querySelectorAll('.scroll-body,.file-list,.tree-rows,.resource-grid,.project-grid')].map(e=>{
    const initial=e.scrollTop,outerY=outer.scrollTop;
    e.scrollTop=initial?0:40;
    const result={name:e.className,viewport:e.clientHeight,content:e.scrollHeight,moved:e.scrollTop!==initial,outerDelta:outer.scrollTop-outerY};
    e.scrollTop=initial;
    return result;
  });
  return {regions,spacing:{coverNav:nav[1]-cover[3],navTitle:title[1]-nav[3],titleSubtitle:subtitle[1]-h1[3],
    titleSearch:search[1]-title[3],searchPanels:panels[1]-search[3],...gaps},headers,scroll,
    columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,overflow:outer.scrollWidth-outer.clientWidth};
}

export async function reviewSpacing({page,theme,out,zoom,settle,size,btn,dlg,close,openLibrary,populated,empty,task}) {
  const dir=path.join(out,theme);
  await mkdir(dir,{recursive:true});
  const matrix=[], stability=[], adjustments=[], windows=[], desk=[], zoomed=[], controls=[], scrolled=[];
  async function preferences(density='Comfortable',textSize='Standard') {
    await page.locator('html').evaluate((e,p)=>Object.assign(e.dataset,p),{density,textSize});
  }
  async function measure() {
    await page.locator('#view').evaluate(e=>e.scrollTop=0);
    await settle();
    return page.evaluate(geometry);
  }
  async function shot(name) {
    await page.mouse.move(0,0);await settle();
    await page.screenshot({path:path.join(dir,name+'.png'),caret:'hide'});
  }
  function check(g,density,where,expectedGap=density==='Comfortable'?12:9,subtitle=4) {
    const s=g.spacing;
    for(const [key,value] of Object.entries({coverNav:12,navTitle:14,titleSubtitle:subtitle,titleSearch:14,searchPanels:expectedGap}))
      near(s[key],value,where+' '+key);
    for(const gap of [...s.horizontal,...s.vertical]) near(gap,expectedGap,where+' panel gap');
    assert.ok(s.vertical.length && (g.columns===1 || s.horizontal.length),where+' adjacent panels');
    assert.ok(g.overflow<=1,where+' horizontal overflow '+g.overflow);
    for(const h of g.headers){
      near(h.inset,15,where+' '+h.name+' inline inset');near(h.top,7,where+' '+h.name+' top inset');
      assert.ok(h.height>=35.99,where+' '+h.name+' header height '+h.height);
      near(h.below,8,where+' '+h.name+' header clearance');
    }
    for(const s of g.scroll) if(s.content>s.viewport+1 && s.viewport>0)
      assert.ok(s.moved && !s.outerDelta,where+' '+s.name+' scroll');
  }
  async function componentDimensions(density,textSize) {
    const m=await page.evaluate(()=>{
      const one=s=>document.querySelector(s), box=e=>e.getBoundingClientRect(), css=e=>getComputedStyle(e);
      const primary=one('.calendar-panel header button'), compact=one('.progress-years button'), row=one('.task-row'),
        target=row.querySelector('.check-target'),entry=row.querySelector('.type-body'),history=one('.progress-row');
      const block=e=>parseFloat(css(e).paddingBlockStart), inline=e=>parseFloat(css(e).paddingInlineStart);
      return {density:document.documentElement.dataset.density, root:css(document.documentElement).fontSize,
        ordinary:[box(primary).height,block(primary),inline(primary),parseFloat(css(primary).gap)],
        compact:[box(compact).height,block(compact),inline(compact),parseFloat(css(compact).gap)],
        title:box(entry).height,checkbox:[box(target).width,box(target).height],taskRow:block(row),historyRow:block(history)};
    });
    assert.deepEqual(m.ordinary.slice(1),[6,12,8]);assert.deepEqual(m.compact.slice(1),[2,8,4]);
    assert.ok(m.ordinary[0]>=36 && m.compact[0]>=24 && m.title>=35);
    assert.equal(m.taskRow,density==='Compact'?4:8);assert.equal(m.historyRow,m.taskRow);
    assert.ok(m.checkbox.every(v=>v>=24));
    return {density,textSize,...m};
  }
  function compare(a,b,label) {
    // Subtitle line metrics differ by its approved supporting/metadata role.
    for(const k of ['canvas','cover','nav','title','date','search','panels','h1','subtitle','input']) {
      const edges=k==='subtitle'?[0,1]:k==='input'?[1,3]:[0,1,2,3];
      for(const i of edges)near(a.regions[k][i],b.regions[k][i],label+' '+k+' edge '+i);
    }
  }
  await size(1920,1280);
  await openLibrary('Choose a folder',empty);
  stability.push({state:'Empty Home',g:await measure()});
  await btn('Literature').click();
  stability.push({state:'Empty Resource',g:await measure()});await btn('Home').click();
  await openLibrary('Empty library',populated);
  await btn('Soil archive').click();stability.push({state:'Empty Project',g:await measure()});await btn('Home').click();
  for(const view of ['Home','Project','Resource']){
    if(view!=='Home'){
      await btn(view==='Project'?'Canopy survey':'Literature').click();
      await page.locator('.workspace-work').waitFor();
      assert.equal(await page.locator('#view').evaluate(e=>e.scrollTop),0,view+' route opens at the top');
    }
    for(const width of (theme==='light'?[1920,1440,1069,1068,754,752]:[1920])){
      await size(width,width===1920?1280:width===1440?900:800);
      for(const density of densities) for(const textSize of sizes){
        await preferences(density,textSize);
        const g=await measure(),label=[view,width,density,textSize].join(' ');
        check(g,density,label);
        if(view==='Home' && width===1920)controls.push(await componentDimensions(density,textSize));
        assert.equal(g.columns,width>1068?3:width>752?2:1,label+' columns');
        if(view!=='Home'){
          const home=matrix.find(row=>row.view==='Home' && row.width===width && row.density===density && row.textSize===textSize);
          compare(home.g,g,label);
        }
        if(width===1920 && textSize==='Standard' && (theme==='light' || density==='Comfortable'))
          await shot(view.toLowerCase()+'-'+density.toLowerCase());
        matrix.push({view,width,density,textSize,g});
      }
    }
    await size(1440,900);await preferences('Compact','Large');
    try{
      await zoom(1.25);
      const g=await measure(),scale=await page.evaluate(()=>devicePixelRatio);
      near(scale,1.25,view+' zoom');assert.ok(scale>1);
      check(g,'Compact',view+' zoom');
      if(zoomed.length)compare(zoomed[0].g,g,view+' zoom alignment');
      zoomed.push({view,scale,g});
    }finally{await zoom(1);}
    await size(1920,1280);await preferences();
    const normal=await measure();
    const initial=stability.find(row=>row.state==='Empty '+view);
    compare(normal,initial.g,view+' empty vs populated');
    const style=async(key,value)=>page.locator('html').evaluate((e,[k,v])=>v?e.style.setProperty(k,v):e.style.removeProperty(k),[key,value]);
    for(const [key,value,gap,subtitle] of [['--panel-gap','20px',20,4],['--title-subtitle-gap','10px',12,10]]){
      try{
        await style(key,value);
        const g=await measure();check(g,'Comfortable',view+' '+key,gap,subtitle);
        adjustments.push({view,key,value,spacing:g.spacing});
      }finally{await style(key,null);}
      compare(normal,await measure(),view+' restored');
    }
    const changes=await page.evaluate(()=>{
      const title=document.querySelector('.dashboard-heading h1'),p=document.querySelector('.dashboard-heading p'),
        tiles=document.querySelector('.resource-grid'),oldTitle=title.textContent,oldSub=p.textContent,
        cards=tiles?[...tiles.children]:[];
      const edges=()=>['.dashboard-heading','.dashboard-context','.dashboard-panels'].map(s=>{
        const {top,bottom}=document.querySelector(s).getBoundingClientRect();return [top,bottom];
      });
      try{
        const before=edges();title.textContent='Short title';p.textContent='';tiles?.replaceChildren();
        const empty=edges();title.textContent='Western sampling station afternoon observations '.repeat(16);
        p.textContent='Seasonal classification and exact daily context '.repeat(16);
        return {before,empty,long:edges(),fits:title.scrollWidth<=title.clientWidth+1 && p.scrollWidth<=p.clientWidth+1};
      }finally{title.textContent=oldTitle;p.textContent=oldSub;if(tiles)tiles.replaceChildren(...cards);}
    });
    assert.deepEqual(changes.before,changes.empty);
    assert.ok(changes.long[1][0]>changes.before[1][0] && changes.fits);
    stability.push({state:view+' content substitution',changes});
    await size(1068,800);
    await page.locator('#view').evaluate(e=>e.scrollTop=360);
    await settle();
    const scrollTop=await page.locator('#view').evaluate(e=>e.scrollTop);
    const g=await page.evaluate(geometry);
    assert.equal(scrollTop,360);
    near(g.regions.nav[1],0,view+' sticky navigation');
    if(scrolled.length)compare(scrolled[0].g,g,view+' at equal scroll position');
    scrolled.push({view,scrollTop,g});
    if(view!=='Home'){
      await btn('Home').click();
      await page.locator('.home-panels').waitFor();
      assert.equal(await page.locator('#view').evaluate(e=>e.scrollTop),0,'Home route opens at the top');
    }
  }
  await size(1440,900);
  for(const [name,opener] of [['task',task],['settings','Settings'],['new-project','New project']]){
    await btn(opener).first().click();
    if(name==='settings'){
      const editing=await dlg().evaluate(d=>{
        const root=document.documentElement, fields=d.querySelectorAll('.settings-fields > .field'), actions=d.querySelector('nav.actions');
        const box=e=>e.getBoundingClientRect();
        const read=()=>({actions:box(actions.children[1]).left-box(actions.children[0]).right,
          related:box(fields[1]).top-box(fields[0]).bottom,groups:box(d.querySelector('.settings-fields')).top-box(actions).bottom,
          caption:box(fields[0].control).top-box(fields[0]).top, button:box(actions.firstElementChild).height});
        const before=read(),edits={};
        for(const [role,value] of [['--action-gap','19px'],['--related-gap','17px'],['--form-group-gap','21px'],['--field-label-gap','13px']]){
          try{root.style.setProperty(role,value);edits[role]=read();}finally{root.style.removeProperty(role);}
        }
        return {before,edits,after:read()};
      });
      assert.deepEqual(editing.after,editing.before);
      for(const [role,expected] of [['--action-gap',{actions:19}],['--related-gap',{related:17}],['--form-group-gap',{groups:21}],['--field-label-gap',{caption:editing.before.caption+5}]]){
        assert.deepEqual(editing.edits[role],{...editing.before,...expected});
      }
      adjustments.push({view:'Settings',...editing});
    }
    for(const [width,height] of [[1440,900],[752,530]]){
      await size(width,height);
      for(const density of densities)for(const textSize of sizes){
        await preferences(density,textSize);await settle();
        const m=await dlg().evaluate(d=>{
          const box=e=>e.getBoundingClientRect(), css=e=>getComputedStyle(e);
          const body=d.querySelector('.dialog-body'),header=d.querySelector('header'),footer=d.querySelector('footer'),control=footer.querySelector('button'),
            input=body.querySelector('input:not([type=checkbox]),select'),close=d.querySelector('.icon-button');
          const last=body.querySelector('.settings-fields') || body;
          return {height:box(d).height,width:box(d).width,inset:box(body).left-box(d).left-parseFloat(css(d).borderLeftWidth),
            before:box(footer).top-box(last).bottom,after:box(control).top-box(footer).top-parseFloat(css(footer).borderTopWidth),
            upper:body.matches('.divided-body')?[box(body).top-box(header.querySelector('.dialog-titles')).bottom,box(body.firstElementChild).top-box(body).top-1]:null,
            footerInline:parseFloat(css(control).paddingInlineStart),command:box(control).height,input:box(input).height,
            close:[box(close).width,box(close).height],footerFits:box(control).bottom<=innerHeight && box(control).top>=0};
        });
        const clearance=density==='Comfortable'?16:12;
        for(const gap of [m.before,m.after,...(m.upper||[])])near(gap,clearance,name+' separator '+density);
        near(m.inset,16,name+' window inset');near(m.footerInline,16,name+' footer padding');
        assert.ok(m.command>=36 && m.input>=36 && m.close.every(v=>v>=28) && m.footerFits,name+' floors');
        windows.push({name,width,height,density,textSize,...{metrics:m}});
        if(width===1440 && density==='Comfortable' && textSize==='Standard')await shot(name);
      }
    }
    await close();await preferences();await size(1440,900);
  }
  // Verify a label margin accepts a pointer and the native checkbox remains a keyboard stop.
  const row=page.locator('.task-row').filter({has:btn(task)}).first();
  const checkBox=row.locator('.check-target input');
  const taskId=await row.getAttribute('data-id');
  const target=page.locator('.task-row[data-id="'+taskId+'"] .check-target');
  const hit=await target.evaluate(e=>{
    const a=e.getBoundingClientRect(),b=e.control.getBoundingClientRect();
    return {width:a.width,height:a.height,nativeWidth:b.width,nativeHeight:b.height,paddingLeft:b.left-a.left};
  });
  assert.ok(hit.width>=24 && hit.height>=24 && hit.paddingLeft>2);
  await target.click({position:{x:1,y:1}});
  const completed=page.locator('.task-list details').filter({has:page.locator('.task-row[data-id="'+taskId+'"]')}).first();
  await completed.locator(':scope > summary').click();
  const checked=target.locator('input');
  assert.ok(await checked.isChecked());await checked.focus();await checked.press('Space');
  await checkBox.waitFor();assert.equal(await checkBox.isChecked(),false);
  controls.push({checkbox:hit});
  await btn('Canopy survey').click();
  await page.getByRole('option').filter({hasText:'Observations.md'}).dblclick();
  await page.locator('.reading-title').waitFor();
  for(const density of densities)for(const textSize of sizes){
    await preferences(density,textSize);await settle();
    const r=await page.locator('.rail-panels .work-panel').evaluate(e=>({
      inset:getComputedStyle(e).paddingInlineStart,width:e.closest('.desk-rail').clientWidth,
      scroll:e.querySelector('.task-list').scrollHeight>e.querySelector('.task-list').clientHeight
    }));
    assert.equal(r.inset,'12px');assert.ok(r.scroll);desk.push({density,textSize,...r});
  }
  await preferences();await shot('desk');
  await page.locator('.tabs [aria-pressed=true]').click({button:'right'});
  await page.getByRole('menuitem',{name:'Split right'}).click();
  await page.getByRole('separator',{name:'Resize document split'}).press('ArrowRight');
  await page.getByRole('separator',{name:'Workspace rail width'}).press('ArrowLeft');
  const readLayout=async()=>JSON.parse(await readFile(path.join(populated,'itacan-work.json'),'utf8')).lastLayout;
  await settle();
  const saved=await readLayout();
  assert.ok(saved.railWidth>0 && saved.split);
  for(const density of densities)for(const textSize of sizes){
    await preferences(density,textSize);await settle();
    const panes=await page.locator('.pane').evaluateAll(nodes=>nodes.map(e=>e.clientWidth));
    const stored=await readLayout();
    assert.equal(stored.railWidth,saved.railWidth);assert.deepEqual(stored.split,saved.split);
    if(desk.at(-1).panes)assert.deepEqual(desk.at(-1).panes,panes);
    desk.push({density,textSize,panes,railWidth:stored.railWidth,split:stored.split});
  }
  await writeFile(path.join(dir,'geometry.json'),JSON.stringify({theme,matrix,stability,adjustments,windows,desk,zoomed,controls,scrolled},null,2)+'\n');
  console.log(theme,matrix.length,'dashboard and',windows.length,'modal measurements passed');
}
