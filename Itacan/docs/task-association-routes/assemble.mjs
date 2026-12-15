// From Itacan. Produce a portable, offline review and a manifest of authored inputs.
import path from 'node:path';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import MarkdownIt from 'markdown-it';
import assert from 'node:assert/strict';
const here=import.meta.dirname;
const read=name=>fs.readFile(path.join(here,name),'utf8');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const chapters=['Decisions','Architecture','Algorithm','Strategy','README'];
const md=new MarkdownIt({html:false});
const sources={},pics={},fragments=[];
const include=async rel=>{sources[rel]=digest(await fs.readFile(path.join(here,rel)));};
for(const name of chapters){
  const file=name+'.md',raw=await read(file);
  const links=[...raw.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)].map(m=>m[1]);
  for(const link of links)if(link.startsWith('../'))await include(link);
  let html=md.render(raw).replace(/href="(Decisions|Architecture|Algorithm|Strategy|README)\.md"/g,'href="#$1"')
    .replaceAll('href="Review.html"','href="#top"')
    .replace(/<table>/g,'<div class="table"><table>').replace(/<\/table>/g,'</table></div>')
    .replace(/<h1>(.*?)<\/h1>/g,'<h2 class="chapter-title">$1</h2>');
  if(name==='README') html=html.slice(html.indexOf('<h2>Approved scope'));
  fragments.push('<article id="'+name+'">'+html+'</article>');
}
for(const theme of ['light','dark']){
  const data=JSON.parse(await read('evidence/'+theme+'.json'));
  for(const [key,shot] of Object.entries(data.shots)){
    const bytes=await fs.readFile(path.join(here,'evidence',shot.file));
    assert.equal(digest(bytes),shot.sha256);
    pics[theme+'-'+key]='data:image/png;base64,'+bytes.toString('base64');
  }
}
for(const rel of ['../tasks-refinement/t1/before.mjs','../../renderer/ui/icon-names.mjs','../../renderer/ui/themes.css',
  '../../renderer/ui/shared.css','../../renderer/ui/foundations.css','../../renderer/workspace/desk.css',
  '../../renderer/home/home.css','../../renderer/workspace/workspace.css','../../package-lock.json','../../AGENTS.md'])await include(rel);
const manifest={base:'Itacan/docs/task-association-routes',head:'8ddb710fc42a902b3ca226883fd67f9a66440de4',workingTree:true,sha256:Object.fromEntries(Object.entries(sources).sort(([a],[b])=>a.localeCompare(b)))};
await fs.writeFile(path.join(here,'evidence/sources.json'),JSON.stringify(manifest,null,2)+'\n');
const html=(await read('review.html.in')).replace('<!--chapters-->',()=>fragments.join('\n')).replace('/*pictures*/',()=>JSON.stringify(pics))
  .replace(/href="evidence\/([^"]+)\.png"/g,(_,name)=>'href="#gallery" data-picture="'+name+'"');
await fs.writeFile(path.join(here,'Review.html'),html);
console.log(Object.keys(pics).length,'PNGs,',Object.keys(sources).length,'source hashes,',Buffer.byteLength(html),'bytes');
