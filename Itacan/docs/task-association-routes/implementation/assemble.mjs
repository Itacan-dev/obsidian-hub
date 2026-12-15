// From Itacan. Reuse the investigation's offline gallery and its original captures.
// Every right-hand image comes from a rebuilt renderer with untouched DOM content.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import MarkdownIt from 'markdown-it';

const here=import.meta.dirname;
const read=p=>fs.readFile(path.join(here,p),'utf8');
const json=async p=>JSON.parse(await read(p));
const digest=b=>createHash('sha256').update(b).digest('hex');
const compare=(title,id,point,caption)=>[title,'before-'+id,point,caption,id,'Before','Implemented'];
const views=[
  compare('Home · compact','home','East and West tell them apart','Structure appears in two places. Their shared Drawings parent used to hide the difference. Two tasks on the same Canopy.md now need just the filename.'),
  compare('Home · expanded','home-wide','Two owners of one file','Forest survey and Research both have work on Methods.md. Compare the compact view to see how a row below the visible area still affects the first owner.'),
  compare('Home · grouped','grouped','Headings carry the owner','The workspace headings already distinguish the two Methods.md associations. A task for the Project itself has its full location on the title.'),
  compare('Home · Future open','future','North and South','Opening Future brings South’s Log.md into the list. North appears on the existing row. Closing the section restores Log.md.'),
  compare('Home · Completed open','completed','Both copies update','A completed River transects task uses a different Canopy.md. Both Forest survey tasks now show their shared owner.'),
  ['Home · mouse and keyboard','preview','One short preview','Mouse dwell and keyboard focus show the same three names. Forest survey gives context on Home. Neither disclosure moves the row.','keyboard','Mouse','Keyboard'],
  ['Home · complete location','keyboard','Every name is available','Shift+F10 opens the task menu. Show full location gives selectable text in a read-only dialog. Escape returns focus to the caller.','detail','Keyboard preview','Full location'],
  compare('Project · compact','workspace','One Project, several sources','The Project panel retains work from its attached Resource. The same file can belong to both the Project task and the Resource task.'),
  compare('Project · expanded','workspace-wide','The comparison set stays local','Panel expansion changes available space. It keeps the same associations, disclosure states and task controls.'),
  ['Preview · different contexts','preview','Orientation follows the context','On Home the spare slot goes to Forest survey. Inside that Project the preview can instead show Drawings while preserving East.','workspace-preview','Home','Project'],
  compare('Resource · compact','resource','One association remains','Research contains its own task. A Project task pointing at that file stays in its Project.'),
  compare('Resource · expanded','resource-wide','The same single name','Expanding the Resource panel keeps Methods.md sufficient.'),
  compare('Desk · ordinary','desk','Workspace scope in the rail','The current file supplies the default for a new task. It does not filter this collection.'),
  compare('Desk · taller','desk-tall','More rows in view','Vertical expansion retains compact Tasks presentation and the same comparison set.'),
  compare('Desk · 170 px','desk-narrow','Keep the distinction legible','Meaningful names wrap in the existing narrow rail. The rail itself and the surrounding document keep their dimensions.'),
  compare('Desk · keyboard','desk-focus','Keep the row still','The old full-path focus text grew the first row. The anchored preview now sits outside the route and keeps the full accessible description.'),
  ['Desk · larger text','desk-Large','Text size changes the line breaks','Both 170 px rails use Comfortable density. Each was also measured in Compact density and at 300 px.','desk-Extra-large','Large','Extra large'],
  compare('Eight maps · three distinctions','exceptional','Eight places, eight labels','East or West, Red or Blue and Draft or Final all matter. The old labels gave two combinations. Four persistent names now explain each location without a number. The two Notes.md rows below use only their immediate parents.'),
  compare('Lost sources and similar names','exceptions','Two different remedies','Outer and Inner identify the former sources and retain Relink. Only the two Minutes.md spellings still compare alike after the complete typed route. Their local numbers keep them separate.'),
  compare('Desk · long name','long','The filename stays readable','The long destination wraps within the available width. The final extension and the separate repair action remain visible as the list scrolls.'),
  ['Inspection · long name','long','Read or select the full text','The dialog keeps the exact filename, including punctuation and extension. The route itself continues to open the existing destination.','long-detail','Narrow rail','Full location'],
  ['Touch · in-panel access','home','A separate touch action','On a device reporting a coarse pointer, Show full location is a separate task action. The ordinary desktop row has no extra inspection button.','touch','Desktop','Touch emulation']
];
const images={},pngs={};
const inputs={};
for(const theme of ['light','dark']){
  const old=await json('../evidence/'+theme+'.json');
  const current=await json('evidence/'+theme+'.json');
  const prior=await json('evidence/before-'+theme+'-cases.json');
  const cases=await json('evidence/'+theme+'-cases.json');
  for(const name of ['app.js','app.css']){
    assert.equal(old[name],prior[name]);
    assert.equal(current[name],cases[name]);
    assert.equal(current[name],(await json('evidence/regressions.json'))[name]);
    assert.equal(current[name],(await json('evidence/performance.json'))[name]);
  }
  for(const key of new Set(views.flatMap(row=>[row[1],row[4]]))){
    const before=key.startsWith('before-'),id=key.replace(/^before-/,'');
    assert.ok(!id.includes('trial'));
    const historical=before && old.shots[id];
    const shot=historical || (before?prior.images[id]:current.captures[id] || cases.images[id]);
    const file=(historical?'../':'')+'evidence/'+shot.file;
    const data=await fs.readFile(path.join(here,file));
    assert.equal(digest(data),shot.sha256,file);
    images[theme+'-'+key]='data:image/png;base64,'+data.toString('base64');
    pngs[theme+'-'+key]={file,sha256:shot.sha256};
  }
}
const md=new MarkdownIt();
const chapters=md.render(await read('README.md'))
  .replace('<h1>','<h2 class="chapter-title">').replace('</h1>','</h2>')
  .replace(/<h2>(.*?)<\/h2>/g,(_,name)=>'<h2 id="'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'">'+name+'</h2>')
  .replaceAll('<table>','<div class="table"><table>').replaceAll('</table>','</table></div>')
  .replaceAll('href="Review.html"','href="#gallery"');
