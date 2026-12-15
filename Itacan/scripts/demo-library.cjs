// Run from Itacan with Node 24+. Always creates a NEW library, never changes a profile.
// Windows: node scripts/demo-library.cjs [new-folder] [YYYY-MM-DD]
const fs = require('node:fs/promises');
const {existsSync} = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {mock} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {openLibrary} = require('../main/library.cjs');
const {LibraryWork} = require('../main/work.cjs');
const {today} = require('../main/plan.cjs');
const {createItem, saveDocument, importFiles, captureFiles} = require('../main/files.cjs');
const {oathReview} = require('../contracts/oath-scope.cjs');
const {statisticsNotes} = require('../main/progress.cjs');

const base = process.argv[3] || today();
// Media needs Python with Pillow (AVIF), Arial and ReportLab. Set DEMO_PYTHON to override discovery.
const root = path.resolve(process.argv[2] || path.join(process.env.LOCALAPPDATA || os.homedir(), 'Itacan Demo', 'North Quay ' + base));
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function day(offset) {
  const d = new Date(base + 'T12:00');
  d.setDate(d.getDate()+offset);
  return today(d);
}
const instant = (d, time) => new Date(day(d)+'T'+time);
const spaces = {
  Q:'Projects/North Quay thesis', P:'Projects/Pocket walks', H:'Projects/Household',
  W:'Projects/Teaching fellowship', K:'Resources/Knowledge', R:'Resources/Research',
  E:'Resources/Explorations', I:'Resources/Inspiration'
};
const folders = {
  methods:'K/Methods', language:'K/Svenska', tools:'K/Code book',
  papers:'R/Public space', archive:'R/City archive', studio:'E/Sound studies',
  print:'I/Print room', field:'Q/Fieldwork', log:'Q/Fieldwork/Transects',
  data:'Q/Fieldwork/Transects/Counts', writing:'Q/Manuscript', review:'Q/Manuscript/Reader comments',
  talks:'Q/Seminars', admin:'Q/Admin', routes:'P/Routes', scripts:'P/Listening stops',
  proof:'P/Print proofs', flat:'H/Flat', meals:'H/Kitchen', visits:'H/Visits',
  call:'W/Call for applications', refs:'W/References'
};
const expand = s => spaces[s[0]] + s.slice(1);
const folder = k => expand(folders[k]);
const docs = {};
const tasks = {};
const actions = [];
const stamps = new Map();
let work, library, media;
const queue = (offset, time, run) => actions.push({offset, at:+instant(offset,time),run});
const cmd = (group, action, data) => work.command(group,action,data);
const context = workspace => ({workspace,authorize(){}});
const owner = k => spaces[folders[k][0]];
function note(d,k,dir,name,body) {
  docs[k] = folder(dir)+'/'+name+'.md';
  const slot = Object.keys(docs).length;
  const hour = ({sv:16,tones:14,plates:18,table:17,agenda:14,outline:11,margin:15,care:17,visits:13,
    lesson:17,noise:10,short:14,proofread:11,clip:16,join:12,palette:18,shopping:16,keys:8})[k] || 8;
  queue(d,String(hour).padStart(2,'0')+':'+String(10+(slot*7)%41),async()=>{
    const file = await createItem(work,folder(dir),name,'note','# '+name+'\n\n'+body+'\n',null,context(owner(dir)));
    assert.equal(file,docs[k]);
    stamps.set(file,[Date.now(),Date.now()]);
  });
}
function edit(d,k,line,time='15:37') {
  queue(d,time,async()=>{
    const file = docs[k];
    const {text,revision} = await library.readNote(file);
    await saveDocument(work,file,text+'\n'+line+'\n',revision,err=>{throw err});
    stamps.get(file)[1]=Date.now();
  });
}

