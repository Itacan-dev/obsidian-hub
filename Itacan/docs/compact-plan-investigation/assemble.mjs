// From Itacan: node docs/compact-plan-investigation/assemble.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
const base=import.meta.dirname;
const read=file=>fs.readFile(path.join(base,file),'utf8');
const md=new MarkdownIt({html:true,linkify:false});
const obs=JSON.parse(await read('evidence/observations.json'));
if(!obs.passed)throw Error('Trial did not finish');
const esc=md.utils.escapeHtml;
const image=(name,alt)=>'<a class="capture" href="evidence/'+name+'.png" target="_blank" rel="noopener"><img src="evidence/'+name+'.png" alt="'+esc(alt)+'"></a>';
const fig=(name,label,caption)=>'<figure>'+image(name,label+' · '+caption)+'<figcaption><strong>'+esc(label)+'</strong>'+esc(caption)+'</figcaption></figure>';
const grid=(items,type='duo')=>'<div class="'+type+'">'+items.map(a=>fig(...a)).join('')+'</div>';
const pairs=[
 ['mixed','Mixed','Home at 1440 × 980. Four ordered items share one frame and text axis. The current last row extends 10 px beyond the scroll area.'],
 ['reference','556 px','At 1771 × 1080 the panel matches the supplied 556 × 376 reference. Standard type, Comfortable density.'],
 ['no-note','No note','Removing the note and its gap makes room for a fifth item. The footer stays fixed.'],
 ['wide-five','556 px · five','The same five items at the reference width. No unused note row.'],
 ['comfortable-tasks','Tasks only','Five tasks remain visibly grouped. The Home Tasks panel keeps its own groups, metadata and priorities.'],
 ['tasks','Light · tasks','Compact density in Classic Light. The single neutral frame carries the collection identity.'],
 ['light','Light · mixed','Same mixed data and theme on each side. The enclosure uses the theme card surface and line.'],
 ['note-only','Note only','The note is the Plan. Both commands survive and no rectangle is reserved.'],
 ['narrow','Narrow','1070 × 810. Extra large text and Comfortable density. Wrapping makes three complete rows visible in the trial, compared with two today.'],
 ['long','Long note','Extra large text and Compact density. The trial shows the complete note in one scrolling flow. See the last row below.'],
 ['large','Large text','1440 × 980 with Large text. Removing the two-line clamp makes a long note readable and moves the first item below the fold.'],
 ['open','Open day','The invitation uses the full body. Only + and expand remain in the header.'],
 ['next','Later today','The earliest eligible appointment controls the time. No execution, center action or empty tab stop.'],
 ['next-small','Later · narrow','Extra large text, Compact density. The whole footer label is a single 298 px wide button.'],
 ['tomorrow','Tomorrow only','CP-01 A. Keep today’s invitation and offer a separate route to the next booked date.'],
 ['between','Between Plans','After Hide, the earlier interval remains in history. The next appointment takes precedence.'],
 ['after','After last','CP-02 A. The schedule has ended. Work might remain unfinished.'],
 ['later-after','After last + future','CP-01 A and CP-02 A together. Tomorrow contributes a footer without changing today’s message.'],
 ['midnight','Next morning','The same library after midnight. Earlier history alone no longer controls the Home footer.'],
 ['protected','Partial Oath','A live permitted task, Oath indicator, unavailable task and disabled Finish. Timing-only Edit needs a disabled state before release.']
];
function paired(i){
 const [key,name,detail]=pairs[i],shot=obs.shots[key+'-trial'];
 const info=shot.theme+' · '+shot.text+' · '+shot.density+' · '+shot.panel[2]+' × '+shot.panel[3]+' CSS px';
 return '<div class="comparison" id="case-'+key+'" '+(i?'hidden':'')+'><p class="caption">'+esc(detail)+'</p><div class="duo">'+['trial','current'].map(mode=>'<div><h3 class="eyebrow">'+(mode==='trial'?'Recommended trial':'Current checkout')+'</h3>'+image(key+'-'+mode,name+' · '+mode)+'</div>').join('')+'</div><p class="measure">'+info+' · Open either image for the original PNG</p></div>';
}
const gallery='<section id="compare"><div class="picker"><label for="case">Compare a state</label><select id="case">'+pairs.map(([k,n],i)=>'<option value="'+i+'">'+esc(n)+'</option>').join('')+'</select><button id="prev" aria-label="Previous comparison">←</button><button id="next" aria-label="Next comparison">→</button><span id="counter" aria-live="polite">1 / '+pairs.length+'</span></div><div class="quick">'+[0,2,4,11,12,16,8].map(i=>'<button data-pick="'+i+'" aria-pressed="'+(i===0)+'">'+pairs[i][1]+'</button>').join('')+'</div>'+pairs.map((_,i)=>paired(i)).join('')+'</section>';
const journey='<h2 id="journey">One day in the same library</h2><p>The controlled clock starts on 15 December 2026 in Stockholm. Scheduling, cancellation, activation, reporting and Hide used the real library operations. Each image opens at original size.</p>'+grid([
 ['before-trial','01  ·  Open day','No current slot, appointment or earlier interval. The whole body centers the invitation.'],
 ['one-trial','02  ·  Booked for 14:30','Create disappears. Only the header + creates.'],
 ['cancelled','03  ·  Sole start cancelled','Confirmed cancellation restores the invitation. No history was created.'],
 ['tomorrow-trial','04  ·  Only tomorrow booked','Today stays open. The proposed footer leads to 16 December.'],
 ['next-trial','05  ·  Two starts today','16:00 was added before 14:30. The earlier instant wins.'],
 ['active-today-trial','06  ·  Active at 14:40','After moving the first start ten minutes, the old click stopped. Resume activated the new time.'],
 ['first-preview','07  ·  Finished at 15:00','Reporting left a snapshot. Hide exits it and keeps this history.'],
 ['between-trial','08  ·  Between Plans','16:00 is still ahead. No work appears early.'],
 ['after-trial','09  ·  After 16:10','The second Plan finished. After Hide the body has no footer.']
],'trio')+'<p class="aside">The trial removed tomorrow’s appointment before the first activation. <a href="evidence/later-after-trial.png">Adding one again</a> changes only the footer. <a href="evidence/midnight-trial.png">After midnight</a> yesterday’s records no longer suppress Create.</p>';
const home='<h2 id="home">Home in context</h2><p>These are full 1440 × 980 viewport captures. The center frame, Calendar, Tasks, cover and lower row keep their existing allocations. Open a capture to inspect at full size.</p><div class="quick" id="home-modes">'+['Mixed · trial','Mixed · current','Tasks only · trial','Tasks only · current'].map((n,i)=>'<button data-home="'+i+'" aria-pressed="'+(i===0)+'">'+n+'</button>').join('')+'</div>'+['mixed-trial','mixed-current','tasks-trial','tasks-current'].map((n,i)=>'<div class="home" '+(i?'hidden':'')+'>'+image(n+'-home','1440 × 980 Home · '+n)+'</div>').join('');
const browse='<h2 id="browse">Where the footer lands</h2><p><strong>Keep the selected-card route.</strong> It opens one date at a time. A short first card leaves the next appointment visible. With four entries only the top of the sibling is visible. The smallest remedy is to use the existing scroll and disclosure. Collapsing the focused card reveals its peers. Expanded Plan remains the cross-date overview.</p>'+grid([
 ['short-destination','Two short Plans','14:30 is open and focused. The 16:00 heading, note and management actions are visible.'],
 ['next-destination','A taller first Plan','16:00 exists immediately below. Its heading falls below the fold. Scroll or collapse 14:30.'],
 ['tomorrow-destination','Tomorrow only','The selected appointment is open on 16 December. New Plan remains an explicit separate action.'],
 ['edit-destination','Edit from compact','The active disclosure is focused. Reschedule, confirmed delete, note, Add and other dates stay in Planner.']
])+'<p class="aside">In the <a href="evidence/next-focus.png">keyboard trial</a> the focus ring spans the usable footer width. Direct clicks near both ends opened the same day. <a href="evidence/next-small-trial.png">Check the narrow state</a>.</p>';
const stress=grid([
 ['long-trial','Single scroll owner','A 565 px note comes before the 15 entries. The fixed footer stays available.'],
 ['long-end','At the end','Pick up the parcel is fully visible. The enlarged text makes some routes terse at rest.'],
 ['route-focus','Keyboard reveal','The small Research route wraps in full on keyboard focus. Its accessible description and title match.']
],'trio')+grid([
 ['trial-checked','After completion · trial','Space replaced the native control and returned focus to Reopen.'],
 ['current-checked','After completion · current','The original column offset is unchanged by the row swap.']
]);
const protections=grid([
 ['protected-trial','Partial Oath','Finish is disabled. The permitted check and Oath marker remain.'],
 ['missing','Unavailable source','The synthetic missing flag disabled the file command, preserving the name and warning.'],
 ['deferred','Fulfilled and continuing','The bound Plan still wins while the scheduled handoff is deferred.']
],'trio')+grid([
 ['timing-only','Timing-only destination','Even the current Plan becomes a neutral card here. No disclosure, note or source can be opened.'],
 ['handoff','Planner during a handoff','The saved text stayed with the predecessor. No selection automatically transferred to the successor.']
]);
const header='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file:; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'"><title>Compact Plan · Itacan review</title><style>'+await read('review.css')+'</style><nav><div><b>ITACAN</b><a href="#compare">Compare</a><a href="#decisions">Decisions</a><a href="#home">Home</a><a href="#journey">Day</a><a href="#actions">Actions</a><a href="#browse">Planner</a><a href="#measurements">Measures</a><a href="#plan">Build plan</a><a href="#record">Evidence</a></div></nav><main><div class="kicker">DESIGN REVIEW &nbsp; / &nbsp; 15 DEC 2026 &nbsp; / &nbsp; INVESTIGATION ONLY</div>';
const render=s=>md.render(s).replaceAll('<table>','<div class="table" tabindex="0"><table>').replaceAll('</table>','</table></div>');
let content=render(await read('Review.md'));
for(const [title,id] of [['Decisions for review','decisions'],['Actions','actions'],['Measurements and shared owners','measurements'],['Implementation after approval','plan'],['What the trials proved','results'],['State and command contract','contract']]){
  content=content.replace('<h2>'+title,'<h2 id="'+id+'">'+title).replace('<h3>'+title,'<h3 id="'+id+'">'+title);
}
const record='<h2 id="record">Evidence and reproduction</h2>'+render(await read('Run.md'))+(await Promise.all(['routes','lifecycle','prototype'].map(async name=>{
  const [title,...body]=(await read(name+'.md')).split('\n');
  return '<details id="'+name+'"><summary>'+title.replace(/^# /,'')+'</summary>'+render(body.join('\n'))+'</details>';
}))).join('');
content=content.replace('<!-- gallery -->',gallery).replace('<!-- journey -->',home+journey).replace('<!-- browse -->',browse).replace('<!-- stress -->',stress).replace('<!-- protections -->',protections).replace('<!-- record -->',record);
const footer='<footer><b>Decision reply</b> &nbsp; CP-01 A or B &nbsp; · &nbsp; CP-02 A or B &nbsp; &nbsp; <a href="#decisions">Review both recommendations</a></footer></main>';
const script=()=> {
 const all=s=>[...document.querySelectorAll(s)],one=s=>document.querySelector(s);
 const sel=one('#case');
 function pick(index){
   const count=sel.options.length,i=(index+count)%count;
   sel.value=i;
   all('.comparison').forEach((el,j)=>el.hidden=j!==i);
   all('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.pick===i));
   one('#counter').textContent=(i+1)+' / '+count;
 }
 sel.onchange=()=>pick(+sel.value);
 one('#prev').onclick=()=>pick(+sel.value-1);
 one('#next').onclick=()=>pick(+sel.value+1);
 all('[data-pick]').forEach(el=>el.onclick=()=>pick(+el.dataset.pick));
 all('[data-home]').forEach(el=>el.onclick=()=>{
   all('[data-home]').forEach(x=>x.setAttribute('aria-pressed',x===el));
   all('.home').forEach((x,j)=>x.hidden=j!==+el.dataset.home);
 });
};
await fs.writeFile(path.join(base,'Review.html'),header+content+footer+'<script>('+script.toString()+')()</script></html>\n');
console.log('Built Review.html with',pairs.length,'comparisons');
