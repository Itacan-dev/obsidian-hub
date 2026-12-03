import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
export async function run({app,page,btn,openLibrary,populated,out}){
  await openLibrary('Choose a folder',populated);await btn('Canopy survey').click();
  const report={spokenWording:'unverified'};
  const command=(operation,pid=0)=>execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(out,'reader.ps1'),operation,String(pid)],{encoding:'utf8',windowsHide:true}).trim();
  let reader;
  try{
    reader=Number(command('start'));report.readerPid=reader;
    report.pid=await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.show();w.focus();w.webContents.focus();return process.pid;});
    await page.bringToFront();const sort=btn('Sort by').first();await sort.press('Enter');
    report.before=JSON.parse(command('down',report.pid));await page.waitForTimeout(300);
    report.afterDown=await page.evaluate(()=>document.activeElement.textContent);
    report.beforeSpace=JSON.parse(command('space',report.pid));await page.waitForTimeout(500);
    report.menuClosed=await page.getByRole('menu').count()===0;
    if(report.menuClosed){await sort.press('Enter');report.committed=await page.getByRole('menuitemradio',{checked:true}).textContent();}
  }catch(error){report.limitation=String(error.stderr||error.message).trim().split(/\r?\n/)[0];}
  finally{if(reader){try{command('stop',reader);report.readerExited=true;}catch(error){report.cleanup=error.message;}}await fs.writeFile(path.join(out,'verification','reader.json'),JSON.stringify(report,null,2));}
}
