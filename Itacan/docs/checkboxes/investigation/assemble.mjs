import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import {Check,ListTodo} from 'lucide';
import assert from 'node:assert/strict';
const here=import.meta.dirname;
const read=file=>fs.readFileSync(path.join(here,file),'utf8');
const md=new MarkdownIt();
const article=name=>md.render(read(name+'.md')).replaceAll('<table>','<div class="table"><table>').replaceAll('</table>','</table></div>');
const shots={};
for(const prefix of ['hub','standalone']){
  for(const s of ['light','dark']){
    const dir=prefix+'-'+s;
    const obs=JSON.parse(read(dir+'/observations.json'));
    for(const key of Object.keys(obs.measurements||obs.shots)){
      const name=dir+'/'+key;
      shots[name]='data:image/png;base64,'+fs.readFileSync(path.join(here,name+'.png')).toString('base64');
    }
  }
}
assert.equal(Object.keys(shots).length,94);
const parts={
  tick:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="'+Check[0][1].d+'"/></svg>',
  decisions:article('Decisions'),audit:article('Audit'),plan:article('Plan'),method:article('README'),
  data:JSON.stringify({shots,colors:JSON.parse(read('contrast.json'))}).replaceAll('<','\\u003c'),
  script:read('review.js')
};
const task='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+ListTodo.map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>';
const passive=box=>'<div><b>'+(box?'4B · Inert completion marks':'4A · Task identity')+'</b>'+
  '<div class="idrow picked">'+(box?'<span class="face"></span>':task)+'<span>Check the sample labels<small>Forest survey / Fieldwork</small></span><small class="tail">New</small></div>'+
  '<div class="idrow done">'+(box?'<span class="face">'+parts.tick+'</span>':task)+'<span>Archive the field notes<small>Completed · Forest survey</small></span></div></div>';
parts.decisions=parts.decisions.replace(/<h2>([1-8]) · ([^<]+)<\/h2>/g,(_,i,title)=>{
  const scene=[0,2,3,12,14,15,8,7,0][+i];
  return '<h2 id="decision-'+i+'">'+i+' · '+title+'</h2>'+(i<7?'<a class="jump" data-scene="'+scene+'" href="#compare">View comparison ↑</a>':'<a class="jump" href="#play">View state samples ↓</a>');
}).replace('<h2 id="decision-5">','<div class="identities">'+passive(false)+passive(true)+'</div><p class="subtle">Illustrations in Classic Light. Each column pairs a selected open candidate with a separate completed history entry.</p><h2 id="decision-5">');
const html=read('review.html.in').replace(/@@(\w+)@@/g,(_,k)=>parts[k]);
assert.ok(!html.includes('@@'));
fs.writeFileSync(path.join(here,'Review.html'),html);
console.log('Review.html',Buffer.byteLength(html),'bytes');