function materials() {
  note(-56,'pair','methods','Paired observation','Compare the same spot at two hours. Keep the counting window fixed.\n\n$$\\Delta_i = n_{i,16:15} - n_{i,08:15}$$\n\nA missed slot stays blank. Zero is a complete observation.');
  note(-55,'question','writing','A question about the last ferry','What changes between a commuter crossing and a place to linger? Start with the wait at the bottom of the steps. Mira Lind · Urban studies.');
  note(-55,'scope','admin','Scope agreed with Amina','- Six public crossings, one pilot pair each\n- No faces or recorded conversations\n- Return a short illustrated walk to the neighbourhood');
  note(-54,'kit','field','Bag check','- [x] Two pencils and waterproof pad\n- [x] Spare timer\n- [ ] Clip light for the return route');
  note(-54,'codes','methods','Marks in the margin','| Mark | Meaning |\n| --- | --- |\n| F | Ferry unloading |\n| D | Delivery across lane |\n| ! | Lost sight of seam |\n| — | Did not observe |');
  note(-53,'reading','papers','Edges and pauses','Look for examples where a low wall works like a bench. Separate the cost of waiting from the pleasure of watching the boats.');
  note(-53,'permits','archive','Request slip B17','Ask for the quay paving plan and the market lease boundary. Take the smaller locker key.');
  note(-52,'pilot','log','Ferry steps','Wind off the water. Three people crossed back to read the timetable. The railing hides the last metre from the top landing.\n\n> Count from the kiosk side next time.');
  note(-51,'fix','flat','Repairs','- [x] Measure the loose shelf\n- [ ] Compare the two hinge plates\n- [ ] Borrow a short screwdriver');
  note(-51,'soup','meals','Leek soup','Two leeks, three potatoes, stock and a spoon of mustard. Blend half. Freeze two portions before adding cream.');
  note(-50,'market','log','Market lane','The fruit stall brings the queue into the crossing line. Move back one paving slab so the whole seam is visible.');
  note(-48,'protocol','field','Observer protocol','1. Find the seam.\n2. Start the quarter-hour on the clock.\n3. Count in both directions.\n4. Note any minutes lost.\n\nRead [margin codes](<../../../Resources/Knowledge/Methods/Marks in the margin.md>) before pairing up.');
  note(-48,'arch','log','East arch','Quiet until the library doors opened. The scaffolding shortens the sight line to roughly two shop fronts.');
  note(-47,'route','routes','Blue loop','Ferry steps → east arch → reading room → canal bend. About 35 minutes with two listening stops.\n\n[Opening voice](<../Listening stops/The first minute.md>)');
  note(-47,'voice','scripts','The first minute','Stand where you can see both clocks. Which one would you trust to get you onto the last boat?\n\n*Leave eight seconds for the bell.*');
  note(-46,'tones','studio','Intervals over water','Try a fifth above the ferry bell. Thin out the second voice as the listener approaches the arch.');
  note(-45,'map','archive','Old quay index','B17 has three overlays. The first shows the landing before the road was widened. Trace the step edge on a separate sheet.');
  note(-44,'sv','language','På väg till färjan','- en brygga — a jetty\n- att hinna — to have time\n- Hinner vi med sista färjan?');
  note(-44,'gate','log','School gate','First bell at half past. The last five minutes were almost empty. Ask the caretaker about the side entrance.');
  note(-44,'plates','print','Two inks','Blue on cream for the long walk. Clay for the short edition. Let the unprinted paper carry the route numbers.\n\n![Contour study](<Tide lines.jpg>)');
  note(-41,'bend','log','Canal bend','A delivery bike blocked the view for a few seconds. Noor had the far side covered. Both sheets agree.');
  note(-41,'room','log','Library entrance','Count from the book return. People waiting for friends gather under the blue sign.');
  note(-40,'dict','data','Column key','The first row holds the site label. Morning and dusk are whole crossings per quarter-hour.\n\n[Comparison method](<../../../../../Resources/Knowledge/Methods/Paired observation.md>)');
  note(-40,'parse','tools','Checking a paired export','```python\nimport csv\nwith open("Crossings.csv", encoding="utf-8") as f:\n    for row in csv.DictReader(f):\n        delta = int(row["dusk"]) - int(row["morning"])\n        print(row["site"], delta)\n```\n\nThe gate is a useful check on the sign.');
  note(-39,'results','data','Morning and dusk',`One matched pair per site. The first comparison is descriptive.

![Counts at six sites](<Paired counts.png>)

| Station | Morning | Dusk | Change |
| --- | ---: | ---: | ---: |
| Ferry steps | 18 | 31 | +13 |
| Market | 35 | 44 | +9 |
| East arch | 12 | 19 | +7 |
| School gate | 42 | 24 | −18 |
| Canal bend | 26 | 34 | +8 |
| Library | 29 | 39 | +10 |

## Open questions

- Is the school day responsible for the reversal at the gate?
- Does the last ferry shift the peak by a full quarter-hour?
- Could the market queue account for nine extra crossings?

See [the gate log](<../School gate.md>) and [the observation sheet](<../../Counting at the quay.pdf>).`);
  note(-38,'outline','writing','Chapter order','1. Two clocks at the steps\n2. Drawing a boundary\n3. Six pairs\n4. The exception at the school gate\n5. A walk back to the library');
  note(-37,'bell','scripts','Bell under the arch','Use the pause between two footsteps to fade from the real street to the high chime. Leave the low note alone.');
  note(-37,'table','meals','Table for six','Noor brings bread. Amina is bringing pears. Make the [leek soup](<Leek soup.md>) in the big pot.');
  note(-34,'return','routes','Step-free return via the reading room','Turn by the book return. Follow the wide paving to the lift. The side door is heavy and closes quickly. Check Sunday hours.');
  note(-34,'fold','proof','Fold test','A single accordion fold puts stop three on the back. Try a short flap for the map legend.\n\n![Warm ink study](<Clay proof.webp>)');
  note(-33,'index','papers','Waiting as a public activity','Sort examples under shelter, view, timetable and company. For each, mark whether someone could leave without losing their place.');
  note(-32,'talk','talks','Seven minutes for the methods circle','**0–1** Open with the two clocks.\n\n**1–4** Ask the room to count one crossing. Compare answers.\n\n**4–7** Reveal the gate pair and invite one alternative reading.');
  note(-31,'draft','writing','When the crossing becomes a waiting room',`*Working chapter · Mira Lind*

## The two clocks

The clock above the kiosk is slow. The one behind the ticket window is fast. On the first visit I spent most of a quarter-hour watching people look from one to the other. The last few metres of pavement seemed to belong to the timetable.

A woman put a shopping bag on the low wall and took out a paperback. A man waiting beside her walked down to the edge, checked the water and came back. A count of crossings would give him a much larger part in this scene.

> Field book, first visit — From the top step I can see the boat, but I lose the feet.

## Drawing the line

We needed an edge that two observers could find without a map. The seam between the older paving and the repair strip ran past the kiosk and down to the ramp. It also offered a way to explain the exercise to a passer-by.

1. Choose one side of the seam.
2. Count everyone crossing in either direction for fifteen minutes.
3. Keep the time of any interruption in the margin.
4. Compare the sheets out of sight of the next observer.

The [field protocol](<../Fieldwork/Observer protocol.md>) gives the short version. On the first walk we tried counting from opposite ends. The queue blocked a different part of the seam for each of us. Moving both observers to the kiosk made the disagreement easier to explain.

## Six pairs

The first pair at the landing rose from eighteen crossings to thirty-one. At the market the difference was smaller. A stallholder moved a crate during the second watch and for several minutes the queue followed the seam almost exactly.

![Morning and dusk](<../Fieldwork/Transects/Counts/Paired counts.png>)

The [paired table](<../Fieldwork/Transects/Counts/Morning and dusk.md>) keeps the raw numbers beside the differences. With one pair per site, a single delivery deserves space in the account.

### The exception

At the school gate the direction reversed. The bell may explain the morning crowd. A second entrance behind the gym offers another explanation. We need a second morning here before putting the gate on the cover.

### What the sheet leaves out

A reader sitting on the wall for a full interval leaves no mark. Someone looking for a ticket in a coat pocket can cross the seam three times. This distinction matters most when we try to turn the count into a recommendation about seats.

## Walking the argument

For the public walk I want to give the group a pencil at the landing. Ask half to draw the route of one person and half to draw the places where someone stopped. Swap sheets under the arch. The empty places should be as interesting as the crowded ones.

Finish at the library. There is a broad sill inside the reading room where the group can spread out both sets of drawings. Leave the window table clear for readers.

## Return to the steps

The clocks are still apart. I would like to close with the minute after the boat pulls away, when the landing empties and the people who meant to stay become visible.

- [x] Add the market interruption.
- [ ] Check the second entrance with Noor.
- [ ] Cut the final paragraph if the opening stays long.`);
  note(-30,'margin','review','Amina on the first two pages','> Keep the paperback. It explains the missing observation in a sentence.\n\nMove the long definition into a footnote. Name the unit above the chart.');
  note(-30,'care','flat','Plant rota','Water the fern before leaving. The kitchen herbs can go downstairs to Liv for the weekend.');
  note(-27,'lesson','language','Vid biblioteket','Biblioteket ligger **mittemot** torget. Vi går **förbi** skolan och sedan **över** bron.\n\nAsk Liv for another example with längs.');
  note(-26,'noise','studio','A quieter ending','The last interval fights the recorded footsteps. Try ending a bar sooner. Save the two versions for headphones.');
  note(-25,'short','routes','Rain route','Start inside the arcade. Skip the lower wall and meet the blue loop again at the book return.');
  note(-24,'proofread','proof','Before the printer','- [x] Put the stop number on both faces\n- [ ] Test the light type on recycled stock\n- [ ] Confirm the library credit');
  note(-24,'visits','visits','Liv and Joel','Train arrives just before supper. Put the spare key in the blue bowl. One extra duvet in the hall cupboard.');
  note(-20,'form','call','Studio teaching statement','Build a forty-minute session around two drawings of the same crossing. Let students compare the questions each drawing can answer.');
  note(-19,'rubric','call','Portfolio requirements','- Two pages of teaching experience\n- One sample exercise with learning aims\n- A referee who has seen me lead a session');
  note(-18,'limits','writing','How much can a single pair of short observations tell us about the rhythm of a street','Limit the claim to these windows. Put the delivery and the bell next to the figures they might explain.');
  note(-16,'clip','talks','Workshop run sheet','- 09.30 Hand out blank sheets\n- 09.40 Walk to the kiosk\n- 10.00 Compare pairs under cover\n- 10.15 Collect the pencils');
  note(-16,'join','tools','Joining by site','Use the printed site name as the key. Trim both columns first. Check that the library appears exactly once.');
  note(-13,'source','archive','Permission line','Use “North Quay local collection, paving plan B17” under the tracing. Keep the accession number on the reverse.');
  note(-11,'intro','scripts','A note for the walk leader',`## Before anyone arrives

Walk the return leg first. If the lift is closed, put the rain route card at the top of the pile. Test the bell on the smallest speaker and pack the spare pencil tin.

## At the kiosk

Give everyone a folded sheet. Ask them to leave the last panel closed until the library stop. Let people choose whether to draw a line or make tally marks.

> Which clock would you trust if you had to catch the boat?

Wait for the sound of the landing before starting the first track. The boat sometimes arrives several minutes after the lights come on.

## Under the arch

1. Make a circle with room for passers-by.
2. Exchange the sheets in pairs.
3. Ask each person to find an empty patch on the other drawing.
4. Play the second interval once.

## Back indoors

Use the sill for the maps. Leave the centre table free. Collect the pencils, count the unused sheets and ask the desk team where to leave the next bundle.

## After the walk

Write down the stopping time, the weather and any turn that needed a second explanation. Bring these three details to the print review.`);
  note(-9,'palette','print','Dusk palette','The violet proof reads clearly under a warm desk lamp. Try it beside cream card in daylight.\n\n![Evening contours](<Evening.png>)');
  note(-8,'shopping','meals','Market list','Oats · pears · lemons · coffee filters · rye bread');
  note(-6,'crit','review','Noor on the chart','Spell out the time window above both columns. The gate needs a one-line caption. Keep the accessible table.');
  note(-4,'abstract','writing','Abstract','At six crossings along North Quay we paired short observations with a walk. The busiest seam at the start of the school day was quiet by the last ferry.');
  note(-2,'keys','flat','Key labels','Green tag for the bike room. Brass key for the side gate. Make one spare for Liv.');
}

