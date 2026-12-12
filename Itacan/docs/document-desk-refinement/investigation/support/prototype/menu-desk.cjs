const fs=require("fs"),path=require("path");
module.exports=async({evaluate:e,click,key,call,delay:d,wc,scratch,window})=>{
const content=fs.readFileSync(path.resolve(__dirname,"../Boundary conditions.md"),"utf8").replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
const project='Projects/Forest survey',folder=project+'/Field notes';
const title='Observations on the boundary of the forest and the changing geometry of the canopy';
const notes={'Boundary conditions':content,'Observations':'# Observations\n\nThe eastern edge is cooler in the morning.\n\n- Sample the boundary at noon.\n- Compare light levels and humidity.\n\n## Measurements\n\nThe plot spans $12 \\times 16$ metres.\n',[title]:'# Long name\n\nCompare a long title across two groups.','Transects':'# Transects','Field log':'# Field log','Reading list':'# Reading list','Notes on the river':'# Notes on the river','Species':'# Species','Estimates':'# Estimates','Sampling':'# Sampling','Appendix':'# Appendix','Control group':'# Control group','Index':'# Index','Methods':'# Methods','Revision':'# Revision','Data':'# Data'};
const projectText="---\ncssclasses: [dashboard]\ntype: project\nprojectId: forest-survey\ncategory: Research\nstatus: active\nname: Forest survey\ndescription: Mapping light and temperature across the woodland edge.\n---\n```dataviewjs\nawait dv.view(\"System/Dashboards/Project\")\n```\n";
const trust = "[...document.querySelectorAll('.modal button')].find(b=>/^(Trust(?: the)? author|Confiar en el autor)/i.test(b.textContent.trim()))";
await e(`(${trust})?.click();void 0`);
await e(`(async()=>{
const fs=require("fs"),path=require("path");
if(path.resolve(app.vault.adapter.getBasePath())!==path.resolve(process.env.HUB_EXPLORER_RUNTIME_ROOT,"vault"))throw Error("isolation");
window.hubp=app.plugins.plugins["hub-project-menu"];
for(let i=0;i<30&&!app.plugins.plugins.dataview;i++)await new Promise(r=>setTimeout(r,75)); if(!app.plugins.plugins.dataview)await app.plugins.enablePlugin("dataview");
app.workspace.leftSplit.collapse();app.workspace.rightSplit.collapse();
window.deskFolder=${JSON.stringify(folder)};
await app.vault.createFolder(deskFolder);
await app.vault.createFolder("Projects/Forest survey/Reference");
await app.vault.create("Projects/Forest survey/Forest survey.md",${JSON.stringify(projectText)});
for(const [k,v] of Object.entries(${JSON.stringify(notes)}))await app.vault.create(deskFolder+"/"+k+".md",v);
await hubp.nativeTaskHost.ready;
for(let i=0;i<100&&!hubp.projectWizard.getProjectRecords().some(w=>w.projectId==="forest-survey");i++)await new Promise(r=>setTimeout(r,50));
await hubp.nativeTaskHost.refreshInventory();
const runtime=hubp.nativeTaskHost.runtime({type:"project",id:"forest-survey"});
for(const text of ["Compare the two limits","Record canopy height","Review the field notes"]) await runtime.createTask({text});
window.deskOpen=(k,place="replace")=>hubp.workspaceModes.openProjectNote(deskFolder+"/"+k+".md",place,document.body);
})()`);
await d(750);
await e("hubp.workspaceModes.openProjectFull(hubp.projectWizard.getProjectById('forest-survey'),document.body)"); await d(6900); fs.writeFileSync(path.join(scratch,"full.png"),(await wc.capturePage()).toPNG()); await d(1200);await click("[...document.querySelectorAll('.hub-context-search-input')].find(x=>x.offsetWidth>0)");await call("Input.insertText",{text:"energy"}); await d(2700); fs.writeFileSync(path.join(scratch,"full-query.png"),(await wc.capturePage()).toPNG()); await key("Escape","Escape",27);await d(670);console.log("Opened",await e("deskOpen('Boundary conditions')"));
await d(3600);
const snap=async(name)=>{await d(300);fs.writeFileSync(path.join(scratch,name+".png"),(await wc.capturePage()).toPNG());};
const check=async()=>console.log(JSON.stringify(await e(`({w:innerWidth,h:innerHeight,dpr:devicePixelRatio,active:app.workspace.activeLeaf?.getViewState(),body:document.body.innerText.slice(0,1100),classes:document.body.className,rail:document.querySelector(".project-dashboard")?.getBoundingClientRect()?.toJSON()})`)));
await snap('first');await check();
await require('./menu-steps.cjs')({e,click,key,call,d,wc,scratch,window,snap,check,notes,title,folder,content});
await e("(async()=>{app.plugins.disablePlugin('hub-project-menu');await hubp.nativeTaskStopping})()");
};




