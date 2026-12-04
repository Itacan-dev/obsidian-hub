import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {identity} from '../phase-4h/implementation-review/measure.mjs';

export async function run({app,page,out,btn,close,openLibrary,populated,size,settle}){
  const dir=path.join(out,'standalone-light');await fs.mkdir(dir,{recursive:true});
  const runtime=await identity(page,app);
  const approved=JSON.parse(await fs.readFile(path.join(out,'../phase-4j/implementation-review/verification/launcher.json'),'utf8'));
  assert.deepEqual(runtime.served,approved.sessions[0].served);
  const records={runtime};
  async function capture(name,selector){
    await page.locator(selector).first().waitFor();await settle();
    const regions=await page.evaluate(()=>[...document.querySelectorAll('#navigation,.dashboard-cover,.home-panels > section,.workspace-work .panel,.desk-rail,.rail-panels > *,#capture-bar,dialog[open]')].filter(e=>e.checkVisibility()).map(e=>({region:e.className||e.id,label:e.querySelector('h1,h2,h3')?.textContent,box:e.getBoundingClientRect().toJSON(),scroll:getComputedStyle(e).overflowY})));
    records[name]={viewport:page.viewportSize(),regions};await page.screenshot({path:path.join(dir,name+'.png')});
  }
  await size(1440,900);await openLibrary('Choose a folder',populated);
  await capture('home','.home-panels');
  await btn('Canopy survey').scrollIntoViewIfNeeded();await capture('home-collections','.home-panels');
  for(const [name,label] of [['name','New project'],['quick-add','Quick Add'],['inbox','Inbox'],['settings','Settings']]){
    await btn(label).first().click();await capture(name,'dialog[open]');
    records[name].anatomy=await page.locator('dialog[open]').evaluate(d=>
      [...d.querySelector('form').children].map(e=>{
        const style=getComputedStyle(e);
        return {region:e.className,title:e.querySelector('h2')?.textContent,box:e.getBoundingClientRect().toJSON(),
          display:style.display,top:style.borderTopWidth,bottom:style.borderBottomWidth,
          scroll:style.overflowY,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight};
      }));
    if(name==='inbox'){
      await size(620,710);await capture('inbox-constrained','dialog[open]');
      await size(1440,900);
    }
    await close();
  }
  await btn('Canopy survey').click();await capture('project','.file-row');
  await size(740,740);await capture('project-constrained','.file-row');await size(1440,900);
  await page.getByRole('option').filter({hasText:'Observations.md'}).dblclick();await capture('desk','.reading-title');
  await btn('Home').first().click();await btn('Literature').click();await capture('resource','.file-row');
  await fs.writeFile(path.join(dir,'observations.json'),JSON.stringify(records,null,2));
}