function setup() {
  const opening = {Q:-55,P:-47,H:-51,W:-20,K:-56,R:-54,E:-46,I:-47};
  const mediaFile = async name=>({name,bytes:await fs.readFile(path.join(media,name))});
  for (const [k,p] of Object.entries(folders)) {
    const parent=path.posix.dirname(folder(k));
    queue(opening[p[0]],p[0] in {Q:1,P:1,H:1,W:1}?'08:05':'07:32',
      ()=>createItem(work,parent,path.posix.basename(p),'folder','',null,context(spaces[p[0]])));
  }
  for(const [key,name,dir,art] of [
    ['Q','University','methods','Tide lines.jpg'],['P','Independent publishing','print','Clay proof.webp'],
    ['H','Personal'],['W','Professional development',null,'Evening.png']
  ]) queue(opening[key],'07:55',async()=>{
    const s=await cmd('category','save',{name,folders:dir?[folder(dir)]:[],artwork:art?await mediaFile(art):undefined});
    await cmd('category','create-project',{name:path.posix.basename(spaces[key]),categoryId:s.projectCategories.at(-1).id});
  });
  for(const [d,project,dir] of [[-53,'Q','papers'],[-45,'Q','archive'],[-46,'P','studio'],[-19,'W','methods']])
    queue(d,'12:13',()=>cmd('workspace','attach',{project:spaces[project],folder:folder(dir)}));
  for (const [d,key,status] of [[-20,'W','Future'],[-5,'P','Shelved']])
    queue(d,'18:00',()=>cmd('workspace','status',{path:spaces[key],status}));
  for(const [d,k,dir,name] of [
    [-44,'tide','print','Tide lines.jpg'],[-40,'csv','data','Crossings.csv'],
    [-39,'chart','data','Paired counts.png'],[-39,'guide','field','Counting at the quay.pdf'],
    [-37,'high','studio','Jetty bells.wav'],[-34,'clay','proof','Clay proof.webp'],
    [-26,'low','studio','Downstream.wav'],[-9,'purple','print','Evening.png'],
    [-11,'line','proof','One colour.gif'],[-9,'fog','print','Fog bank.avif']
  ]) {
    docs[k]=folder(dir)+'/'+name;
    queue(d,'08:07',async()=>{
      await importFiles(work,folder(dir),[await mediaFile(name)],context(owner(dir)));
      stamps.set(docs[k],[Date.now(),Date.now()]);
    });
  }
  queue(-8,'12:22',()=>cmd('settings','save',{covers:{
    Afternoon:{art:'horizon',path:docs.tide,position:53},Evening:{art:'horizon',path:docs.purple,position:65}
  }}));
  queue(-26,'12:10',async()=>{
    await cmd('settings','save',{musicEnabled:true,homeTaskGrouping:'Due date',workspaceTaskGrouping:'No grouping',
      websites:[{label:'OpenStreetMap',url:'https://www.openstreetmap.org/'},{label:'Svenska Akademien',url:'https://svenska.se/'}]});
    await cmd('music','setPlaylist',{tracks:[docs.high,docs.low]});
  });
  for(const [d,text] of [
    [-24,'Find the tracing paper Noor used for the blue loop.'],[-10,'Should the map fit inside a library card wallet?'],
    [-4,'Liv can lend the folding chairs. Collect before six.'],[-1,'Ask at the desk about a second entrance behind the gym.'],
    [0,'Opening line for the seminar\nTwo clocks disagree by the length of a ferry crossing.']
  ]) queue(d,'08:04',()=>cmd('capture','send',{text}));
  queue(-3,'16:08',async()=>captureFiles(work,[{...await mediaFile('Evening.png'),name:'Violet swatch.png'}]));
}

