// Compare the two approved renderer builds in the ordinary checkout's ignored build output.
// Run npm run build afterwards to reinstall the current working renderer.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import electron from 'electron';
import {_electron} from 'playwright-core';
import storage from '../../../main/library.cjs';
import work from '../../../main/work.cjs';
import {identity} from '../../phase-4h/implementation-review/measure.mjs';

const out=path.dirname(fileURLToPath(import.meta.url));
const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-timestamp-'));
const dir=path.join(tmp,'Field station'), samples=[];
try {
  await fs.mkdir(dir);
  const lib=await storage.openLibrary(dir,true),store=new work.LibraryWork(lib);
  for(let i=32;i>=0;i--)await store.command('inbox','add',{text:i?'Observation '+i:'Field notes'});
  await store.command('settings','save',{theme:'Classic Light'});
  for(const [phase,revision] of [['5-2','ea1e83d4944d3ac80606df48c97c31a70cc9479f'],['5-3','ce26118f9d8ee7a04d2f1d80324fe936a83e65d2']]){
    // Read historical modules directly from Git. Dependencies, main and build settings are common.
    await build({entryPoints:['renderer/app.js'],outdir:'build/app/public',bundle:true,format:'esm',splitting:true,
      chunkNames:'chunks/[name]-[hash]',assetNames:'fonts/[name]-[hash]',loader:{'.woff2':'file','.woff':'file','.ttf':'file'},
      external:['/assets/*'],minify:true,legalComments:'eof',logLevel:'warning',
      plugins:[{name:'revision',setup(builder){
        builder.onLoad({filter:/[\\/]renderer[\\/].*\.(js|css)$/},({path:file})=>{
          const rel=path.relative(process.cwd(),file).split(path.sep).join('/');
          return {contents:execFileSync('git',['show',revision+':Itacan/'+rel],{windowsHide:true}),loader:path.extname(file).slice(1),resolveDir:path.dirname(file)};
        });
      }}]});
    const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
    const app=await _electron.launch({executablePath:electron,env,args:['--lang=en-US','--force-device-scale-factor=1','--user-data-dir='+path.join(tmp,phase),path.resolve('build/app')]});
    try {
      const page=await app.firstWindow();await page.context().setOffline(true);
      await app.evaluate(({dialog},p)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[p]});},dir);
      await page.getByRole('button',{name:'Choose a folder'}).click();
      await page.setViewportSize({width:1440,height:1000});
      await page.getByRole('button',{name:'Inbox',exact:true}).click();
      const {served}=await identity(page,app);
      const verified=JSON.parse(await fs.readFile(path.join(out,'../implementation-'+phase+'/results.json'),'utf8'));
      assert.deepEqual(served,verified.served);
      const row=page.getByRole('button',{name:'Field notes',exact:true});
      await row.click();await page.evaluate(()=>document.fonts.ready);
      const geometry=await row.evaluate(n=>{
        const bounds=n=>n.getBoundingClientRect(),r=bounds(n),s=n.querySelector('small'),stamp=bounds(s);
        const range=document.createRange();range.selectNodeContents(s);const glyphs=range.getBoundingClientRect();
        return {rowHeight:r.height,rowWidth:r.width,stampTop:stamp.top-r.top,stampHeight:stamp.height,
          glyphBottom:glyphs.bottom-r.top,clipAt:r.height-n.clientTop-parseFloat(getComputedStyle(n).borderBottomWidth),
          overflow:getComputedStyle(n).overflow,listHeight:n.parentElement.clientHeight};
      });
      await row.screenshot({path:path.join(out,'inbox-row-'+phase+'.png')});
      samples.push({phase,revision,served,geometry});
    } finally {await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close();}
  }
  assert.deepEqual(samples[0].geometry,samples[1].geometry);
  assert.ok(samples.every(s=>s.geometry.glyphBottom>s.geometry.clipAt));
  await fs.writeFile(path.join(out,'inbox-baseline.json'),JSON.stringify(samples,null,2)+'\n');
  console.log(samples.map(s=>({phase:s.phase,...s.geometry})));
} finally {await fs.rm(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:200});}
