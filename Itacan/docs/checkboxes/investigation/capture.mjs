// From Itacan: node docs/checkboxes/investigation/capture.mjs light (or dark).
// Use the checked-out build recipe and desktop fixture, redirecting their output to TEMP.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {makeFixture,names,note} from '../../tasks-refinement/standalone/fixture.mjs';
import {now} from '../../phase-7/implementation-7-5/fixture.mjs';
import {rail} from '../../tasks-refinement/t1/before.mjs';
import {Check} from 'lucide';

const scheme=process.argv[2];
assert.ok(['light','dark'].includes(scheme));
const out=path.join(import.meta.dirname,'standalone-'+scheme);
await fs.mkdir(out,{recursive:true});
const tmp=await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'itacan-checks-'));
const build=path.join(tmp,'build'),dir=path.join(tmp,'Library');
const data={theme:'Classic '+(scheme==='light'?'Light':'Dark'),viewport:[1440,940],date:new Date(now).toString(),shots:{}};
const save=async()=>fs.writeFile(path.join(out,'observations.json'),JSON.stringify(data,null,2)+'\n');
const load=async(text)=>import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
const moduleUrl=s=>pathToFileURL(path.resolve(s)).href;
let runner;
try{
  const recipe=await fs.readFile('scripts/build.mjs','utf8');
  assert.ok(recipe.includes("const out = 'build/app';"));
  await load(recipe.replace("const out = 'build/app';","const out = "+JSON.stringify(build)+";")
    .replace("'esbuild'",JSON.stringify(import.meta.resolve('esbuild')))
    .replace("'../renderer/ui/icon-names.mjs'",JSON.stringify(moduleUrl('renderer/ui/icon-names.mjs'))));
  for (const file of ['app.js','app.css'])data[file]=createHash('sha256').update(await fs.readFile(path.join(build,'public',file))).digest('hex');
  const driver=await fs.readFile('docs/phase-7/implementation-7-5/refinement/desktop.mjs','utf8');
  const {desktop}=await load(driver.replace("path.resolve('build/app')",JSON.stringify(build))
    .replace("'electron'",JSON.stringify(import.meta.resolve('electron')))
    .replace("'playwright-core'",JSON.stringify(import.meta.resolve('playwright-core')))
    .replace("'../fixture.mjs'",JSON.stringify(moduleUrl('docs/phase-7/implementation-7-5/fixture.mjs'))));
  const tasks=await makeFixture(dir,data.theme);
  await fs.writeFile(path.join(dir,note),'# Field checks\n\n- [x] Record the upstream reading\n- [ ] Compare the two water levels before archiving the data\n  - [X] Note the time of collection\n  - [ ] Check the second reading\n\n> - [x] Return the key\n\n1. [ ] Review the log\n');
  runner=await desktop(tmp,dir);
  const {page,button,action,dialog,app}=runner;
  data.electron=await app.evaluate(()=>process.versions.electron);
  await page.setViewportSize({width:1440,height:940});
  await page.emulateMedia({reducedMotion:'reduce'});
  const stable=async()=>{
    await page.waitForFunction(()=>!document.querySelector('[data-panel-moving],.panel-motion-slot'));
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  };
  const id=i=>tasks.find(t=>t.title===names[i]).id;
  const panel=page.locator('.work-panel:visible:has(> .task-list)').first();
  const row=(i,area=panel)=>area.locator('.task-row[data-id="'+id(i)+'"]');
  const away=()=>page.mouse.move(1,1);
  const disclose=async r=>{
    const d=r.locator('details.task-row-steps');
    if(!await d.evaluate(n=>n.open))await d.locator('summary').press('Enter');
    await stable();
  };
  function inspect(root){
    const bounds=root.getBoundingClientRect();
    const round=n=>+n.toFixed(3);
    const rect=b=>b&&[b.x-bounds.x,b.y-bounds.y,b.width,b.height].map(round);
    const samples=[];
    for(const n of root.querySelectorAll('input[type=checkbox],.live-task,.plan-task-state')){
      if(!n.getClientRects().length)continue;
      const target=n.closest('.check-target') || n;
      const glyph=[...target.querySelectorAll('.study-face,.icon')].find(i=>i.getClientRects().length) || n;
      const row=n.closest('.task-row,.cm-line,.setting-row,.event-all-day,.plan-item-identity')||root;
      const step=n.closest('.task-step-list > *');
      const t=step?.querySelector('.task-step-text') || row.querySelector('.task-heading-text > *, .setting-copy label,.plan-item-caption') || row;
      const r=document.createRange();r.selectNodeContents(t.querySelector('.type-body')||t);
      const b=glyph.getBoundingClientRect(),c=getComputedStyle(n),s=getComputedStyle(t);
      const first=Array.from(r.getClientRects()).find(r=>r.width>1&&r.height>0&&(!row.matches('.cm-line')||r.x>=b.right-.2));
      const text=t.getBoundingClientRect();
      const center=t.tagName==='TEXTAREA'?text.y+parseFloat(s.borderTopWidth)+parseFloat(s.paddingTop)+parseFloat(s.lineHeight)/2:first&&first.y+first.height/2;
      samples.push({name:n.getAttribute('aria-label')||t.innerText?.slice(0,44),checked:n.checked??(n.classList.contains('checked')||!!n.innerText),
        focus:n.matches(':focus-visible'),hover:n.matches(':hover'),disabled:n.disabled,kind:step?'step':row.className,
        target:rect(target.getBoundingClientRect()),face:rect(b),row:rect(row.getBoundingClientRect()),text:rect(text),first:rect(first),
        delta:center==null?null:round(b.y+b.height/2-center),textRole:[s.fontSize,s.lineHeight],appearance:c.appearance,opacity:c.opacity,accent:c.accentColor,
        glyph:[glyph.dataset.intent,getComputedStyle(glyph).fill,getComputedStyle(glyph).stroke,c.backgroundColor,c.borderTop],ring:getComputedStyle(target).outline});
    }
    return {width:bounds.width,height:bounds.height,samples};
  }
  async function shot(key,scope=panel,pointer=false){
    if(!pointer)await away();await stable();
    await scope.scrollIntoViewIfNeeded();await stable();
    data.shots[key]=await scope.evaluate(inspect);
    await scope.screenshot({path:path.join(out,key+'.png'),animations:'disabled',scale:'css'});
    console.log(key);await save();
  }
  const change=async(group,op,args)=>{
    await page.evaluate(async({group,op,args})=>window.itacan[group]((await window.itacan.home()).library.session,op,args),{group,op,args});
    const changed=page.evaluate(()=>new Promise(r=>document.addEventListener('itacan-work-updated',()=>r(true),{once:true})));
    await app.evaluate(({powerMonitor})=>powerMonitor.emit('resume'));await changed;await stable();
  };
  const css=await fs.readFile(path.join(import.meta.dirname,'trial.css'),'utf8');
  async function trial(key,scope=panel,variant='shared'){
    const sheet=await page.addStyleTag({content:css});
    try {
      await scope.evaluate((root,{variant,d})=>{
        document.documentElement.dataset.study=variant;
        for(const target of root.querySelectorAll('.check-target,.live-task')){
          const face=document.createElement('span');
          face.className='study-face';face.setAttribute('aria-hidden','true');
          const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
          svg.setAttribute('viewBox','0 0 24 24');
          for(const [key,val] of Object.entries({d,fill:'none',stroke:'currentColor','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'}))p.setAttribute(key,val);
          svg.append(p);face.append(svg);target.append(face);
        }
      },{variant,d:Check[0][1].d});
      await shot('trial-'+key,scope);
    }finally{
      await page.evaluate(()=>{delete document.documentElement.dataset.study;document.querySelectorAll('.study-face').forEach(n=>n.remove())});
      await sheet.evaluate(n=>n.remove());await stable();
    }
  }
  const r=row(0);
  await r.waitFor();await disclose(r);
  await panel.locator('.task-list').evaluate(n=>n.scrollTop=0);
  await page.evaluate(()=>document.activeElement.blur());
  await shot('compact');
  await trial('compact');await trial('lucide',panel,'lucide');await trial('tight',panel,'tight');
  const step=r.locator('.task-step-list input').first();
  await step.hover();await shot('hover',r,true);
  await step.press('Tab');await shot('focus',r);
  await r.locator('.task-heading-text button').press('Enter');
  await dialog().getByLabel('Step text').nth(1).waitFor();
  await shot('edit',dialog());
  await trial('edit',dialog());
  await action('Cancel').press('Enter');
  await panel.locator('[data-task-group="Completed"] > summary').press('Enter');
  await row(4).scrollIntoViewIfNeeded();await shot('completed');
  await trial('completed');
  await button('Expand Tasks').press('Enter');await stable();
  await disclose(r);await panel.locator('.task-list').evaluate(n=>n.scrollTop=0);
  await shot('expanded',panel.locator('.task-collection'));
  await button('Collapse Tasks').press('Enter');await stable();
  await button('Settings').click();await action('Files & Data').click();
  const pref=dialog().locator('.setting-row:has(input[type=checkbox])');
  await shot('setting',pref);
  await trial('setting',pref);await trial('setting-small',pref,'compact');
  await page.keyboard.press('Escape');await dialog().waitFor({state:'hidden'});
  await button('Create in Calendar').click();
  await page.getByRole('menuitem',{name:'New event'}).click();
  await dialog().getByLabel('Title',{exact:true}).fill('Observe the northern station');
  await dialog().getByLabel('All day').press('Space');
  await shot('event',dialog());await trial('event',dialog());await action('Cancel').click();
  await change('plan','start',{newId:randomUUID(),operationId:randomUUID(),note:'Finish the canopy survey.',items:[0,1,2].map(i=>({kind:'task',ref:id(i)}))});
  const plan=page.locator('.plan-panel:visible').first();
  await row(0,plan).waitFor();await shot('plan',plan);
  await disclose(r);await panel.locator('.task-list').evaluate(n=>n.scrollTop=0);
  await shot('in-plan');
  await trial('in-plan');
  await button('Planner').click();await dialog().locator('.plan-task-state').first().waitFor();
  await shot('planner',dialog());await action('Add to Plan').first().click();
  const eligible=dialog().locator('.plan-pick-row:enabled').first();
  await eligible.click();await shot('picker',dialog());
  for(let i=0;i<3 && await dialog().count();i++){await page.keyboard.press('Escape');await stable();}
  await r.locator('.task-row-location').press('Enter');
  const pane=page.locator('.document-pane:visible').first();
  await pane.locator('.live-task').first().waitFor();await disclose(r);
  await shot('desk',page.locator('.desk-rail'));await shot('live',pane);
  await trial('live',pane);
  for(const mode of ['Read','Edit']){
    await pane.locator('.document-menu').click();
    await page.getByRole('menuitemradio',{name:mode,exact:true}).click();
    await shot(mode.toLowerCase()+'-mode',pane);
  }
  await rail({page,stable},300);
  for(const [key,textSize] of [['normal','Standard'],['large','Large'],['xl','Extra large']]){
    await change('settings','save',{density:'Compact',textSize,accent:scheme==='dark'?'Amber':'Blue'});
    const enlarge=button('Expand Tasks vertically');
    if(await enlarge.isVisible())await enlarge.click();
    await r.waitFor();await disclose(r);await panel.locator('.task-list').evaluate(n=>n.scrollTop=0);
    await shot('rail-'+key,r);await trial('rail-'+key,r);
    await r.locator('.task-heading-text button').press('Enter');
    await dialog().getByLabel('Step text').nth(1).waitFor();
    await shot('draft-'+key,dialog().locator('.task-preview'));await trial('draft-'+key,dialog().locator('.task-preview'));
    await action('Cancel').press('Enter');await stable();
  }
  await rail({page,stable},170);
  await panel.locator('.task-list').evaluate(n=>n.scrollTop=0);await shot('stack',r);
  assert.ok((await fs.readFile(path.join(dir,note),'utf8')).startsWith('# Field checks'));
  data.errors=runner.errors;await save();assert.deepEqual(runner.errors,[]);
} catch(e){console.error(String(e).slice(0,1500),e.stack?.split('\n').filter(l=>l.length<500).slice(-5));process.exitCode=1;}
finally{if(runner)await runner.stop();}