// key, entered, source, title, due, completed, priority, steps, detail, start
const jobs = [
  ['scopeIt',-55,'scope','Fix the boundaries of the pilot',-53,-54,2,'Agree on six crossings|Mark the exclusion zones'],
  ['pack',-54,'kit','Pack two counter kits',-52,-52,1],
  ['request',-53,'permits','Book the map table',-49,-50],
  ['first',-52,'pilot','Repeat the landing count from the kiosk',-48,-48,2],
  ['code',-50,'codes','Agree on interruption marks with Noor',-47,-48],
  ['measure',-51,'fix','Measure the loose shelf',null,-51],
  ['blue',-47,'route','Walk the blue loop with a timer',-44,-45,1],
  ['trace',-45,'map','Trace the old landing edge',-40,-41],
  ['school',-44,'gate','Compare the gate with the landing',-39,-39,1],
  ['library',-41,'room','Check the last two pairs',-40,-40,2,'Read back both sheets|Mark any gaps'],
  ['clean',-40,'dict','Reconcile site names in the export',-38,-39,2],
  ['chime',-37,'bell','Listen under the arch',null,-34],
  ['dinner',-34,'table','Borrow four soup bowls',-34,-34],
  ['agenda',-32,'talk','Rehearse the seven-minute slot',-30,-31,2],
  ['pages',-31,'draft','Give Amina the opening pages',-30,-31,1],
  ['verb',-30,'sv','Record a short description of the route',null,-27],
  ['foldIt',-30,'fold','Print a single folded copy',-26,-25],
  ['aims',-20,'form','Sketch one teaching exercise',-18,-18],
  ['credit',-13,'source','Transcribe the archive credit',-12,-13],
  ['charts',-11,'results','Put the unit above both chart columns',-6,-6,2],
  ['spare',-7,'H','Find the spare gate key',-2,-2],
  ['lead',-4,'abstract','Draft a two-sentence opening',-2,-2,1],
  ['bread',-1,'shopping','Pick up rye bread','0 09:00',0],
  ['clip',-12,'kit','Return the spare timer to the methods cupboard',-5,null,1],
  ['label',-7,'gate','Confirm the side gate opening time with the caretaker','-2 16:00',null,2],
  ['hinge',-9,'fix','Match the hinge plates',-1,null,0,'Measure recess|Take old plate to shop'],
  ['caption',-6,'crit','Write a caption for the school gate exception','0 12:30',null,2,'Check sign of change|Draft one line|Read it aloud','Keep both time windows and the count per quarter-hour.','-2 09:30'],
  ['trim',-4,'draft','Cut the chapter to eight pages without losing the comparison between the ferry landing and the market queue','0 17:00',null,2,'Move definitions to notes|Trim the opening|Check page breaks','Keep the paperback and the moment after the boat leaves.',-1],
  ['pots',-2,'soup','Freeze two portions',0],
  ['words',-3,'lesson','Practise directions with Liv','0 19:00',null,1],
  ['send',-3,'abstract','Send Amina the revised abstract','1 10:30',null,2,'Check word count|Include the table','Mention the second entrance.', '1 08:00'],
  ['desk',-4,'visits','Set out the spare duvet',2,null,1],
  ['bind',-7,'protocol','Print six copies of the observer guide','3 09:00',null,1],
  ['access',-4,'Q','Check the lift before the methods walk',3],
  ['redo',-6,'gate','Repeat a morning pair at the school gate','4 08:30',null,2,'Confirm Noor|Synchronise timers|Compare sheets','Use the same seam as the pilot.','4 07:45'],
  ['sheet',-6,'pair','Add a worked example below the equation',null,null,1],
  ['join',-3,'join','Test an extra space in the library label'],
  ['final',-4,'limits','Write the limitations paragraph',7,null,1,'List interruptions|Choose one counterexample','',2],
  ['seminar',-4,'clip','Reserve the large map table for the critique',9,null,1],
  ['ref',-19,'rubric','Ask Amina about a teaching reference',18,null,1,'Pick a session|Send the exercise','',8],
  ['apply',-19,'form','Assemble the teaching portfolio',25,null,2,'Exercise|Teaching statement|Referee details','Two pages plus a sample handout.',14],
  ['paper',-10,'proofread','Ask the printer for a recycled paper swatch'],
  ['bell2',-9,'noise','Bounce a version without the last high note'],
  ['fern',-2,'care','Bring the herbs to Liv',11,null,0,'Label pots|Pack tray','',9],
  ['catalogue',-8,'index','Find a counterexample with no benches'],
  ['title',-5,'Q','Try a shorter title'],
  ['keys',-2,'keys','Cut an extra side gate key',6],
  ['italics',-4,'palette','Compare the violet ink with the blue proof in daylight']
];
function taskList() {
  function dateInput(value) {
    if(value==null) return ['',''];
    const [n,time='']=String(value).split(' ');
    return [day(+n),time];
  }
  for(const [key,created,src,title,deadline,done,level=0,list='',description='',begin] of jobs) {
    const [start,startTime]=dateInput(begin), [due,dueTime]=dateInput(deadline);
    const steps=list?list.split('|').map(text=>({text,done:false})):[];
    queue(created,'09:02',async()=>{
      const location=docs[src]||'';
      const owner=spaces[src]||location.split('/').slice(0,2).join('/');
      const state=await cmd('task','save',{owner,location,title,description,steps,start,startTime,due,dueTime,importance:['','Should do','Must do'][level]});
      tasks[key]=state.tasks.at(-1).id;
    });
    if(done!=null) {
      steps.forEach((_,index)=>queue(done,'11:'+String(10+index*9),()=>cmd('task','step',{id:tasks[key],index,done:true})));
      queue(done,done===0?'08:18':(12+jobs.findIndex(j=>j[0]===key)%4)+':'+String(10+(key.length*13-done*7)%42),()=>cmd('task','complete',{id:tasks[key],done:true}));
    }
  }
  for(const [d,key,time] of [[-3,'hinge','18:30'],[-1,'trim','14:09'],[0,'caption','08:41']])
    queue(d,time,()=>cmd('task','step',{id:tasks[key],index:0,done:true}));
  // A Project task can also point to an attached Resource.
  queue(-2,'10:54',async()=>{
    const s=await cmd('task','save',{title:'Select two examples for the seminar',owner:spaces.Q,location:docs.reading,due:day(5)});
    tasks.examples=s.tasks.at(-1).id;
  });
  for (const [space,title,from,to,keys] of [
    ['Q','Paired observations',-55,-39,['scopeIt','first','clean','library']],
    ['Q','Pilot table ready',-39],['Q','Chapter and feedback',-38,7,['pages','caption','trim','final','send']],
    ['Q','Reader copy',8],['Q','Methods critique',10],['W','Application window',8,25,['ref','apply']],
    ['W','Portfolio due',25],['P','Route on foot',-47,-34,['blue','chime']],['P','First proof',-25]
  ]) queue(-1,'17:45',()=>cmd('roadmap','save',{owner:spaces[space],title,start:day(from),
    ...(keys?{kind:'phase',end:day(to),taskIds:keys.map(k=>tasks[k])}:{kind:'milestone',achieved:from<0})}));
}

