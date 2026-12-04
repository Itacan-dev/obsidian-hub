import assert from 'node:assert/strict';
import {measureBoundaryEdits} from './boundary-adjustments.mjs';
import {readFile} from 'node:fs/promises';

export async function reviewBoundaries({page,app,fs,path,out,theme,btn,db,close,task,size,settle,openLibrary,empty,populated}){
    const dest=path.join(out,theme);
    await fs.mkdir(dest,{recursive:true});
    const observe=await readFile(new URL('../docs/phase-4d/observe.js',import.meta.url),'utf8');
    const samples=[],adjustments=[],keyboard=[];
    const verify=!process.argv.includes('--boundary-baseline');
    async function keyboardCheck(label,node,width){
      // Enter through keyboard navigation so the browser applies :focus-visible.
      await node.focus();await node.press('Shift+Tab');await page.keyboard.press('Tab');
      const value=await node.evaluate(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {
        focused:e.matches(':focus-visible'),outline:s.outlineWidth,offset:s.outlineOffset,color:s.outlineColor,
        box:[r.width,r.height],viewport:innerWidth,scroll:e.parentElement.scrollLeft
      };});
      assert.ok(value.focused,label);assert.equal(value.outline,width+'px',label);assert.equal(value.offset,-width+'px',label);
      keyboard.push({label,...value});
    }
    const home='.check-target|.calendar-panel header button|#routes .button[aria-pressed=true]|.dashboard-cover|#navigation|#capture-bar|.dashboard-context input|.calendar-panel|.plan-panel|.work-panel:not(.plan-panel)|.progress-panel|.home-section.panel|.resource-grid|.calendar-panel header|.project-grid .empty|.task-check-target|.task-row input|.task-row|.progress-row|.progress-years button|.progress-years button:disabled|.segmented-controls button:first-child|.segmented-controls button:nth-child(2)|.segmented-controls button:last-child|.segmented-controls [aria-pressed=true]|#routes button|.project-grid .collection-card|.project-grid img|.project-grid .card-caption|.resource-grid .collection-card|.resource-grid img|.heat-day';
    const modal='input.text-input|.type-body|dialog[open]|dialog[open] header|.dialog-actions|.dialog-actions .primary|.dialog-actions .destructive-confirmation|.dialog-header-rule|.settings-cover|.task-location-picker .picker-list|.stat-ring|.task-preview|dialog[open] input|dialog[open] textarea|dialog[open] select|.icon-button|.icon-button svg|.report-card|.stat-card|.settings-fields';
    const workspace='.workspace-cover|.files|.files header|.folder-browser|.divider|.file-row|.file-row[aria-selected=true]|.scoped-search input|.search-scope|.workspace-summary .work-panel|.workspace-summary .progress-panel|.explorer-tools button:disabled';
    const images={'Home':'home','Project':'project','Resource':'resource','Desk':'desk','Task editor':'task','Settings':'settings',
      'Destructive confirmation':'confirmation','File menu':'menu','Open search results':'results','Narrow compact enlarged keyboard segment':'focus'};
    const crop=async(name,node)=>node.screenshot({path:path.join(dest,name+'.png'),caret:'hide'});
    async function record(view,selectors){
      await settle();
      const scope=selectors===modal ? ',Array.from(document.querySelectorAll("dialog[open]")).at(-1)' : '';
      const state=await page.evaluate('('+observe+')('+JSON.stringify(selectors)+scope+')');
      samples.push({view,...state});
      await fs.writeFile(path.join(dest,'geometry.json'),JSON.stringify(samples,null,2));
      if(images[view] && (theme==='dark' || view==='Home'))
        await page.screenshot({path:path.join(dest,images[view]+'.png'),caret:'hide'});
      if(verify && theme==='dark'){
        const edits=await page.evaluate(measureBoundaryEdits);
        adjustments.push({view,edits});await fs.writeFile(path.join(dest,'adjustments.json'),JSON.stringify(adjustments,null,2));
      }
    }
    await size(1440,900);
    await openLibrary('Choose a folder',empty);await record('Empty Home',home);
    await openLibrary('Empty library',populated);await record('Home',home);
    const card=page.locator('.project-grid .collection-card').first();
    await card.hover();await record('Project card hover',home);
    await crop('project-card',card);
    await crop('resource-card',page.locator('.resource-grid .collection-card').first());
    await btn(task).first().click();await record('Task editor',modal);
    if(verify){
      await keyboardCheck('Task field',page.getByLabel('Title',{exact:true}),1);
      await keyboardCheck('Task primary',page.locator('dialog[open] .primary'),2);
      await page.locator('.task-preview > button').first().click();await record('Task location',modal);await close();
    }
    await db('Delete task').click();await record('Destructive confirmation',modal);
    if(verify)await keyboardCheck('Destructive command',page.locator('dialog[open] .destructive-confirmation'),2);
    await close();await close();
    await btn('Settings').click();await record('Settings',modal);
    if(verify){
      await page.locator('summary').filter({hasText:'Home covers'}).click();await record('Settings covers',modal);
      await page.locator('summary').filter({hasText:'Home covers'}).click();
      await page.locator('html').evaluate(e=>e.dataset.density='Compact');await record('Compact Settings',modal);
      await page.locator('html').evaluate(e=>e.dataset.density='Comfortable');
    }
    await close();
    await btn('Edit plan').click();await record('Plan',modal);await db('Done').click();
    await btn('Statistics').click();await record('Statistics',modal);await close();
    await btn('Inbox').click();await record('Inbox','.inbox-row|.inbox-detail');await close();
    await btn('Log progress').click();await record('Report',modal);await close();
    const search=page.locator('.dashboard-context input');
    await search.focus();await search.press('Tab');await page.keyboard.press('Shift+Tab');
    await record('Keyboard search focus',home);
    {
      await size(752,800);
      await page.locator('html').evaluate(e=>Object.assign(e.dataset,{density:'Compact',textSize:'Extra large'}));
      const segment=page.locator('.home-section .segmented-controls button').last();
      await segment.focus();await segment.press('Shift+Tab');await page.keyboard.press('Tab');
      await record('Narrow compact enlarged keyboard segment',home);
      await crop('focused-segment',segment);
      if(verify){
        const group=page.locator('.home-section .segmented-controls').first();
        const first=group.locator('button').first();
        // Force overflow on the mounted group even when the real panel can fit all three short labels.
        const previous=await group.evaluate(e=>{const old=e.style.inlineSize;e.style.inlineSize='180px';return old;});
        try {
          await keyboardCheck('First mode, 180px scrollport',first,2);
          await keyboardCheck('Last mode, 180px scrollport',segment,2);
          await page.waitForFunction(()=>document.querySelector('.home-section .segmented-controls').scrollLeft>0);
          const visible=await segment.evaluate(e=>{
            const g=e.parentElement,a=e.getBoundingClientRect(),b=g.getBoundingClientRect();
            return {scroll:g.scrollLeft,width:g.clientWidth,scrollWidth:g.scrollWidth,fullyVisible:a.left>=b.left-1 && a.right<=b.right+1};
          });
          assert.ok(visible.fullyVisible);keyboard.push({label:'Scrolled end mode',...visible});
        } finally {await group.evaluate((e,value)=>e.style.inlineSize=value,previous);}
      }
      await page.locator('html').evaluate(e=>Object.assign(e.dataset,{density:'Comfortable',textSize:'Standard'}));
      await size(1440,900);
    }
    await btn('Literature').click();await record('Resource',workspace);
    await btn('Home').click();await btn('Canopy survey').click();await record('Project',workspace);
    if(verify){
      await btn('Roadmap').click();await db('Add milestone').click();
      await page.getByLabel('Name',{exact:true}).fill('Reference reading');
      await page.getByLabel('Milestone date').fill('2026-11-28');await db('Save').click();
      await page.locator('.plan-collection .content-card').waitFor();
      await record('Roadmap',modal+'|.plan-collection .content-card');await db('Done').click();
    }
    const file=page.getByRole('option').filter({hasText:'Observations.md'});
    await file.click();await record('Selected file',workspace);
    await file.click({button:'right'});await record('File menu','.action-menu|.menu-row|.action-menu button|.action-menu :focus-visible');
    await page.keyboard.press('Escape');
    if(verify){await file.focus();await file.press('ArrowDown');await file.press('ArrowUp');
      const active=page.locator('.file-row[aria-selected=true]:focus-visible');
      await active.waitFor();keyboard.push({label:'Selected keyboard file',outline:await active.evaluate(e=>getComputedStyle(e).outline)});
    }
    await file.dblclick();await page.locator('.reading-title').waitFor();
    await record('Desk','.desk-rail|.rail-panels > .panel|.file-tree|.prose img|.rail-panels .work-panel|.desk-grid > .divider|.tabs|.document-tools|.document-pane|.prose|.document-tab button');
    if(verify){
      const feedback=await page.evaluate(()=>{
        const pane=document.querySelector('.pane'),folder=document.querySelector('.file-tree .button');
        const prior=pane.dataset.drop,insert=folder.dataset.insert,marked=folder.classList.contains('drop-folder');
        try {
          pane.dataset.drop='left';folder.dataset.insert='after';folder.classList.add('drop-folder');
          return {pane:getComputedStyle(pane,'::after').boxShadow,folder:getComputedStyle(folder).boxShadow,
            insertion:getComputedStyle(folder,'::after').height};
        } finally {
          if(prior===undefined)delete pane.dataset.drop;else pane.dataset.drop=prior;
          if(insert===undefined)delete folder.dataset.insert;else folder.dataset.insert=insert;
          folder.classList.toggle('drop-folder',marked);
        }
      });
      assert.match(feedback.pane,/2px inset|inset.*2px/);assert.match(feedback.folder,/2px inset|inset.*2px/);
      assert.equal(feedback.insertion,'2px');keyboard.push({label:'Mounted transient drawing states',...feedback});
      await page.locator('.tabs [aria-pressed=true]').first().click({button:'right'});
      await page.getByRole('menuitem',{name:'Split below'}).click();
      const split=page.getByRole('separator',{name:'Resize document split'});
      await split.press('ArrowDown');
      await page.waitForFunction(()=>Number(document.querySelector('.stacked > .pane').style.flexGrow)>.5);
      await split.scrollIntoViewIfNeeded();await settle();
      const handle=await split.boundingBox(),x=handle.x+handle.width/2,y=handle.y+handle.height/2;
      const shares=()=>page.locator('.stacked > .pane').evaluateAll(nodes=>nodes.map(e=>e.style.flexGrow));
      const saved=await shares();
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+30,{steps:5});
      await page.waitForFunction(previous=>document.querySelector('.stacked > .pane').style.flexGrow!==previous,saved[0],{timeout:3500});
      await page.keyboard.press('Escape');await page.mouse.up();assert.deepEqual(await shares(),saved);
      await record('Stacked panes','.stacked > .pane|.split-divider|.desk-grid > .divider');
      const folder=path.join(populated,'Projects','Canopy survey');
      await fs.copyFile('assets/horizon.jpg',path.join(folder,'Reference.jpg'));
      await fs.writeFile(path.join(folder,'Illustration.md'),'![Reference](Reference.jpg)');
      await btn('Workspace').click();
      await page.getByRole('option').filter({hasText:'Illustration.md'}).dblclick();
      await page.locator('.prose img').first().waitFor();
      await record('Illustrated document','.prose img|.document-pane');
      await btn('Workspace').click();
      await page.getByRole('option').filter({hasText:'Reference.jpg'}).dblclick();
      await page.locator('.media-area').first().waitFor();
      await record('Media document','.media-area|.document-pane:has(.media-area)');
    }
    await btn('Home').click();
    await search.fill('Canopy');
    await page.locator('.search-results [role=option]').first().waitFor();
    await record('Open search results','.search-results|.search-results [role=option]');
    await search.press('Escape');
    // Simulate a rejected native picker. The renderer's normal error handler draws the notice.
    await app.evaluate(({dialog})=>{dialog.showOpenDialog=async()=>{throw new Error('Disposable fixture notification');};});
    await page.locator('#library-button').click();
    await page.locator('#message').waitFor();
    await record('Picker failure notice','#message');
    await page.locator('#message').click();
    if(verify)await fs.writeFile(path.join(dest,'keyboard.json'),JSON.stringify(keyboard,null,2));
}
