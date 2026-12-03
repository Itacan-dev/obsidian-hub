import assert from 'node:assert/strict';

export async function reviewIcons({page,fs,path,out,theme,btn,db,dlg,close,task,size,settle,openLibrary,populated,project}) {
  const mode=process.env.ITACAN_ICON_TRIAL || 'approved';
  if(mode!=='approved' && theme==='light')return;
  const dir=path.join(out,mode,theme);
  await fs.mkdir(dir,{recursive:true});
  const baseline=mode==='before', review=mode==='approved', images=review || baseline;
  const state={},trials=[],matrix=[];
  const loc=s=>page.locator(s).first();
  const roles={command:16,'compact-command':14,object:17,disclosure:14};
  const trialSize={command:14,'compact-command':12,object:15,disclosure:12};
  async function measure(control,index=0) {
    return control.evaluate((e,index)=>{
      const svg=e.querySelectorAll('svg')[index],path=svg?.querySelector('path');
      const style=getComputedStyle(e), rect=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(v=>Math.round(v*100)/100);};
      const g=svg && rect(svg), t=rect(e), st=path && getComputedStyle(path),m=path?.getScreenCTM(),b=path?.getBBox();
      const text=[...e.childNodes].find(n=>n.textContent.trim() && n.nodeName!=='svg');
      let range;
      if(text){const r=new Range();r.selectNodeContents(text);range=rect(r);}
      return {intent:svg?.dataset.intent,role:svg?.dataset.iconRole,path:path?.getAttribute('d'),glyph:g,target:t,box:b && [b.x,b.y,b.width,b.height],
        effective:st && parseFloat(st.strokeWidth)*Math.hypot(m.a,m.b),units:st?.strokeWidth,cap:st?.strokeLinecap,join:st?.strokeLinejoin,
        grid:svg?.getAttribute('viewBox'),hidden:svg?.getAttribute('aria-hidden'),fill:st?.fill,stroke:st?.stroke,color:svg && getComputedStyle(svg).color,
        offset:g && [0,1].map(k=>+(g[k]+g[k+2]/2-t[k]-t[k+2]/2).toFixed(2)),gap:range && g && range[0]>=g[0]+g[2]?+(range[0]-g[0]-g[2]).toFixed(2):null,
        text:range?.slice(2),label:e.getAttribute('aria-label')||e.textContent,title:e.title,disabled:e.disabled,expanded:e.getAttribute('aria-expanded'),pressed:e.getAttribute('aria-pressed'),
        padding:style.padding,font:style.font,outline:style.outlineWidth,focus:e.matches(':focus-visible'),tab:e.tabIndex};
    },index);
  }
  async function snap(name,control){
    if(review && (theme==='dark'||name==='home')) {
      const file=path.join(dir,name+'.png');if(control)await control.screenshot({path:file});else await page.screenshot({path:file});
    }
  }
  async function capture(name,control,index=0){
    await control.waitFor();await settle();
    const r=await measure(control,index);state[name]=r;
    r.ax=await control.ariaSnapshot();
    if(!baseline){
      assert.ok(r.path && r.path!=='undefined',name);
      assert.equal(r.glyph[2],roles[r.role],name);assert.equal(r.glyph[3],roles[r.role],name);
      assert.equal(r.units,'2px');assert.equal(r.grid,'0 0 24 24');assert.equal(r.hidden,'true');assert.equal(r.cap,'round');assert.equal(r.join,'round');assert.equal(r.fill,'none');assert.equal(r.stroke,r.color);
      assert.ok(Math.abs(r.effective-roles[r.role]/12)<0.001,name);
      if(name==='tab-close'||name==='dismiss'||name.startsWith('rail-')||name.startsWith('period-')||name==='sort')assert.ok(r.offset.every(v=>Math.abs(v)<=1),name);
    }
    if(images){
      const shape=control.locator('svg').nth(index);
      await (await shape.count()?shape:control).screenshot({path:path.join(dir,'glyph-'+name+'.png')});
    }
    return r;
  }
  async function trial(name,control,index=0){
    if(!review || theme!=='dark')return;
    const before=await measure(control,index);
    for(const [prop,value] of [['--icon-'+before.role+'-size',trialSize[before.role]+'px'],['--icon-stroke-width','1.65']]){
      const root=page.locator('html'), old=await root.evaluate((e,p)=>e.style.getPropertyValue(p),prop);
      const frozen=()=>page.evaluate(()=>Object.fromEntries(['input[type=checkbox]','.check-target','.divider','.heat-day','.stat-card','.stat-ring','.stat-bars'].map(s=>{
        const e=document.querySelector(s);if(!e)return [s,null];
        const c=getComputedStyle(e);return [s,[c.width,c.height,c.borderWidth,c.appearance,c.backgroundColor,c.backgroundImage,c.maskImage]];
      })));
      const others=()=>page.evaluate(role=>[...document.querySelectorAll('svg[data-icon-role]')].filter(s=>s.dataset.iconRole!==role && s.checkVisibility()).map(s=>[s.dataset.intent,s.getBoundingClientRect().width]),before.role);
      const guards=await frozen(),unrelated=await others();let changed;
      try{
        await root.evaluate((e,[p,v])=>e.style.setProperty(p,v),[prop,value]);changed=await measure(control,index);
        assert.equal(changed.glyph[2],prop.endsWith('size')?parseInt(value):before.glyph[2]);
        assert.equal(changed.glyph[3],changed.glyph[2]);assert.ok(Math.abs(changed.effective-changed.glyph[2]*parseFloat(changed.units)/24)<.001);
        assert.deepEqual(await others(),unrelated);
        assert.deepEqual(await frozen(),guards);
        for(const k of ['font','padding','outline','label','tab','disabled','pressed','expanded','text','gap'])assert.deepEqual(changed[k],before[k],name+' '+k);
        if(prop.endsWith('width') || !before.text || name==='property')assert.deepEqual(changed.target.slice(2),before.target.slice(2),name+' target');
      }finally{
        await root.evaluate((e,[p,v])=>v?e.style.setProperty(p,v):e.style.removeProperty(p),[prop,old]);
      }
      const restored=await measure(control,index);assert.deepEqual(restored,before,name+' restore');
      trials.push({name,prop,value,before,changed,restored,guards,unrelated});
    }
  }
  async function save(){
    await fs.writeFile(path.join(dir,'measurements.json'),JSON.stringify({state,trials,matrix},null,2));
  }
  try{
    await size(1440,900);await openLibrary('Choose a folder',populated);
    await btn(task).first().waitFor();await settle();await snap('home');
    const add=btn('Add task').first();await capture('add',add);await trial('add',add);
    await capture('new-project',btn('New project'));
    const prev=btn('Previous year'),next=btn('Next year');
    await capture('period-previous',prev);await capture('period-next',next);await trial('period',prev);
    assert.ok(await next.isDisabled());await prev.press('Enter');assert.ok(await next.isEnabled());await next.click();assert.ok(await next.isDisabled());
    await page.locator('html').evaluate(e=>e.dataset.density='Compact');
    await snap('period',loc('.progress-years'));
    await page.locator('html').evaluate(e=>e.dataset.density='Comfortable');
    if(review){
      for(const density of ['Comfortable','Compact'])for(const textSize of ['Standard','Large','Extra large'])for(const accent of ['Theme default','Blue']){
        await page.locator('html').evaluate((e,s)=>Object.assign(e.dataset,s),{density,textSize,accent});
        const a=await measure(add),b=await measure(prev);assert.equal(a.glyph[2],16);assert.equal(b.glyph[2],14);assert.ok(b.target[2]>=24 && b.target[3]>=24);
        await add.hover();
        const hover=await add.evaluate(e=>{
          const style=getComputedStyle(e), swatch=document.createElement('span');
          swatch.style.color='var(--accent-text)';e.append(swatch);
          try{return {expected:getComputedStyle(swatch).color,stroke:getComputedStyle(e.querySelector('path')).stroke,background:style.backgroundColor};}
          finally{swatch.remove();}
        });
        assert.equal(hover.stroke,hover.expected);
        matrix.push({density,textSize,accent,add:a,period:b,hover});
        await page.mouse.move(0,0);
      }
      await size(752,800);await add.focus();await add.press('Shift+Tab');await page.keyboard.press('Tab');assert.ok((await measure(add)).focus);await snap('narrow-focus');
      await size(1440,900);await page.locator('html').evaluate(e=>Object.assign(e.dataset,{density:'Comfortable',textSize:'Standard',accent:'Theme default'}));
    }
    if(review && theme==='dark'){await btn('Statistics').click();await trial('statistics close',db('Close dialog'));await close();}
    await btn(task).first().click();await db('Start date').waitFor();await snap('task');const property=db('Start date');
    await capture('calendar',property);await trial('property',property);await capture('closed',property,1);await trial('disclosure',property,1);
    await capture('flag',db('Set importance'));await capture('repeat',db('Repeat task'));await capture('description',db('Description'));
    const dismiss=db('Close dialog');await capture('dismiss',dismiss);await trial('dismiss',dismiss);
    await property.press('Enter');assert.equal(await property.getAttribute('aria-expanded'),'true');await snap('expanded');await capture('open',property,1);
    if(!baseline)assert.equal(state.open.intent,'discloseOpen');
    await page.keyboard.press('Escape');assert.equal(await property.getAttribute('aria-expanded'),'false');
    await property.click();await db('Description').click();assert.equal(await property.getAttribute('aria-expanded'),'false');
    const location=loc('.task-preview > button');await capture('task-folder',location);await trial('task-location',location);
    await location.click();await capture('picker-folder',db('Samples'));await trial('picker-folder',db('Samples'));await db('Samples').click();
    await db('Choose').click();await page.waitForFunction(()=>document.querySelector('.task-preview > button')?.textContent.endsWith('/Samples'));
    if(!baseline)await capture('changed-location',location);
    await db('Save').click();await dlg().waitFor({state:'hidden'});
    await btn(task).first().click();await db('Start date').waitFor();
    assert.equal(await db('Start date').getAttribute('aria-expanded'),'false');
    assert.ok((await location.innerText()).endsWith('/Samples'));
    if(!baseline)assert.equal(await location.locator('svg').getAttribute('data-intent'),'folder');
    await close();
    await btn('Quick Add').click();await dlg().getByLabel('Capture text').fill('Review specimen append');await snap('quick-add');
    await capture('quick-task',db('Create task…'));await capture('quick-create',db('Create note…'));await capture('append',db('Add to note…'));
    await db('Add to note…').click();await db('Canopy survey').click();await db('Observations.md').click();await db('Add to note').click();
    await page.waitForFunction(()=>document.querySelector('.capture-editor textarea')?.value==='');
    assert.match(await fs.readFile(path.join(populated,project,'Observations.md'),'utf8'),/Review specimen append/);await close();
    await btn('Canopy survey').click();await loc('.files .file-row').waitFor();await snap('project');
    const sort=btn('Sort by');await capture('sort',sort);await trial('sort',sort);await sort.press('Enter');
    const firstName=loc('.files .file-name');
    await page.getByRole('menuitemradio',{name:'Name · Descending'}).click();
    assert.equal(await firstName.innerText(),'Samples');
    await sort.click();await page.getByRole('menuitemradio',{name:'Name · Ascending'}).press('Enter');
    assert.equal(await firstName.innerText(),'Archive');
    await capture('new-note',btn('New note'));assert.ok(await btn('New note').isDisabled());await capture('new-folder',btn('New folder').first());
    await btn('New folder').first().click();await page.getByLabel('Item name').press('Escape');
    await page.getByRole('option').filter({hasText:'Samples'}).dblclick();await btn('New note').click();await page.getByLabel('Item name').press('Escape');
    await page.getByRole('option').filter({hasText:'Notebook.md'}).dblclick();await loc('.reading-title').waitFor();
    const rail=loc('.rail-toggle');await capture('rail-hide',rail);await rail.press('Enter');await capture('rail-show',rail);await rail.click();
    const folder=btn('Samples').last(),expand=btn('Expand Samples');
    if(await expand.count())await expand.press('Enter');
    const collapse=btn('Collapse Samples');await capture('tree-down',collapse);await trial('tree disclosure',collapse);
    await capture('tree-right',btn('Expand Archive'));await capture('folder',folder);await trial('folder',folder);
    await capture('note',btn('Notebook.md').first());await trial('note',btn('Notebook.md').first());
    await capture('file',btn('Field.jpg').first());await trial('file',btn('Field.jpg').first());
    await snap('tree',loc('.desk-rail'));
    const tabClose=loc('.tab-close');await capture('tab-close',tabClose);await trial('tab-close',tabClose);await snap('desk');
    await collapse.click();await btn('Expand Samples').waitFor();await tabClose.press('Enter');await tabClose.waitFor({state:'hidden'});
    if(!baseline){
      for(const [key,expected] of Object.entries({dismiss:[28,28],'tab-close':[24,24],'rail-hide':[26,26],sort:[41,36]}))assert.deepEqual(state[key].target.slice(2),expected,key);
      assert.equal(state.calendar.gap,8);assert.equal(state.add.gap,8);
    }
    console.log('PASS',mode,theme,Object.keys(state).length,'production observations,',trials.length,'reversible CSS checks,',matrix.length,'preference combinations');
  }finally{await save();}
}