function planning() {
  // Task keys start with +. Other keys name actual files or workspaces.
  const entries = line=>line.split(' ').map(k=>{
    if(k.startsWith('+')) return {kind:'task',ref:tasks[k.slice(1)]};
    if(spaces[k]) return {kind:'workspace',ref:spaces[k]};
    return {kind:docs[k].endsWith('.md')?'note':'file',ref:docs[k]};
  });
  const target = () => ({planId:work.latest.plan.id,expectedRevision:work.latest.plan.revision,operationId:randomUUID()});
  for (const [d,at,note,items,end] of [
    [-54,'10:10','Set the limits of the pilot.','+scopeIt scope kit','16:02'],
    [-52,'09:45','One dry run before lunch.','+pack pilot +first','15:12'],
    [-50,'10:05','Archive desk and the market seam.','+request market'],
    [-48,'09:30','Take the counters back to the kiosk.','+first +code protocol codes','17:55'],
    [-45,'11:00','Try the loop without stopping for photos.','+blue route voice','16:20'],
    [-41,'09:20','Get the tracing done before the archive closes.','+trace map +library','17:28'],
    [-40,'09:25','Read the paired sheets aloud.','+library dict +clean parse','15:55'],
    [-39,'10:00','Look for exceptions in the six pairs.','+school +clean results chart guide','16:18'],
    [-34,'09:32','Listen from the arch, then collect bowls.','+chime return +dinner','17:05'],
    [-31,'09:10','Run the talk once. Give the first pages to Amina.','+agenda talk +pages draft','16:40'],
    [-27,'18:00','A little Swedish before supper.','lesson','19:20'],
    [-25,'10:00','Check the map folds in my coat pocket.','+foldIt fold clay'],
    [-18,'09:35','Outline a teaching session using the pilot.','+aims form W','17:20'],
    [-13,'10:04','Clear the archive permission line.','+credit source','16:12'],
    [-6,'09:40','Read the figures without the chapter beside them.','+charts +caption crit chart','15:56'],
    [-3,'17:00','Find the right hinge.','+hinge fix','18:54'],
    [-2,'09:20','A short abstract, then sort the spare keys.','+lead abstract +spare keys','17:07'],
    [0,'07:54','Finish the gate caption before the walk. Keep the afternoon free for the chapter and supper.','+bread +caption results +trim draft +pots +words']
  ]) {
    queue(d,at,()=>cmd('plan','start',{newId:randomUUID(),operationId:randomUUID(),items:entries(items),note}));
    if(end) queue(d,end,()=>cmd('plan','finish',target()));
  }
  for(const [d,at,note,items] of [
    [1,'08:30','Abstract and cover email','+send abstract'],
    [1,'16:10','Get ready for the visit','+desk H'],
    [3,'07:50','Set up the methods walk','+bind guide +access clip'],
    [4,'07:45','Second pass at the gate','+redo gate protocol'],
    [7,'10:00','Finish the limitations section','+final limits draft'],
    [15,'14:15','Put the teaching portfolio together','W +apply rubric form']
  ]) queue(0,'09:03',()=>cmd('plan','schedule',{operationId:randomUUID(),newId:randomUUID(),
    assignedAt:instant(d,at).toISOString(),day:day(d),localTime:at,timeZone:zone,items:entries(items),note}));
  for(const d of [-48,-39,-31,-6]) {
    queue(d,'10:15',()=>{
      const plan=work.latest.plan, entryIds=plan.entries.map(e=>e.id);
      return cmd('oath','start',{...target(),entryIds,minutes:25,nextStart:null,review:oathReview(work.latest,plan,entryIds)});
    });
    queue(d,d===-6?'10:24':'10:41',()=>cmd('oath',d===-6?'break':'end',{operationId:randomUUID(),id:work.latest.oath.id}));
  }
  edit(-48,'pilot','**Second watch.** Clear view from the kiosk. Use this position for the dusk slot.');
  edit(-45,'route','33 minutes on foot. Allow another ten for drawing.');
  edit(-39,'results','Keep the gate in the table even if the second pair looks different.');
  edit(-31,'talk','Rehearsal finished with 35 seconds to spare.');
  edit(-27,'lesson','Liv suggests *längs kajen* for the stretch along the water.','18:38');
  edit(-25,'fold','The short flap works. Reduce the width by a thumb.');
  edit(-18,'form','**Aim.** By the end, each pair should be able to explain one blind spot in a tally.');
  edit(-14,'draft','### Note for revision\n\nRead the opening aloud before cutting the second paragraph.');
  edit(-10,'intro','Keep spare copies at the return desk in case anyone joins late.');
  edit(-6,'results','Caption needs both observation times.');
  edit(-4,'question','Can I explain the difference between movement and waiting in two sentences?');
  edit(-2,'abstract','*Reader query.* Does the last sentence need the actual hour of the ferry?');
  edit(-1,'draft','Definitions moved to the methods notes. Next pass should start with the first page.');
  edit(0,'crit','Morning check — 42 down to 24. Use “18 fewer crossings” in the caption.','08:45');
  const reports = [
    [-56,'K',2,'Wrote down a rule for a missing slot.'],[-55,'Q',2,'Amina agreed to keep the pilot small.'],
    [-54,'Q',3,'Six seams and a short return walk.'],[-52,'Q',2,'Kits ready. The railing gets in the way.'],
    [-51,'H',2,'Shelf dimensions are in the notebook.'],[-50,'R',3,'Got a place at the small map table.'],
    [-50,'Q',1,'Found the queue problem at the market.'],[-48,'Q',4,'Kiosk position works for both observers.'],
    [-48,'K',3,'We can read each other’s marks now.'],[-47,'P',2,'First pass at the opening voice.'],
    [-45,'P',3,'Timed the whole loop before the rain.'],[-41,'R',4,'Copied the landing edge from B17.'],
    [-41,'Q',2,'Two new sheets still need checking.'],[-40,'Q',3,'Read back both sheets and agreed on the column names.'],
    [-39,'Q',4,'All six pairs agree. Only the school gate reverses.'],[-38,'Q',null,'Try opening with the clocks.'],
    [-34,'H',3,'Bowls borrowed.'],[-34,'P',3,'The bell carries well. The step-free return needs another visit.'],
    [-31,'Q',4,'Talk under seven minutes and pages with Amina.'],[-30,'Q',1,'A short note from Amina. Keep the paperback.'],
    [-27,'K',2,'Recorded the route and tried the new prepositions.'],[-26,'E',2,'Cut one interval from the tail.'],
    [-25,'P',3,'The folded proof fits a pocket.'],[-24,'H',1,'Checked the guest arrangements.'],
    [-18,'W',3,'One clear learning aim and a way to check it.'],[-16,'Q',2,'The group can make it back by quarter past.'],
    [-14,'Q',1,'Left a revision note. Too tired to cut anything.'],[-13,'R',4,'Credit line copied from the slip.'],
    [-11,'P',3,'A new leader can run the walk from this sheet.'],[-10,'P',2,'Made a plan for late arrivals.'],
    [-9,'I',2,'The violet proof works well by lamplight.'],[-8,'H',1,''],
    [-6,'Q',2,'Units fixed. Interrupted before I got to the caption.'],[-4,'Q',3,'First version of the short abstract.'],
    [-3,'H',0,'Measured the recess but came home with the wrong hinge.'],
    [-2,'Q',3,'Abstract down to two sentences.'],[-2,'H',3,'Found the side gate key.'],
    [-1,'Q',2,'Moved the definitions out. Still about a page over.'],
    [0,'H',2,'Bread from the early stall.'],[0,'Q',1,'Checked the sign of the change before breakfast.']
  ];
  for (const [d,key,score,summary] of reports) queue(d,d===0?'08:52':(19+(-d%3))+':'+String(10+(-d*11)%47),()=>
    cmd('progress','save',{day:day(d),entries:[{owner:spaces[key],score,summary,expected:null}]}));
}

