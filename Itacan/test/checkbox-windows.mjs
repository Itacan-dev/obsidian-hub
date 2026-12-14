import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import electron from 'electron';
import {_electron} from 'playwright-core';

// Windows measurements use the actual display, no colour emulation, no forced device scale.
export async function systemDesktop(temp,library){
  assert.equal(process.platform,'win32');
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  const app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US',
    '--user-data-dir='+path.join(temp,'profile'),'--force-renderer-accessibility',path.resolve('build/app')]});
  try{
    const page=await app.firstWindow(),errors=[];
    page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.message));
    // Playwright otherwise forces "none" even while Windows High Contrast is active.
    await page.emulateMedia({forcedColors:null,colorScheme:null,contrast:null,reducedMotion:null});
    await page.context().setOffline(true);
    await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},library);
    const button=(name,area=page)=>area.getByRole('button',{name,exact:true});
    const dialog=()=>page.locator('dialog[open]').last();
    const action=name=>button(name,dialog());
    await button('Choose a folder').click();await button('Settings').waitFor();
    const stop=async()=>{
      await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
      await app.close();
    };
    return {page,app,errors,dialog,button,action,stop};
  }catch(e){await app.close();throw e;}
}

export async function reader({app,page,dialog,record,passed,temp,shot,title,action}){
  const card=dialog().locator('.task-preview');
  const boxes=card.getByRole('checkbox');
  const session=await page.context().newCDPSession(page);
  await session.send('Accessibility.enable');
  async function tree(){
    const {nodes}=await session.send('Accessibility.getFullAXTree');
    return nodes.filter(n=>n.role?.value==='checkbox' && /^(Task|Step) complete$/.test(n.name?.value))
      .map(n=>({name:n.name.value,description:n.description?.value,
        ...Object.fromEntries(n.properties.filter(p=>['focused','disabled','checked'].includes(p.name)).map(p=>[p.name,p.value.value]))}));
  }
  await boxes.first().focus();
  for(let i=0;i<4;i++){
    const check=boxes.nth(i);
    if(i>0)await check.focus();
    const current=(await tree()).find(i=>i.focused);
    assert.ok(current);assert.equal(current.checked,String(i===1));
    if(i)assert.ok(current.description.startsWith('Step '+i+' of 3'));
    await page.keyboard.press('Tab');assert.ok(await card.locator('textarea:focus').count());
    await page.keyboard.press('Shift+Tab');assert.ok(await check.evaluate(n=>n===document.activeElement));
  }
  await boxes.nth(1).evaluate(n=>n.disabled=true);
  record.controls=await tree();
  assert.ok(record.controls.some(c=>c.disabled && c.checked==='true'));
  await boxes.nth(1).evaluate(n=>n.disabled=false);
  passed('Accessible checked and disabled states, three distinct step descriptions, Tab and Shift+Tab');
  // Run the established, focus-guarded Narrator review unchanged, keeping its output out of the historical folder.
  await fs.mkdir(path.join(temp,'verification'));
  for(const name of ['narrator.ps1','narrator.mjs'])
    await fs.copyFile(path.join('docs/phase-4g/implementation-review',name),path.join(temp,name));
  const {inspectNarrator}=await import(pathToFileURL(path.join(temp,'narrator.mjs')));
  await action('Cancel').press('Enter');await dialog().waitFor({state:'hidden'});
  await page.evaluate(()=>{
    window.taskEvents=[];
    for(const event of ['focusin','focusout','click','keydown','keyup','change']){
      document.addEventListener(event,e=>{
        if(e.target.matches('input[aria-label="Task complete"]'))
          window.taskEvents.push([event,e.key===' '?'Space':'',e.target.checked]);
      },true);
    }
  });
  await inspectNarrator({page,app,dlg:dialog,openLibrary:()=>title.waitFor(),btn:()=>title});
  const result=JSON.parse(await fs.readFile(path.join(temp,'verification/narrator.json'),'utf8'));
  delete result.readerPid;delete result.electronPid;
  record.narrator=result;
  record.events=await page.evaluate(()=>window.taskEvents);
  if(result.limitation)console.log(record.events);
  assert.ok(!result.limitation,result.limitation);
  assert.deepEqual([result.beforeSpace?.state,result.afterSpace?.state],['Off','On']);
  assert.ok(result.unchecked && result.checked);
  await shot('narrator-focus',card);
  passed('Windows Narrator, native Space, UI Automation CheckBox Off to On on the same focus owner');
}
