import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {icons} from 'lucide';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {samplePdf} from '../../../test/sample-pdf.mjs';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';

// Each section creates a separate disposable library and profile. Run from Itacan after npm run build.
const section=process.argv[2] || 'visual';
assert.ok(['visual','navigation','operations','reorder'].includes(section));
const out=import.meta.dirname, temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-f1-'));
const dir=path.join(temp,'Field library'), project='Projects/Forest survey',resource='Resources/Research';
const field=project+'/Fieldwork',chain=['Fieldwork','Seasons','Autumn','Observations'];
const longName='Long-term monitoring at the northern boundary',longFile='Long-term canopy observations and seasonal changes at the northern boundary.md';
const attached=resource+'/Papers', second=resource+'/Methods/Papers',empty=project+'/Empty';
const result={section,checks:[],screens:{}};let run;
const receipt=(name,details=true)=>{result.checks.push({name,details});console.log(name);};
try {
  await fs.mkdir(dir);
  const library=await openLibrary(dir,true),work=new LibraryWork(library);
  const categories=await work.command('category','save',{name:'Field studies',folders:[]});
  await work.command('category','create-project',{name:'Forest survey',categoryId:categories.projectCategories[0].id});
  for (const owner of [project,resource]){
    for (const branch of ['Empty',chain.join('/'),longName,'Reading room/Station'])
      await fs.mkdir(path.join(dir,owner,branch),{recursive:true});
    for(const folder of ['',chain.join('/'),longName,'Reading room']){
      const base=path.join(dir,owner,folder);
      for (const name of ['Survey notes.md',longFile,'Station.md']) await fs.writeFile(path.join(base,name),'# Seasonal comparison\nDetailed monitoring notes.');
      await fs.writeFile(path.join(base,'Readings.csv'),'station,canopy\nNorth,47\n');
      await fs.writeFile(path.join(base,'Survey archive.bin'),'Survey packet');
      await fs.writeFile(path.join(base,'Sampling protocol.pdf'),samplePdf());
      await fs.copyFile('assets/project.jpg',path.join(base,'Canopy.jpg'));
    }
  }
  for (const doorway of [attached,second]){
    await fs.mkdir(path.join(dir,doorway,'Methods'),{recursive:true});
    await fs.writeFile(path.join(dir,doorway,'Methods','Reference notes.md'),'# Reference notes');
    await work.command('workspace','attach',{project,folder:doorway});
  }
  await work.command('settings','save',{theme:'Classic Light',textSize:'Standard',density:'Comfortable'});
  const disk=async()=>JSON.parse(await fs.readFile(path.join(dir,'itacan-work.json'),'utf8'));
  run=await desktop(temp,dir);
  const {app,page,button}=run,panel=page.locator('.workspace-work .files'),rail=page.locator('.desk-rail');
  const root=page.locator('.tree-rows[role=tree]:visible'),item=p=>root.locator('[data-tree-path="'+p+'"]');
  const label=p=>root.locator('[data-folder="'+p+'"],[data-path="'+p+'"]').first();
  const listing=p=>panel.locator('.file-row[data-path="'+p+'"]'),toggle=p=>item(p).locator('[data-toggle]');
  const paint=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const active=()=>page.evaluate(()=>document.activeElement?.closest('[data-tree-path]')?.dataset.treePath||null);
  const current=()=>panel.locator('.file-tree [aria-current=location]').first().evaluate(n=>n.dataset.treePath||n.dataset.folder);
  async function until(fn,message){const end=Date.now()+6500;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,40));}throw Error(message);}
  async function attr(node,name,value){await until(async()=>await node.getAttribute(name)===value,'Expected '+name+' = '+value+' on '+node);}
  async function focused(p){await until(async()=>await active()===p,'Expected focused tree row '+p);}
  async function route(p){await until(async()=>await current()===p,'Expected current '+p);}
  async function ws(owner){
    if(!await page.locator('.home').count())await button('Home').click();
    await page.locator('.collection-card[data-path="'+owner+'"]').click();await item(owner+'/Empty').waitFor();
    await panel.locator('.file-tree [data-folder="'+owner+'"]').click();await route(owner);
  }
  async function listEnter(p){await listing(p).dblclick();await route(p);}
  async function deep(owner){let p=owner;for(const name of chain){p+='/'+name;await listEnter(p);}return p;}
  async function settings(theme,density,size){
    await button('Settings').click();await run.action('Appearance').click();
    for(const [name,value] of [['Theme',theme],['Density',density],['Text size',size]]){
      await run.dialog().getByLabel(name,{exact:true}).selectOption(value);
    }
    await run.action('Close dialog').click();await paint();
  }
  async function expand(open){
    await button((open?'Expand':'Collapse')+' Files').click();
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));await paint();
  }
  async function capture(name,area=panel){
    await paint();await area.screenshot({path:path.join(out,name+'.png')});
    result.screens[name]=await area.evaluate(n=>{
      const box=n=>{if(!n)return null;const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(v=>+v.toFixed(2));};
      const tree=n.querySelector('[role=tree]'),p=n.querySelector('.folder-browser');
      return {viewport:[innerWidth,innerHeight],area:box(n),tree:box(tree),browser:box(p),layout:p?.dataset.layout,
        rows:[...tree.querySelectorAll('[role=treeitem]')].map(row=>{
          const label=row.querySelector('.tree-label'),action=label.closest('.tree-entry'),slot=row.querySelector('[data-toggle],.tree-disclosure-space'),style=getComputedStyle(row);
          const range=document.createRange();range.selectNodeContents(label);
          return {path:row.dataset.treePath,level:+row.getAttribute('aria-level'),expanded:row.getAttribute('aria-expanded'),current:row.getAttribute('aria-current')||action.getAttribute('aria-current'),
            box:box(row),slot:box(slot),glyph:box(action.querySelector('svg')),toggleGlyph:box(slot?.querySelector('svg')),text:box(label),label:label.textContent,origin:row.querySelector('.tree-origin')?.textContent,
            renderedTextWidth:+range.getBoundingClientRect().width.toFixed(2),scrollWidth:label.scrollWidth,clientWidth:label.clientWidth,background:style.backgroundColor,radius:style.borderRadius,outline:style.outlineWidth,focus:row===document.activeElement,
            gap:getComputedStyle(action).columnGap,icon:action.querySelector('svg')?.getAttribute('class'),intent:action.querySelector('svg')?.dataset.intent,handle:box(row.querySelector('[data-reorder]'))};
        })};
    });
  }
  async function context(p){await item(p).focus();await page.keyboard.press('Shift+F10');const m=page.getByRole('menu').last();await m.waitFor();return m;}
  async function key(p,k){await item(p).focus();await page.keyboard.press(k);await paint();}
  await page.setViewportSize({width:1440,height:940});

  if(section==='visual'){
    for(const [scheme,theme] of [['light','Classic Light'],['dark','Classic Dark']]){
      await page.setViewportSize({width:1440,height:940});await settings(theme,'Comfortable','Standard');await ws(project);
      await label(field).hover();await capture(scheme+'-project-root');
      const destination=await deep(project);await label(field).hover();await capture(scheme+'-project-deep');
      const measured=result.screens[scheme+'-project-deep'].rows,branch=measured.find(x=>x.path===field),leaf=measured.find(x=>x.path===destination);
      assert.equal(branch.box[3],32);assert.equal(branch.slot[2],24);assert.equal(branch.slot[3],32);
      assert.equal(branch.toggleGlyph[2],14);assert.equal(branch.glyph[2],17);assert.equal(branch.gap,'6px');assert.equal(leaf.slot[2],24);
      assert.equal(leaf.box[0],branch.box[0]);assert.equal(leaf.box[2],branch.box[2]);
      receipt(scheme+' row, glyph, slot and full-row geometry',{branch:branch.box,leaf:leaf.box,indent:(leaf.slot[0]-branch.slot[0])/3});
      if(scheme==='light'){
        const calibration=await root.evaluate((tree,{field,destination})=>{
          const lookup=p=>tree.querySelector('[data-tree-path="'+CSS.escape(p)+'"]');
          const parent=lookup(field),deep=lookup(destination);
          const measure=()=>{
            const glyph=parent.querySelector('[data-toggle] svg').getBoundingClientRect();
            const next=parent.nextElementSibling,guide=getComputedStyle(next,'::after');
            const row=getComputedStyle(parent),entry=getComputedStyle(parent.querySelector('[data-folder]'));
            return {height:parent.offsetHeight,indent:(deep.querySelector('.tree-disclosure-space').getBoundingClientRect().x-parent.querySelector('[data-toggle]').getBoundingClientRect().x)/3,
              target:parent.querySelector('[data-toggle]').offsetWidth,guideWidth:parseFloat(guide.width),guideColor:guide.backgroundColor,
              guideDelta:next.getBoundingClientRect().x+parseFloat(guide.left)+parseFloat(guide.width)/2-glyph.x-glyph.width/2,
              radius:row.borderTopLeftRadius,rowInset:row.paddingInlineStart,labelInset:entry.paddingInlineStart,gap:entry.gap,
              hover:row.backgroundColor,current:getComputedStyle(deep).backgroundColor,buttons:[...parent.querySelectorAll('button')].map(b=>getComputedStyle(b).backgroundColor)};
          };
          const original=tree.getAttribute('style'),before=measure();
          try{
            for(const [key,value] of Object.entries({'row-height':'40px','indent':'22px','indent-constrained':'19px','disclosure-width':'30px','guide-width':'3px','guide-color':'rgb(110, 82, 52)','row-radius':'9px','row-inset':'7px','label-inset':'8px','name-gap':'10px','hover':'rgb(123, 123, 123)','current':'rgb(99, 99, 99)'}))tree.style.setProperty('--tree-'+key,value);
            return {before,trial:measure()};
          }finally{if(original===null)tree.removeAttribute('style');else tree.setAttribute('style',original);}
        },{field,destination});
        assert.ok(Math.abs(calibration.before.guideDelta)<1);assert.ok(Math.abs(calibration.trial.guideDelta)<1);
        assert.equal(calibration.trial.height,40);assert.ok([22,19].includes(calibration.trial.indent));assert.equal(calibration.trial.target,30);
        assert.equal(calibration.trial.guideWidth,3);assert.equal(calibration.trial.current,'rgb(99, 99, 99)');assert.equal(calibration.trial.radius,'9px');
        assert.equal(calibration.trial.rowInset,'7px');assert.equal(calibration.trial.labelInset,'8px');assert.equal(calibration.trial.gap,'10px');
        assert.equal(await item(field).evaluate(n=>n.offsetHeight),32);receipt('Temporary tree calibration and parent-guide alignment; all inline overrides removed',calibration);
      }
      await expand(true);await label(attached).click();await route(attached);await capture(scheme+'-project-expanded-attachments');
      const wide=result.screens[scheme+'-project-expanded-attachments'].rows;
      assert.equal((wide.find(r=>r.path===destination).slot[0]-wide.find(r=>r.path===field).slot[0])/3,16);
      await expand(false);await label(empty).click();await route(empty);await panel.getByText('This folder is empty.').waitFor();await capture(scheme+'-empty');
      await ws(resource);await deep(resource);await capture(scheme+'-resource');
      await expand(true);await page.setViewportSize({width:620,height:760});await settings(theme,'Compact','Extra large');await paint();
      const long=resource+'/'+longName;await key(long,'ArrowUp');await page.keyboard.press('ArrowDown');await focused(long);
      await capture(scheme+'-constrained-focus',panel.locator('.file-tree'));
      await page.screenshot({path:path.join(out,scheme+'-constrained-viewport.png')});
      const wrapped=result.screens[scheme+'-constrained-focus'].rows.find(x=>x.path===long);assert.ok(wrapped.box[3]>32);assert.ok(wrapped.focus);
      receipt(scheme+' enlarged constrained focus',{box:wrapped.box,label:wrapped.text,outline:wrapped.outline});
      await expand(false);await page.setViewportSize({width:1440,height:940});await settings(theme,'Comfortable','Standard');
      await ws(project);await label(project+'/Reading room').click();await route(project+'/Reading room');
      await listing(project+'/Reading room/Survey notes.md').press('Enter');await rail.waitFor();
      const reading=project+'/Reading room';if(await item(reading).getAttribute('aria-expanded')!=='true')await toggle(reading).click();
      await item(reading+'/Survey notes.md').waitFor();await capture(scheme+'-desk',page.locator('.desk'));
      const docs=result.screens[scheme+'-desk'].rows;assert.equal(docs.find(r=>r.path===reading+'/Survey notes.md').label,'Survey notes');
      assert.notEqual(docs.find(r=>r.path===reading+'/Station.md').label,docs.find(r=>r.path===reading+'/Station').label);
      for(const [name,icon] of [['Survey notes.md','NotebookText'],['Canopy.jpg','FileImage'],['Sampling protocol.pdf','FileType'],['Readings.csv','FileSpreadsheet'],['Survey archive.bin','File']]){
        const svg=await item(reading+'/'+name).locator('.tree-entry svg').evaluate(n=>[...n.children].map(c=>[c.localName,Object.fromEntries([...c.attributes].map(a=>[a.name,a.value]))]));
        assert.deepEqual(svg,icons[icon],name+' Lucide geometry');
      }
      const bin=reading+'/Survey archive.bin';await key(bin,'Enter');const menu=page.getByRole('menu').last();await menu.waitFor();
      assert.deepEqual(await menu.getByRole('menuitem').allTextContents(),['Show in system explorer','Copy path']);await page.keyboard.press('Escape');await focused(bin);
      receipt(scheme+' five original glyphs, collision disambiguation and supported actions for an ordinary file');
      const document=reading+'/'+longFile;await key(document,'ArrowDown');await page.keyboard.press('ArrowUp');await focused(document);
      await capture(scheme+'-desk-focused-name',rail);
      const focusedDocument=result.screens[scheme+'-desk-focused-name'].rows.find(r=>r.path===document);
      assert.ok(focusedDocument.box[3]>32);assert.ok((await item(document).getAttribute('aria-description')).includes(longFile));
      await button('Workspace').click();await panel.waitFor();
    }
  }
  if(section==='navigation'){
    await ws(project);
    const rootHeading=panel.locator('.file-tree [data-folder="'+project+'"]');await rootHeading.focus();await page.keyboard.press('Tab');
    assert.ok(await active());assert.equal(await root.locator('[tabindex="0"]').count(),1);
    await page.keyboard.press('Tab');assert.equal(await active(),null);await page.keyboard.press('Shift+Tab');assert.ok(await active());
    await key(field,'ArrowRight');await attr(item(field),'aria-expanded','true');await focused(field);
    await page.keyboard.press('ArrowRight');await focused(field+'/Seasons');await page.keyboard.press('ArrowLeft');await focused(field);
    await page.keyboard.press('ArrowLeft');await attr(item(field),'aria-expanded','false');
    await page.keyboard.press('Home');assert.equal(await active(),await root.locator('[role=treeitem]').first().getAttribute('data-tree-path'));
    await page.keyboard.press('End');assert.equal(await active(),await root.locator('[role=treeitem]').last().getAttribute('data-tree-path'));
    await page.keyboard.press('ArrowUp');const prior=await active();await page.keyboard.press('ArrowDown');assert.notEqual(prior,await active());await route(project);
    await key(empty,'Enter');await route(empty);assert.equal(await item(empty).getAttribute('aria-expanded'),null);
    assert.equal(await item(empty).locator('button[data-toggle],.tree-disclosure-space[tabindex]').count(),0);
    receipt('Tab, Shift+Tab, arrows, Home, End and Enter separate focus, disclosure and navigation');
    await rootHeading.click();await route(project);await toggle(project+'/Reading room').click();
    const destination=await deep(project);for(const index of [1,2,3])await attr(item(project+'/'+chain.slice(0,index).join('/')),'aria-expanded','true');
    await attr(item(project+'/Reading room'),'aria-expanded','true');
    await toggle(field).click();await attr(item(field),'aria-expanded','false');assert.equal(await item(destination).count(),0);
    assert.equal(await panel.locator('.folder-crumbs [aria-current]').innerText(),'Observations');
    await panel.locator('.folder-crumbs').getByRole('button',{name:'Seasons',exact:true}).click();
    await route(field+'/Seasons');await attr(item(field),'aria-expanded','true');await attr(item(project+'/Reading room'),'aria-expanded','true');
    receipt('Explicit list and breadcrumb navigation reveal the chain, preserve unrelated disclosure and allow deliberate collapse');
    await label(attached).click();await route(attached);await listEnter(attached+'/Methods');
    await attr(item(attached),'aria-expanded','true');assert.equal(await item(resource).count(),0);
    const origins=await Promise.all([attached,second].map(p=>item(p).locator('.tree-origin').innerText()));assert.notEqual(...origins);
    const m=await context(attached);assert.ok(await m.getByRole('menuitem',{name:'Detach from Project'}).isVisible());assert.equal(await m.getByRole('menuitem',{name:'Delete',exact:true}).count(),0);
    await page.keyboard.press('Escape');await focused(attached);
    receipt('Physical attached doorways, distinct same-name origins and detach-only menu',{origins});
    const confirm=await context(empty);await confirm.getByRole('menuitem',{name:'Delete',exact:true}).click();await run.dialog().waitFor();
    await run.action('Cancel').click();await focused(empty);receipt('Cancel in nested destructive confirmation restores the tree row');
    await expand(true);await route(attached+'/Methods');await expand(false);await route(attached+'/Methods');receipt('Compact and expanded Files retain route');
    await ws(project);await label(project+'/Reading room').click();await route(project+'/Reading room');await listing(project+'/Reading room/Survey notes.md').press('Enter');await rail.waitFor();
    const reading=project+'/Reading room';if(await item(reading).getAttribute('aria-expanded')!=='true')await toggle(reading).click();
    const next=reading+'/'+longFile;await item(next).waitFor();await item(next).focus();assert.ok(await page.locator('.tabs button[data-path="'+reading+'/Survey notes.md"]').count());
    await page.keyboard.press('Enter');await page.locator('.tabs button[data-path="'+next+'"]').waitFor();receipt('Desk keyboard activates the full Markdown path in the current document pane');
  }
  if(section==='operations'){
    await ws(project);await label(empty).click();await route(empty);assert.equal(await item(empty).getAttribute('aria-expanded'),null);
    async function create(type,name){
      await button('Create note or folder').click();await page.getByRole('menuitem',{name:'New '+type}).click();
      const edit=page.getByLabel('Item name',{exact:true});await edit.fill(name);await edit.press('Enter');
      await listing(empty+'/'+name+(type==='note'?'.md':'')).waitFor();
    }
    await create('note','Survey memo');assert.equal(await item(empty).getAttribute('aria-expanded'),null);
    await create('folder','Field trial');await attr(item(empty),'aria-expanded','false');
    const child=empty+'/Field trial',dest=project+'/'+longName;await listing(child).dragTo(label(dest));
    await attr(item(empty),'aria-expanded',null);await attr(item(dest),'aria-expanded','false');
    await label(dest).click();await listing(dest+'/Field trial').waitFor();
    await toggle(dest).click();await label(dest+'/Field trial').waitFor();
    await label(dest+'/Field trial').dragTo(label(empty),{steps:12});
    await attr(item(dest),'aria-expanded',null);await attr(item(empty),'aria-expanded','false');
    await label(empty).click();await listing(empty+'/Field trial').press('Shift+F10');await page.getByRole('menuitem',{name:'Delete',exact:true}).click();await run.action('Delete').click();await attr(item(empty),'aria-expanded',null);
    assert.equal(await fs.stat(path.join(dir,dest,'Field trial')).catch(()=>null),null);
    receipt('Creating a note retained dashboard leaf status. Creating a folder, moving it from the list and the tree label, and deleting it updated both parents.');
    await label(empty).click();await listing(empty+'/Survey memo.md').press('Enter');await rail.waitFor();await item(empty).waitFor();
    if(await item(empty).getAttribute('aria-expanded')==='false')await toggle(empty).click();
    await item(empty+'/Survey memo.md').waitFor();await key(empty+'/Survey memo.md','ArrowLeft');await focused(empty);
    receipt('Document-only folder is a dashboard leaf and an expandable desk branch');
    await button('Workspace').click();await panel.waitFor();
    await fs.mkdir(path.join(dir,empty,'External folder'));await ws(project);await attr(item(empty),'aria-expanded','false');
    await fs.rmdir(path.join(dir,empty,'External folder'));await ws(project);await attr(item(empty),'aria-expanded',null);
    receipt('Workspace reopening re-enumerates external additions and removals');
    const m=await context(second);await m.getByRole('menuitem',{name:'Detach from Project'}).click();await item(second).waitFor({state:'detached'});
    assert.ok((await fs.stat(path.join(dir,second))).isDirectory());await item(attached).waitFor();receipt('Detaching one same-name doorway preserves its physical contents and the other attachment');
  }
  if(section==='reorder'){
    await ws(project);
    const order=()=>root.locator('[data-root]').evaluateAll(nodes=>nodes.map(n=>n.dataset.root));
    const before=await order(),[first,secondRoot]=before,handle=item(first).locator('[data-reorder]');
    await page.mouse.move(1,1);const width=()=>item(first).locator('[data-folder]').evaluate(n=>n.getBoundingClientRect().width);
    const idleWidth=await width();await item(first).hover();const activeWidth=await width();assert.ok(idleWidth>activeWidth);
    const bounds=await handle.boundingBox(),nameBounds=await label(first).boundingBox();assert.ok(bounds.x>=nameBounds.x+nameBounds.width-1);
    receipt('Hover reveals trailing handle and gives the width back at rest',{idleWidth,activeWidth,handle:bounds});
    await key(first,'Alt+ArrowDown');await until(async()=>(await order())[1]===first,'Keyboard reorder');await focused(first);
    const stored=(await disk()).explorers[project].order;assert.equal(stored[1],first);
    await key(first,'Alt+ArrowUp');await until(async()=>(await order())[0]===first,'Reset order');await focused(first);
    const saved=await disk();
    await app.evaluate((_,target)=>{const io=process.getBuiltinModule('node:fs/promises'),rename=io.rename;io.rename=async function(from,to){if(to!==target)return rename.call(this,from,to);io.rename=rename;throw Error('F1 disposable reorder failure');};},await fs.realpath(path.join(dir,'itacan-work.json')));
    await page.keyboard.press('Alt+ArrowDown');
    const error=page.locator('#message').filter({hasText:'F1 disposable reorder failure'});await error.waitFor();
    assert.deepEqual(await order(),before);assert.equal((await disk()).revision,saved.revision);await focused(first);await error.click();
    await key(first,'Alt+ArrowDown');await until(async()=>(await order())[1]===first,'Retry order');await focused(first);
    receipt('Keyboard reorder, failed filesystem replacement, rollback and successful retry',{before,after:await order(),failedWriteRevision:saved.revision});
    await page.evaluate(()=>{window.reviewDrag=[];for(const type of ['dragstart','drop','dragend'])document.addEventListener(type,e=>window.reviewDrag.push({type,row:e.target.closest('[data-root]')?.dataset.root,types:[...e.dataTransfer.types]}),true);});
    await item(first).hover();
    const source=await handle.boundingBox(),target=await item(secondRoot).boundingBox();
    await page.mouse.move(source.x+source.width/2,source.y+source.height/2);await page.mouse.down();
    await page.mouse.move(source.x+source.width/2-9,source.y+source.height/2,{steps:9});
    await page.mouse.move(target.x+target.width/2,target.y+4,{steps:10});await page.mouse.move(target.x+target.width/2,target.y+3);
    await page.keyboard.press('Escape');await page.mouse.up();assert.equal((await order())[1],first);
    await item(first).hover();
    await handle.dragTo(item(secondRoot),{targetPosition:{x:50,y:3},steps:12});
    result.pointerEvents=await page.evaluate(()=>window.reviewDrag);
    assert.deepEqual(result.pointerEvents.map(e=>e.type),['dragstart','dragend','dragstart','drop','dragend']);
    await until(async()=>(await order())[0]===first,'Pointer reorder');await focused(first);
    assert.ok((await fs.stat(path.join(dir,first))).isDirectory());await ws(project);assert.deepEqual(await order(),before);
    receipt('Pointer cancellation and drop, persisted order after returning and physical directory identity');
  }
  assert.deepEqual(run.errors,[]);result.pageErrors=run.errors;result.completed=true;
} catch(error){result.failure=error.stack;throw error;}
finally{
  await fs.writeFile(path.join(out,section+'.json'),JSON.stringify(result,null,2)+'\n');
  if(run)await run.stop();await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
