import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {samplePdf} from '../../../test/sample-pdf.mjs';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';

const out=import.meta.dirname, temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-files-study-')),dir=path.join(temp,'Field library');
const project='Projects/Forest survey',resource='Resources/Research',attached=resource+'/Papers',chain='Fieldwork/Seasons/Autumn/Observations',longDir='Long-term monitoring at the northern boundary',longFile='Long-term canopy observations and seasonal changes at the northern boundary.md';
const text='# Survey notes\n\nWe measured canopy cover at the northern boundary.\n\n- Compare transects\n- Update the seasonal register\n';
const result={screens:{},trace:[],errors:[]};
const matched=process.argv.includes('--matched');
let run;
try{
  await fs.mkdir(dir);
  const library=await openLibrary(dir,true),store=new LibraryWork(library);
  const category=await store.command('category','save',{name:'Field studies',folders:[]});
  await store.command('category','create-project',{name:'Forest survey',categoryId:category.projectCategories[0].id});
  for(const owner of [project,resource]){
    for(const folder of matched?['Empty',chain,longDir]:['Empty',chain,chain+'/'+longDir,'Archive',longDir])await fs.mkdir(path.join(dir,owner,folder),{recursive:true});
    for(const folder of matched?['','Fieldwork',chain,longDir]:['',chain,chain+'/'+longDir]){
      const root=path.join(dir,owner,folder);
      await fs.writeFile(path.join(root,'Survey notes.md'),text);await fs.writeFile(path.join(root,longFile),matched?'# Seasonal comparison\nDetailed monitoring notes.':text.repeat(12));
      await fs.writeFile(path.join(root,'Readings.csv'),'station,canopy\nNorth,47\n');await fs.writeFile(path.join(root,'Sampling protocol.pdf'),samplePdf());
      await fs.copyFile('assets/project.jpg',path.join(root,'Canopy.jpg'));
    }
  }
  await fs.mkdir(path.join(dir,attached),{recursive:true});await fs.writeFile(path.join(dir,attached,'Reference notes.md'),text);
  if(!matched)for(let i=1;i<=27;i++)await fs.writeFile(path.join(dir,project,chain,'Station '+String(i).padStart(2,'0')+'.md'),'# Sampling station '+i);
  await store.command('workspace','attach',{project,folder:attached});
  await store.command('settings','save',{theme:'Classic Light',textSize:'Standard',density:'Comfortable',filesPreviewOpen:true});
  run=await desktop(temp,dir);
  const {page,button}=run;
  const panel=page.locator('.workspace-work .files'),crumbs=panel.locator('.folder-crumbs'),tree=p=>panel.locator('[data-folder="'+p+'"]'),toggle=p=>panel.locator('[data-toggle="'+p+'"]'),row=p=>panel.locator('.file-row[data-path="'+p+'"]');
  const paint=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  async function expand(open){await button((open?'Expand':'Collapse')+' Files').click();await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));await paint();}
  async function navigate(p){await tree(p).click();await page.waitForFunction(p=>document.querySelector('.workspace-work .file-tree [aria-current=location]')?.dataset.folder===p,p);await paint();}
  async function ws(p){
    if(!await page.locator('.home').count())await button('Home').click();
    await page.locator('.collection-card[data-path="'+p+'"]').click();await tree(p).waitFor();await navigate(p);
  }
  async function trace(action){await paint();result.trace.push({action,...await panel.evaluate(p=>({route:p.querySelector('.folder-crumbs')?.innerText,current:p.querySelector('[data-folder][aria-current]')?.dataset.folder,selected:[...p.querySelectorAll('.file-row[aria-selected=true]')].map(n=>n.dataset.path),expanded:[...p.querySelectorAll('[data-toggle][aria-expanded=true]')].map(n=>n.dataset.toggle),focus:document.activeElement?.getAttribute('aria-label')||document.activeElement?.innerText?.slice(0,125),inlinePreview:p.querySelector('.file-preview-pane')?.hidden?null:p.querySelector('.file-preview-heading')?.textContent}))});}
  async function capture(id,area=panel){
    await paint();await area.screenshot({path:path.join(out,id+'.png')});
    result.screens[id]=await area.evaluate(root=>{
      const rect=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(v=>+v.toFixed(2));};
      const read=e=>{if(!e)return;const s=getComputedStyle(e);return {box:rect(e),text:e.textContent.trim().slice(0,62),scroll:[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight],style:Object.fromEntries(['fontSize','fontWeight','lineHeight','padding','gap','borderInlineStartWidth','borderBottomWidth','borderRadius','gridTemplateColumns','backgroundColor','color','boxShadow','overflowX','overflowY','strokeWidth'].map(k=>[k,s[k]]))};};
      const q=sel=>root.querySelector(sel);
      return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,layout:q('.folder-browser')?.dataset.layout,
        geometry:Object.fromEntries(Object.entries({panel:':scope',header:'.panel-header',separator:'.panel-header-rule',body:'.folder-browser',tree:'.file-tree',treeScroll:'.tree-rows',root:'.file-tree > [data-folder]',line:'.tree-line',selectedTree:'.tree-line:has([data-folder][aria-current])',hoverTree:'.tree-line:hover',toggle:'[data-toggle]',folder:'[data-toggle] + [data-folder]',folderGlyph:'[data-toggle] + [data-folder] svg',children:'.tree-children',crumbs:'.folder-crumbs',listPane:'.folder-contents',head:'.file-columns',nameHeader:'.file-columns [data-key=name]',list:'.file-list',row:'.file-row',selectedRow:'.file-row[aria-selected=true]',name:'.file-name',date:'.file-row small',preview:'.file-preview-pane:not([hidden])',previewHeading:'.file-preview-heading',previewBody:'.file-preview-content',previewText:'.file-preview-text'}).map(([k,s])=>[k,read(s===':scope'?root:q(s))])),
        treeDetails:[...root.querySelectorAll('[data-folder]')].map(n=>({label:n.textContent,path:n.dataset.folder,x:rect(n)[0],width:rect(n)[2],height:rect(n)[3],current:n.hasAttribute('aria-current'),tip:n.title})),
        route:[...root.querySelectorAll('.folder-crumbs > *')].map(n=>({text:n.textContent,label:n.getAttribute('aria-label'),current:n.getAttribute('aria-current'),width:rect(n)[2]}))};
    });
  }
  async function reveal(owner){
    let current=owner;
    for(const part of chain.split('/').slice(0,-1)){current+='/'+part;if(await toggle(current).getAttribute('aria-expanded')==='false')await toggle(current).click();}
    await navigate(owner+'/'+chain);
  }
  async function context(target,label){
    await target.press('Shift+F10');const m=page.getByRole('menu').last();await m.waitFor();
    result.trace.push({action:label,items:await m.getByRole('menuitem').allTextContents()});
    return m;
  }
  await page.setViewportSize({width:1440,height:940});
  if(matched){
    for(const [scheme,theme] of [['light','Classic Light'],['dark','Classic Dark']]){
      await button('Settings').click();await run.action('Appearance').click();await run.dialog().getByLabel('Theme',{exact:true}).selectOption(theme);await run.action('Close dialog').click();
      await ws(project);await reveal(project);await expand(true);await row(project+'/'+chain+'/'+longFile).click();
      await panel.locator('.file-preview-content[data-status=text]').waitFor();await page.mouse.move(1,1);
      assert.equal(await panel.locator('.file-row').count(),5);
      assert.equal(await panel.locator('.file-preview-content').innerText(),'# Seasonal comparison\nDetailed monitoring notes.');
      await panel.locator('.file-list,.tree-rows').evaluateAll(nodes=>nodes.forEach(n=>n.scrollTop=0));
      await capture('matched-project-'+scheme+'-expanded-preview');
      await trace(scheme+' matched selected Markdown');await expand(false);
    }
  }else{
  for(const [scheme,theme] of [['light','Classic Light'],['dark','Classic Dark']]){
    await button('Settings').click();await run.action('Appearance').click();await run.dialog().getByLabel('Theme',{exact:true}).selectOption(theme);await run.action('Close dialog').click();
    for(const [scope,owner] of [['project',project],['resource',resource]]){
      const deep=owner+'/'+chain,stem=scope+'-'+scheme;
      await page.setViewportSize({width:1440,height:940});await ws(owner);await tree(owner+'/Fieldwork').hover();await capture(stem+'-compact-root');
      await row(owner+'/Fieldwork').click();await trace(stem+' list folder single click');
      await row(owner+'/Fieldwork').dblclick();await row(owner+'/Fieldwork/Seasons').waitFor();await trace(stem+' list folder double click');
      if(scope==='project'&&scheme==='light'){
        await row(owner+'/Fieldwork/Seasons').press('Enter');await row(owner+'/Fieldwork/Seasons/Autumn').waitFor();await trace('Entered Seasons through list while Fieldwork tree branch closed');
        result.trace.push({action:'Hidden current tree child',visibleCurrent:await tree(owner+'/Fieldwork/Seasons').count(),currentCrumb:await crumbs.locator('[aria-current]').textContent()});
        await crumbs.getByRole('button',{name:'Return to Forest survey'}).press('Enter');await row(owner+'/Fieldwork').waitFor();await trace('Root breadcrumb activated with Enter');
      }
      await navigate(owner+'/Empty');await panel.getByText('This folder is empty.').waitFor();await tree(owner+'/Empty').dblclick();await trace(stem+' leaf name double click');
      await toggle(owner+'/Empty').click();await trace(stem+' leaf chevron');await capture(stem+'-empty');
      await reveal(owner);await row(deep+'/Survey notes.md').click();await tree(deep).hover();await capture(stem+'-compact-deep');
      await page.setViewportSize({width:620,height:760});await paint();await capture(stem+'-compact-constrained');
      await page.setViewportSize({width:1440,height:940});await paint();
      await expand(true);await panel.locator('.file-preview-content[data-status=text]').waitFor();await capture(stem+'-expanded-preview');
      await row(deep+'/'+longFile).click();await panel.locator('.file-preview-heading').getByText(longFile,{exact:true}).waitFor();await capture(stem+'-long-file');
      const menu=await context(row(deep+'/'+longFile),stem+' selected file context menu');await menu.getByRole('menuitem',{name:'Hide file preview'}).click();await capture(stem+'-expanded-no-preview');
      await (await context(row(deep+'/'+longFile),stem+' preview off')).getByRole('menuitem',{name:'Show file preview'}).click();
      await row(deep+'/'+longDir).dblclick();await row(deep+'/'+longDir+'/'+longFile).click();await panel.locator('.file-preview-content[data-status=text]').waitFor();
      await page.setViewportSize({width:620,height:760});await paint();await capture(stem+'-constrained');
      if(scope==='project'&&scheme==='light'){
        const longRow=row(deep+'/'+longDir+'/'+longFile);
        await longRow.focus();await longRow.press('ArrowDown');await page.keyboard.press('ArrowUp');await capture(stem+'-keyboard-long-file');
        const lastCrumb=crumbs.locator('[aria-current]');
        await lastCrumb.focus();await lastCrumb.press('Shift+Tab');await page.keyboard.press('Tab');await capture(stem+'-keyboard-long-path');
        result.trace.push({action:'Constrained current crumb keyboard focus',focused:await lastCrumb.evaluate(e=>document.activeElement===e),extent:await crumbs.evaluate(n=>[n.scrollWidth,n.clientWidth,n.scrollLeft]),label:await lastCrumb.innerText()});
        await page.setViewportSize({width:420,height:720});await paint();await capture(stem+'-stacked');
      }
      await page.setViewportSize({width:1440,height:940});await paint();await expand(false);await trace(stem+' collapse retains route and selection');await expand(true);await trace(stem+' re-expand');
      if(scope==='project'){
        await navigate(attached);await row(attached+'/Reference notes.md').click();await capture(stem+'-attached');
        await context(tree(attached),stem+' attached tree menu');await page.keyboard.press('Escape');
        await row(attached+'/Reference notes.md').press('Enter');await page.locator('.desk-rail').waitFor();
        const rail=page.locator('.desk-rail');
        const t=rail.locator('[data-toggle="'+attached+'"]');if(await t.getAttribute('aria-expanded')==='false')await t.click();await rail.locator('[data-path="'+attached+'/Reference notes.md"]').waitFor();await capture(stem+'-desk',rail);
        result.trace.push({action:stem+' attached document desk',heading:await rail.locator('.rail-heading [data-folder]').first().innerText(),tab:await page.locator('.tabs button[data-path="'+attached+'/Reference notes.md"]').first().getAttribute('data-path')});
        await button('Workspace').click();await tree(owner).waitFor();await trace(stem+' return from desk');
      }else await expand(false);
    }
  }
  await ws(project);await navigate(project+'/Fieldwork');
  await button('Create note or folder').click();await page.getByRole('menuitem',{name:'New folder'}).click();
  const edit=page.getByLabel('Item name',{exact:true});await edit.fill('Field trial');await edit.press('Enter');await row(project+'/Fieldwork/Field trial').waitFor();
  await button('Create note or folder').click();await page.getByRole('menuitem',{name:'New note'}).click();await edit.fill('Review note');await edit.press('Enter');await row(project+'/Fieldwork/Review note.md').waitFor();
  await navigate(project);await button('Create note or folder').click();result.trace.push({action:'creation',inside:'Fieldwork/Field trial and Review note.md created',rootNoteDisabled:await page.getByRole('menuitem',{name:'New note'}).isDisabled()});await page.keyboard.press('Escape');
  await row(project+'/Survey notes.md').focus();await page.keyboard.press('ArrowDown');await trace('ArrowDown from note');await page.keyboard.press('Home');await trace('Home key in list');
  const handle=panel.locator('[data-root="'+project+'/Empty"] [data-reorder]');const order=()=>panel.locator('[data-root]').evaluateAll(nodes=>nodes.map(n=>n.dataset.root));
  const orderBefore=await order();await handle.press('Alt+ArrowDown');await paint();result.trace.push({action:'Root folder keyboard reorder',before:orderBefore,after:await order()});
  await navigate(project+'/Fieldwork');const movable=row(project+'/Fieldwork/Review note.md');
  await movable.dragTo(tree(project+'/Empty'));await navigate(project+'/Empty');
  await row(project+'/Empty/Review note.md').waitFor();
  assert.ok((await fs.stat(path.join(dir,project,'Empty','Review note.md'))).isFile());
  result.trace.push({action:'Internal drag from file list to tree',source:project+'/Fieldwork/Review note.md',destination:project+'/Empty/Review note.md',sourceAbsent:!(await fs.stat(path.join(dir,project,'Fieldwork','Review note.md')).catch(()=>false))});
  await navigate(project);await row(project+'/Survey notes.md').click();await row(project+'/Canopy.jpg').click({modifiers:['Control']});await trace('Control click for multiple files');await row(project+'/Canopy.jpg').press('Escape');await trace('Escape clears list selection');
  const sort=panel.locator('.file-columns [data-key=mtime]');await sort.press('Enter');await sort.press('Enter');result.trace.push({action:'Modified header twice',state:await sort.getAttribute('aria-description'),firstRows:await panel.locator('.file-row').evaluateAll(ns=>ns.slice(0,6).map(n=>n.textContent))});
  await expand(true);
  for(const name of ['Canopy.jpg','Readings.csv','Sampling protocol.pdf']){
    await row(project+'/'+name).click();await panel.locator('.file-preview-content:not([data-status=loading])').waitFor();await paint();
    result.trace.push({action:'Preview '+name,status:await panel.locator('.file-preview-content').getAttribute('data-status')});
  }
  }
  result.errors=run.errors;assert.deepEqual(result.errors,[]);
  console.log(Object.keys(result.screens).length+' standalone renderer captures; '+result.trace.length+' trace steps');
}finally{
  await fs.writeFile(path.join(out,matched?'matched-observations.json':'observations.json'),JSON.stringify(result,null,2)+'\n');
  if(run)await run.stop();await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
