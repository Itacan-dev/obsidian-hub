const fs=require('fs'),path=require('path');
module.exports=async({e,d,snap,click,call,key,scratch,title,notes,folder,content})=>{
await e("window.seen=q=>[...document.querySelectorAll(q)].filter(x=>x.offsetWidth>0&&x.offsetHeight>0); void 0");
const log={};
const meta=async(name)=>{await d(3300);for(let i=0;i<60&&await e("seen('.notice-message').length>0");i++)await d(200);await d(1100);await snap(name);await d(1400);await snap(name);log[name]=await e(`(()=>{
const css=q=>seen(q).slice(0,20).map(x=>{const s=getComputedStyle(x),r=x.getBoundingClientRect();return {class:x.className,box:[r.x,r.y,r.width,r.height],font:s.fontSize,weight:s.fontWeight,lh:s.lineHeight,gap:s.gap,padding:s.padding,radius:s.borderRadius,bg:s.backgroundColor,color:s.color,min:s.minWidth,max:s.maxWidth,client:x.clientWidth,scroll:x.scrollWidth}});
return {view:app.workspace.activeLeaf?.getViewState(),body:document.body.className,w:innerWidth,h:innerHeight,dpr:devicePixelRatio,rail:document.querySelector('.hub-rail-resizer')?.ariaValueNow,menu:seen('.menu-item-title').map(x=>x.innerText),query:seen('.hub-explorer-search-input')[0]?.value,files:seen('.hub-explorer-tree-row').map(x=>x.dataset.path),boxes:Object.fromEntries(['.hub-project-rail-pane','.project-nav-dock','.project-nav-title','.project-nav-category','.project-nav','.hub-explorer-search','.hub-workspace-explorer','.project-tasks','.workspace-tab-header-container','.workspace-tab-header','.workspace-tab-header-inner-title','.workspace-tab-header-inner-close-button','.view-header','.view-header-title','.view-header-breadcrumb','.workspace-leaf-resize-handle','.cm-line','.markdown-rendered h1'].map(q=>[q,css(q)]))};
})()`);console.log(name,log[name].view?.state,log[name].rail,log[name].menu);fs.writeFileSync(path.join(scratch,"observed.json"),JSON.stringify(log,null,2))};
const mv=async(x=1050,y=883)=>call("Input.dispatchMouseEvent",{type:"mouseMoved",x,y});
const esc=async()=>{await key('Escape','Escape',27);await mv();await d(220)};
const tab="seen('.workspace-tab-header').find(x=>x.innerText.includes('Boundary'))";
const input="seen('.hub-explorer-search-input')[0]";
const search=async(query)=>{await click(input);await call("Input.insertText",{text:query});await d(300)};


const pdf=fs.readFileSync(path.join(__dirname,'Sampling.pdf'),'base64'),jpg=fs.readFileSync(path.join(__dirname,'canopy.jpg'),'base64');
const math=fs.readFileSync(path.join(__dirname,'../standalone/math.md'),'utf8').replace(/^\uFEFF/,'').replace(/\r/g,'');
await search("Boundary");await mv();await esc();await click(tab);
await e(`(async()=>{
for(const [name,data] of Object.entries(${JSON.stringify({'canopy.jpg':jpg,'Sampling.pdf':pdf})}))await app.vault.createBinary(deskFolder+'/'+name,Uint8Array.from(Buffer.from(data,'base64')).buffer);
await app.vault.create(deskFolder+'/Equations.md',${JSON.stringify(math)});
window.deskFile=(name,placement='tab')=>hubp.workspaceModes.openProjectNote(deskFolder+'/'+name,placement,document.body)
})()`);
await d(1400);
await e("deskFile('Equations.md')");await mv();await meta('math-check');
await e("deskFile('Sampling.pdf')");await mv();await meta("pdf");
await e("deskFile('canopy.jpg','split')");await mv();await meta("media");
}
