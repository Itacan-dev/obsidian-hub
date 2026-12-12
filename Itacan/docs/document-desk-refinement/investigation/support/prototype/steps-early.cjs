const fs=require('fs'),path=require('path');
module.exports=async({e,d,snap,click,call,key,scratch,title,notes,folder,content})=>{
await e("window.seen=q=>[...document.querySelectorAll(q)].filter(x=>x.offsetWidth>0&&x.offsetHeight>0); void 0");
const log={};
const meta=async(name)=>{await d(550);await snap(name);log[name]=await e(`(()=>{
const css=q=>seen(q).slice(0,20).map(x=>{const s=getComputedStyle(x),r=x.getBoundingClientRect();return {class:x.className,box:[r.x,r.y,r.width,r.height],font:s.fontSize,weight:s.fontWeight,lh:s.lineHeight,gap:s.gap,padding:s.padding,radius:s.borderRadius,bg:s.backgroundColor,color:s.color,min:s.minWidth,max:s.maxWidth,client:x.clientWidth,scroll:x.scrollWidth}});
return {view:app.workspace.activeLeaf?.getViewState(),body:document.body.className,w:innerWidth,h:innerHeight,dpr:devicePixelRatio,rail:document.querySelector('.hub-rail-resizer')?.ariaValueNow,menu:seen('.menu-item-title').map(x=>x.innerText),query:seen('.hub-explorer-search-input')[0]?.value,files:seen('.hub-explorer-tree-row').map(x=>x.dataset.path),boxes:Object.fromEntries(['.hub-project-rail-pane','.project-nav-dock','.project-nav-title','.project-nav-category','.project-nav','.hub-explorer-search','.hub-workspace-explorer','.project-tasks','.workspace-tab-header-container','.workspace-tab-header','.workspace-tab-header-inner-title','.workspace-tab-header-inner-close-button','.view-header','.view-header-title','.view-header-breadcrumb','.workspace-leaf-resize-handle','.cm-line','.markdown-rendered h1'].map(q=>[q,css(q)]))};
})()`);console.log(name,log[name].view?.state,log[name].rail,log[name].menu);fs.writeFileSync(path.join(scratch,"observed.json"),JSON.stringify(log,null,2))};
const mv=async(x=1050,y=883)=>call("Input.dispatchMouseEvent",{type:"mouseMoved",x,y});
const esc=async()=>{await key('Escape','Escape',27);await mv();await d(220)};
const tab="seen('.workspace-tab-header').find(x=>x.innerText.includes('Boundary'))";
const input="seen('.hub-explorer-search-input')[0]";
const search=async(query)=>{await click(input);await call("Input.insertText",{text:query});await d(300)};
if(await e("document.body.classList.contains('theme-light')")){await search("energy");await mv();await meta("energy");await esc()} await search("Boundary");await mv();await meta("search");
await esc();await click(tab);await mv();await meta("live");
await click("seen('.view-action')[0]");await mv();await meta("read");
await click("seen('.view-action')[0]");await d(500);
await e(`(async()=>{const l=app.workspace.activeLeaf,v=l.getViewState();await l.setViewState({...v,state:{...v.state,mode:'source',source:true}})})()`);await mv();await meta("source");
await e(`(async()=>{const l=app.workspace.activeLeaf,v=l.getViewState();await l.setViewState({...v,state:{...v.state,mode:'source',source:false}})})()`);
await d(500);await click("seen('.view-action').at(-1)");await meta("actions");await esc();
await click(tab,{button:'right'});await meta("tab-menu");await esc();
await click("seen('.hub-explorer-tree-row').find(x=>x.dataset.path.endsWith('conditions.md'))",{button:'right'});await meta('tree-menu');await esc();
const edge=await e("(()=>{const r=document.querySelector('.hub-rail-resizer').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+200}})()");
await mv(edge.x,edge.y);
await call("Input.dispatchMouseEvent",{type:'mousePressed',...edge,button:'left',clickCount:1});
for(let x=edge.x-20;x>145;x-=20)await call("Input.dispatchMouseEvent",{type:'mouseMoved',x,y:edge.y,button:'left',buttons:1});
await call("Input.dispatchMouseEvent",{type:'mouseReleased',x:158,y:edge.y,button:'left',clickCount:1});
await mv(); await meta("minimum");
await e("document.querySelector('.hub-rail-resizer').focus()");await key('End','End',35);await d(500);
await e("deskOpen('Observations','tab')");await d(350);
await e(`deskOpen(${JSON.stringify(title)},'tab')`);await d(350);await mv();await meta("long");
await click(tab);await mv();await meta('tabs');
for(const k of Object.keys(notes).slice(3)){await e(`deskOpen(${JSON.stringify(k)},'tab')`);await d(95)}
await mv();await meta("overflow");
await e("document.querySelector('.hub-rail-resizer').focus()");await key('ArrowLeft','ArrowLeft',37);await d(350);
await e(`(async()=>{const l=app.workspace.activeLeaf; for(const t of [...l.parent.children].slice(3))t.detach()})()`);await d(550);
await click(tab);await e("deskOpen('Observations','split')");await mv();await meta("split");
await e(`(async()=>{const l=app.workspace.activeLeaf; const below=app.workspace.createLeafBySplit(l,'horizontal',false);await hubp.workspaceModes.openNoteInLeaf(below,app.vault.getAbstractFileByPath(deskFolder+'/Boundary conditions.md'));})()`);await mv();await meta("nested");
await e("seen('.hub-rail-toggle')[0].click();void 0");await meta("closed");
const mutation=await e(`(async()=>{const l=app.workspace.activeLeaf,ed=l.view.editor,p=ed.lastLine();ed.replaceRange("\\nRecorded in the field.",{line:p,ch:ed.getLine(p).length});return {file:l.view.file.path,source:ed.getValue().slice(-60)}})()`);
const disk=()=>fs.readFileSync(path.join(scratch,'vault',mutation.file),'utf8').includes('Recorded in the field.');
const start=Date.now(); let observations=[];
for(let i=0;i<55;i++){observations.push({ms:Date.now()-start,persisted:disk()});if(observations.at(-1).persisted)break;await d(100)}
const peers=await e(`app.workspace.getLeavesOfType('markdown').filter(x=>x.view.file?.name==='Boundary conditions.md').map(x=>({path:x.view.file.path,observed:x.view.editor?.getValue().includes("Recorded in the field.")}))`);
fs.writeFileSync(path.join(scratch,'edit.json'),JSON.stringify({mutation,observations,peers},null,2));
};

