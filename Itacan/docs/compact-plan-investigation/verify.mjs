import fs from 'node:fs/promises';
import {chromium} from 'playwright-core';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import os from 'node:os';
import assert from 'node:assert/strict';
const here=import.meta.dirname;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
try{
  const page=await browser.newPage({viewport:{width:1440,height:980}});
  await page.route(/^https?:/,r=>r.abort());
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(pathToFileURL(path.join(here,'Review.html')).href);
  await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
  const anchors=await page.evaluate(()=>[...document.links].map(a=>a.getAttribute('href')));
  for(const href of new Set(anchors)){
    if(href.startsWith('#'))assert(await page.locator(href).count(),href);
    else {
      const file=fileURLToPath(new URL(href,pathToFileURL(path.join(here,'Review.html'))));
      await fs.access(file);
    }
  }
  assert.equal(await page.locator('.comparison:visible').count(),1);
  const check=async width=>{
    await page.setViewportSize({width,height:980});
    const result=await page.evaluate(()=>({w:document.documentElement.scrollWidth,
      images:[...document.querySelectorAll('.comparison:not([hidden]) img')].map(e=>[e.naturalWidth,e.width]),
      top:document.querySelector('.comparison:not([hidden]) img').getBoundingClientRect().y}));
    assert.equal(result.w,width);
    if(width>=1200)for(const [w,r] of result.images)assert.equal(w,r);
    console.log(width,result);
    if(process.argv.includes('--preview'))await page.screenshot({path:path.join(os.tmpdir(),'itacan-compact-layout-'+width+'.png')});
  };
  await check(1440);await check(390);await check(1000);
  for(let i=0;i<20;i++){
    await page.selectOption('#case',String(i));
    assert.equal(await page.locator('.comparison:visible img').count(),2);
  }
  await page.click('#next');assert.equal(await page.locator('#case').inputValue(),'0');
  await page.click('#prev');assert.equal(await page.locator('#case').inputValue(),'19');
  await page.locator('[data-pick="0"]').click();
  for(let i=0;i<4;i++){await page.locator('[data-home="'+i+'"]').click();assert.equal(await page.locator('.home:visible').count(),1)}
  assert.deepEqual(errors,[]);
  console.log('Verified',new Set(anchors).size,'unique local destinations,',await page.locator('img').count(),'images, 20 comparisons and four Home views in Chrome',browser.version());
}finally{await browser.close()}
