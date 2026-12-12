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
 await launch();await openFile();await write('one');await waitdraft('one');await inspect('edit_before_timer')
 await click('Read');await waitForStatus('Saved');await inspect('automatic_in_read',{read:await page.locator('.prose').textContent()})
 await click('Live Preview');await write('two');await waitForStatus('Saved');await inspect('automatic_live')
 await click('Edit');await gate('hold');await write('three');await page.keyboard.press('Control+s');await waitForStatus('Saving…')
 for(let i=0;i<80&&!(await getCtrl()).written;i++)await delay(30)
 assert.equal((await getCtrl()).written,true)
 await write('two');await delay(100);await inspect('revert_with_pending_reply',await getCtrl());await release();await delay(2200);await inspect('revert_reply_plus_2200ms',await getCtrl())
 await save();await inspect('explicit_after_revert',await getCtrl())
 await gate('hold');await write('four');await page.keyboard.press('Control+s');await waitForStatus('Saving…')
 await write('five');await page.keyboard.press('Control+s');await page.keyboard.press('Control+s');await delay(100)
 await release();await waitForStatus('Saved');await delay(200);await inspect('repeated_save',await getCtrl())
 await settings('manual')
 await write('six');await delay(1350);await inspect('manual_after_1350ms')
 const tab=page.locator('.tabs [aria-pressed=true]').first()
 await tab.click({button:'right'});await item('Split right').click()
 const left=page.locator('.pane').first(),right=page.locator('.pane').nth(1)
 await source(right).waitFor();await click('Live Preview',right);await write('concurrent left',left);await inspect('mirrored_left')
 await write('concurrent right',right);await inspect('mirrored_right')
 await click('Read',left);await inspect('mirrored_read',{leftRead:await left.locator('.prose').textContent()})
 await click('Edit',left);await click('Close Alpha.md',right);await right.waitFor({state:'detached'});await inspect('close_first_view')
 await click('Close Alpha.md');await cancel('cancel_final_close')
 await click('Home');await click('Other');await row('Charlie.md').waitFor();await click('Home');await button('Laboratory').waitFor()
 
 if(!await page.locator('.pane').count())await click('Last File')
 await source().waitFor();await inspect('workspace_last_file')
 await click('Library settings');await action('Switch library');await cancel('cancel_library');await action('Close dialog');await click('Presets');await item('Save as new preset').click();await dlg().getByLabel('Name',{exact:true}).fill('My setup');await action('Save');await dlg().waitFor({state:'hidden'});await click('Home');await click('Presets');await item('Restore My setup').click();await source().waitFor();await inspect('preset_retained',{includesDraft:JSON.stringify(JSON.parse(await fs.readFile(path.join(library,'itacan-work.json'),'utf8')).presets).includes('concurrent right')})
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());await cancel('cancel_window')
 await fs.writeFile(target,'external');await click('Save');await waitForStatus('Disk conflict or save failure');await inspect('external_revision')
 await click('Close Alpha.md');await prompt();await action('Save');await dlg().locator('.form-error').waitFor();await inspect('stale_close_save',{error:await dlg().locator('.form-error').innerText()});await action('Cancel')
 await click('Save a copy');await action('Save copy');await page.getByRole('heading',{name:'Alpha copy',exact:true}).waitFor();await inspect('copy',{copy:await fs.readFile(path.join(library,owner,'Alpha copy.md'),'utf8')})
 await click('Home');await openFile()
 await gate('reject');await write('retry draft');await click('Save');await waitForStatus('Disk conflict or save failure');await inspect('reject_before_write',await getCtrl())
 await gate('normal');await click('Save');await waitForStatus('Saved');await inspect('retry_succeeds',await getCtrl())
 await gate('lost');await write('ambiguous draft');await click('Save');await waitForStatus('Disk conflict or save failure');await inspect('artificial_lost_ack',await getCtrl())
 await gate('normal');await click('Save');await delay(300);await inspect('lost_ack_retry',{...await getCtrl(),notice:await page.locator('#message').innerText()})
 await click('Reload from disk');await action('Reload');await waitForStatus('Saved');await inspect('confirmed_reload')
 await fs.writeFile(target,'external clean');await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await delay(400);await inspect('clean_focus_revalidate');await write('manual existing');await settings('auto');await delay(1700);await inspect('manual_to_auto_after_1700ms')
 await save();await write('auto already armed');await settings('manual');await delay(1300);await inspect('auto_to_manual_after_1300ms')
 await write('retained after interruption');await waitdraft('retained after interruption');await kill()
 await launch(false);await click('Last File');await waitForStatus('Recovered draft');await inspect('forced_destroy_relaunch')
 await save();await inspect('recovered_saved')
 await fs.rename(target,target+'.missing');await write('orphan local');await click('Save');await waitForStatus('Disk conflict or save failure');await inspect('moved_externally')
 await click('Save a copy');await dlg().getByRole('textbox').fill('Recovered');await action('Save copy');await page.getByRole('heading',{name:'Recovered',exact:true}).waitFor();await inspect('orphan_copy',{copy:await fs.readFile(path.join(library,owner,'Recovered.md'),'utf8')})
 await write('switch data');await app.evaluate(({dialog},lib)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[lib]})},second)
 await click('Library settings');await action('Switch library');await prompt();await action('Save');await button('Research').waitFor();await settle()
 console.log(JSON.stringify({tag:'switch_saved',switched:await page.evaluate(async()=> (await window.itacan.home()).library.name),saved:await fs.readFile(path.join(library,owner,'Recovered.md'),'utf8')}))
}
try {await repeat();await fs.writeFile(path.join(out,'desktop.jsonl'),lines.join('\n')+'\n')} catch(e){console.error('ERROR',e);console.error(await page?.locator('body').innerText().catch(()=>''));process.exitCode=1}finally{await kill()}

