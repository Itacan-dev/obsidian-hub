// Pack the original PNG bytes from the ordinary Electron run. No network or sibling files at review time.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const directory=process.argv[2];
const read=file=>fs.readFile(path.join(directory,file));
const evidence=JSON.parse(await read('renderer.json'));
const launcher=JSON.parse(await read('launcher.json'));
for(const [file,hash] of Object.entries(evidence.served))assert.equal(launcher.served[file],hash);
const groups=[
  ['Compact Agenda','light dark history earlier minimum sparse empty'],
  ['Expansion and fit','expanded-light expanded-dark wide-trial constrained narrow-expanded density inspection'],
  ['Creation','menu add-event new-plan add-task'],
  ['Record selection','continuation historical original-zone edit-task'],
  ['Oath and handoff','oath oath-menu details handoff deferred updated']
];
const images=new Map(evidence.captures.map(item=>[item.file,item]));
let index=0,sections='',links='';
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for(const [title,keys] of groups){
  const id='section-'+index;
  links+='<a href="#'+id+'">'+title+'</a>';
  sections+='<section id="'+id+'"><h2>'+title+'</h2><div class="grid">';
  for(const key of keys.split(' ')){
    const file=key+'.png',meta=images.get(file);
    const bytes=await read(file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),meta.sha256);
    assert.ok(images.delete(file));
    const label=escape(meta.caption);
    sections+='<figure'+(meta.width>900?' class="wide"':'')+'><button data-file="'+file+'" aria-label="Enlarge '+label+'">'+
      '<img alt="'+label+'" width="'+meta.width+'" height="'+meta.height+'" src="data:image/png;base64,'+bytes.toString('base64')+'"></button>'+
      '<figcaption><b>'+String(++index).padStart(2,'0')+'</b> '+label+'</figcaption></figure>\n';
  }
  sections+='</div><a href="#top">Back to index</a></section>';
}
assert.equal(images.size,0);
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Itacan · CAL-3 renderer review</title>
<style>
*{box-sizing:border-box}
body{margin:0 auto;padding:32px 4vw 72px;max-width:1460px;font:16px/1.5 system-ui,sans-serif;background:#f6f7fa;color:#192234}
h1,h2{line-height:1.15;letter-spacing:-.025em;margin:.4em 0}h1{font-size:clamp(28px,4vw,48px)}
p{max-width:80ch}a,b{color:#4b359b}a{font-weight:600;text-underline-offset:4px}
nav,footer{display:flex;gap:12px 24px;flex-wrap:wrap;align-items:center}
section{padding:22px 0;margin-top:24px;border-top:1px solid #cdd1dc}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,385px),1fr));gap:18px;margin:20px 0}
figure{margin:0;min-width:0;background:white;display:flex;flex-direction:column;border:1px solid #dfe1e8;border-radius:12px;padding:14px}
.wide{grid-column:1/-1}figure button{background:none;border:none;padding:0;cursor:zoom-in;flex:1}
img{display:block;max-width:100%;height:auto;margin:auto}
figcaption{margin-top:14px;font-size:15px}b{margin-right:6px;font-variant-numeric:tabular-nums}
dialog{max-width:98vw;max-height:98vh;border:0;border-radius:10px;padding:12px}
dialog::backdrop{background:#121322cf}dialog img{max-height:78vh;object-fit:contain}
footer{padding-top:12px;gap:10px;justify-content:center}footer span{flex:1 1 270px}
footer button{border:1px solid #ccd1dd;padding:7px 12px;border-radius:6px;background:white;cursor:pointer}
@media print{figure{break-inside:avoid}nav,section>a{display:none}}
</style></head>
<body id="top">
<header><b>ITACAN &nbsp; / &nbsp; CAL-3 &nbsp; / &nbsp; PRODUCT REVIEW</b>
<h1>Native Calendar</h1>
<p>All ${index} captures come from the compiled offline Electron application. Disposable libraries and controlled clocks start on 10 December 2026 in Stockholm. The width trial temporarily removes the Agenda cap. The other views use ordinary controls and settings.</p>
<p>Select a capture to enlarge it. Use the arrow keys to browse or download its original PNG. Escape returns to the index.</p></header>
<nav aria-label="Capture groups">${links}</nav><main>${sections}</main>
<dialog aria-label="Renderer capture"><img alt=""><footer><button id="prev">Previous</button><button id="next">Next</button><span aria-live="polite"></span><a download>Save PNG</a><button id="close">Close</button></footer></dialog>
<script>
const all=[...document.querySelectorAll('figure button')],modal=document.querySelector('dialog'),full=modal.querySelector('img'),save=modal.querySelector('a');
let current=0;
function show(i){
  current=(i+all.length)%all.length;
  const control=all[current],image=control.querySelector('img');
  full.src=image.src;full.alt=image.alt;save.href=image.src;save.download=control.dataset.file;
  modal.querySelector('span').textContent=control.nextElementSibling.textContent;
  if(!modal.open)modal.showModal();
}
all.forEach((b,i)=>b.onclick=()=>show(i));
document.querySelector('#prev').onclick=()=>show(current-1);
document.querySelector('#next').onclick=()=>show(current+1);
document.querySelector('#close').onclick=()=>modal.close();
modal.onkeydown=e=>{if(e.key==='ArrowRight')show(current+1);if(e.key==='ArrowLeft')show(current-1);};
</script></body></html>\n`;
await fs.writeFile(path.join(directory,'gallery.html'),html);
console.log(index+' original PNGs embedded. Matching ordinary launcher assets and image hashes.');
