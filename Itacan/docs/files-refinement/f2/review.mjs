import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';
import {makeFixture,project,resource,second,deep,longFile,longRoute,note} from './fixture.mjs';
import {measure} from './measure.mjs';

// Each replay operates on one real build/app and an independent disposable library/profile.
const section=process.argv[2]||'visual';
assert.ok(['visual','adjustments','interactions','scope'].includes(section));
const out=import.meta.dirname,temp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-f2-'));
const dir=path.join(temp,'Field library'),result={section};
let run;
try{
  const pledge=await makeFixture(dir);
  run=await desktop(temp,dir);
  const {page,button}=run;
  const panel=page.locator('.workspace-work > .files').first(),browser=panel.locator('.folder-browser');
  const preview=browser.locator('.file-preview-pane'),body=preview.locator('.file-preview-content');
  const folder=p=>browser.locator('[data-folder="'+p+'"]'),row=p=>browser.locator('.file-row[data-path="'+p+'"]');
  const menu=name=>page.getByRole('menuitem',{name,exact:true});
  const paint=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const settled=async()=>{
    await page.waitForFunction(()=>!document.querySelector('#application').inert && !document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await paint();
  };
  async function home(){
    if(!await page.locator('.home').count())await button('Home').click();
    await page.locator('.home').waitFor();
  }
  async function workspace(owner){
    await home();
    await page.locator('.collection-card[data-path="'+owner+'"]').click();
    await folder(owner).press('Enter');
    await browser.locator('.folder-crumbs').getByText('Contents',{exact:true}).waitFor();await settled();
  }
  async function visit(owner,relative){
    let target=owner;
    for (const name of relative.split('/')){
      target+='/'+name;
      await row(target).press('Enter');await settled();
      assert.equal(await browser.locator('.folder-crumbs [aria-current]').innerText(),name);
    }
    return target;
  }
  async function expand(open){
    await button((open?'Expand':'Collapse')+' Files').press('Enter');await settled();
    assert.equal(await panel.evaluate(n=>n.hasAttribute('data-expanded')),open);
  }
  async function command(target,name){
    await target.press('Shift+F10');await menu(name).press('Enter');await settled();
  }
  async function appearance(theme,density='Comfortable',text='Standard'){
    await button('Settings').click();await run.action('Appearance').click();
    for(const [label,value] of [['Theme',theme],['Density',density],['Text size',text]]){
      await run.dialog().getByLabel(label,{exact:true}).selectOption(value);
    }
    await run.action('Close dialog').click();await settled();
  }
  async function width(width,height=1440){
    await page.setViewportSize({width,height});await settled();
  }
  async function css(values){
    await browser.evaluate((n,values)=>{
      for(const [key,value] of Object.entries(values)){
        if(value===null)n.style.removeProperty(key);else n.style.setProperty(key,value);
      }
    },values);await paint();
  }
  const metrics=()=>panel.evaluate(measure);
  const screenshots={};
  async function shot(key){
    // The full-height comparison viewport keeps the stationary app bars clear of the panel.
    await page.mouse.move(1,1);await page.locator('#view').evaluate(n=>n.scrollTop=0);await paint();
    await panel.screenshot({path:path.join(out,key+'.png')});
    const data=await metrics();
    assert.equal(data.outerOverflow,0);
    screenshots[key]=data;
    return data;
  }
  const close=(a,b,tolerance=.1)=>assert.ok(Math.abs(a-b)<=tolerance,a+' ≠ '+b);
  const harness={dir,pledge,page,run,panel,browser,preview,body,folder,row,menu,home,workspace,visit,expand,
    command,appearance,width,css,metrics,shot,paint,settled,button,close,result};
  const provenance=await identity(page,run.app);
  result.electron=provenance.electron;result.served=provenance.served;

  if(section==='visual'){
    for(const [scheme,theme] of [['light','Classic Light'],['dark','Classic Dark']]){
      await width(1440);await appearance(theme);
      for(const [surface,owner] of [['project',project],['resource',resource]]){
        const key=scheme+'-'+surface;
        await workspace(owner);
        // Start both themes with the same disclosure and sort state in the disposable library.
        const openRoots=browser.locator('[data-tree-path][aria-level="1"][aria-expanded=true]');
        while(await openRoots.count()){await openRoots.first().press('ArrowLeft');await settled();}
        const nameSort=browser.locator('.file-columns [data-key=name]');
        if(!(await nameSort.getAttribute('aria-description')).includes('ascending'))await nameSort.press('Enter');
        if(surface==='project'){
          await shot(key+'-root');
          assert.equal(await folder(owner).getAttribute('aria-current'),'location');
          const rootPaint=await folder(owner).evaluate(n=>getComputedStyle(n).backgroundColor);
          assert.ok(!['transparent','rgba(0, 0, 0, 0)'].includes(rootPaint));
        }
        const target=await visit(owner,deep),selected=row(target+'/'+longFile);
        await selected.click();
        const quarter=await shot(key+'-25');
        assert.ok(quarter.row.label.endsWith('boundary'));
        close(quarter.treeContent[3],32);
        await css({'--files-compact-tree-share':'33.333333%'});
        const third=await shot(key+'-third');
        assert.ok(third.panes[0][2]>quarter.panes[0][2]+55);
        close(third.row.columns[1][2],quarter.row.columns[1][2]);
        close(third.row.availableName-quarter.row.availableName,quarter.panes[0][2]-third.panes[0][2]);
        await css({'--files-compact-tree-share':null});
        assert.deepEqual((await metrics()).panes,quarter.panes);
        await expand(true);await body.getByText(note,{exact:true}).waitFor();
        const full=await shot(key+'-expanded');
        assert.equal(full.layout,'columns');assert.equal(await browser.locator('.file-row').count(),5);
        for(const other of full.panesDetail.slice(1)){
          close(other.heading[1],full.panesDetail[0].heading[1]);close(other.ruleBottom,full.panesDetail[0].ruleBottom);
          close(other.body[1],full.panesDetail[0].body[1]);
        }
        close(full.headerRule[0],full.browser[0]);close(full.headerRule[2],full.browser[2]);
        assert.deepEqual(full.insets,[15,15,15]);
        if(surface==='project'){
          await width(1440,940);
          await page.locator('#view').evaluate(n=>n.scrollTop+=n.querySelector('.files').getBoundingClientRect().top-135);
          await paint();
          screenshots[scheme+'-prototype-viewport']=await metrics();
          await page.screenshot({path:path.join(out,scheme+'-prototype-viewport.png')});
          await width(1440);
        }
        await command(selected,'Hide file preview');const hidden=await shot(key+'-preview-closed');
        close(hidden.panes[0][2],full.panes[0][2]);assert.equal(hidden.panes.length,2);
        await command(selected,'Show file preview');await body.getByText(note,{exact:true}).waitFor();
        if(surface==='project'){
          await selected.press('Shift+F10');await page.keyboard.press('Escape');
          const focused=await shot(key+'-focused-file');
          assert.ok(await selected.evaluate(n=>n.matches(':focus-visible') && n.innerText.includes('.md')));
          assert.ok(focused.row.box[3]>full.row.box[3]);
          assert.equal(await selected.evaluate(n=>getComputedStyle(n).outlineWidth),'2px');
          for(let index=0;index<3;index++)close(focused.row.columns[index][0],full.row.columns[index][0]);
          const heading=preview.locator('.file-preview-heading');
          await heading.focus();assert.equal(await heading.getAttribute('tabindex'),'0');
          const disclosure=await shot(key+'-focused-heading');
          close(disclosure.panesDetail[0].ruleBottom,full.panesDetail[0].ruleBottom);
          assert.equal(await heading.getAttribute('data-full-name'),longFile);
          await row(target+'/Readings.csv').click({modifiers:['Control']});
          await body.getByText('2 items selected. Select one file to preview.',{exact:true}).waitFor();
          await shot(key+'-multiple');
          await folder(second).click();await row(second+'/Reference notes.md').click();
          await body.getByText('Reference in '+second,{exact:true}).waitFor();await shot(key+'-attached');
        }
        await expand(false);
      }
      await workspace(project);
      await width(620,1400);await visit(project,longRoute);await row(project+'/'+longRoute+'/'+longFile).click();
      await expand(true);await body.getByText(note,{exact:true}).waitFor();
      const below=await shot(scheme+'-below');
      assert.equal(below.layout,'preview-below');
      await appearance(theme,'Compact','Extra large');await width(460,1400);
      const current=browser.locator('.folder-crumbs [aria-current]');
      await current.press('Enter');await settled();await row(project+'/'+longRoute+'/'+longFile).click();
      const stacked=await shot(scheme+'-stacked');
      assert.equal(stacked.layout,'stacked');assert.ok(stacked.panes[1][1]>stacked.panes[0][1] && stacked.panes[2][1]>stacked.panes[1][1]);
      await width(460,720);
      await browser.locator('.file-columns [data-key=name]').press('Enter');
      for(const [key,move] of [['mtime','Tab'],['ctime','Tab'],['mtime','Shift+Tab'],['name','Shift+Tab']]){
        const control=browser.locator('.file-columns [data-key='+key+']');
        await page.keyboard.press(move);assert.ok(await control.evaluate(n=>n===document.activeElement));
        await page.keyboard.press('Enter');await paint();
        const coordinates=await control.evaluate(n=>{
          const button=n.getBoundingClientRect(),table=n.closest('.file-table').getBoundingClientRect();
          return {left:button.left,right:button.right,tableLeft:table.left,tableRight:table.right};
        });
        assert.ok(coordinates.left>=coordinates.tableLeft-1 && coordinates.right<=coordinates.tableRight+1,JSON.stringify(coordinates));
      }
      await page.screenshot({path:path.join(out,scheme+'-short-viewport.png')});
      await expand(false);
    }
    result.screens=screenshots;
  } else if(section==='adjustments'){
    await width(1440);await workspace(project);await visit(project,deep);
    const selected=row(project+'/'+deep+'/'+longFile);await selected.click();await expand(true);await body.getByText(note,{exact:true}).waitFor();
    const before=await metrics();
    const values={'--files-inline-inset':'26px','--files-bottom-inset':'25px','--files-tree-share':'28%','--files-preview-share':'27%',
      '--files-divider-width':'3px','--files-divider-color':'rgb(71, 79, 83)','--files-heading-rule-width':'3px',
      '--files-heading-rule-color':'rgb(85, 97, 105)','--files-heading-rule-above':'9px','--files-heading-rule-below':'11px',
      '--files-crumb-gap':'9px','--files-crumb-padding':'6px','--files-heading-font':'400 15px system-ui',
      '--files-date-width':'140px','--files-row-padding':'14px','--files-row-rule-width':'2px',
      '--files-row-rule-color':'rgb(111, 119, 122)','--files-row-selected':'rgb(101, 109, 112)',
      '--files-row-hover':'rgb(91, 94, 97)','--files-preview-block-padding':'16px','--files-preview-inline-padding':'20px'};
    try {
      await css(values);
      const trial=await metrics();
      assert.deepEqual(trial.insets,[27,27,26]);assert.deepEqual(trial.headerRule,before.headerRule);
      close(trial.panes[0][2],trial.browser[2]*.28);close(trial.panes[2][2],trial.browser[2]*.27);
      close(trial.panesDetail[0].ruleBottom-before.panesDetail[0].ruleBottom,7);
      close(trial.panesDetail[0].body[1]-trial.panesDetail[0].ruleBottom,11);
      assert.equal(trial.panesDetail[2].rule,'3px solid rgb(85, 97, 105)');
      assert.equal(trial.panesDetail[1].divider,'3px solid rgb(71, 79, 83)');
      close(trial.row.columns[1][2],140);assert.ok(trial.row.box[3]>before.row.box[3]);
      assert.equal(trial.row.background,'rgb(101, 109, 112)');
      assert.equal(trial.row.rule,'2px solid rgb(111, 119, 122)');
      await row(project+'/'+deep+'/Readings.csv').hover();
      assert.equal(await row(project+'/'+deep+'/Readings.csv').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(91, 94, 97)');
      const locals=await browser.evaluate(n=>Object.fromEntries([['crumbGap','.folder-crumbs','gap'],['crumbPadding','.folder-crumbs button','paddingInlineStart'],
        ['headFont','.file-columns button','fontSize'],['previewBlock','.file-preview-content','paddingTop'],['previewInline','.file-preview-content','paddingLeft']]
        .map(([key,selector,prop])=>[key,getComputedStyle(n.querySelector(selector))[prop]])));
      assert.deepEqual(locals,{crumbGap:'9px',crumbPadding:'6px',headFont:'15px',previewBlock:'16px',previewInline:'20px'});
      result.trial={before,trial,locals};
    } finally {await css(Object.fromEntries(Object.keys(values).map(k=>[k,null])));}
    assert.deepEqual((await metrics()).panes,before.panes);
    await width(740);
    const originalTier=await metrics();
    await css({'--files-list-min-em':'34','--files-tree-min-em':'19','--files-preview-min-em':'20'});await width(739);
    const adjustedTier=await metrics();assert.equal(adjustedTier.layout,'stacked');
    await css({'--files-list-min-em':null,'--files-tree-min-em':null,'--files-preview-min-em':null});await width(740);
    assert.equal((await metrics()).layout,originalTier.layout);
    result.tiers={before:originalTier.layout,adjusted:adjustedTier.layout,restored:(await metrics()).layout};
    await width(1440);await workspace(resource);await visit(resource,deep);
    await row(resource+'/'+deep+'/'+longFile).click();await expand(true);await body.locator('pre').waitFor();
    const resourceBefore=await metrics();
    await css(values);
    const resourceTrial=await metrics();
    assert.deepEqual(resourceTrial.insets,result.trial.trial.insets);
    assert.deepEqual(resourceTrial.panes,result.trial.trial.panes);
    assert.deepEqual(resourceTrial.row.columns,result.trial.trial.row.columns);
    await css(Object.fromEntries(Object.keys(values).map(k=>[k,null])));
    assert.deepEqual((await metrics()).panes,resourceBefore.panes);
    result.resource={original:resourceBefore.panes,trial:resourceTrial.panes,restored:(await metrics()).panes};
  } else {
    const {interactionReview,scopeReview}=await import('./interactions.mjs');
    await (section==='interactions'?interactionReview:scopeReview)(harness);
  }
  assert.deepEqual(run.errors,[]);result.pageErrors=run.errors;
  await fs.writeFile(path.join(out,section+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log('Passed F2 '+section);
}finally{
  try {await run?.stop();}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
}
