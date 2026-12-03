import fs from 'node:fs/promises';
import path from 'node:path';
import {identity} from '../phase-4h/implementation-review/measure.mjs';
export async function run({app,page,theme,btn,db,dlg,close,size,settle,openLibrary,populated,project,out}){
  const dir=path.join(out,'standalone-'+theme),rec={runtime:await identity(page,app),samples:[]},name='Northern transect reference measurements and observations for the winter sampling season.md';
  await fs.writeFile(path.join(populated,project,name),'# Seasonal observations\n\nSynthetic title fixture.');
  await size(1440,900);await openLibrary('Choose a folder',populated);
  async function observe(label,node){
    const c=await page.context().newCDPSession(page);
    try{
      const data=await node.evaluate(e=>{e.setAttribute('data-menu-review-target','');const s=getComputedStyle(e);return {text:e.textContent.trim(),title:e.title,name:e.getAttribute('aria-label'),description:e.getAttribute('aria-describedby'),width:e.clientWidth,content:e.scrollWidth,height:e.clientHeight,overflow:s.textOverflow,wrap:s.whiteSpace,focused:e.matches(':focus-visible'),appTooltip:[...document.querySelectorAll('[role=tooltip],.tooltip')].filter(n=>n.checkVisibility()).length};});
      const {root}=await c.send('DOM.getDocument');const {nodeId}=await c.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-menu-review-target]'});
      const {nodes}=await c.send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false});
      const n=nodes[0];rec.samples.push({label,...data,ax:[n?.role?.value,n?.name?.value,n?.description?.value]});
    }finally{await node.evaluate(e=>e.removeAttribute('data-menu-review-target'));await c.detach();}
  }
  await observe('Scored day',page.locator('.heat-day[data-level="3"]').first());
  await btn('Log progress').first().click();const rate=dlg().locator('[data-score="3"]').first();await rate.hover();await page.waitForTimeout(1000);await observe('Open dialog rating hover',rate);await close();
  await btn('Canopy survey').click();const sort=btn('Sort by').first();await sort.hover();await page.waitForTimeout(1100);await observe('Icon hover',sort);
  await sort.click();await observe('Icon with menu open',sort);await page.keyboard.press('Escape');
  await sort.press('Tab');await page.keyboard.press('Shift+Tab');await observe('Icon keyboard return',sort);
  await page.locator('.files .file-row').filter({hasText:name}).press('Enter');await page.locator('.reading-title').waitFor();
  await size(380,650);const tab=page.locator('.document-tab button').filter({hasText:name}).first();
  await page.mouse.move(0,0);await tab.evaluate(e=>document.activeElement?.blur());await observe('Long document tab rest',tab);
  await tab.press('Tab');await page.keyboard.press('Shift+Tab');await observe('Long document tab keyboard',tab);
  await fs.writeFile(path.join(dir,'hints.json'),JSON.stringify(rec,null,2));
}
