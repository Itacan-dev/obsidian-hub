import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {icons} from 'lucide';
import {iconNames} from '../../renderer/ui/icon-names.mjs';
import {buildLab} from '../../test/design-lab/build.mjs';
import {desktop} from '../phase-7/implementation-7-5/refinement/desktop.mjs';

const out=path.dirname(fileURLToPath(import.meta.url));
const root=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-icon-review-'));
const dir=path.join(root,'Field Library');
const result={themes:{},errors:[]};
const expected=intent=>icons[iconNames[intent].split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join('')];
async function inspect(surface) {
  const rendered=await surface.locator('svg[data-intent]').evaluateAll(nodes=>nodes.map(svg=>{
    const child=n=>[n.localName,Object.fromEntries([...n.attributes].map(a=>[a.name,a.value])),...(n.childElementCount?[[...n.children].map(child)]:[])];
    return {intent:svg.dataset.intent,geometry:[...svg.children].map(child),hidden:svg.getAttribute('aria-hidden')};
  }));
  assert.ok(rendered.length);
  for(const item of rendered){
    assert.equal(item.hidden,'true',item.intent);
    assert.deepEqual(item.geometry,expected(item.intent),item.intent);
  }
  return [...new Set(rendered.map(n=>n.intent))].sort();
}
async function capture(page,surface,name,theme){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  await page.mouse.move(1,1);
  result.themes[theme][name]=await inspect(surface);
  await surface.screenshot({path:path.join(out,theme+'-'+name+'.png')});
}
let app,run;
try {
  await fs.cp('examples/Field Library',dir,{recursive:true});
  run=await desktop(root,dir);
  const {page,button,action}=run;
  await page.setViewportSize({width:1440,height:940});
  for(const theme of ['light','dark']){
    result.themes[theme]={};
    await button('Settings').click();
    await action('Appearance').click();
    const value=theme==='light'?'Classic Light':'Classic Dark';
    await run.dialog().getByLabel('Theme',{exact:true}).selectOption(value);
    await page.waitForFunction(t=>document.documentElement.dataset.theme===t,value);
    const shot=(name,area=page.locator('body'))=>capture(page,area,name,theme);
    await shot('settings',run.dialog());await action('Close dialog').click();
    await button('Forest survey').waitFor();
    await shot('home');await shot('bottom-bar',page.locator('#capture-bar'));
    await button('Quick Add').click();await shot('quick-add',run.dialog());await action('Close dialog').click();
    await button('Forest survey').click();
    const file=page.locator('.file-row[data-path="Projects/Forest survey/Field notes.md"]');
    await file.waitFor();await shot('workspace');
    await file.dblclick();await page.locator('.selected-pane .cm-editor,.selected-pane .markdown,.selected-pane .tabs').first().waitFor();
    await page.locator('.selected-pane').getByText(/Compare the canopy/).first().waitFor();
    await shot('desk');await button('Home').click();
  }
  result.errors.push(...run.errors);await run.stop();run=null;
  await buildLab(root);
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await _electron.launch({executablePath:electron,env,args:['--user-data-dir='+path.join(root,'lab-profile'),path.join(root,'host.cjs')]});
  const lab=await app.firstWindow();lab.on('pageerror',e=>result.errors.push(e.message));
  await lab.context().setOffline(true);await lab.setViewportSize({width:1240,height:940});
  await lab.getByRole('link',{name:'Components'}).click();
  for(const theme of ['light','dark']){
    await lab.getByLabel('Theme',{exact:true}).selectOption(theme==='light'?'Classic Light':'Classic Dark');
    const specimen=lab.locator('.lab-icons');
    const add=specimen.getByRole('button',{name:'Add sample'});
    await add.focus();await add.press('Shift+Tab');await lab.keyboard.press('Tab');
    assert.ok(await add.evaluate(n=>n.matches(':focus-visible')));
    assert.match(await add.ariaSnapshot(),/^- button "Add sample"(?: \[active\])?$/);
    assert.ok(await specimen.getByRole('button',{name:'Sample previousPeriod'}).isDisabled());
    assert.equal(await specimen.getByRole('button',{name:'Sample sortFiles'}).getAttribute('aria-pressed'),'true');
    const metrics=()=>add.evaluate(b=>{
      const s=b.querySelector('svg'),st=getComputedStyle(s.firstElementChild),box=n=>n.getBoundingClientRect();
      return {glyph:box(s).width,target:box(b).height,gap:getComputedStyle(b).gap,weight:st.strokeWidth,
        colourMatches:st.stroke===getComputedStyle(b).color,centred:Math.abs(box(s).top+box(s).height/2-box(b).top-box(b).height/2)<=1};
    });
    const normal=await metrics();
    assert.equal(normal.glyph,16);assert.equal(normal.weight,'2px');assert.equal(normal.gap,'8px');
    assert.ok(normal.centred && normal.colourMatches);
    await add.hover();assert.deepEqual(await metrics(),normal);
    await add.evaluate(b=>{b.style.setProperty('--icon-stroke-width','1.5');b.style.setProperty('--icon-command-size','15px');});
    assert.deepEqual(await metrics(),{...normal,weight:'1.5px',glyph:15});
    await add.evaluate(b=>{b.style.removeProperty('--icon-stroke-width');b.style.removeProperty('--icon-command-size');});
    assert.deepEqual(await metrics(),normal);
    result.themes[theme].commandMeasurement=normal;
    await capture(lab,specimen,'lab',theme);
  }
  assert.deepEqual(result.errors,[]);
  await fs.writeFile(path.join(out,'screens.json'),JSON.stringify(result,null,2)+'\n');
} finally {
  if(run)await run.stop();
  if(app)await app.close();
  await fs.rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