function calendar() {
  for(const [d,title,start,end,location,description] of [
    [-54,'Pilot boundaries with Amina','13:00','13:45','Studio 3'],
    [-52,'First watch at the ferry','08:15','08:45','Kiosk'],
    [-48,'Paired counts','16:00','17:30','North Quay'],
    [-45,'Map table reservation','09:00','10:45','City archive','Request slip B17'],
    [-41,'Reader card renewal'],[-39,'Pilot review','14:00','15:00','Map room'],
    [-34,'Blue loop listening test','11:30','12:15','East arch'],[-34,'Soup with neighbours','18:30','21:00','Flat'],
    [-30,'Methods circle','10:00','11:00','Seminar room B'],[-27,'Swedish conversation','18:15','19:00','Café Iris'],
    [-25,'Print studio open day'],[-19,'Teaching fellowship briefing','15:00','16:00','Faculty office'],
    [-14,'Reading weekend',null,-13],[-9,'Ink proofs with Liv','17:00','18:00','Print room'],
    [-6,'Chart feedback','10:25','11:10','Library'],[-2,'Key handover','16:30','16:45','Courtyard'],
    [0,'Winter book market'],[0,'Quay walk with Noor','10:30','11:45','Ferry steps','Bring the gate log and a pencil.'],
    [0,'Print room drop-in','11:15','12:15','Old school','Optional. Pick up the violet swatch if there is time.'],
    [0,'Chapter reading','14:00','15:30','Reading room 2'],[0,'Swedish over supper','18:30','20:00','Liv’s kitchen'],
    [1,'Abstract check-in','11:00','11:30','Amina’s office'],[2,'Liv and Joel visiting',null,4],
    [3,'Field methods walk','09:30','10:30','Kiosk','Meet outside. Six observer guides.'],
    [4,'Second morning count','08:15','08:30','School gate'],[7,'Quiet writing morning','09:00','12:00','Library'],
    [10,'Winter critique and discussion of the North Quay paired observations','13:15','15:00','Hall C'],
    [16,'Portfolio clinic','14:00','15:30','Teaching centre'],[25,'Teaching fellowship closes']
  ]) queue(Math.min(-1,Math.max(-55,d-6)),'19:00',()=>cmd('event','create',{
    operationId:randomUUID(),title,location,description,...(start?
      {allDay:false,timeZone:zone,start:{day:day(d),time:start},end:{day:day(d),time:end}}:
      {allDay:true,startDay:day(d),endDay:day(end??d)})}));
}

