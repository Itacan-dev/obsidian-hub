import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

export async function inspectNarrator({page,app,btn,dlg,openLibrary,populated,task}){
  await openLibrary('Choose a folder',populated);await btn(task).first().click();
  const checkbox=dlg().getByLabel('Task complete',{exact:true}), report={};
  const command=(name,pid=0)=>execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',fileURLToPath(new URL('narrator.ps1',import.meta.url)),name,String(pid)],{encoding:'utf8',windowsHide:true}).trim();
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  let reader;
  try {
    reader=Number(command('start'));report.readerPid=reader;
    report.electronPid=await app.evaluate(()=>process.pid);
    await app.evaluate(({BrowserWindow})=>{
      const w=BrowserWindow.getAllWindows()[0];w.setAlwaysOnTop(true,'screen-saver');w.show();w.focus();w.webContents.focus();
    });
    await page.bringToFront();command('activate',report.electronPid);await checkbox.focus();await checkbox.press('Tab');await page.keyboard.press('Shift+Tab');
    await delay(800);report.unchecked=!(await checkbox.isChecked());report.beforeSpace=JSON.parse(command('focused',report.electronPid));command('read',report.electronPid);await delay(1000);
    command('space',report.electronPid);await delay(550);report.checked=await checkbox.isChecked();
    assert.ok(report.unchecked&&report.checked,'Windows keyboard activation with Narrator');
    report.afterSpace=JSON.parse(command('focused',report.electronPid));
    assert.deepEqual([report.beforeSpace.state,report.afterSpace.state],['Off','On']);
    command('read',report.electronPid);await delay(1500);command('recap',report.electronPid);await delay(1600);
    report.spokenMatches=JSON.parse(command('inspect',reader));
  }catch(e){report.limitation=String(e.stderr || e.message).split(/\r?\n/).find(v=>v.trim()).slice(0,240);}
  finally{
    if(reader)command('stop',reader);
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setAlwaysOnTop(false));
    await fs.writeFile(new URL('verification/narrator.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  }
  console.log(report);
}
