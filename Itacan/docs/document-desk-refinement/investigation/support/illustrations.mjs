import path from 'node:path'
import fs from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
const require=createRequire(path.resolve('package.json')), {openLibrary}=require('./main/library.cjs'),{LibraryWork}=require('./main/work.cjs'), { _electron }=require('playwright-core')
const out=path.dirname(fileURLToPath(import.meta.url)), dir=await fs.mkdtemp(path.join(out,'run-')), library=path.join(dir,'Library'), profile=path.join(dir,'profile'),second=path.join(dir,'Second')
const lines=[];const log=console.log;console.log=(line)=>{lines.push(line);log(line)};await fs.mkdir(library);await fs.mkdir(second)
const lib=await openLibrary(library,true), seed=new LibraryWork(lib)
const owner=await lib.create('Projects','Laboratory','folder'), another=await lib.create('Projects','Other','folder')
const file=await lib.create(owner,'Alpha','note','A')
await lib.create(owner,'Bravo','note','Other note')
await lib.create(another,'Charlie','note','Other workspace')
const target=path.join(library,file), disk=()=>fs.readFile(target,'utf8')
let app,page
const button=(name,root=page)=>root.getByRole('button',{name,exact:true})
const click=async (name,root=page)=>button(name,root).click()
const dlg=()=>page.getByRole('dialog').last()
const action=async (name)=>click(name,dlg())
const item=name=>page.getByRole('menuitem',{name,exact:true})
const row=name=>page.getByRole('option').filter({has:page.getByText(name,{exact:true})})
const source=(root=page)=>root.getByRole('textbox',{name:'Markdown source'})
const status=()=>page.locator('.save-status').allTextContents()
const pending=()=>page.locator('.save-status').first().getByText('Unsaved changes',{exact:true})
const waitForStatus=async label=>page.waitForFunction(label=>document.querySelector('.save-status')?.textContent===label,label)
const settle=async()=>page.waitForFunction(()=>!document.querySelector('#application').inert)
const write=async(str,root=page)=>{await source(root).fill(str); await delay(80)}
const inspect=async(tag,extra={})=>{
 let content=await disk().catch(err=>err.code)
 const report={tag,disk:content,status:await status(),editors:await page.locator('.source:not([hidden]) .cm-content').allTextContents(), draft:await draft(),...extra}
 console.log(JSON.stringify(report))
}
const draft=async()=>page.evaluate(async file=>{const {library}=await window.itacan.home();return (await window.itacan.getDraft(library.session,file))?.text??null},file)
const waitdraft=async text=>page.waitForFunction(async({file,text})=>{const {library}=await window.itacan.home();return (await window.itacan.getDraft(library.session,file))?.text===text},{file,text})
const prompt=async()=>{await page.getByRole('dialog',{name:'Save your changes?'}).waitFor();return dlg().locator('.dialog-description').textContent()}
const cancel=async tag=>{let path=await prompt();await action('Cancel');await settle();await inspect(tag,{cancelled:path})}
const settings=async value=>{await click('Settings');await action('Editing');await dlg().getByLabel('Saving',{exact:true}).selectOption(value);await action('Close dialog');await dlg().waitFor({state:'hidden'});const state=JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'));assert.equal(state.settings.saveMode,value)}
async function launch(first=true){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE
 app=await _electron.launch({executablePath:require('electron'),env,args:['--user-data-dir='+profile,path.resolve('build/app')]})
 page=await app.firstWindow();page.setDefaultTimeout(4500);page.on('pageerror',err=>console.error('RENDERER',err.message));await page.context().setOffline(true)
 if(first){
 await app.evaluate(({dialog},lib)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[lib]})},library)
 await click('Choose a folder')
 }
 await button('Laboratory').waitFor()
}
async function kill(){if(!app)return;await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close().catch(()=>{});app=null}
async function openFile(){await click('Laboratory');await row('Alpha.md').dblclick();await click('Edit');await settle()}
const save=async()=>{await page.keyboard.press('Control+s');await waitForStatus('Saved')}
async function gate(kind){
 await app.evaluate(({app},kind)=>{
 const require=process.getBuiltinModule('node:module').createRequire(app.getAppPath()+'/package.json')
 const store=require('./main/work.cjs').LibraryWork.prototype
 if(!store.__original){store.__original=store.transaction;store.transaction=async function(change,note){const obj=this.library
 if(!obj.__original){obj.__original=obj.saveNote;obj.saveNote=async function(...args){
 const control=globalThis.ctrl
 if(!control||!args[0].endsWith('Alpha.md'))return this.__original(...args)
 control.attempts.push(args[1])
 if(control.kind==='reject')throw Error('Controlled pre-write rejection')
 const value=await this.__original(...args)
 control.written=true
 if(control.kind==='lost')throw Error('Controlled post-rename rejection')
 if(control.kind==='hold')await control.latch.promise
 return value
 }}return store.__original.call(this,change,note)}}
 globalThis.ctrl={kind,latch:Promise.withResolvers(),attempts:[],written:false}
 },kind)
}
async function getCtrl(){return app.evaluate(()=>({attempts:globalThis.ctrl.attempts,written:globalThis.ctrl.written}))}
async function release(){await app.evaluate(()=>globalThis.ctrl.latch.resolve())}
async function repeat(){
 await launch();await app.evaluate(({BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0];if(win.isMaximized())win.unmaximize();win.setContentSize(1190,744)})
 await openFile();await write('The field count is 17.');await save()
 const shot=async(name)=>{await page.mouse.move(1,1);await delay(200);await page.screenshot({path:path.join(out,'p-'+name+'.png')})}
 await gate('hold');await write('The field count is 18.');await page.keyboard.press('Control+s');await waitForStatus('Saving…')
 for(let i=0;i<80&&!(await getCtrl()).written;i++)await delay(30)
 assert.equal((await getCtrl()).written,true)
 await write('The field count is 17.');await delay(150);await inspect('held_gate',await getCtrl())
 await release();await delay(2200);await inspect('held_gate_released',await getCtrl());await shot('revert')
 await save();await settings('manual')
 await write('The field count is 19.');await waitdraft('The field count is 19.')
 await fs.writeFile(target,'The field count is 20.');await click('Save');await waitForStatus('Disk conflict or save failure');await inspect('external_changed')
 await shot('conflict')
 await click('Close Alpha.md');await prompt();await action('Save');await dlg().locator('.form-error').waitFor()
 await shot('close');await action('Cancel')
 await click('Reload from disk');await action('Reload');await waitForStatus('Saved')
 await click('Workspace');await row('Alpha.md').click({button:'right'});await item('Rename').click()
 const name=page.getByRole('textbox',{name:'Item name'});await name.fill('Renamed');await name.press('Enter');await row('Renamed.md').waitFor()
 await click('Last File');await source().waitFor();await write('The field count is 21.');await save()
 await click('Workspace');await row('Renamed.md').click({button:'right'});await item('Rename').click()
 await name.fill('Alpha');await name.press('Enter');await page.getByText(/An interrupted library operation/).waitFor()
 const journal=JSON.parse(await fs.readFile(path.join(library,'.itacan-pending.json'),'utf8'))
 const current=await require('./main/recovery.cjs').identity(lib,file)
 console.log(JSON.stringify({tag:'return_rename',source:journal.source,target:journal.target,disk:await disk(),expected:journal.identity,actual:current,workMatches:(await fs.readFile(path.join(library,'itacan-work.json'),'utf8'))===journal.after,notice:await page.locator('#message').innerText()}))
 await shot('rename')
 await kill()
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE
 app=await _electron.launch({executablePath:require('electron'),env,args:['--user-data-dir='+profile,path.resolve('build/app')]})
 page=await app.firstWindow();page.setDefaultTimeout(4500);await page.context().setOffline(true)
 await page.getByText(/An interrupted library operation/).waitFor();await app.evaluate(({BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0];if(win.isMaximized())win.unmaximize();win.setContentSize(1190,744)});await shot('reopen');console.log(JSON.stringify({tag:'reopen',text:await page.locator('body').innerText()}))
}
try {await repeat();await fs.writeFile(path.join(out,'illustrations.jsonl'),lines.join('\n')+'\n')} catch(e){console.error('ERROR',e);console.error(await page?.locator('body').innerText().catch(()=>''));process.exitCode=1}finally{await kill()}



