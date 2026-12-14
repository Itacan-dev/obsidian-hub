const $=s=>document.querySelector(s);
const {shots,colors}=JSON.parse($('#content').textContent);
const scenes=[
  ['Tasks with steps','Hub supplies the rounded square and full circle. Compare the checked step, the neutral open faces and the first line of the long step. The trial here preserves the current horizontal tracks. See Step spacing for the closer alternative.','Hub prototype|h/compact','Standalone today|s/in-plan','Shared 16 px trial|s/trial-in-plan'],
  ['Completed parent','Chromium already fills the current parent in this Windows run. The trial controls the corners, tick and open centre in both shapes. The prototype row is at the bottom of its scroller.','Hub prototype|h/completed','Standalone today|s/completed','Rounded face trial|s/trial-completed'],
  ['Two step drawings','Compare the size of the tick on Check the field log and the apparent diameter of the open circle. Both candidates use a solid fill.','1B · Recoloured circle-check|s/trial-lucide','1A · Shared face and Check|s/trial-compact'],
  ['Step spacing','The square, guide and circle stay fixed. Only the gap to the executing step text differs between the two trials.','Reference · x56|h/compact','2A · 8 visible pixels|s/trial-tight','2B · 12 visible pixels|s/trial-compact'],
  ['Add and Edit','Compare the second step. In standalone the reserved reorder lane moves every child right. The trial preserves that lane and lifts the second check to the first line.','Hub prototype|h/edit','Standalone today|s/edit','First-line trial|s/trial-edit'],
  ['Draft at three sizes','Standard, Large and Extra large use Blue in Light and Amber in Dark. The tick remains legible as the text grows.','Standard · trial|s/trial-draft-normal','Large · trial|s/trial-draft-large','Extra large · trial|s/trial-draft-xl'],
  ['Extra large draft','The 11.94 px difference on the two-line step is nearly half a support line. Compare the toolbar and card height as well as the circle.','Current|s/draft-xl','First-line trial|s/trial-draft-xl'],
  ['Desk rail','A 300 px rail leaves a 235 px row. Compact density and Extra large type put the due date below the wrapped title. The horizontal tracks stay fixed.','Current · Extra large|s/rail-xl','Trial · Extra large|s/trial-rail-xl','Trial · Standard|s/trial-rail-normal'],
  ['Minimum rail','At the 170 px minimum with Extra large text, the title drops below the controls. The original tall row is clipped by the scroll viewport. The 300 px example shows the same task in a wider allocation.','170 px · current visible portion|s/stack','300 px · current|s/rail-xl'],
  ['Expanded Tasks','Hub moves the step list inside the title column. Standalone preserves one set of row axes and caps the collection at 880 px. Select either image for actual size.','Hub · full panel|h/expanded','Standalone · collection|s/expanded'],
  ['Hover and press','Hover and pointer-down darken or lighten the neutral edge without filling the open square. A checked step keeps its fill.','Hub · hover|h/hover','Hub · held|h/pressed','Hub · checked hover|h/step-hover'],
  ['Keyboard focus','Hub applies a soft shadow outside its square. Standalone paints a 2 px inset ring on the 24 px target. The last two crops are step controls.','Hub · parent focus|h/focus','Standalone · step focus|s/focus','Standalone · checked hover|s/hover'],
  ['Preference size','Compare the right edge of each row. Moving the face up to the preference title removes dependence on the description height.','Current · native 13 px|s/setting','3A · 16 px|s/trial-setting','3B · 14 px|s/trial-setting-small'],
  ['Calendar event','The keyboard focus ring stays on the same target. The label and form keep their positions.','Current · All day|s/event','16 px trial|s/trial-event'],
  ['Plan selection','The selected row labelled New still has an empty box. That box describes completion. Selecting the row changes membership. Planner opens the source, while the active Plan supports real completion.','Add to Plan|s/picker','Planner|s/planner','Executing Plan|s/plan'],
  ['Markdown','The current font tick reaches the border and shifts the baseline. The trial preserves source spacing and does not add a checkbox action.','Live Preview today|s/live','Inert marker trial|s/trial-live'],
  ['Markdown modes','The same saved note in all three modes. Live Preview reveals literal source on the active line. Read displays a normal list with bracket text.','Live Preview|s/live','Read|s/read-mode','Edit|s/edit-mode'],
  ['Desk context','The task list at the bottom of the rail operates on library tasks. Task syntax in the note belongs to an independent Markdown buffer.','Tasks in split rail|s/desk','Note pane|s/live']
];
let theme='light';
function setTheme(t){
  theme=t;
  document.querySelectorAll('[data-theme]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.theme===theme)));
  $('#scheme').value=t;paint();draw();
}
scenes.forEach(([title],i)=>$('#scene').add(new Option(title,i)));
$('#scene').onchange=draw;
document.querySelectorAll('[data-scene]').forEach(a=>a.onclick=()=>{$('#scene').selectedIndex=Number(a.dataset.scene);draw()});
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>setTheme(b.dataset.theme));
const dialog=$('#zoom'),big=$('#zoom img');
$('#close').onclick=()=>dialog.close();
$('#enlarge').onclick=()=>{
  const magnified=big.width>big.naturalWidth;
  big.width=big.naturalWidth*(magnified?1:2);
  $('#enlarge').textContent=magnified?'2× detail':'1× original';
};
function draw(){
  const [title,caption,...cards]=scenes[$('#scene').selectedIndex];
  const grid=$('.screens');
  grid.replaceChildren();
  grid.style.setProperty('--count',title==='Preference size'?1:cards.length);
  $('#caption').textContent=caption;
  for(const entry of cards){
    const [label,key]=entry.split('|'),f=document.createElement('figure'),c=document.createElement('figcaption'),b=document.createElement('button'),img=new Image();
    const file=key.replace(/^h\//,'hub-'+theme+'/').replace(/^s\//,'standalone-'+theme+'/');
    img.src=shots[file];img.alt=title+' · '+label+' · '+theme;
    c.textContent=label;b.append(img);b.title='Inspect at full size';
    b.onclick=()=>{
      big.src=img.src;big.alt=img.alt;big.width=img.naturalWidth;
      $('#detail').textContent=label;$('#enlarge').textContent='2× detail';
      dialog.showModal();dialog.scrollTo(0,0);
    };
    f.append(c,b);grid.append(f);
  }
}
function lum(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const better=(a,b,c)=>ratio(a,c)>ratio(b,c)?a:b;
function paint(){
  const scheme=$('#scheme').value,accent=$('#accent').value,custom=accent==='Custom trial';
  const p=colors.find(x=>x.scheme===scheme && x.accent===(custom?'Theme default':accent));
  const fill=custom?$('#custom').value:p.fill,hover=custom?fill:p.hover;
  const tick=custom?better('#000000','#ffffff',fill):p.on;
  const edge=custom?Math.min(ratio(fill,p.panel),ratio(fill,p.row))<3:p.minFill<3;
  const o={bg:p.panel,text:p.ink,soft:p.muted,ring:p.focus,line:p.edge,fill,tick,hover,over:tick,rim:edge?p.keyline:fill,rimHover:edge?p.keyline:hover};
  for(const [k,v] of Object.entries(o))$('#demo').style.setProperty('--'+k,v);
  $('#result').textContent='Tick '+tick+' on '+fill+'  ·  '+ratio(tick,fill).toFixed(2)+':1 at rest  ·  '+ratio(tick,hover).toFixed(2)+':1 on hover  ·  '+(edge?'Inside edge '+p.keyline:'Fill defines the edge');
  $('#matrix').replaceChildren();
  for(const x of colors){
    const tr=document.createElement('tr');if(!custom && x===p)tr.className='current';
    for(const text of [x.scheme,x.accent,x.fill,x.on,x.tick,x.tickHover,x.white,x.fillRow]){
      const cell=document.createElement('td');cell.textContent=typeof text==='number'?text.toFixed(2)+':1':text;tr.append(cell);
    }
    $('#matrix').append(tr);
  }
}
$('#scheme').onchange=e=>setTheme(e.target.value);
$('#accent').onchange=paint;
$('#custom').oninput=()=>{$('#accent').value='Custom trial';paint()};
setTheme('light');