function desks() {
  for(const [d,name,dir,sets,axis,edit] of [
    [-24,'Walk and fold','routes',[['route','return','short'],['clay','fold']],'column'],
    [-16,'Field desk','field',[['guide','protocol'],['results','chart']],'row'],
    [-7,'Svenska','language',[['lesson','sv']],null,'live'],
    [-1,'Chapter with comments','writing',[['draft','outline','abstract'],['crit','margin','results']],'row']
  ]) queue(d,'18:46',async()=>{
    const workspace=owner(dir), path=folder(dir);
    const panes=sets.map((keys,i)=>({id:'pane-'+i,tabs:keys.map(k=>docs[k]),file:docs[keys[0]],edit:edit||false}));
    const layout={workspace,folder:path,active:0,panes,railClosed:dir==='field',railWidth:264,
      explorer:{folder:path,expanded:[path]},split:axis?{axis,first:panes[0].id,second:panes[1].id,share:0.56}:panes[0].id};
    await cmd('workspace','visit',{path,workspace,dashboard:true});
    await cmd('layout','remember',{layout});
    await cmd('layout','preset',{name,layout});
  });
  for (const [d,dir] of [[-18,'call'],[-2,'flat'],[0,'writing']])
    queue(d,'08:30',()=>cmd('workspace','visit',{workspace:owner(dir),path:folder(dir),dashboard:true}));
}

