// From Work/Itacan with the existing production build. Uses disposable directories only.
const {createRequire}=require('node:module'),path=require('node:path'),fs=require('node:fs/promises'),os=require('node:os'),{randomUUID}=require('node:crypto');
const local=createRequire(path.resolve('package.json')), {_electron}=local('playwright-core');
const out=__dirname, owner='Projects/Forest survey',name='Boundary conditions.md', projectLong='Calibration of boundary conditions in coupled systems with anisotropic diffusion and heterogeneous materials.md';
const extra='---\ntitle: Properties test\ntags: [field, model]\n---\n\n# Working links\n\n[Next](Observations.md) · [[Observations]] · ![[Observations]]\n\n![Forest](canopy.jpg)\n\nInline $a_i^2+b_i^2$ and `literal $z$`.\n\n$$x^2 + y^2 = r^2$$\n\n```tex\n$x$ is source here\n```\n\nA remote image ![external](https://example.org/a.png).\n';
let app,p,dir,lib,base,metrics={},items=[],errors=[],theme=process.argv[2]||'Classic Light',group=process.argv[3]||'a',prefix=theme.endsWith('Dark')?'D':'L';
const el=s=>p.locator(s), b=(n,l=p)=>l.getByRole('button',{name:n,exact:true}),mi=n=>p.getByRole('menuitem',{name:n,exact:true}),rail=n=>b(n,el('.file-tree')),tab=n=>b(n,el('.tabs')),wait=async(ms=185)=>p.waitForTimeout(ms), escape=()=>p.keyboard.press('Escape');
const when=async n=>{await p.getByRole('heading',{name:n.replace(/\.md$/,''),exact:true}).first().waitFor(); await wait(140)};
async function flush(){await fs.writeFile(path.join(out,prefix+'-'+group+'.json'),JSON.stringify({theme,group,items,metrics,errors},null,2))}
async function cap(id,title,note){
 id=prefix+id; await p.mouse.move(2,2);await p.evaluate(()=>document.fonts.ready);await wait();
 const data=await p.evaluate(()=>{
 const geometry=s=>{const e=document.querySelector(s);if(!e)return;const {x,y,width,height}=e.getBoundingClientRect(),c=getComputedStyle(e);return {x,y,width,height,sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,top:e.scrollTop,left:e.scrollLeft,font:c.fontSize,weight:c.fontWeight,bg:c.backgroundColor,r:c.borderTopLeftRadius,color:c.color}};
 return Object.fromEntries(['html','.rail-heading','.rail-heading .button','.rail-heading .tree-label','.rail-navigation','#routes','.rail-panels','.file-tree','.rail-file-tools input','.tree-rows','.work-panel','.rail-task-heading','.task-list','.tabs','.document-tab','.document-tab [data-path]','.document-pane','.document-tools','.note-name','.prose','.source .cm-scroller','.split-divider'].map(s=>[s,geometry(s)]))});
 metrics[id]=data; const file=id+'.png';await p.screenshot({path:path.join(out,file)});items.push({id,title,note,file,theme});await flush();console.log(id,title);
}
async function inspect(label){
 metrics[label]=await p.evaluate(()=>{
 const q=s=>[...document.querySelectorAll(s)].filter(x=>x.getClientRects().length);
 const active=document.activeElement,scope=q('.prose,.source')[0];
 return {focus:[active.tagName,active.getAttribute('aria-label'),active.className],mode:q('.mode-choices [aria-pressed=true]').map(e=>e.textContent),
 mathDOM:scope?[...scope.querySelectorAll('.katex annotation')].map(e=>e.textContent):[],bad:q('.katex-error').map(e=>e.textContent),
 tables:q('.prose table,.source table').length,links:q('.prose a,.live-link').map(e=>e.outerHTML),images:q('.prose img,.source img').map(e=>[e.alt,e.naturalWidth]),checkboxes:q('.source input,.prose input').length,text:scope?.innerText.slice(0,850),section:q('.live-heading').map(e=>e.innerText),tree:q('.tree-line').map(e=>[e.dataset.treePath,e.getAttribute('aria-current'),e.getAttribute('aria-expanded')]),query:q('.rail-file-tools input')[0]?.value,selected:window.getSelection().toString().slice(0,90),scrollers:q('.prose,.cm-scroller').map(e=>[e.scrollTop,e.scrollHeight])}
 });await flush()
}
async function open(n,placement='New tab'){await rail(n).click({button:'right'});await mi('Open in…').click();await mi(placement).click();await when(n)}
async function action(n,a){await tab(n).first().click({button:'right'});await mi(a).click();await wait(300)}
async function prepare(){
 dir=await fs.mkdtemp(path.join(os.tmpdir(),'desk-art-'));lib=path.join(dir,'Field Library');base=path.join(lib,owner);
 await fs.cp('examples/Field Library',lib,{recursive:true});
 const source=(await fs.readFile(path.join(out,'fixture.md'),'utf8')).replace(/^\uFEFF/,'').replace(/\r/g,'');
 const taskNames=['Verify the boundary terms','Review sampling methods','Compare the curves','Check reference labels','Recalculate the radius'];
 const tasks=taskNames.map((title,i)=>({id:randomUUID(),title,owner,location:i<2?owner+'/'+name:'',description:i==1?'symmetry of the sample':'',start:'',due:'',startTime:'',dueTime:'',importance:'',steps:[],done:false}));
 const state={version:1,tasks,inbox:[],plan:null,history:[],lastLayout:null,presets:[],settings:{theme,editorMode:'read',saveMode:group==='f'?'manual':'auto',...(group==='x'?{density:'Compact',textSize:'Extra large'}:{})},sharedFolders:{[owner]:['Resources/Research/Papers']}};
 await fs.writeFile(path.join(lib,'itacan-work.json'),JSON.stringify(state));
 await fs.mkdir(path.join(base,'Experiments','December'),{recursive:true});
 const {samplePdf}=await import(require('node:url').pathToFileURL(path.resolve('test/sample-pdf.mjs')));
 for(const [file,text] of Object.entries({[name]:source,'Observations.md':'# Field observations\n\nThe projected radius is $r=3$ metres. Increase the sample before the next visit.\n\n## Notes\n\n1. Check the plots\n2. Collect leaf samples\n\n![Canopy](canopy.jpg)','Syntax.md':extra,'Sampling.pdf':samplePdf(),'Experiments/December/Results.md':'# Results\n\nThe observed value is $12.5$.','Experiments/Notes.md':'Record a second sample.','Series.md':Array.from({length:600},(_,i)=>'## Sample '+(i+1)+'\n\nThe equation $x_{'+(i+1)+'} = 2t$ belongs to this sample.\n\n$$\ny = '+i+' + x\n$$\n').join('\n'),[projectLong]:'# Calibration\n\nA note with a long title for tab overflow observations.','Limits.md':'# Limits\n\nSee [Observations](Observations.md).','Inventory.csv':'name,count\nplots,20','Equations.md':'# Equations\n\nTwo forms $x_i^2$ and $y_j$.\n\n$$a=b$$\n\n$$\n\\begin{aligned}\nf(t) &= t^2 + 1 \\\\\ng(t) &= \\sqrt{t}\n\\end{aligned}\n$$\n\nA number $5 and $10. Cost \\$25.\n\n`code $x$` and a [link $x$](Observations.md)\n\n```tex\n$$\na=b\n$$\n```\n\nMalformed $\\notARealCommand{x}$.\n'}))await fs.writeFile(path.join(base,file),text);
 await fs.writeFile(path.join(out,'fixture.md'),source);await fs.writeFile(path.join(out,'mixed.md'),extra);await fs.copyFile(path.join(base,'Equations.md'),path.join(out,'math.md'));
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 app=await _electron.launch({executablePath:local('electron'),env,args:['--user-data-dir='+path.join(dir,'profile'),path.resolve('build/app')]});p=await app.firstWindow();p.setDefaultTimeout(5200);
 p.on('pageerror',e=>errors.push(e.message));await p.context().setOffline(true);await p.setViewportSize({width:1440,height:930});
 await app.evaluate(({dialog},lib)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[lib]})},lib);
 await b('Choose a folder').click();await b('Forest survey').click();await el('.folder-contents').waitFor();
 if(group==='a'){
 await cap('01','Workspace before opening','Project heading, independent search and shared panel headers. The root is selected.');await b('Create note or folder').click();await cap('02','Creation at the workspace root','New note is disabled on this surface. Compare the Desk title menu.');await escape();
 const search=el('.context-search input');await search.fill('symmetry');await el('.search-results').getByText('Note matches',{exact:true}).waitFor();await cap('03','Full search · symmetry','A task description and a line in the Markdown note match.');await search.fill('');await escape();
 }
 await p.getByRole('option',{name,exact:true}).dblclick();await when(name);
}
async function minWidth(){
 const g=el('.desk-grid > .divider'),box=await g.boundingBox();await p.mouse.move(box.x+2,box.y+55);await p.mouse.down();await p.mouse.move(153,box.y+55,{steps:10});await p.mouse.up();await wait(240);
}
async function run(){
 await prepare();
 const src=el('.cm-content'),q=el('.rail-file-tools input');

 if(group==='v'){
 await b('Live Preview').click();
 await open('Observations.md','Split below');await cap('43','Stacked groups','A single horizontal separator. Live Preview above, Read below. The rail spans both.');
 await action('Observations.md','Close pane');await open('Observations.md');await open(projectLong);await tab(name).click();await when(name);
 await el('.desk-grid > .divider').press('ArrowLeft');await wait();
 await open('Observations.md','Right split');await b('Live Preview',el('.pane').nth(1)).click();await cap('44','Half-width rail · two groups','282 px rail. The right view is active with an instance of Observations also in the first strip.');
 await open(name,'Split below');await wait(300);await cap('45','Repeated note in a nested split','Boundary conditions in Live Preview on the left and Read below right. The groups share one buffer.');
 await b('Hide workspace rail').click();await cap('46','Nested split · closed rail','Compare the reopen control and first tab with the native host.');
 await el('.rail-toggle').press('Shift+F10');await cap('47','Presets with rail closed','Shift+F10 opens the existing menu from the surviving toggle.');
 }


 if(group==='c'){
 await b('Live Preview').click();
 await src.press('Control+f');await wait();await inspect('ctrlF');
 const contrast=async()=>await p.evaluate(()=>{
 const rgb=c=>c.match(/[0-9.]+/g).slice(0,3).map(Number);
 const lum=c=>rgb(c).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*(v/255<=.04045?v/255/12.92:Math.pow((v/255+.055)/1.055,2.4)),0);
 return [...document.querySelectorAll('.cm-line span')].filter(s=>!s.closest('.katex') && !s.children.length && s.textContent.trim()).slice(0,55).map(s=>{
 let base=s;while(base && getComputedStyle(base).backgroundColor==='rgba(0, 0, 0, 0)')base=base.parentElement;
 const c=getComputedStyle(s).color,bg=getComputedStyle(base).backgroundColor,r=[lum(c),lum(bg)].sort((a,b)=>a-b);return [s.textContent.slice(0,14),c,bg,+((r[1]+.05)/(r[0]+.05)).toFixed(2)]})});
 metrics.liveInk=await contrast();await b('Edit').click();await wait();metrics.editInk=await contrast();
 await b('Workspace').click();await el('.dashboard .panel-header').first().waitFor();await wait(300);
 const getHeaders=async()=>await p.evaluate(()=>[...document.querySelectorAll('.dashboard .panel-header-row')].slice(0,2).map(row=>{let identity=row.querySelector('.panel-identity'),actions=row.querySelector('.panel-actions');return {name:identity.innerText,width:identity.getBoundingClientRect().width,actions:actions?.getBoundingClientRect().width,gap:getComputedStyle(row).columnGap,margin:getComputedStyle(row).marginInlineStart,end:getComputedStyle(actions).marginInlineEnd}}));
 metrics.headers=await getHeaders();await b('Settings').click();await p.getByLabel('Text size',{exact:true}).selectOption('Extra large');await b('Close dialog').click();await wait();metrics.headersXL=await getHeaders();
 }


 if(group==='e'){
 const file=path.join(base,name),initial=await fs.readFile(file,'utf8');
 await b('Live Preview').click();await wait();
 await el('.is-live .katex-display .katex-html').first().click();await wait();await inspect('clickWidget');await cap('40','Click the display expression','Single pointer click on the rendered block. Check whether the expression opens as source.');
 await src.press('Control+Home');await wait();await src.press('Home');
 const record=[];for(let i=0;i<420;i++){
 await src.press('ArrowRight');const line=await p.evaluate(()=>{let s=window.getSelection();return [s.anchorNode?.parentElement?.closest('.cm-line')?.innerText,s.anchorOffset,document.querySelectorAll('.is-live .katex-display').length]});
 if(!record.length||record.at(-1)[0]!==line[0])record.push(line);
 if(line[0]?.includes('frac{x^3}'))break;
 }
 metrics.moveCursor=record;await inspect('intoBlock');await cap('41','Enter the aligned block by keyboard','From the start, move the caret right through the note until the fraction line or 420 keystrokes.');
 if(record.at(-1)[0]?.includes('frac{x^3}')){
 await src.press('End');await p.keyboard.insertText(' + 1');await src.press('Control+Home');await wait(1400);await inspect('edited');metrics.diskExact=initial.replace('\\frac{x^3}{3}','\\frac{x^3}{3} + 1')===await fs.readFile(file,'utf8');
 await cap('42','Edit and leave the equation','A source edit appends + 1. Live Preview renders the result after moving away.');await b('Read').click();await wait();await inspect('editedRead');await b('Live Preview').click();await src.press('Control+z');await wait(1600);metrics.undoExact=initial===await fs.readFile(file,'utf8');
 }
 await b('Read').click();await b('Settings').click();await b('Editing').click();await p.getByLabel('Default document mode',{exact:true}).selectOption('live');await b('Close dialog').click();await wait();await inspect('afterDefaultChange');
 await open('Observations.md');await inspect('newAfterDefault');await tab(name).click();await wait();await inspect('tabAfterDefault');await rail(name).click();await wait(300);await inspect('sameFileAfterDefault');
 }


 if(group==='m'){
 await open('Equations.md');await inspect('mathRead');await cap('31','Mathematics · Read','Inline, single-line display, aligned equations, code delimiters, link and deliberately invalid command.');
 await b('Live Preview').click();await wait();await inspect('mathLive');await cap('32','Mathematics · Live Preview','Compare dollar parsing, code exclusion and the treatment of the invalid command.');
 await src.press('Control+Home');for(let i=0;i<8;i++)await src.press('ArrowDown');await wait();await inspect('mathCursor');await cap('33','Navigating equations','Actual caret placement after eight Down keystrokes in Live Preview.');
 await open('Syntax.md');await inspect('syntaxRead');await cap('34','Frontmatter, links and images · Read','YAML, Markdown relative link, wiki syntax and local image. Remote image is intentionally excluded.');
 await b('Live Preview').click();await wait(320);await inspect('syntaxLive');await cap('35','Frontmatter, links and images · Live Preview','Same document with local image widget. Compare source-like YAML and how link marks are hidden.');
 await el('.live-link').first().click();await wait();await inspect('linkClick');
 await b('Read').click();await el('.prose a').getByText('Next',{exact:true}).or(el('.prose a').filter({hasText:'Next'})).first().click();await when('Observations.md');await inspect('readLinkClick');
 await open('Series.md');await wait(450);await el('.prose:visible').evaluate(e=>e.scrollTop=3700);await wait();
 metrics.longRead=await el('.prose:visible').evaluate(e=>[e.scrollTop,e.scrollHeight,e.querySelectorAll('.katex').length]);
 await b('Edit').click();await src.press('Control+End');await src.press('ArrowUp');await src.press('Home');await src.press('Shift+End');await wait(400);await inspect('longSource');
 await b('Live Preview').click();await wait(420);await inspect('longLive');await cap('36','600 sections · Live Preview','Near the end after switching from source. Inspect the active block and nearby rendered equations.');
 await b('Read').click();await wait(420);metrics.longReadAgain=await el('.prose:visible').evaluate(e=>[e.scrollTop,e.scrollHeight,e.querySelectorAll('.katex').length]);
 await b('Live Preview').click();await wait(450);await inspect('longReturn');await b('Edit').click();await wait(450);await inspect('longEditAgain');
 }
 if(group==='r'){
 await el('.rail-heading button').click({button:'right'});await mi('New note').click();await p.getByLabel('Note name',{exact:true}).fill('Root trial');await b('Create').click();await rail('Root trial.md').waitFor();
 metrics.rootCreate=(await fs.stat(path.join(base,'Root trial.md'))).size;await inspect('rootCreateView');
 await q.fill('Research / Papers');await rail('Sampling protocol.md').waitFor();await inspect('attachmentQuery');await rail('Sampling protocol.md').click();await when('Sampling protocol.md');await cap('37','Attached note in Project context','The physical Resource path and logical Forest survey workspace coexist. Search by doorway stays in the field.');
 await b('Add task').click();await el('dialog[open]').waitFor();await cap('38','Add task from the rail','Inspect the proposed owner and file location for an attached Resource. No task submitted.');await escape();await wait();
 await q.fill('');await wait();await b('Workspace').click();await el('.folder-contents').waitFor();await wait(400);await cap('39','Workspace route from the attached note','Check the root, folder path, selection and navigation.');await b('Last File').click();await when('Sampling protocol.md');await inspect('returnAttachment');
 }


 if(group==='b'){
 if(prefix==='D'){await cap('04','Single note · Read','Classic Dark in the same example project.');await b('Live Preview').click();await cap('05','Single note · Live Preview','Caret on the first line. Compare contrast and syntax highlighting.');await b('Edit').click();await cap('06','Single note · Edit','Numbered source with the default syntax highlighting.');await b('Read').click()}
 await open('Observations.md');await open(projectLong);await tab(name).click();await when(name);
 await cap('14','Three tabs · one pane','Two background tabs, one long title and a selected note.');await tab(name).click({button:'right'});await cap('15','Tab actions','Split commands and an alternative to dragging.');await escape();
 await tab(projectLong).focus();await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');await cap('16','Keyboard focus on a long name','Focus and selection are different. The strip changes height.');
 for(const n of ['Limits.md','Field notes.md','Syntax.md','Equations.md','Sampling.pdf']) await open(n);
 await el('.pdf-text-layer span').first().waitFor();await cap('17','Overflow · PDF','Eight tabs. The end of the horizontally scrollable strip is visible.');
 await open('canopy.jpg','Right split');await el('.media-image').waitFor();await cap('18','Image and PDF','Independent viewers in a side-by-side split with the ordinary rail.');
 await b('Hide workspace rail').click();await cap('19','Closed rail','The rail toggle remains at the first strip. The Presets context menu is still available.');
 await b('Show workspace rail').click();await action('canopy.jpg','Close pane');await tab(name).click();await when(name);
 await open('Observations.md','Right split');await cap('20','Two document groups','The right group is active. Each strip has a selected tab.');
 await action('Observations.md','Split below');await el('.pane').nth(2).waitFor();await b('Live Preview',el('.pane').nth(2)).click();
 await cap('21','Nested split · two views of one note','A side-by-side split contains a vertical stack. The lower view is in Live Preview.');
 await p.setViewportSize({width:980,height:675});await minWidth();await cap('22','Constrained nested split','980 × 675 viewport with a minimized open rail. Inspect how much room is left for document content.');
 }
 if(group==='x'){
 await minWidth();await p.setViewportSize({width:810,height:620});await cap('23','Large type in a narrow rail','Extra large, Compact, 810 × 620. The search and heading compete with fixed controls.');await open('Observations.md','Right split');await cap('24','Constrained controls','The split is unchanged in kind. Inspect wrapping at Extra large text.');
 }
 if(group==='f'){
 await b('Live Preview').click();await src.press('Control+Home');await src.press('End');await p.keyboard.insertText(' · revised');await inspect('dirty');
 await cap('25','Unsaved change','Manual saving is selected for this run. The only status is in the pane, away from the tab.');
 await b('Read').click();await inspect('pendingRead');await cap('26','Unsaved text · Read','Read displays the changed buffer while the disk file still contains the original heading.');
 await b('Edit').click();await inspect('pendingSource');await b('Close '+name).click();await el('dialog[open]').waitFor();await cap('27','Closing the last dirty view','Manual save mode. The choice protects the last view of this edited file.');await b('Cancel').click();
 await fs.appendFile(path.join(base,name),'\nExternal edit for conflict check.\n');await p.keyboard.press('Control+s');await b('Save a copy').waitFor();await cap('28','External edit · refused save','Disk was changed externally. Save a copy and Reload from disk now appear.');await inspect('failure');
 await open('Observations.md');await cap('29','Unresolved conflict in another tab','The original note remains open. Check the first tab for a persistent error signal.');await tab(name).click();await when(name);await cap('30','Return to the failed save','The error and recovery commands return with the affected view.');
 }


 if(group==='a'){
 await cap('04','Single note · Read','Unmodified rail. The file title and the first Markdown heading are both present.');await inspect('read');
 await b('Live Preview').click();await wait(300);await inspect('live');await cap('05','Single note · Live Preview','Caret on line one reveals the heading mark. Inspect the table, task markers and display block.');
 await b('Edit').click();await wait();await inspect('source');await cap('06','Single note · Edit','The same text and cursor in numbered Markdown source.');
 await b('Read').click();await el('.rail-heading button').click({button:'right'});await cap('07','Workspace title menu','Root creation and workspace route are attached to a button in the heading.');await escape();
 await rail(name).click({button:'right'});await cap('08','File actions in the tree','Placement and Plan commands. File management lives on another surface.');await escape();
 await q.fill('symmetry');await wait(380);await inspect('deskBodyQuery');await cap('09','Tree filter · symmetry','This term occurs in the open note and a task. Neither contributes a file name.');
 await q.fill('results');await rail('Results.md').waitFor();await inspect('filter');await cap('10','Tree filter · results','Closed ancestors are temporarily shown. The current document remains open.');
 await el('.tree-line[data-tree-path$="/Experiments"] [data-toggle]').click();await wait();await inspect('foldHit');await q.fill('results ');await rail('Results.md').waitFor();await rail('Results.md').click();await when('Results.md');await inspect('afterOpeningHit');await q.fill('');await wait();await inspect('clearHit');
 await rail(name).click();await when(name);await minWidth();await cap('11','Minimum rail','Pointer drag into the clamp above the collapse threshold. Look at the title, root controls and search field.');
 await el('.desk-grid > .divider').press('End');await wait();await b('Library settings').click();await cap('12','Library destination','The direct rail shortcut opens Files & Data.');await b('Editing').click();await cap('13','Editing preferences','Default document mode, saving and reading width already exist.');await b('Close dialog').click();
 }
}
run().catch(async e=>{console.error(e.message,await p?.locator('body').innerText().then(s=>s.slice(0,1250)).catch(()=>''));await p?.screenshot({path:path.join(out,'problem-'+group+'.png')}).catch(()=>{});process.exitCode=1}).finally(async()=>{await flush();if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close().catch(()=>{});}if(dir && path.dirname(dir)===os.tmpdir() && path.basename(dir).startsWith('desk-art-'))await fs.rm(dir,{recursive:true,force:true})});
