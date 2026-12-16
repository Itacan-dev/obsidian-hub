import {chromium} from 'playwright-core';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 const p=await browser.newPage({offline:true,viewport:{width:1360,height:960}});
 p.setDefaultTimeout(4000);
 await p.goto(pathToFileURL(path.resolve(process.argv[2])).href);
 const hit=a=>p.locator('[data-act="'+a+'"]').first();
 const box=()=>p.locator('.ir-panel').boundingBox();
 const wait=()=>p.waitForTimeout(300);
 for(const key of ['blank','plan','work','both']){
   await p.locator('[data-case="'+key+'"]').click();await wait();
   console.log(key,await box(),(await p.locator('.ir-main').innerText()).slice(0,200));
   if(['blank','plan'].includes(key)) continue;
   const before=await box();
   await hit('recent').click();await wait();assert.deepEqual(await box(),before);
   console.log('open',await hit('recent').getAttribute('aria-expanded'),await p.locator('.ir-preview').boundingBox());
   await hit('recent').click();await wait();assert.deepEqual(await box(),before);
   await p.evaluate(()=>{const el=document.querySelector('[data-act="recent"]');el.click();setTimeout(()=>el.click(),80)});
   await wait();assert.equal(await hit('recent').getAttribute('aria-expanded'),'false');
   if(key==='work')await hit('newphase').click();
   else {await p.locator('.ir-head button').first().click();await hit('newphase').click()}
   await p.locator('[name=name]').fill('Field visits');
   await p.locator('form button[type=submit]').click();
   await p.locator('.ir-head button').last().click();await wait();
   assert.match(await p.locator('.ir-main').innerText(),/Field visits/);
   console.log('expanded after addition',await box());
 }
}finally{await browser.close()}