// Statistics reads birth time on Windows, independently of the activity ledger.
async function fileDates() {
  if(process.platform==='win32') {
    const list=path.join(media,'timestamps.json');
    await fs.writeFile(list,JSON.stringify([...stamps].map(([file,[created,modified]])=>({
      file:path.join(root,file),created,modified
    }))));
    execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`
      $ErrorActionPreference = 'Stop'
      $rows = Get-Content -LiteralPath $env:ITACAN_DEMO_TIMES -Raw -Encoding UTF8 | ConvertFrom-Json
      foreach ($r in $rows) {
        [IO.File]::SetCreationTimeUtc($r.file,[DateTimeOffset]::FromUnixTimeMilliseconds($r.created).UtcDateTime)
        [IO.File]::SetLastWriteTimeUtc($r.file,[DateTimeOffset]::FromUnixTimeMilliseconds($r.modified).UtcDateTime)
      }`],{env:{...process.env,ITACAN_DEMO_TIMES:list},windowsHide:true});
  } else {
    for(const [file,[created,modified]] of stamps) await fs.utimes(path.join(root,file),new Date(created),new Date(modified));
  }
}

async function verify() {
  const reopened=await openLibrary(root);
  const state=await new LibraryWork(reopened,false).transaction();
  const home=await reopened.home();
  assert.equal(home.projects.length+home.resources.length,8);
  assert(!state.oath && state.plan && state.plan.day===base);
  const notes=await statisticsNotes(reopened);
  for(const n of notes) {
    if(process.platform==='win32') assert.equal(n.day,today(new Date(stamps.get(n.path)[0])));
    const {text}=await reopened.readNote(n.path);
    for(const [,target] of text.matchAll(/\]\(<([^>]+)>\)/g))
      await fs.access(await reopened.resolve(path.posix.join(path.posix.dirname(n.path),target)));
  }
  for(const task of state.tasks) {
    await fs.access(await reopened.resolve(task.location||task.owner));
    assert.equal(task.done,state.activity.some(e=>e.action==='task' && e.taskId===task.id && !e.reopened));
  }
  for(const p of [state.plan,...state.scheduledPlans,...state.history]) {
    if(p.finished) assert(state.reports.some(r=>r.day===p.day && r.evidence.length));
    for(const e of p.entries) {
      if(e.kind==='task') {
        assert(state.tasks.some(t=>t.id===e.ref));
        if('done' in e) assert.equal(e.done,state.activity.some(a=>a.action==='task' && a.taskId===e.ref && a.at<=p.finished));
      } else await fs.access(await reopened.resolve(e.ref));
    }
  }
  for(const r of state.reports) {
    assert(r.evidence.length);
    for(const e of r.evidence) assert(e.at<=r.updated && state.activity.some(a=>a.at===e.at && a.owner===r.owner && a.path===e.path && a.day===r.day));
  }
  for(const {layout} of state.presets) for(const pane of layout.panes) for(const file of pane.tabs) await reopened.documentPath(file);
  for(const o of state.oathHistory) assert(state.history.some(p=>p.id===o.planId && p.finished>=o.endedAt));
  console.log({root,base,folders:Object.keys(folders).length,notes:notes.length,files:stamps.size,
    tasks:state.tasks.length,done:state.tasks.filter(t=>t.done).length,history:state.history.length,
    scheduled:state.scheduledPlans.length,events:state.events.length,reports:state.reports.length,
    activity:state.activity.length,days:new Set(state.activity.map(a=>a.day)).size,
    presets:state.presets.length,oaths:state.oathHistory.length,inbox:state.inbox.length});
}

async function main() {
  assert.equal(day(0),base,'Use YYYY-MM-DD');
  assert(!existsSync(root),'Choose a new directory. Existing data will not be overwritten.');
  const bundled=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe');
  media=await fs.mkdtemp(path.join(os.tmpdir(),'itacan-media-'));
  try {
    execFileSync(process.env.DEMO_PYTHON || (existsSync(bundled)?bundled:'python'),[path.join(__dirname,'demo-media.py'),media],{windowsHide:true});
    await fs.mkdir(path.dirname(root),{recursive:true});
    await fs.mkdir(root);
    setup();
    materials();
    taskList();
    planning();
    calendar();
    desks();
    const now=Date.now(), midnight=+instant(0,'00:00');
    // Early morning runs fit today's actions into the elapsed part of the day.
    const ratio=base===today()?Math.min(1,(now-midnight)/(+instant(0,'09:05')-midnight)):1;
    mock.timers.enable({apis:['Date'],now:+instant(-56,'06:00')});
    library=await openLibrary(root,true);
    work=new LibraryWork(library,false);
    for(const {at,offset,run} of actions.sort((a,b)=>a.at-b.at)) {
      mock.timers.setTime(offset===0 ? midnight+Math.floor((at-midnight)*ratio) : at);
      try { await run(); }
      catch(error) {console.error(new Date(),String(run));throw error;}
    }
    await fileDates();
    await verify();
  } finally {
    mock.timers.reset();
    await fs.rm(media,{recursive:true,force:true});
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
