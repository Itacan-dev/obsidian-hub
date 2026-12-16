// From Itacan: node docs/roadmap-investigation/assemble.mjs <capture directory> <supplied references directory>
import fs from 'node:fs/promises';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import {pathToFileURL} from 'node:url';
const base=import.meta.dirname, read=(...p)=>fs.readFile(path.join(...p),'utf8'), local=name=>read(base,name);
const ui=name=>read('renderer/ui',name+'.css');
const md=new MarkdownIt({html:false});
const evidence={};
for(const name of ['Findings','History','Capabilities','Sources']){
 const input=await local(name+'.md');
 evidence[name]=md.render(input).replace(/<h([23])>([^<]+)<\/h\1>/g,(_,n,title)=>'<h'+n+' id="'+title.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim().replace(/ +/g,'-')+'">'+title+'</h'+n+'>').replaceAll('<table>','<div class="tablewrap"><table>').replaceAll('</table>','</table></div>');
}
const shared=await ui('shared');
const slice=(from,to)=>{const a=shared.indexOf(from),b=shared.indexOf(to,a);if(a<0||b<a)throw Error(from);return shared.slice(a,b)};
const css=[(await ui('foundations')).replace(/^@import.*$/gm,''),(await ui('themes')).split('/* Both candidates')[0],await ui('scrollbar'),slice(':root {','.settings-fields'),slice('body { margin: 0;', '[data-insert]'),slice('.type-page,','.app-bar {'),slice('.button { display:', '.section-heading'),slice('.panel-header {display:', '.dashboard-cover { flex:')].join('\n');
const icons={};
for(const n of ['files','list-todo','route','plus','rotate-ccw','chevron-up','chevron-right','chevron-left','minimize-2','maximize-2','x','clipboard-list','clipboard-check','circle-check','square-check','pencil','arrow-left','calendar-range','diamond']){
 const mod=await import(pathToFileURL(path.resolve('node_modules/lucide/dist/esm/icons/'+n+'.mjs')));
 icons[n]=mod.default;
}
const safe=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const data={SHARED:css,CODE:await local('review.js'),FRAMES:await read(process.argv[2],'frames.json'),EVIDENCE:safe(evidence),ICONS:safe(icons),LICENSE:safe(await read(process.argv[3],'Lucide-LICENSE.txt'))};
const out=(await local('review.in.html')).replace(/\/\* ([A-Z]+) \*\//g,(s,key)=>data[key]??s);
await fs.writeFile(path.join(base,'Review.html'),out);
console.log('Assembled',out.length,'characters.');
