import {readFileSync,writeFileSync,appendFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {join,dirname} from "node:path";
const root=dirname(fileURLToPath(import.meta.url));
const desktop=readFileSync("test/desktop.mjs","utf8").replaceAll("from './","from './test/").replaceAll("from '../main/","from './main/").split(/\r?\n/);
const tracer=`
  await page.evaluate(()=>{
    window.trace=[];
    for(const n of ["pointerdown","click","dragstart","dragover","dragend","drop","focusin"])document.addEventListener(n,e=>{
      const sel=e.target.closest('.tabs');
      window.trace.push({n,x:e.clientX,y:e.clientY,to:e.target.closest('.document-tab')?.dataset.file?.split('/').pop()||e.target.tagName,selected:sel?.querySelector('[aria-pressed=true]')?.textContent,inert:document.querySelector('#application').inert,t:Math.round(performance.now())});
    },true)
  });`;
const report=`
  console.log(JSON.stringify({kind:'trace',...await page.evaluate(()=>({events:window.trace,order:[...document.querySelectorAll('.tabs [data-path]')].map(b=>b.textContent),viewport:[innerWidth,innerHeight],ratio:devicePixelRatio}))}));`;
const error=`
} catch(err) {
  const page=desktop?.windows().at(-1);
  if(page) ${report}
  console.log(JSON.stringify({kind:'error',message:err.message.slice(0,600),frame:err.stack?.split('\\n').filter(l=>l.includes('eval')).slice(-2)}));
  process.exitCode=1;`;
const mode=process.argv[2]||"prefix";
const times=Number(process.argv[3]||1);
for(let i=1;i<=times;i++){
 const generated=["prefix","settled","steps"].includes(mode) ? [
 ...desktop.slice(0,173),tracer,desktop[173],
 ...(mode==="settled"?[`await page.waitForFunction(()=>document.querySelector('.tabs [aria-pressed=true]')?.textContent==='Results.md' && !document.querySelector('#application').inert);`]:[]),
 desktop[174],mode==="steps"?desktop[175].replace("targetPosition","steps:10,targetPosition"):desktop[175],...desktop.slice(176,178),report,
 ...desktop.slice(178,219),`console.log(JSON.stringify({kind:"prefixPassed",originalWidth,adjusted,errors,remoteRequests}));`,
 ].join("\n") : [...desktop.slice(0,111),readFileSync(join(root,mode+".js"),"utf8")].join("\n");
 const content=[generated,error,...desktop.slice(desktop.findIndex(l=>l==="} finally {"))].join("\n");
 const run=spawnSync(process.execPath,["--input-type=module","-"],{input:content,encoding:"utf8",timeout:65000,windowsHide:true,env:{...process.env,ITACAN_TEST_SCREENSHOTS:root}});
 const record={mode,run:i,status:run.status,results:run.stdout.trim().split(/\r?\n/).filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return l}}),stderr:run.stderr.trim().slice(0,1800)};
 appendFileSync(join(root,mode+".jsonl"),JSON.stringify(record)+"\n");
 console.log(mode,i,run.status,record.results.at(-1),record.stderr);
}