const template=await read('../review.html.in');
const page=template
  .replace('<title>Task association routes','<title>Task locations in production')
  .replace(/<header>.*<\/header>/,'<header><nav aria-label="Implementation"><a class="brand" href="#top">Itacan</a><a href="#gallery">Comparisons</a><a href="#decisions">Decisions</a><a href="#verification">Verification</a><a href="#performance">Performance</a><a href="#qualifications">Qualifications</a></nav></header>')
  .replace('Standalone investigation','Production review')
  .replace('For Product review<br>AR-01–10 approved<br>No production changes','Local implementation<br>Both Classic themes<br>Original renderer captures')
  .replace(/<div class="line"><span>Offline Electron captures.*<\/div>/,'<div class="line"><span>Offline Electron captures · Select an image to inspect it at original size.</span><a href="#results">Read the implementation report ↓</a></div>')
  .replace('<!--chapters-->',()=>'<article id="results">'+chapters+'</article>')
  .replace(/const cases=\[[\s\S]*?\nconst \$=/,()=> 'const cases='+JSON.stringify(views)+';\nconst $=')
  .replace("right=key+'-trial',leftLabel='Current',rightLabel='Label trial'","right,leftLabel,rightLabel")
  .replace('</style>','pre{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}.cluster{min-width:0}#view{max-width:min(100%,24em)}.date strong{margin-inline-end:8px}</style>')
  .replace('/*pictures*/',()=>JSON.stringify(images));
assert.ok(page.includes('const cases=[["Home'));
for(const rel of ['README.md','assemble.mjs','verify.mjs','regression.mjs','baseline.mjs','../review.html.in','../Decisions.md',
  ...['dark','light','dark-cases','light-cases','before-dark-cases','before-light-cases','performance','regressions'].map(f=>'evidence/'+f+'.json'),
  ...['app.js','tasks/association.js','tasks/tasks.js','tasks/task-face.js','tasks/tasks.css','tasks/location-detail.js','tasks/task-presentation.js',
    'workspace/workspace.js','workspace/desk.js','home/home.js'].map(f=>'../../../renderer/'+f),
  ...['.test','.desktop','-repair.desktop','-cases.desktop','-performance'].map(f=>'../../../test/task-association'+f+'.mjs')]){
  inputs[rel]=digest(await fs.readFile(path.join(here,rel)));
}
await fs.writeFile(path.join(here,'Review.html'),page);
await fs.writeFile(path.join(here,'evidence/manifest.json'),JSON.stringify({views,inputs,pngs,review:digest(page)},null,2)+'\n');
console.log(views.length*2,'comparisons,',Object.keys(pngs).length,'unique images,',Buffer.byteLength(page),'bytes');
