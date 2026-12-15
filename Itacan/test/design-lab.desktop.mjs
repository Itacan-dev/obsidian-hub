import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import electron from 'electron';
import {_electron} from 'playwright-core';
import preferences from '../contracts/preferences.cjs';
import {measureContrast} from './design-lab/contrast.mjs';
import {exerciseTitleMappings} from './typography-metrics.mjs';
import {inspectButtons} from './design-lab/button-review.mjs';
import {buildLab} from './design-lab/build.mjs';

const directory = await mkdtemp(path.join(tmpdir(),'itacan-lab-check-'));
const [screenshots, comparison] = process.argv.slice(2);
const env = {...process.env};
delete env.ELECTRON_RUN_AS_NODE;
let app;
try {
  await buildLab(directory);
  if (screenshots) await mkdir(screenshots,{recursive:true});
  const reference = comparison ? JSON.parse(await readFile(comparison,'utf8')) : [];
  let matched = 0;
  app = await _electron.launch({executablePath:electron,env,
    args:['--user-data-dir='+path.join(directory,'profile'),path.join(directory,'host.cjs')]});
  const page = await app.firstWindow();
  page.setDefaultTimeout(6000);
  await page.context().setOffline(true);
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:1240,height:940});
  const select = (label,value) => page.getByLabel(label,{exact:true}).selectOption(value);
  const button = name => page.getByRole('button',{name,exact:true});
  const tab = name => page.getByRole('link',{name}).click();
  async function capture(name) {
    if (!screenshots) return;
    await page.mouse.move(0,0);
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:path.join(screenshots,name+'.png'),fullPage:true});
  }
  await page.getByLabel('Theme',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>typeof window.itacan),'undefined');
  assert.equal(await page.evaluate(()=>typeof window.require),'undefined');
  const typeSamples=[];
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const heatAdjustments = [];
  assert.deepEqual(preferences.choices.theme,['Classic Light','Classic Dark']);
  for (const [theme,metadata] of Object.entries(preferences.themes)) {
    const stem = (metadata.candidate ? 'forest-' : '')+metadata.scheme;
    await select('Theme',theme);
    await tab('Foundations');
    if(!metadata.candidate){
      await select('Density','Comfortable');await select('Text size','Standard');
      const evidence=page.locator('.boundary-captures');
      await evidence.locator('summary').click();
      assert.equal(await evidence.locator('img').evaluate(async img=>{await img.decode();return img.naturalWidth;}),612);
      await evidence.evaluate(node=>node.open=false);
      await button('Inspect menu').click();await page.keyboard.press('Escape');
      await button('Inspect window').click();await button('Done').click();
      await page.getByLabel('Observation',{exact:true}).focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
      assert.ok(await page.getByLabel('Observation',{exact:true}).evaluate(e=>e.matches(':focus-visible')));
      await evidence.evaluate(node=>node.open=false);
      if(screenshots)await page.locator('#boundary-specimen').screenshot({path:path.join(screenshots,stem+'-boundaries.png')});
    }
    for (const [index,preference] of preferences.choices.textSize.entries()) {
      await select('Text size',preference);
      const specimen=page.locator('#type-specimen');
      const sizes=await specimen.locator('.primitive-sizes span').evaluateAll(nodes=>nodes.map(n=>parseFloat(getComputedStyle(n).fontSize)));
      const multiplier=[15,17,19][index]/15;
      const primitives=[12,13,14,16,18,22,26];
      assert.equal(sizes.length,primitives.length);
      assert.ok(sizes.every((v,i)=>Math.abs(v-primitives[i]*multiplier)<0.01));
      const mapping=await page.evaluate(exerciseTitleMappings,{panel:'#type-specimen .type-panel',card:'#type-specimen .type-card'});
      assert.deepEqual(mapping.panel,['23px',mapping.before[1]]);
      assert.deepEqual(mapping.card,[mapping.before[0],'21px']);
      assert.deepEqual(mapping.restored,mapping.before);
      const families=await specimen.evaluate(section=>Object.fromEntries(
        ['type-page','type-card','type-body'].map(role=>[role,getComputedStyle(section.querySelector('.'+role)).fontFamily])));
      assert.ok(families['type-page'].includes(metadata.candidate?'Baskervville':'system-ui'));
      assert.ok(families['type-body'].includes(metadata.candidate?'Instrument Sans':'system-ui'));
      await page.evaluate(()=>document.fonts.ready);
      const faces={};
      const {root}=await cdp.send('DOM.getDocument');
      for(const role of ['page','card','body','control']){
        const sample=specimen.locator('.type-'+role).first();
        await sample.scrollIntoViewIfNeeded();
        await sample.evaluate(async e=>{
          await document.fonts.load(getComputedStyle(e).font,e.textContent);
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        });
        const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#type-specimen .type-'+role});
        const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
        faces[role]=fonts.map(font=>font.postScriptName);
        assert.ok(faces[role].length,'Rendered glyphs for '+theme+' '+role);
        if(metadata.candidate) assert.ok(fonts.some(font=>font.isCustomFont && font.familyName.includes(role==='page'?'Baskervville':'Instrument Sans')));
      }
      typeSamples.push({theme,preference,sizes,mapping,families,faces});
      if (screenshots && theme==='Classic Light') await specimen.screenshot({path:path.join(screenshots,'type-'+preference.replace(' ','-')+'.png')});
    }
    for(const density of preferences.choices.density){
      await select('Density',density);
      for(const textSize of preferences.choices.textSize){
        await select('Text size',textSize);
        const section=page.locator('#spacing-specimen');
        const dimensions=await section.evaluate(e=>{
          const box=n=>n.getBoundingClientRect();
          const actions=e.querySelector('.actions'),[ordinary,compact]=actions.children;
          const fields=e.querySelectorAll('.field');
          function sample(){
            return {actions:box(compact).left-box(ordinary).right,related:box(fields[1]).top-box(fields[0]).bottom,
              field:parseFloat(getComputedStyle(fields[0]).gap),internal:parseFloat(getComputedStyle(ordinary).gap)};
          }
          const root=document.documentElement, before=sample();
          let changed;
          try{root.style.setProperty('--action-gap','19px');changed=sample();}
          finally{root.style.removeProperty('--action-gap');}
          return {before,changed,restored:sample(),bars:[...e.querySelectorAll('.space i')].map(n=>box(n).width),
            ordinary:box(ordinary).height,compact:box(compact).height};
        });
        const expectedGaps=density==='Comfortable' ? [8,12,16] : [6,8,12];
        const [actions,related,groups]=expectedGaps;
        await section.getByText(
          'Peer actions '+actions+' px · Related fields '+related+' px · Form groups '+groups+' px',{exact:true}
        ).waitFor();
        assert.deepEqual(dimensions.bars,[4,8,12,16,24,32,48]);
        assert.deepEqual(dimensions.before,{actions:density==='Compact'?6:8,related:density==='Compact'?8:12,field:8,internal:8});
        assert.deepEqual(dimensions.changed,{...dimensions.before,actions:19});
        assert.deepEqual(dimensions.restored,dimensions.before);
        assert.ok(dimensions.ordinary>=36 && dimensions.compact>=24);
        if(screenshots && textSize==='Standard' && !metadata.candidate)
          await section.screenshot({path:path.join(screenshots,stem+'-spacing-'+density+'.png')});
      }
    }
    await select('Density','Comfortable');
    await select('Text size','Standard');
    await capture(stem+'-foundations');
    const specimen = page.locator('#heatmap-specimen');
    if (screenshots) await specimen.screenshot({path:path.join(screenshots,stem+'-heatmap.png')});
    const cells = specimen.locator('.heat-day');
    assert.equal(await cells.count(),365);
    const change = await specimen.evaluate(section=>{
      const root = document.documentElement;
      const pixel = document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      function painted() {
        return Array.from({length:5},(_,level)=>{
          const cell = section.querySelector('.heat-day[data-level="'+level+'"]:enabled');
          pixel.fillStyle = getComputedStyle(cell).backgroundColor;
          pixel.fillRect(0,0,1,1);
          return '#'+Array.from(pixel.getImageData(0,0,1,1).data.slice(0,3),
            v=>v.toString(16).padStart(2,'0')).join('');
        });
      }
      function temporary(property,value) {
        const previous = root.style.getPropertyValue(property);
        try { root.style.setProperty(property,value); return painted(); }
        finally { if (previous) root.style.setProperty(property,previous); else root.style.removeProperty(property); }
      }
      return {before:painted(),baseEdit:temporary('--heat-activity','#184da0'),
        opacityEdit:temporary('--heat-opacity-2','81%'),zeroEdit:temporary('--heat-0','#fafafa'),restored:painted()};
    });
    const palette = await page.locator('html').evaluate(measureContrast);
    assert.deepEqual(change.before,palette.heat.map((_,i)=>palette.colors['heat-'+i]));
    assert.deepEqual(change.restored,change.before);
    for (const [edit,levels] of [['baseEdit',[1,2,3,4]],['opacityEdit',[2]],['zeroEdit',[0]]]) {
      assert.deepEqual(change[edit].flatMap((color,i)=>color===change.before[i]?[]:[i]),levels);
    }
    heatAdjustments.push({theme,...change});
    await cells.first().focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await cells.nth(7).evaluate(cell=>cell===document.activeElement),true);
    await page.keyboard.press('Enter');
    assert.match(await specimen.getByRole('status').textContent(),/2025-01-08/);
    const weights=await specimen.locator('tbody tr td:nth-child(2)').allTextContents();
    assert.deepEqual(weights.slice(1),['10%','30%','60%','100%']);
    for (let level=0;level<=4;level++) {
      const cell=specimen.locator('.heat-day[data-level="'+level+'"]').first();
      const day=await cell.getAttribute('data-day');
      const label=level ? 'Field station '+level : 'Create progress report';
      assert.ok((await cell.getAttribute('aria-label')).includes(day));
      assert.ok((await cell.getAttribute('aria-label')).includes(label));
      await cell.press('Enter');
      assert.ok(await cell.evaluate(node=>node.matches(':focus-visible') && getComputedStyle(node).outlineStyle==='solid'));
      assert.ok((await specimen.getByRole('status').textContent()).includes(level ? level+'/4' : 'No progress recorded'));
    }
    await tab('Components');
    await capture(stem+'-components');
    if(screenshots && !metadata.candidate){
      await select('Density','Comfortable');await select('Text size','Standard');await select('Accent colour','Theme default');
      const fields=page.getByRole('heading',{name:'Fields',exact:true}).locator('..');
      const checkbox=fields.getByRole('checkbox',{name:'Reviewed note'});
      await checkbox.focus();await checkbox.press('Tab');await page.keyboard.press('Shift+Tab');
      assert.ok(await checkbox.evaluate(e=>e.matches(':focus-visible') && getComputedStyle(e.parentElement).outlineWidth==='2px'));
      const day=fields.getByLabel('Start date',{exact:true}),time=fields.getByLabel('Start time',{exact:true});
      await day.fill('2026-11-29');assert.ok(await time.isEnabled());await day.fill('');assert.ok(await time.isDisabled());
      await checkbox.focus();await fields.screenshot({path:path.join(screenshots,stem+'-fields.png')});
      const gallery=fields.locator('.input-captures');await gallery.locator('summary').click();
      assert.equal(await gallery.locator('img:visible').count(),2);
      await gallery.locator('img:visible').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      await gallery.evaluate(e=>e.open=false);
    }
    const save = button('Save note');
    const examples = page.locator('#components .specimen').first();
    await examples.scrollIntoViewIfNeeded();
    for (const state of ['default','hover']) {
      if (state==='hover') await save.hover(); else await page.mouse.move(0,0);
      const paint = await save.evaluate(node=>[getComputedStyle(node).color,getComputedStyle(node).backgroundColor]
        .map(rgb=>'#'+rgb.match(/\d+/g).map(n=>Number(n).toString(16).padStart(2,'0')).join('')));
      assert.deepEqual(paint,[palette.colors['on-accent'],palette.colors[state==='hover'?'accent-hover':'accent-fill']]);
      if (screenshots && !metadata.candidate) {
        // Read Electron's already-painted window without resizing or scrolling it for a capture.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const bounds = await examples.boundingBox();
        const rect = Object.fromEntries(Object.entries(bounds).map(([key,n])=>[key,Math.round(n)]));
        const box = await save.boundingBox();
        const image = await app.evaluate(async({BrowserWindow},rect)=>{
          const frame = await BrowserWindow.getAllWindows()[0].webContents.capturePage(rect);
          return frame.toPNG().toString('base64');
        },rect);
        const point = {x:Math.round(box.x+6)-rect.x,y:Math.round(box.y+box.height/2)-rect.y};
        const pixel = await app.evaluate(({nativeImage},{image,point})=>{
          const frame = nativeImage.createFromBuffer(Buffer.from(image,'base64'));
          const [b,g,r] = frame.crop({...point,width:1,height:1}).toBitmap();
          return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
        },{image,point});
        assert.equal(pixel,paint[1],stem+' captured '+state+' action fill');
        await writeFile(path.join(screenshots,stem+'-actions-'+state+'.png'),Buffer.from(image,'base64'));
      }
    }
  }
  if (screenshots) await writeFile(path.join(screenshots,'heat-adjustments.json'),JSON.stringify(heatAdjustments,null,2)+'\n');
  await cdp.detach();
  if (screenshots) await writeFile(path.join(screenshots,'type-samples.json'),JSON.stringify(typeSamples,null,2)+'\n');
  const contrast = [];
  for (const theme of Object.keys(preferences.themes)) {
    await select('Theme',theme);
    for (const accent of preferences.choices.accent) {
      await select('Accent colour',accent);
      const root = page.locator('html');
      const palette = await root.evaluate(measureContrast);
      const identity = await root.evaluate(node=>{
        const style=getComputedStyle(node);
        const roles=['line','pdf-paper','pdf-selection','dialog-backdrop','dialog-shadow','cover-shade-start','cover-shade-end',
          'body','display','mono','type-page','type-window','type-panel','type-card','type-section','type-body',
          'type-control','type-support','type-meta','type-tracking','control-radius','panel-radius','border-width'];
        return {scheme:style.colorScheme,...Object.fromEntries(roles.map(key=>[key,style.getPropertyValue('--'+key).trim()]))};
      });
      assert.equal(identity.scheme,preferences.themes[theme].scheme);
      contrast.push({theme,accent,identity,...palette});
      for (const pair of palette.pairs)
        assert.ok(pair.ratio>=pair.minimum,theme+' / '+accent+' / '+pair.foreground+' on '+pair.background+' = '+pair.ratio);
      assert.ok(palette.heat.every((ratio,i)=>i<=1 || ratio>palette.heat[i-1]),theme+' heat levels');
      await button('Delete draft').click();
      const remove = button('Delete');
      for (const hover of [false,true]) {
        if (hover) await remove.hover(); else await page.mouse.move(0,0);
        const actual = await remove.evaluate(node=>[getComputedStyle(node).color,getComputedStyle(node).backgroundColor]);
        const rgb = hex=>'rgb('+hex.slice(1).match(/../g).map(h=>parseInt(h,16)).join(', ')+')';
        assert.deepEqual(actual,[rgb(palette.colors['on-danger']),rgb(palette.colors[hover?'danger-hover':'danger'])]);
      }
      await page.keyboard.press('Escape');
      const base = contrast.find(row=>row.theme===theme);
      assert.deepEqual(identity,base.identity,'Theme properties changed with '+accent);
      for (const [key,value] of Object.entries(palette.colors))
        if (!key.startsWith('accent-') && key!=='on-accent') assert.equal(value,base.colors[key],key+' independent of '+accent);

      for (const density of preferences.choices.density) {
        await select('Density',density);
        for (const textSize of preferences.choices.textSize) {
          await select('Text size',textSize);
          const match = reference.find(s=>s.theme===theme && s.accent===accent && s.density===density && s.textSize===textSize);
          if (match) await button('Open note dialog').click();
          const actual = await page.evaluate(()=>{

            const root = document.documentElement;
            const css = getComputedStyle(root);
            const action = getComputedStyle((document.querySelector('dialog[open] .primary') || document.querySelector('#components .primary')));
            const input = getComputedStyle(document.querySelector('#components .field input'));
            return {state:{...root.dataset},size:css.fontSize,
              action:{backgroundColor:action.backgroundColor,color:action.color,padding:action.padding,
                borderRadius:action.borderRadius,minHeight:action.minHeight,fontFamily:action.fontFamily},
              input:{backgroundColor:input.backgroundColor,color:input.color,padding:input.padding,borderRadius:input.borderRadius}};
          });
          assert.equal(actual.action.borderRadius,'6px');
          assert.equal(actual.input.borderRadius,'6px');
          const edges=await page.locator('html').evaluate(root=>{
            const css=getComputedStyle(root);
            const roles=['panel-radius','card-radius','menu-radius','surface-frame-width','control-frame-width',
              'separator-width','floating-frame-width','divider-stroke-width'];
            return roles.map(key=>css.getPropertyValue('--'+key).trim());
          });
          assert.deepEqual(edges,['8px','8px','8px','1px','1px','1px','1px','1px']);
          const iconRoles=await page.locator('.lab-icons svg[data-icon-role]').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.iconRole,[getComputedStyle(n).width,getComputedStyle(n).strokeWidth]])));
          assert.deepEqual(iconRoles,{command:['16px','2px'],'compact-command':['14px','2px'],object:['17px','2px'],disclosure:['14px','2px']});
          assert.equal(actual.size,{'Standard':'15px','Large':'17px','Extra large':'19px'}[textSize]);
          for (const [key,value] of Object.entries({theme,accent,density,textSize})) assert.equal(actual.state[key],value);
          if (match) {
            await page.keyboard.press('Escape');
            matched++;
            for (const [group,selector] of [['action','dialog[open] .primary'],['input','dialog[open] input']])
              for (const [key,value] of Object.entries(actual[group])) assert.equal(value,match.result[selector][key],selector+' '+key);
          }
        }
      }
    }
  }
  assert.equal(matched,reference.length);
  if (screenshots) await writeFile(path.join(screenshots,'contrast.json'),JSON.stringify(contrast,null,2)+'\n');
  await select('Theme','Classic Light');
  await page.emulateMedia({colorScheme:'dark'});
  await select('Accent colour','Forest');
  await select('Density','Comfortable');
  await select('Text size','Standard');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'Classic Light');
  await select('Motion','Reduced');
  assert.ok(await button('Save note').evaluate(node=>parseFloat(getComputedStyle(node).animationDuration)<0.001));
  await select('Motion','System');

  // Edit the loaded foundation rule, exactly as in the CSS inspector. Always put both values back.
  const adjustments = await page.evaluate(()=>{
    const rule = [...document.styleSheets].flatMap(sheet=>[...sheet.cssRules])
      .find(rule=>rule.selectorText===':root' && rule.style.getPropertyValue('--control-radius'));
    const action = document.querySelector('#components .row button:has(svg)');
    const field = document.querySelector('#components .field');
    function read() {
      return [getComputedStyle(action).borderRadius,getComputedStyle(field.control).borderRadius,
        getComputedStyle(action).columnGap,getComputedStyle(field).rowGap];
    }
    function dimensions() {
      return [action.getBoundingClientRect().width,
        field.control.getBoundingClientRect().top-field.getBoundingClientRect().top];
    }
    const before = read();
    const initialDimensions = dimensions();
    const radius = rule.style.getPropertyValue('--control-radius'), gap = rule.style.getPropertyValue('--s2');
    let changed, measuredDimensions;
    try {
      rule.style.setProperty('--control-radius','19px');
      rule.style.setProperty('--s2','13px');
      changed = read();
      measuredDimensions = dimensions();
    } finally {
      rule.style.setProperty('--control-radius',radius);
      rule.style.setProperty('--s2',gap);
    }
    return {before,changed,restored:read(),initialDimensions,measuredDimensions,restoredDimensions:dimensions()};
  });
  assert.deepEqual(adjustments.changed,['19px','19px','13px','13px']);
  assert.deepEqual(adjustments.restored,adjustments.before);
  assert.deepEqual(adjustments.measuredDimensions,adjustments.initialDimensions.map(value=>value+5));
  assert.deepEqual(adjustments.restoredDimensions,adjustments.initialDimensions);
  console.log('Button/input radius and button/field gap:',adjustments);

  const save = button('Save note');
  const background = () => save.evaluate(node=>getComputedStyle(node).backgroundColor);
  const resting = await background();
  await save.hover();
  assert.notEqual(await background(),resting);
  await page.mouse.down();
  assert.ok(await save.evaluate(node=>node.matches(':active')));
  await page.mouse.up();
  await button('New folder').focus();
  await page.keyboard.press('Shift+Tab');
  assert.ok(await save.evaluate(node=>node.matches(':focus-visible') && getComputedStyle(node).outlineStyle==='solid'));
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#components [role=status]').first().textContent(),'Save note activated.');
  await button('Pin note').press('Space');
  assert.equal(await button('Pin note').getAttribute('aria-pressed'),'false');
  assert.ok(await button('Restore draft').isDisabled());
  await select('Destination','Archive');
  assert.equal(await page.getByLabel('Destination',{exact:true}).inputValue(),'Archive');
  await select('Theme','Classic Dark');
  await select('Accent colour','Plum');
  await select('Density','Compact');
  const choose = button('Choose destination');
  await choose.press('Enter');
  assert.ok(await page.getByRole('menuitem',{name:'Archived'}).isDisabled());
  await page.keyboard.press('ArrowRight');
  await page.getByRole('menuitem',{name:'Pin destination'}).press('Enter');
  assert.equal(await page.locator('#components [role=status]').last().textContent(),'Field notes pinned.');
  await choose.press('Enter');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem',{name:'Northern transect reference observations'}).waitFor();
  await capture('dark-compact-menu');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Project folders');
  await page.keyboard.press('Escape');
  assert.ok(await choose.evaluate(node=>node===document.activeElement));
  await select('Theme','Classic Light');
  await select('Accent colour','Forest');
  await select('Density','Comfortable');
  const trigger = button('Open note dialog');
  await trigger.press('Enter');
  const name = page.getByLabel('Note name');
  assert.ok(await name.evaluate(node=>node===document.activeElement));
  await button('Save').click();
  assert.ok(await name.evaluate(node=>node.validity.valueMissing));
  await name.fill('Field notes');
  await button('Save').click();
  await page.getByRole('alert').filter({hasText:'A note with this name already exists.'}).waitFor();
  assert.ok(await page.getByLabel('Observations',{exact:true}).evaluate(node=>node.scrollHeight>node.clientHeight));
  await capture('light-dialog-error');
  await page.keyboard.press('Escape');
  assert.ok(await trigger.evaluate(node=>node===document.activeElement));
  await trigger.press('Space');
  await button('Cancel').click();
  assert.ok(await trigger.evaluate(node=>node===document.activeElement));
  await trigger.press('Enter');
  await name.fill('Plot twelve');
  await button('Save').click();
  await page.getByRole('dialog').waitFor({state:'detached'});
  assert.match(await page.locator('#components [role=status]').first().textContent(),/Saved Plot twelve/);
  await button('Open wide dialog').click();
  assert.ok(await page.getByRole('dialog').evaluate(node=>node.classList.contains('wide')));
  await button('Close dialog').click();
  assert.ok(await button('Open wide dialog').evaluate(node=>node===document.activeElement));
  await button('Delete draft').press('Enter');
  assert.ok(await button('Cancel').evaluate(node=>node===document.activeElement));
  await page.keyboard.press('Escape');
  assert.ok(await button('Delete draft').evaluate(node=>node===document.activeElement));
  await page.setViewportSize({width:400,height:650});
  for (const section of ['Foundations','Components']) {
    await tab(section);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await inspectButtons(page,process.env.ITACAN_BUTTON_EVIDENCE);
  if(process.env.ITACAN_ICON_EVIDENCE){
    await page.setViewportSize({width:1240,height:940});
    await tab('Components');
    await select('Accent colour','Theme default');await select('Density','Comfortable');await select('Text size','Standard');
    const section=page.locator('.lab-icons');
    for(const theme of ['Classic Light','Classic Dark']){
      await select('Theme',theme);
      const add=section.getByRole('button',{name:'Add sample'});
      await add.focus();await add.press('Shift+Tab');await page.keyboard.press('Tab');
      assert.ok(await add.evaluate(e=>e.matches(':focus-visible')));
      await section.screenshot({path:path.join(process.env.ITACAN_ICON_EVIDENCE,theme.endsWith('Dark')?'lab-dark.png':'lab-light.png')});
    }
    await section.locator('input').check();
    assert.ok(await section.evaluate(e=>e.classList.contains('measure-icons')));
    const svg=section.locator('svg[data-intent=closeDocument]');
    const root=page.locator('html');
    try{
      await root.evaluate(e=>e.style.setProperty('--icon-compact-command-size','12px'));
      assert.equal(await svg.evaluate(e=>e.getBoundingClientRect().width),12);
      assert.equal(await section.locator('[data-intent=discloseOpen]').evaluate(e=>e.getBoundingClientRect().width),14);
    }finally{await root.evaluate(e=>e.style.removeProperty('--icon-compact-command-size'));}
    assert.equal(await svg.evaluate(e=>e.getBoundingClientRect().width),14);
    console.log('Passed icon matrix, keyboard focus, overlay and reversible compact-role laboratory check.');
  }
  assert.deepEqual(errors,[]);
  console.log('Passed 120 appearance combinations, fixed theme under OS changes, shared controls, keyboard, dialog validation, focus return and narrow layouts.');
  if (reference.length) console.log('Compared control paint and sizing with',reference.length,'production snapshots.');
} finally {
  if (app) await app.close();
  await rm(directory,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}
