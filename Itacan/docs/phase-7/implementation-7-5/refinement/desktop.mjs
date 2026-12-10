import fs from 'node:fs/promises';
import path from 'node:path';
import electron from 'electron';
import {_electron} from 'playwright-core';
import {now} from '../fixture.mjs';

// Each review supplies its own temporary directory, library and Electron profile.
export async function desktop(temp,directory,profile='profile') {
  const build=path.resolve('build/app'),start=path.join(temp,'clock.cjs');
  await fs.writeFile(start,[
    'const {app}=require("electron");globalThis.reviewTime=Number(process.env.ITACAN_REVIEW_TIME);',
    'const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[globalThis.reviewTime]));}static now(){return globalThis.reviewTime;}};',
    'app.setAppPath(process.env.ITACAN_REVIEW_APP);require(process.env.ITACAN_REVIEW_APP+"/main/app.cjs");'
  ].join('\n'));
  const env={...process.env,ITACAN_REVIEW_APP:build,ITACAN_REVIEW_TIME:String(now)};
  delete env.ELECTRON_RUN_AS_NODE;
  const app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(temp,profile),start]});
  try {
    const page=await app.firstWindow(),errors=[];
    page.setDefaultTimeout(7500);page.on('pageerror',e=>errors.push(e.message));
    await page.context().setOffline(true);await page.clock.setFixedTime(new Date(now));
    await page.setViewportSize({width:1200,height:850});
    await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]});},directory);
    const button=(name,area=page)=>area.getByRole('button',{name,exact:true});
    const dialog=()=>page.locator('dialog[open]').last();
    const action=name=>button(name,dialog());
    const choose=button('Choose a folder'),ready=button('Settings');
    await choose.or(ready).first().waitFor();
    if (await choose.isVisible()) await choose.click();
    await ready.waitFor();
    async function stop() {
      await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
      await app.close();
    }
    return {app,page,errors,button,dialog,action,stop};
  } catch(error) {await app.close();throw error;}
}
