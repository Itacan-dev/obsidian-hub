import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {exerciseTitleMappings} from './typography-metrics.mjs';

export const noteName='Afternoon reference readings from the western sampling station';
export const passage=[
  '# Canopy observations', '',
  'The western station recorded a steady afternoon reading. Compare the canopy and clearing samples before filing the survey.', '',
  '## Instrument check', '', '- Record the reference reading.', '- Compare the sensor marked `L-04`.', '',
  '### Calibration', '', 'The correction is $x^2 + 1$.', '', '```text','sensor L-04: 0.72','```','',
  '#### Field notes','','The following observations cross several transects. '.repeat(12)
].join('\n');
const spec={page:[26,700,1.2],window:[22,700,1.25],panel:[16,700,1.25],card:[16,700,1.25],
  section:[14,600,1.35],body:[14,400,1.45],control:[13,600,1.4],support:[13,400,1.45],meta:[12,400,1.4],
  documentTitle:[26,700,1.25],h1:[26,700,1.25],h2:[22,700,1.3],h3:[18,600,1.35],h4:[16,600,1.4],prose:[16,400,1.6],source:[16,400,1.6]};
const preferences=['Standard','Large','Extra large'];

export async function reviewTypography({page,theme,out,settle,size,btn,dlg,close,task}) {
  const dir=path.join(out,theme);
  await mkdir(dir,{recursive:true});
  const rows=[], layouts=[], details={};
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const pref=async value=>{await page.locator('html').evaluate((root,v)=>root.dataset.textSize=v,value);await settle();};
  async function shot(name) {
    await page.mouse.move(0,0);await settle();
    await page.screenshot({path:path.join(dir,name+'.png'),caret:'hide'});
  }
  const wrapping=[];
  async function checkWrapping(view,width,title) {
    for(const value of preferences){
      await pref(value);
      const sample=await page.evaluate(({view,width,value,title})=>{
        const rects=e=>{
          const range=document.createRange();
          range.selectNodeContents(e);
          return [...range.getClientRects()];
        };
        const labels=[...document.querySelectorAll('.segmented-controls > button,.resource-grid .card-caption > span,#capture-bar .label-nowrap,#routes button')]
          .filter(e=>e.checkVisibility()).map(e=>{
            const lines=rects(e),box=e.getBoundingClientRect();
            const card=e.closest('.collection-card')?.getBoundingClientRect();
            return {name:e.textContent,lines:new Set(lines.map(r=>r.top)).size,
              fits:lines.every(r=>r.left>=box.left-1 && r.right<=box.right+1 && (!card || r.right<=card.right))};
          });
        const button=[...document.querySelectorAll('.task-row .type-body')].find(e=>e.textContent===title);
        const text=rects(button),check=button.closest('.task-row').querySelector('input');
        const box=check.getBoundingClientRect(),first=text[0];
        const node=button.firstChild;
        const intactWords=[...node.data.matchAll(/\S+/g)].every(match=>{
          const range=document.createRange();
          range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
          return range.getClientRects().length===1;
        });
        let unbrokenFits;
        try{
          node.data='W'.repeat(160);
          unbrokenFits=rects(button).length>1 && button.scrollWidth<=button.clientWidth+1;
        } finally {node.data=title;}
        const panel=button.closest('.scroll-body'),outer=document.querySelector('#view');
        const original=panel.scrollTop,pageY=outer.scrollTop;
        panel.scrollTop=original===0?40:0;
        const independent=panel.scrollTop!==original && outer.scrollTop===pageY;
        panel.scrollTop=original;
        return {view,width,value,labels,taskLines:text.length,beside:box.right<=first.left && box.bottom>=first.top && box.top<=first.bottom,
          accessible:check.getAttribute('aria-label').includes(title) && button.scrollWidth<=button.clientWidth+1,
          intactWords,unbrokenFits,independent,pageOverflow:outer.scrollWidth-outer.clientWidth};
      },{view,width,value,title});
      if(view==='Home' || view==='Project'){
        const names=sample.labels.map(l=>l.name);
        for(const name of view==='Home'?['Reports','Activity','Shelved (0)','Explorations']:['Reports','Activity'])
          assert.ok(names.includes(name),view+' missing '+name);
      }
      wrapping.push(sample);
      assert.ok(sample.labels.every(l=>l.lines===1 && l.fits) && sample.beside && sample.accessible && sample.intactWords && sample.unbrokenFits && sample.independent && sample.pageOverflow<=1,JSON.stringify(sample));
    }
  }
  async function measure(view,selectors) {
    for(const [index,value] of preferences.entries()) {
      await pref(value);
      const multiplier=[15,17,19][index]/15;
      const {root}=await cdp.send('DOM.getDocument');
      for(const [selector,role] of Object.entries(selectors)) {
        const target=page.locator(selector).first();await target.waitFor();
        const row=await target.evaluate(e=>{const s=getComputedStyle(e);
          return {size:parseFloat(s.fontSize),weight:Number(s.fontWeight),line:s.lineHeight,tracking:s.letterSpacing,family:s.fontFamily};});
        const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});
        const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
        rows.push({view,value,selector,role,...row,faces:fonts.map(f=>f.postScriptName)});
        const [base,weight,leading]=spec[role],context=view+' '+selector+' '+value;
        assert.ok(Math.abs(row.size-base*multiplier)<0.02,context+' size '+row.size);
        assert.equal(row.weight,weight,context);
        // Chromium delegates the closed native select's leading to the OS.
        if (!(selector==='.settings-fields select' && row.line==='normal'))
          assert.ok(Math.abs(parseFloat(row.line)-base*multiplier*leading)<0.05,context+' leading '+row.line);
        assert.equal(row.tracking,'normal',context);
        assert.ok(row.family.includes(role==='source'?'monospace':'system-ui'),context+' '+row.family);
      }
    }
    await pref('Standard');
  }
  await size(1920,1280);
  await measure('Home',{'.dashboard-heading h1':'page','.calendar-panel h2':'panel','.home-section > header h2':'panel',
    '.home-section .home-section > h2':'panel','.plan-panel h2':'panel','.work-panel:has(.task-row) h2':'panel',
    '.progress-panel h2':'panel','.card-caption':'card',
    '.progress-panel h3':'section','.task-row button.quiet':'body','.agenda-day button':'body',
    '.progress-years button':'control','.progress-row button':'body','.dashboard-heading .muted':'support',
    '.dashboard-date':'meta','.agenda-day > strong':'section','.agenda-day > small':'support','.task-row small':'meta'});
  for(const selector of ['.dashboard-date','.agenda-day > strong','.agenda-day .button','.progress-years strong']){
    assert.equal(await page.locator(selector).first().evaluate(e=>getComputedStyle(e).fontVariantNumeric),'tabular-nums',selector);
  }
  const edits=await page.evaluate(exerciseTitleMappings,{panel:'.calendar-panel h2',card:'.card-caption'});
  assert.deepEqual(edits,{before:['16px','16px'],panel:['23px','16px'],card:['16px','21px'],restored:['16px','16px']});
  await shot('home');
  if(theme==='light') {
    await size(1440,900);
    await btn(task).first().click();
    await measure('Task',{'.dialog-titles h2':'window','.task-title .text-input':'body','dialog footer .primary':'control'});
    await shot('task');
    const long='Calibrate the light meter and compare all afternoon reference readings at the western sampling station';
    await pref('Extra large');await page.getByLabel('Title',{exact:true}).fill(long);
    await page.getByLabel('Title',{exact:true}).press('End');
    assert.ok(await page.getByLabel('Title',{exact:true}).evaluate(e=>e.selectionStart===e.value.length));
    assert.ok(await page.getByLabel('Title',{exact:true}).evaluate(e=>e.scrollWidth>e.clientWidth && e.scrollLeft>0));
    const save=dlg().getByRole('button',{name:'Save',exact:true});
    assert.ok(await save.evaluate(e=>{const b=e.getBoundingClientRect();return b.bottom<=innerHeight && b.top>=0;}));
    await shot('task-long');await dlg().getByRole('button',{name:'Save',exact:true}).click();
    await btn(long).first().waitFor();
    await size(1920,1280);await checkWrapping('Home',1920,long);await pref('Standard');await shot('home-multiline');
    for(const width of [1069,1068,754,752]){
      await size(width,800);await checkWrapping('Home',width,long);
      const r=await page.locator('.task-row .type-body').filter({hasText:long}).first().evaluate(e=>{
        const p=e.closest('.scroll-body'),outer=document.querySelector('#view'),before=outer.scrollTop,y=p.scrollTop;
        p.scrollTop=y===0?40:0;const moved=p.scrollTop!==y;p.scrollTop=y;
        return {columns:getComputedStyle(document.querySelector('.home-panels')).gridTemplateColumns,taskWidth:e.clientWidth,
          taskScroll:e.scrollWidth,height:e.clientHeight,panelWidth:p.clientWidth,independent:moved&&outer.scrollTop===before,
          pageOverflow:outer.scrollWidth-outer.clientWidth};});
      layouts.push({width,...r});assert.ok(r.taskWidth<=r.panelWidth&&r.taskScroll<=r.taskWidth+1&&r.independent&&r.pageOverflow<=1);
      if(width===1069)await shot('home-extra-large');
    }
    await size(1440,900);
    await btn('Settings').click();
    await measure('Settings',{'.settings-fields label':'control','.settings-fields select':'body'});
    await pref('Extra large');
    const setting=dlg().getByLabel('Theme',{exact:true});
    await setting.focus();await setting.press('Tab');await page.keyboard.press('Shift+Tab');
    assert.ok(await setting.evaluate(e=>e.matches(':focus-visible')));
    await close();await btn('Literature').click();
    await measure('Resource',{'.dashboard-heading h1':'page','.file-name':'body','.file-row small':'meta'});
    await btn('Home').click();await btn('Canopy survey').click();
    await measure('Project',{'.dashboard-heading h1':'page','.files h2':'panel','.file-name':'body','.file-row small':'meta'});
    await size(1920,1280);await checkWrapping('Project',1920,long);await pref('Standard');await shot('project');await size(1440,900);
    const file=page.getByRole('option').filter({hasText:noteName+'.md'});
    await pref('Extra large');
    const fileText=file.locator('.file-name');
    assert.equal(await fileText.innerText(),noteName+'.md');
    assert.ok(await fileText.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await file.click({button:'right'});await measure('Menu',{'.action-menu [role=menuitem]':'body'});
    await pref('Extra large');await size(752,800);
    const item=page.getByRole('menuitem').first();
    details.menu=await item.evaluate(e=>{
      const node=[...e.childNodes].find(n=>n.nodeType===Node.TEXT_NODE),original=node.data;
      try {
        node.data='Open the selected reference document in the adjacent workspace '.repeat(5);
        return {visible:e.clientWidth,content:e.scrollWidth,height:e.clientHeight,leading:parseFloat(getComputedStyle(e).lineHeight)};
      } finally {node.data=original;}
    });
    assert.ok(details.menu.content<=details.menu.visible+1 && details.menu.height>2*details.menu.leading);
    await page.keyboard.press('Escape');await size(1440,900);await pref('Standard');
    await file.dblclick();await page.locator('.reading-title').waitFor();
    await pref('Extra large');
    await checkWrapping('Desk',1440,long);
    const deskTask=page.locator('.rail-panels .task-row button').filter({hasText:long}).first();
    await deskTask.scrollIntoViewIfNeeded();
    assert.ok(wrapping.at(-1).taskLines>1);
    await shot('desk-task');
    // Each compact label can reveal its entire name using the keyboard.
    for(const selector of ['.note-name','.document-tab button:first-child']){
      const name=page.locator(selector).first();
      await name.focus();await name.press('Tab');await page.keyboard.press('Shift+Tab');
      assert.ok(await name.evaluate(e=>e.matches(':focus-visible') && e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1),selector);
      assert.ok((await name.innerText()).includes(noteName));
    }
    details.filename='Tab and toolbar name reveal full text on keyboard focus at Extra large.';
    await page.locator('.note-name').press('Tab');
    await measure('Read',{'.rail-panels h2':'panel','.reading-title':'documentTitle','.prose p':'prose','.prose h1':'h1','.prose h2':'h2','.prose h3':'h3','.prose h4':'h4'});
    assert.ok(await page.locator('.prose code').first().evaluate(e=>getComputedStyle(e).fontFamily.includes('monospace')));
    await page.locator('.prose .katex').first().waitFor();
    await shot('read');
    for(const [mode,role] of [['Live Preview','prose'],['Edit','source']]){
      await btn(mode).click();await page.locator('.cm-content').waitFor();
      await measure(mode,{'.cm-scroller':role,'.cm-content > .cm-line:nth-child(3)':role,...(mode==='Edit'?{}:{'.live-h1':'h1','.live-h2':'h2','.live-h3':'h3','.live-h4':'h4'})});
      if(mode==='Live Preview'){
        await page.locator('.source .katex').first().waitFor();
        const code=page.locator('.live-code').filter({hasText:'L-04'}).first();
        assert.ok(await code.evaluate(e=>getComputedStyle(e).fontFamily.includes('monospace')));
        details.liveH3=await page.locator('.live-h3').evaluate(e=>{
          const text=[...e.querySelectorAll('span')].find(s=>s.textContent.includes('Calibration'))||e;
          const s=getComputedStyle(text);return {weight:s.fontWeight,size:s.fontSize};
        });
        assert.deepEqual(details.liveH3,{weight:'600',size:'18px'});
      }
      await shot(mode==='Edit'?'source':'live');
      if(mode==='Edit') {
        await pref('Extra large');
        const source=page.locator('.cm-content');
        await source.focus();await source.press('Control+End');
        await page.keyboard.insertText(' TypeCheck');
        await source.press('Control+Shift+ArrowLeft');
        assert.equal(await page.evaluate(()=>getSelection().toString()),'TypeCheck');
        await source.press('Control+z');
        assert.ok(!(await source.innerText()).includes('TypeCheck'));
        await source.press('Control+y');
        assert.ok((await source.innerText()).includes('TypeCheck'));
        await source.press('Control+z');
        await btn('Read').click();
        assert.ok(!(await page.locator('.prose').innerText()).includes('TypeCheck'));
        details.editor='Extra large insertion, word selection, undo, redo, undo and return to Reading verified.';
      }
    }
  }
  await cdp.detach();
  await writeFile(path.join(dir,'type.json'),JSON.stringify({rows,edits,layouts,details,wrapping},null,2)+'\n');
}
