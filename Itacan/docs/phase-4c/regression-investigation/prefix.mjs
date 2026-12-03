// Build a temporary driver from the exact prefix. Only the scratch checkout receives a file.
import {readFile,writeFile,mkdir,unlink,appendFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [rootArg,mode,label,id,outArg]=process.argv.slice(2);
const root=path.resolve(rootArg), out=path.resolve(outArg);
assert.ok(['prefix','desk-prefix','card-context'].includes(mode));
const source=await readFile(path.join(root,'test/desktop.mjs'),'utf8');
const lines=source.replaceAll('\r\n','\n').split('\n');
assert.ok(lines[198].includes("context(item('Field desk'),'Rename')") && lines[357].includes('Projects/Interaction lab'));
const sub=(first,last)=>lines.slice(first-1,last).join('\n')+'\n';
const record={label,id,scenario:mode,start:new Date().toISOString(),preset:'unreached',card:'unreached',
  sourceSHA256:createHash('sha256').update(source).digest('hex')};
let script=sub(1,104);
if(process.env.ITACAN_PREFIX_EVENTS==='1'){
  record.passiveEvents=true;
  script=script.replace('    return page;',`    await page.evaluate(()=>{
      window.targetTrace=[];
      for (const type of ['dragstart','dragover','drop','dragend','toggle','focus','blur','contextmenu','click']) {
        addEventListener(type,e=>{
          const el=e.target, card=el.closest?.('.collection-card'),menu=document.querySelector('.action-menu:popover-open');
          if(!card && !menu && !['focus','blur','toggle','dragstart','drop','dragend'].includes(type))return;
          if(window.targetTrace.length>=100)window.targetTrace.shift();
          window.targetTrace.push({t:Date.now(),type,focus:document.hasFocus(),target:el.tagName,card:card?.dataset.path,
            rect:card?.getBoundingClientRect().toJSON(),x:e.clientX,y:e.clientY,scroll:document.querySelector('#view')?.scrollTop,
            insert:document.querySelector('[data-insert]')?.dataset.insert,menu:menu?.innerText});
        },{capture:true,passive:true});
      }
    });
    return page;`);
}
if(mode==='prefix') script+=sub(105,197);
else if(mode==='desk-prefix') script+=sub(105,106)+sub(129,129)+
  "  await btn('Experiment').click();await btn('New folder').waitFor();\n"+sub(140,197);
else {
  // Stage the relevant Home state through the UI. Reproduce the final Home transition
  // from Literature plus create/drag, independently of preceding search and preset assertions.
  script+=sub(105,106)+sub(129,129)+sub(131,136)+
    "  await btn('Literature').click();await btn('New folder').waitFor();\n";
}
if(mode!=='card-context')script+="  console.log('PRESET_BEGIN');\n"+sub(198,199)+"  console.log('PRESET_PASS');\n";
if(mode==='prefix')script+=sub(200,354);
if(mode!=='desk-prefix'){
  script+="  console.log('CARD_SETUP',Date.now());\n"+sub(355,356)+"  console.log('CARD_BEGIN',Date.now());\n"+sub(357,358)+"  console.log('CARD_PASS',Date.now());\n";
}
script+=`  assert.deepEqual(errors,[]);
} catch (error) {
  const page=desktop?.windows().at(-1);
  if(page){
    const snapshot=await page.evaluate(()=>({
      viewport:[innerWidth,innerHeight,devicePixelRatio], scroll:document.querySelector('#view')?.scrollTop,events:window.targetTrace,
      menu:document.querySelector('.action-menu:popover-open')?.innerText,
      cards:[...document.querySelectorAll('.project-grid .collection-card')].map(e=>[e.dataset.path,e.getBoundingClientRect().toJSON()]),
      focus:document.activeElement?.outerHTML.slice(0,160), errors:document.querySelector('#message')?.innerText
    })).catch(()=>({}));
    const disk=JSON.parse(await readFile(path.join(fresh,'itacan-work.json'),'utf8').catch(()=>'{}'));
    console.log('FAILURE_STATE',JSON.stringify({snapshot,revision:disk.revision,order:disk.projectOrder,presets:disk.presets?.map(p=>p.name)}));
    await page.screenshot({path:process.env.INVESTIGATION_FAILURE_PNG}).catch(()=>{});
  }
  throw error;
`+source.slice(source.lastIndexOf('} finally {\n  try {')>=0 ? source.lastIndexOf('} finally {\n  try {') : source.lastIndexOf('} finally {\r\n  try {'));
const filename=path.join(root,'test','investigation-'+randomUUID()+'.mjs');
await mkdir(out,{recursive:true});
await writeFile(filename,script,{flag:'wx'});
try{
  const logName=label+'-'+mode+'-'+id;
  const child=spawn(process.execPath,[filename],{cwd:root,windowsHide:true,env:{...process.env,INVESTIGATION_FAILURE_PNG:path.join(out,logName+'.png')}});
  let log='';
  child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
  const code=await new Promise((resolve,reject)=>{child.on('close',resolve);child.on('error',reject);});
  for(const key of ['preset','card']){
    if(log.includes(key.toUpperCase()+'_BEGIN'))record[key]=log.includes(key.toUpperCase()+'_PASS')?'pass':'fail';
  }
  record.exit=code;record.end=new Date().toISOString();
  await writeFile(path.join(out,logName+'.log'),log);
  await appendFile(path.join(out,'prefixes.jsonl'),JSON.stringify(record)+'\n');
  console.log(label,mode,id,code,record.preset,record.card);
}finally{await unlink(filename);}

