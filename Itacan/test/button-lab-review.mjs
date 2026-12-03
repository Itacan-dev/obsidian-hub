import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {buildLab} from './design-lab/build.mjs';

const root=path.resolve('docs/phase-4f/implementation-review');
const scratch=await mkdtemp(path.join(tmpdir(),'itacan-button-lab-'));
const baseline=process.argv.includes('--before');
const bundle=baseline?path.resolve('build/phase-4f-lab-before'):scratch;
const env={...process.env};
delete env.ELECTRON_RUN_AS_NODE;
let app;
try {
  if(!baseline)await buildLab(bundle);
  for(const [theme,scheme] of [['Classic Light','light'],['Classic Dark','dark']]){
    app=await _electron.launch({executablePath:electron,env,args:['--force-device-scale-factor=1','--user-data-dir='+path.join(scratch,scheme),path.join(bundle,'host.cjs')]});
    const page=await app.firstWindow();
    page.setDefaultTimeout(5000);
    await page.context().setOffline(true);
    const dir=path.join(root,baseline?'before':'implemented',scheme);
    await mkdir(dir,{recursive:true});
    await page.setViewportSize({width:1240,height:940});
    const select=(name,value)=>page.getByLabel(name,{exact:true}).selectOption(value);
    const button=name=>page.getByRole('button',{name,exact:true});
    await select('Theme',theme);await select('Text size','Standard');
    await page.getByRole('link',{name:'Components'}).click();
    await page.mouse.move(0,0);await page.evaluate(()=>document.fonts.ready);
    const specimen=page.locator('section.specimen').filter({has:page.getByRole('heading',{name:'Buttons',exact:true})});
    await specimen.screenshot({path:path.join(dir,'laboratory.png')});
    if(baseline){
      console.log(theme,'baseline specimen captured');
      await app.close();app=undefined;
      continue;
    }
    await specimen.locator('img').evaluate(async n=>{await n.decode();if(n.naturalWidth===0)throw Error('Missing production details');});
    await button('Confirm deletion').click();
    assert.equal(await specimen.getByRole('status').textContent(),'Sample draft deleted.');
    await button('Save note').click();
    await button('Delete sample…').click();
    assert.ok(await button('Cancel').evaluate(n=>n===document.activeElement));
    await button('Delete sample draft').click();
    assert.equal(await specimen.getByRole('status').textContent(),'Sample draft deleted.');
    await select('Text size','Extra large');await page.setViewportSize({width:310,height:740});
    await button('Inspect action widths').click();
    const modal=page.locator('dialog[open]');
    const widths=await modal.locator('footer button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));
    assert.ok(Math.abs(widths[0]-widths[1])<=1);
    await modal.getByRole('button',{name:'Save observations'}).click();
    assert.ok(await modal.locator('form').evaluate(n=>n.inert));
    await modal.waitFor({state:'detached'});
    assert.equal(await specimen.getByRole('status').textContent(),'Observations saved.');
    console.log(theme,'production-backed specimens and modal callbacks passed, constrained widths',widths);
    await app.close();app=undefined;
  }
} finally {
  if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close().catch(()=>{});}
  await rm(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
