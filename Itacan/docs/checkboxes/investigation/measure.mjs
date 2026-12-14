// From Itacan. Recreate the audit index and recompute contrast from the same semantic roles as the lab.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import {choices} from '../../../contracts/preferences.cjs';
const here=import.meta.dirname;
const read=p=>fs.readFileSync(p,'utf8');
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const write=(k,v)=>fs.writeFileSync(path.join(here,k),JSON.stringify(v,null,2)+'\n');
const css=read('renderer/ui/themes.css').replaceAll('\r\n','\n');
const roles=s=>Object.fromEntries([...s.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map(m=>[m[1],m[2]]));
const rule=s=>roles(css.split(s+' {')[1].split('}')[0]);
const rgb=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16));
const mix=(layer,base,opacity)=>'#'+rgb(layer).map((v,i)=>Math.round(v*opacity+rgb(base)[i]*(1-opacity)).toString(16).padStart(2,'0')).join('');
function l(c){
  const [r,g,b]=rgb(c).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
const contrast=(a,b)=>(Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05);
const matrix=[];
for(const theme of choices.theme){
  const scheme=theme.endsWith('Dark')?'dark':'light';
  const base=scheme==='light'?rule('/* Classic Light */\n:root'):rule(':root[data-theme="Classic Dark"]');
  for(const accent of choices.accent){
    const c={...base,...(accent==='Theme default'?{}:rule(':root[data-scheme="'+scheme+'"][data-accent="'+accent+'"]'))};
    const fill=c['accent-fill'],hover=c['accent-hover'],on=c['on-accent'];
    const row=mix(c.ink,c.panel,.04);
    const surfaces=[c.paper,c.panel,c.card,c.floating,c.tint,c.button,row,mix(c.ink,c.card,.04)];
    const minimum=color=>Math.min(...surfaces.map(bg=>contrast(color,bg)));
    const measurement={scheme,accent,panel:c.panel,row,ink:c.ink,muted:c.muted,edge:c['control-line'],focus:c['focus-ring'],keyline:c['accent-indicator'],fill,hover,on,
      tick:contrast(on,fill),tickHover:contrast(on,hover),white:contrast('#ffffff',fill),
      at60percent:contrast(mix(on,c.panel,.6),mix(fill,c.panel,.6)),
      fillPanel:contrast(fill,c.panel),fillRow:contrast(fill,row),hoverRow:contrast(hover,row),
      minEdge:minimum(c['control-line']),minIndicator:minimum(c['accent-indicator']),minFocus:minimum(c['focus-ring']),minFill:minimum(fill),minHover:minimum(hover)};
    assert.ok(measurement.tick>=4.5 && measurement.tickHover>=4.5 && measurement.minIndicator>=3 && measurement.minFocus>=3);
    matrix.push(measurement);
  }
}
write('contrast.json',matrix);
console.table(matrix.map(x=>Object.fromEntries(['scheme','accent','tick','tickHover','white','at60percent','fillPanel','fillRow','hoverRow','minEdge','minIndicator','minFocus','minFill'].map(k=>[k,typeof x[k]==='number'?x[k].toFixed(3):x[k]]))));
const index={};
for(const base of ['renderer','main','contracts','scripts','test/design-lab']){
  for(const name of fs.readdirSync(base,{recursive:true}).sort()){
    if(!/\.(?:mjs|js|cjs|html|css)$/.test(name))continue;
    const file=base+'/'+name.replaceAll('\\','/');
    const hits=read(file).split(/\r?\n/).flatMap((line,i)=>/checkbox|checkTarget|check-target|\.checked\b|aria-checked|checklist|taskCheck|taskStep|taskRow\(|taskPanel\(|live-task|TaskMarker|plan-task-state|planItem\(|selectablePlanCard|indeterminate|aria-pressed|menuitemradio|[✓✔☑☐]|type=['"]radio|role.{1,5}switch/i.test(line)?[i+1]:[]);
    index[file]={hash:sha(file),...(hits.length?{lines:hits}:{})};
  }
}
write('sources.json',index);
console.log('Scanned',Object.keys(index).length,'files with',Object.values(index).filter(v=>v.lines).length,'matching files');
for(const scheme of ['light','dark']){
  const dir=path.join(here,'standalone-'+scheme),hub=path.join(here,'hub-'+scheme);
  const a=JSON.parse(read(path.join(dir,'observations.json'))),b=JSON.parse(read(path.join(hub,'observations.json')));
  const hashes=JSON.parse(read(path.join(hub,'host-native.json'))).hashes;
  for(const [key,val] of Object.entries(hashes)){
    if(key==='fixtureBundle')continue;
    assert.equal(sha('../'+(key==='bundleBeforeFixtureExports'?'.obsidian/plugins/hub-project-menu/main.js':key)),val);
  }
  assert.deepEqual(a.errors,[]);
  for(const [set,folder] of [[a.shots,dir],[b.measurements,hub]]){
    for(const k in set)assert.ok(fs.statSync(path.join(folder,k+'.png')).size>500);
  }
  for(const size of ['normal','large','xl']){
    const before=a.shots['draft-'+size],after=a.shots['trial-draft-'+size];
    assert.equal(before.height,after.height);
    assert.ok(before.samples[2].delta>9 && Math.abs(after.samples[2].delta)<.1);
    assert.ok(a.shots['trial-rail-'+size].samples.every(s=>s.target[2]===24 && s.target[3]===24));
  }
  assert.ok(b.measurements.pressed.faces[0].active && b.measurements.focus.faces[0].focus);
  console.log(scheme,Object.keys(a.shots).length,'standalone',Object.keys(b.measurements).length,'Hub');
}
