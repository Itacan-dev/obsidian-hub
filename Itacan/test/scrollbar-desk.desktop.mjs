// Run from Itacan after building. One hidden desktop, disposable profile and library.
import './hidden-desktop.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {openLibrary} from '../build/app/main/library.cjs';
import {LibraryWork} from '../build/app/main/work.cjs';
import {samplePdf} from './sample-pdf.mjs';
import {selectMode} from './document-ui.mjs';

const parent=await fs.realpath(tmpdir()),temp=await fs.mkdtemp(path.join(parent,'itacan-scroll-desk-'));
const profile=path.join(temp,'profile'),dir=path.join(temp,'Library');
const project='Projects/Fieldwork',folder=project+'/Observations',note=folder+'/Birds.md';
const out=process.argv.includes('--evidence') && path.resolve('docs/scrollbars/implementation');
const errors=[],checks=[];
let app;
try {
  if(out)await fs.mkdir(out,{recursive:true});
  await fs.mkdir(profile);await fs.mkdir(dir);
  const library=await openLibrary(dir,true),work=new LibraryWork(library,false);
  await library.create('Projects','Fieldwork','folder');
  await library.create(project,'Observations','folder');
  const paragraphs=Array.from({length:110},(_,i)=>'Station '+(i+1)+' · Morning observations along the eastern shore. The tide was still falling and the oystercatchers were already feeding.');
  await library.create(folder,'Birds','note','# Birds on the estuary\n\n'+paragraphs.join('\n\n'));
  const table=['Plot','---','North'].map(value=>'|'+(value+'|').repeat(70)).join('\n');
  await library.create(folder,'Wide table','note',table);
  await fs.writeFile(path.join(dir,folder,'Survey.pdf'),samplePdf());
  for(let i=1;i<=38;i++){
    await fs.mkdir(path.join(dir,project,'Station '+i));
    await fs.writeFile(path.join(dir,folder,'Transect '+i+'.md'),'# Transect '+i);
  }
  for(let i=1;i<=12;i++)await work.command('task','save',{owner:project,title:'Review transect '+i,location:note});
  await work.command('settings','save',{theme:'Classic Light',editorMode:'read',filesPreviewOpen:true});
  await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({directory:dir}));
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  delete process.env.ITACAN_TEST_NATIVE;
  const scale=process.argv.find(arg=>arg.startsWith('--force-device-scale-factor='));
  app=await _electron.launch({executablePath:electron,env,args:[...(scale?[scale]:[]),'--user-data-dir='+profile,path.resolve('build/app')]});
  const page=await app.firstWindow();
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().setOffline(true);
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isVisible()),false);
  const loc=s=>page.locator(s),btn=name=>page.getByRole('button',{name,exact:true});
  const row=p=>loc('.file-row[data-path="'+p+'"]');
  async function settle(){
    await page.waitForFunction(()=>!document.querySelector('#application').inert && !document.querySelector('[data-panel-moving]'));
    await page.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r));});
  }
  async function size(width,height=1440){await page.setViewportSize({width,height});await settle();}
  async function policy(mode){
    // Exercise the real preload subscription in this disposable window.
    await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.send('scrollbar-policy',value),mode);
    await page.waitForFunction(m=>(document.documentElement.dataset.scrollbars || 'native')===m,mode);
    await settle();
  }
  async function shot(key,target){
    if(out){
      await page.waitForTimeout(170);
      await target.screenshot({path:path.join(out,'desk-'+key+'.png')});
    }
  }
  async function compare(key,selectors){
    const geometry=()=>page.evaluate(names=>Object.fromEntries(names.map(name=>{
      const n=document.querySelector(name),r=n.getBoundingClientRect();
      return [name,[r.x,r.y,r.width,r.height]];
    })),selectors);
    await policy('native');
    const before=await geometry();
    const layout=await page.evaluate(()=>document.querySelector('.folder-browser')?.dataset.layout);
    await policy('always');
    const after=await geometry();
    assert.equal(await page.evaluate(()=>document.querySelector('.folder-browser')?.dataset.layout),layout);
    for(const name of selectors)for(const [i,n] of before[name].entries())
      assert.ok(Math.abs(after[name][i]-n)<.1,key+' '+name+' changed '+before[name]+' → '+after[name]);
    checks.push({key,layout,after});
    return layout;
  }
  async function lane(selector,child){
    const data=await loc(selector).evaluate((n,child)=>({
      gutter:n.offsetWidth-n.clientWidth,range:n.scrollHeight-n.clientHeight,
      gap:n.getBoundingClientRect().right-parseFloat(getComputedStyle(n).getPropertyValue('--scrollbar-target'))-n.querySelector(child).getBoundingClientRect().right,
      excess:n.scrollWidth-n.clientWidth
    }),child);
    assert.equal(data.gutter,16,selector);
    assert.ok(data.range>0 && data.gap>=4-1/64 && data.excess===0,selector+' '+JSON.stringify(data));
    checks.push({selector,...data});
  }
  await btn('Expand Tasks').waitFor();
  await size(1440);
  checks.push(await page.evaluate(scale=>({scale,dpr:devicePixelRatio,initialPolicy:document.documentElement.dataset.scrollbars || 'native'}),scale));
  await loc('.collection-card[data-path="'+project+'"]').click();
  await row(folder).press('Enter');
  await row(note).click();await settle();
  await row(note).press('Shift+F10');
  await page.getByRole('menuitem',{name:'Preview file',exact:true}).click();
  await loc('.file-preview-content.dialog-body[data-status=text]').waitFor();await settle();
  await compare('Compact modal',['dialog[open]','.dialog-body .file-preview-text']);
  await lane('.dialog-body.file-preview-content','.file-preview-text');
  await page.keyboard.press('Escape');
  const columns=['.folder-browser','.file-tree','.folder-contents','.file-columns > button:last-child','.file-row .file-name','.file-row small:last-child'];
  await compare('Compact Files',columns);
  await lane('.file-list','.file-row');
  await row(note).press('F2');
  await loc('[aria-label="Item name"]').press('Escape');
  await row(note).press('Shift+ArrowDown');
  assert.equal(await loc('.file-row[aria-selected=true]').count(),2);
  await row(note).click();
  await btn('Expand Files').press('Enter');
  await loc('.file-preview-content[data-status=text]').waitFor();await settle();
  await compare('Expanded Files',[...columns,'.file-preview-heading','.file-preview-text']);
  await lane('.file-preview-content','.file-preview-text');
  await shot('files',loc('.files'));
  await policy('auto');
  await loc('.file-list').hover();
  await loc('.file-list.scroll-visible').waitFor();
  await loc('.file-preview-content').hover();
  await loc('.file-preview-content.scroll-visible').waitFor();
  assert.equal(await loc('.file-list.scroll-visible').count(),0);
  await row(note).press('End');
  await loc('.file-list.scroll-visible').waitFor();
  const end=await loc('.file-list').evaluate(n=>n.scrollTop);
  assert.ok(end>0);
  await btn('Collapse Files').press('Enter');await settle();
  // The compact body can be half a pixel taller. Only native clamping may move the last row.
  const compact=await loc('.file-list').evaluate(n=>{const y=n.scrollTop;n.scrollTop=n.scrollHeight;return {y,max:n.scrollTop};});
  assert.equal(compact.y,Math.min(end,compact.max));
  await btn('Expand Files').press('Enter');await settle();
  const widths=await loc('.folder-browser').evaluate(n=>{
    const css=getComputedStyle(n),font=parseFloat(css.fontSize);
    const pair=parseFloat(css.getPropertyValue('--files-contents-min'))+font*Number(css.getPropertyValue('--files-tree-min-em'));
    return [Math.ceil(pair),Math.ceil(pair+font*Number(css.getPropertyValue('--files-preview-min-em')))];
  });
  for(const width of widths){
    const layouts=new Set();
    for(const delta of [-2,-1,0,1]){
      await loc('.folder-browser').evaluate((n,w)=>n.style.width=w+'px',width+delta);await settle();
      layouts.add(await compare('Files threshold '+(width+delta),columns));
    }
    assert.deepEqual([...layouts],width===widths[0]?['stacked','preview-below']:['preview-below','columns']);
  }
  await loc('.folder-browser').evaluate(n=>n.style.removeProperty('width'));
  await size(460);
  await compare('Stacked Files',columns);
  assert.equal(await loc('.folder-browser').getAttribute('data-layout'),'stacked');
  await size(1440,900);
  await row(note).press('Enter');
  await loc('.document-pane .prose').waitFor();await settle();
  await compare('Desk',['.desk-rail','.rail-panels .tree-line','.task-collection','.document-pane','.prose p']);
  await lane('.tree-rows','.tree-line');await lane('.task-list','.task-collection');await lane('.prose','p');
  await btn('Settings').click();
  await btn('Appearance').click();
  await loc('dialog[open]').getByLabel('Theme',{exact:true}).selectOption('Classic Dark');
  await btn('Close dialog').click();await settle();
  await shot('reading',loc('.desk'));
  const parked=await loc('.prose').evaluate(n=>{n.scrollTop=321;return n.scrollTop;});
  await selectMode(page,'Edit');await settle();
  await compare('Edit',['.cm-content','.cm-line']);
  await lane('.cm-scroller','.cm-content');
  await page.keyboard.press('Control+End');await settle();
  assert.ok(await loc('.cm-scroller').evaluate(n=>n.scrollTop>0));
  await selectMode(page,'Live Preview');await settle();
  await compare('Live',['.cm-content','.cm-line']);
  await selectMode(page,'Read');await settle();
  assert.equal(await loc('.prose').evaluate(n=>n.scrollTop),parked);
  await loc('.desk-rail [data-path="'+folder+'/Wide table.md"]').click();
  await loc('.prose.scroll-native.scroll-x table').waitFor();
  await loc('.desk-rail [data-path="'+note+'"]').click();
  await loc('.prose.scroll-y:not(.scroll-native)').waitFor();
  await loc('.document-tab').first().click({button:'right'});
  await page.getByRole('menuitem',{name:'Split right',exact:true}).click();
  await loc('.split-divider').waitFor();await settle();
  assert.equal(await loc('.pane .prose.scroll-native').count(),1);
  assert.equal(await loc('.tabs.scrollport').count(),0);
  assert.equal(await loc('.split-divider').evaluate(n=>n.offsetWidth),5);
  await size(900,510);
  await loc('.desk-grid > .divider').press('ArrowLeft');await settle();
  assert.ok(await loc('.tree-rows').evaluate(n=>n.classList.contains('scroll-native')));
  await loc('.rail-content.scroll-y').waitFor();
  assert.equal(await loc('.task-list.scroll-native').count(),1);
  checks.push(await loc('.rail-content').evaluate(n=>({railWidth:n.parentNode.offsetWidth,outerTravel:n.scrollHeight-n.clientHeight})));
  // The pane to the left of the divider deliberately keeps native paint.
  await loc('.pane').last().locator('.tabs button[data-path]').first().click();
  await loc('.split-group > .selected-pane:last-child').waitFor();
  await loc('.desk-rail [data-path="'+folder+'/Survey.pdf"]').click();
  await loc('.media-paper canvas').waitFor();await settle();
  const fit=await loc('.media-paper').boundingBox();
  await compare('Fit PDF',['.media-paper']);
  for(let i=0;i<3;i++){await btn('Zoom in').click();await settle();}
  await compare('Zoom PDF',['.media-paper']);
  const media=await loc('.media-area').evaluate(n=>[n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight,n.className]);
  assert.ok(media[0]>0 && media[1]>0 && media[2].includes('scrollport') && !media[2].includes('scroll-native'),media.join(' '));
  await loc('.media-area').evaluate(n=>n.scrollTo(n.scrollWidth,n.scrollHeight));await settle();
  const pan=()=>loc('.media-area').evaluate(n=>[n.scrollLeft,n.scrollTop]);
  const corner=await pan();
  await policy('native');
  assert.deepEqual(await pan(),corner);
  await policy('always');
  assert.deepEqual(await pan(),corner);
  await loc('.media-fit').click();await settle();
  assert.deepEqual(await loc('.media-paper').boundingBox(),fit);
  checks.push({media,fit});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(checks));
  if(out)await fs.writeFile(path.join(out,'desk.json'),JSON.stringify(checks,null,2)+'\n');
} finally {
  if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close();}
  if(path.dirname(await fs.realpath(temp))===parent && path.basename(temp).startsWith('itacan-scroll-desk-'))
    await fs.rm(temp,{recursive:true,force:true});
}
