'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),root=document.documentElement;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function icon(n){return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">${icons[n].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+esc(v)+'"').join(' ')+'/>').join('')}</svg>`}
const b=(act,title,cl='',attrs='')=>`<button type="button" class="button ${cl}" data-act="${act}" ${attrs}>${title}</button>`;
const ib=(act,n,title,attr='')=>b(act,icon(n),'quiet icon-command',`aria-label="${esc(title)}" title="${esc(title)}" ${attr}`);
const group=(key,choices,on)=>choices.map(([v,label])=>`<button type="button" data-act="${key}:${v}" aria-pressed="${on===v}">${label}</button>`).join('');
const d=s=>Math.round(Date.parse(s+'T00:00:00Z')/864e5),date=n=>new Date(n*864e5),iso=n=>date(n).toISOString().slice(0,10),fmt=(n,o={day:'numeric',month:'short'})=>date(n).toLocaleDateString('en-GB',{...o,timeZone:'UTC'}),long=n=>fmt(n,{day:'numeric',month:'short',year:'numeric'}),month=n=>fmt(n,{month:'short',year:'numeric'}),today=d('2026-12-16');
const span=p=>p.end==null?fmt(p.start)+' →':fmt(p.start)+' – '+fmt(p.end),byStart=(a,b)=>a.start-b.start,inside=(e,p)=>e.day>=p.start&&e.day<=(p.end??Infinity);
const status=p=>p.end!=null&&p.end<today?'Past':p.start>today?'Future':'Current';
const type={task:['square-check','Completed task'],step:['circle-check','Completed step'],plan:['clipboard-list','Finished Plan'],report:['clipboard-check','Progress report']};
const cases=[['empty','New project','Start with a phase or a milestone.'],['work','Work only','Arrange an existing record of work.'],['structure','Roadmap only','Inspect a plan before the first entry.'],['both','Roadmap and work','Keep the current phase in view.']];
const sections=[['panel','Panel'],['timeline','Timeline'],['history','History'],['choices','Decisions'],['evidence','Evidence']];
const titles={panel:['Project Roadmap','Replace Progress in Projects only. Let work accumulate before anyone has to plan it.'],timeline:['The whole project','Compare neighboring phases, draw a range or move an item. Every change here is reversible.'],history:['Work by date','Open a recorded day, try a quiet date or turn a range into a phase. This example uses local calendar dates.'],choices:['Product decisions','Choose only what you want to settle. Recommendations are marked and every answer starts open.'],evidence:['Investigation notes','Working tree, source paths, record lifetimes, risks and release checks. All four notes are included offline.']};
const records=n=>n+' record'+(n===1?'':'s');
let tab='panel',demo='empty',layout='card',contrast='bands',zoom='fit',center=today,P=[],M=[],E=[],drawer=false,seq=50,doc='Findings',undo=null,clock,replay=[],scrollX0=0,scrollY0=0,back=[],scope={},previous='panel',lastTrigger=null,drag=null,mode='draw',sibling=null,contextNative=false;
const panel=$('#panel'),modal=$('#modal'),frame=$('#frame'),stage=$('#stage');
function populate(k){
 demo=k; drawer=k==='work';seq=50;zoom='fit';center=today;scrollX0=scrollY0=0;scope={};back=[];sibling=null;mode='draw';clearUndo();
 P=['structure','both'].includes(k)?[
 ['Survey design','2026-09-01','2026-09-30'],['Pilot counts','2026-10-01','2026-11-12'],['Winter fieldwork','2026-12-01','2026-12-31'],['Data analysis','2027-01-01','2027-01-31'],['Writing and review','2027-02-01','2027-02-28']
 ].map(([name,a,z],i)=>({id:i+1,name,start:d(a),end:d(z),kind:'phase'})):[];
 M=P.length?[
 ['Route approved','2026-09-28','2026-09-29'],['Pilot complete','2026-10-14','2026-10-14'],['Access confirmed','2026-11-09','2026-11-09'],['Field notes ready','2026-12-25'],['Submit manuscript','2027-02-26']
 ].map(([name,a,r],i)=>({id:i+11,name,start:d(a),reached:r?d(r):null,kind:'milestone'})):[];
 E=['both','work'].includes(k)?[
 ['12-16','task','Check the downstream gauge','Gauge checklist · T19'],
 ['12-16','plan','Walk the east bank','Finished 14:05 · 2 local entries · P6'],
 ['12-15','report','The two observers agree','Recorded 16 Dec for 15 Dec',3],
 ['12-15','step','Compare observer counts','Check field sheets · T12 / S2'],
 ['12-14','task','Test the spare timer','Survey equipment · T17'],
 ['12-12','plan','Finished Plan','Shared Plan · 1 entry in this project · P5'],
 ['12-11','report','Snow closed the crossing','Recorded 13 Dec for 11 Dec',0],
 ['12-10','task','Read the upstream gauge','Reopened 12 Dec · T07'],
 ['12-09','report','Moved the first transect upstream','Reflection only',null],
 ['12-08','step','Calibrate the gauge','Station setup · T08 / S1'],
 ['12-07','step','Mark the high-water line','Station setup · T08 / S0'],
 ['12-04','report','Mapped the winter route','Filed 4 Dec',4],
 ['11-23','task','File the access letter','Source unavailable · T04'],
 ['10-14','plan','Count the pilot route','Pilot · P2'],
 ['09-18','report','Set the study boundary','Filed 18 Sep',1],
 ['09-03','task','Choose three monitoring stations','Field notes · T01']
 ].map(([s,kind,name,detail,score],i)=>({id:i+101,day:d('2026-'+s),kind,name,detail,score})):[];
}
const find=id=>[...P,...M,...E].find(x=>x.id===+id);
function go(t,k){
 cancelTimers();if(k)populate(k);if(t==='history'&&tab!=='history'){previous=['panel','timeline'].includes(tab)?tab:'panel';back=[];scope={}}
 tab=t;sibling=null;contextNative=false;render();window.scrollTo(0,0)
}
function render(){
 $('#brand').innerHTML=icon('route');$('#nav').innerHTML=group('go',sections,tab);
 $('h1').textContent=titles[tab][0];$('#intro p').textContent=titles[tab][1];
 $('#lab').hidden=['choices','evidence'].includes(tab);$('#decisions').hidden=tab!=='choices';$('#sources').hidden=tab!=='evidence';
 $('#appearance').hidden=tab==='evidence';$('#density').hidden=$('#reduce').parentElement.hidden=tab==='choices';
 if(tab==='choices'){drawDecisions();return}
 if(tab==='evidence'){showDoc();return}
 const compact=tab==='panel',context=compact&&layout==='context',info=frames[$('#theme').value.split(' ')[1]+$('#density').value];
 $('#bench').className=compact&&!context?'':'full';$('#chooser').hidden=!compact;
 $('#viewOptions').innerHTML=compact?group('layout',[['card','Panel'],['context','Project context'],['narrow','Narrow']],layout):tab==='timeline'?group('contrast',[['bands','A · Distinct hues'],['pattern','B · Alternating stripes']],contrast):group('hist',[['all','All history'],['month','Reports · Month'],['year','Reports · Year']],scope.kind||'all');
 $('#extra').innerHTML=(context?b('baseline',contextNative?'Show Roadmap':'Show original Progress'):'')+(tab==='history'?b('trace','Trace a phase edit'):'')+(!compact?b('sample','Load full example','quiet'):'')+b('reset','Reset example','quiet');
 $('#cases').innerHTML=cases.map(([v,n,c],i)=>`<button data-act="case:${v}" class="case" aria-pressed="${demo===v}"><span class="n">0${i+1}</span><span><strong>${n}</strong><small>${c}</small></span></button>`).join('');
 $('#tools2').innerHTML=b('replay',icon('rotate-ccw')+'Replay motion')+b('reverse','Reverse midway','quiet');
 stage.className=context?'context':'';const img=$('#frame img');img.hidden=!context;
 panel.hidden=context&&contextNative;
 frame.style.cssText=`--pw:${layout==='narrow'?333:info.w}px;--ph:${layout==='narrow'?964:info.h}px;--expanded:${info.height}px`;
 if(context){img.src='data:image/png;base64,'+info.image;frame.style.width=info.width+'px';frame.style.height=info.height+'px';panel.style.cssText=`left:${info.x}px;top:${info.y}px;width:${info.w}px;height:${info.h}px`}
 else {panel.style.cssText='';stage.style.height=''}
 panel.className=compact?'':'wide';sizeContext();
 $('figcaption').textContent=context?'Real Electron capture · Files and Tasks are static. '+(contextNative?'Original Project Progress.':'Roadmap is an isolated overlay at the measured bounds.'):compact?(layout==='narrow'?'333 × 964 · Native stacked allocation at 380 px.':'Isolated panel · '+Math.round(info.w)+' × 424 at desktop width.')+' Fictional work. Replay adds sample work if needed.':'Interactive simulation · River transects · 16 Dec 2026. Source destinations and sibling panels are previews.';
 panel.innerHTML=`<header class="panel-header"><div class="panel-header-row">${compact?'<h2 class="panel-identity">'+icon('route')+'Roadmap</h2>':'<nav class="panel-identity switch" aria-label="Expanded panels">'+[['Files','files'],['Tasks','list-todo'],['Roadmap','route']].map(([n,i])=>b('switch:'+n,icon(i)+(n===(sibling||'Roadmap')?n:''),'quiet',`aria-label="${n}" title="${n}" ${n===(sibling||'Roadmap')?'aria-current="true"':''}`)).join('')+'</nav>'}<div class="panel-actions">${sibling?'':ib('plus','plus','Add to Roadmap','aria-expanded="false" aria-haspopup="menu"')}${ib('expand',compact?'maximize-2':'minimize-2',(compact?'Expand':'Collapse')+' Roadmap','aria-expanded="'+!compact+'"')}</div></div><hr class="panel-header-rule"></header><div id="body"></div>`;
 $('#body').innerHTML=sibling?siblingView():compact?small():tab==='timeline'?timeline():historyView();
 $$('.plot,.historypage,.middle').forEach(n=>n.classList.add('scrollport'));
 if($('.plot')){$('.plot').scrollLeft=scrollX0;$('.plot').scrollTop=scrollY0;$('.plot').onscroll=e=>{scrollX0=e.target.scrollLeft;scrollY0=e.target.scrollTop}}
 if($('.historypage')){$('.historypage').scrollTop=scope.top||0;$('.historypage').onscroll=e=>scope.top=e.target.scrollTop}
 guide();
}
function sizeContext(){if(stage.classList.contains('context')&&!$('#lab').hidden){const ratio=Math.min(1,stage.clientWidth/frame.offsetWidth);frame.style.transform='scale('+ratio+')';stage.style.height=Math.ceil(frame.offsetHeight*ratio)+'px'}}
new ResizeObserver(sizeContext).observe(stage);
function siblingView(){return `<div class="middle"><h2>${sibling} · navigation preview</h2><p class="muted">The native host keeps this panel alive. The review only simulates the return.</p>${b('switch:Roadmap','Return to Roadmap')}</div>`}
function small(){
 const open=drawer&&E.length,choice=(kind,title,hint)=>`<button class="start" data-act="new:${kind}"><span class="sign"><i class="symbol ${kind==='milestone'?'diamond':''}"></i></span><span><strong>${title}</strong><span class="sub"><span><em>${hint}</em></span></span></span>${icon('plus')}</button>`;
 const starters='<div class="starters">'+choice('phase','Start a phase','Name a period of work. The end date can wait.')+choice('milestone','Set a milestone','Mark a goal or achievement on the timeline.')+'</div>'+(!E.length?'<p class="invite">Completed tasks, finished Plans and progress reports will appear here automatically.</p>':'');
 const past=[...P.filter(p=>status(p)==='Past'),...M.filter(p=>p.reached!=null)].sort((a,b)=>(a.reached??a.end)-(b.reached??b.end));
 const active=P.filter(p=>status(p)==='Current').sort((a,b)=>b.start-a.start),pending=M.filter(m=>m.reached==null).sort(byStart),future=P.filter(p=>status(p)==='Future').sort(byStart);
 const pin=active[0]||pending[0]||future[0]||past.at(-1),second=[pending[0],active[1],future[0],pending[1],past.at(-1),past.at(-2)].find(x=>x&&x!==pin);
 const picked=[...new Set([pin,second,active[1],future[0],past.at(-1),past.at(-2),pending[1],future[1]].filter(Boolean))].slice(0,5);
 const points=[...past,...active,...[...pending,...future].sort(byStart)].filter(x=>picked.includes(x));
 const shown=points.filter(x=>x===pin||x===second);
 const stops=points.map(p=>{
 const mark=p.kind==='milestone',state=status(p),done=p.reached!=null,current=!mark&&p===active[0],visible=shown.includes(p);
 let caption=mark?(done?'Milestone reached':p.start<today?'Overdue milestone':'Next milestone'):current?'Current phase'+(active.length>1?' · '+active.length+' active':''):state+' phase';
 return `<div class="node ${visible?'':'away'} ${p===shown[0]?'first':''} ${p===shown.at(-1)?'last':''}" ${!visible&&open?'inert':''}><div><button title="${esc(p.name)}" class="point ${past.includes(p)?'old':''} ${current?'current':''}" data-act="${mark?'edit':'phase'}:${p.id}"><span class="sign"><i class="symbol ${mark?'diamond':''} ${done||current?'filled':''}"></i></span><span><small>${caption}</small><b>${esc(p.name)}</b></span><time>${mark?fmt(p.reached??p.start):span(p)}</time></button></div></div>`
 }).join('');
 const rows=E.slice().sort((a,b)=>b.day-a.day).slice(0,4).map(e=>`<button class="workrow" data-act="day:${e.day}" aria-label="${esc(type[e.kind][1]+' · '+e.name+' · '+long(e.day))}">${icon(type[e.kind][0])}<span class="ell">${esc(e.name)}</span><small>${e.day===today?'Today':fmt(e.day)}</small></button>`).join('');
 return `<div class="compact ${open?'shown':''}"><div class="middle">${stops?'<div class="track">'+stops+'</div>':starters}</div>${E.length?'<div class="drawer"><div class="line">'+b('recent',icon('chevron-up')+'Recent work','quiet','aria-controls="latest" aria-expanded="'+!!open+'"')+b('all','All history '+icon('chevron-right'),'quiet')+'</div><div class="reveal" id="latest" '+(open?'':'inert')+'><div>'+rows+'</div></div></div>':''}</div>`
}
function fold(value){
 drawer=value;const box=$('.compact');if(!box||!$('#latest'))return;
 box.classList.toggle('shown',value);$('#latest').inert=!value;$$('.away').forEach(n=>n.inert=value);
 $('[data-act=recent]').setAttribute('aria-expanded',String(value));
}
function cancelTimers(){replay.forEach(clearTimeout);replay=[]}
function play(reverse){
 cancelTimers();contextNative=false;
 if(!E.length){
   const keep={P,M,seq,undo};populate(P.length||M.length?'both':'work');
   P=keep.P;M=keep.M;seq=keep.seq;undo=keep.undo;
 }
 render();fold(false);
 const delay=reverse?82:900;[260,260+delay,750+delay].forEach((ms,i)=>replay.push(setTimeout(()=>fold(i!==1),ms)));
}

let lo,hi,N;
const x=n=>100*(n-lo)/N,loc=(n,z=n)=>'left:'+x(n)+'%;width:'+(100*(z+1-n)/N)+'%';
const monStart=n=>{const v=date(n);v.setUTCDate(1);return v.getTime()/864e5},addMonth=(n,i)=>{const v=date(monStart(n));v.setUTCMonth(v.getUTCMonth()+i);return +v/864e5};
const wk=n=>n-((date(n).getUTCDay()+6)%7);
function range(){
 const a=[today,...P.flatMap(p=>[p.start,p.end??p.start]),...M.map(m=>m.start),...E.map(e=>e.day)];
 if(zoom==='fit'){lo=Math.min(...a)-7;hi=Math.max(...a)+7;if(hi-lo<27){lo-=7;hi+=7}}
 else {const w=+zoom;lo=center-Math.floor(w/2);hi=lo+w-1}
 N=hi-lo+1;
}
const colors=['#b888e4','#67bfb9','#a995ec','#7db5eb','#dda56b','#72bf96'];
function shade(i,pattern=contrast){return '--shade:'+ (pattern==='bands'?colors[i%colors.length]:'#a995ec')+';'+(pattern==='pattern'&&i%2?'background:repeating-linear-gradient(120deg,#a995ec 0 5px,#7057ae 5px 8px);':'')}
function labels(){
 const all=M.filter(m=>m.start>=lo&&m.start<=hi).sort(byStart),ends=[],groups=[];
 const rail=Math.max(700,panel.clientWidth*.83-36),w=Math.min(19,12800/rail);
 for(const m of all){
   const mid=x(m.start+.5),left=Math.max(.2,Math.min(99.8-w,mid-w/2));
   let row=ends.findIndex(r=>r+.75<left);if(row<0)row=ends.length;
   if(row>2||groups.some(g=>g.m.start===m.start)){
     const close=groups.slice().sort((a,b)=>Math.abs(a.mid-mid)-Math.abs(b.mid-mid))[0];close.ids.push(m.id);continue
   }
   ends[row]=left+w;groups.push({row,m,mid,left,ids:[m.id]})
 }
 const html=groups.map(({row,m,mid,left,ids})=>{
 const msg=ids.length>1?ids.length+' milestones':m.name,action=ids.length>1?'cluster:'+ids.join(','):'edit:'+m.id,title=esc(msg+' · '+long(m.start)+(m.reached!=null?' · Reached '+long(m.reached):' · Pending'));
 return `<button class="milestone" style="left:${mid}%" data-act="${action}" ${ids.length===1?'data-drag="mark" data-id="'+m.id+'"':''} title="${title}" aria-label="${title}"><i class="symbol diamond ${m.reached!=null?'filled':''}"></i></button><i class="leader" style="left:${mid}%;height:${row*48+9}px"></i><button class="caption" title="${title}" data-act="${action}" style="top:${34+row*48}px;left:${left}%;width:${w}%">${esc(msg)}</button>`
 }).join('');
 return `<div class="sheetrow"><div class="sectionname">Milestones</div><div class="rail diamonds" style="--mh:${36+Math.max(1,ends.length)*48}px" data-drag="set">${html||b('new:milestone','+ Set a milestone','quiet')}</div></div>`
}
const events=(a,z)=>E.filter(e=>e.day>=a&&e.day<=z).sort((a,b)=>b.day-a.day);
function cell(n,body='',reports=false){
 const list=events(n,n),r=list.find(e=>e.kind==='report'),other=list.some(e=>e.kind!=='report')&&!reports;
 const label=long(n)+' · '+(n>today?'Future':(r?'Report · '+(r.score??'Unrated')+(other?' and other work':''):other?'Work':'No record')+(reports&&!r?' · Log progress':''));
 const score=r?.score||0,foreground=score>=3?($('#theme').value==='Classic Dark'?'#080808':score===4?'white':'#151515'):'var(--ink)';
 return `<button class="histcell ${n>today?'future':r?'report':other?'other':''}" data-day="${n}" title="${esc(label)}" aria-label="${esc(label)}" data-act="${reports?(r?'source:'+r.id:'report:'+n):'day:'+n}" ${n>today?'disabled':''} ${n===today?'aria-current="date"':''} tabindex="${n===today?0:-1}" style="--fill:var(--heat-${score});--fg:${foreground};flex:1">${body}${r?(reports?'':'▤'):''}</button>`
}
function lane(){
 let html='',daily=N<=42;
 if(daily){for(let n=lo;n<=hi;n++)html+=cell(n);if(hi<today)html=html.replace('tabindex="-1"','tabindex="0"')}
 else for(let n=lo;n<=hi;){
 const end=Math.min(hi,N>256?addMonth(n,1)-1:wk(n)+6),list=events(n,end),days=new Set(list.map(e=>e.day)).size,reports=list.filter(e=>e.kind==='report').length;
 const title=long(n)+' – '+long(end)+' · '+days+' recorded days · '+reports+' reports';
 html+=`<button class="histcell ${n>today?'future':''}" style="flex:${end-n+1} 0 0" title="${title}" aria-label="${title}" data-act="bin:${n}:${end}" ${n>today?'disabled':''}>${days?(reports?'▤ ':'')+days:''}</button>`;
 n=end+1
 }
 return '<div class="sheetrow"><button class="sectionname" data-act="all">History '+icon('chevron-right')+'</button><div class="rail historylane">'+html+'</div></div>'
}
function timeline(){
 range();let months='',ticks='',lines='',unit=N<=42?1:N<=256?7:0;
 const pxDay=Math.max(700,panel.clientWidth*.83-36)/N;
 const stepMonths=N<650?1:Math.max(3,3*Math.ceil(N/3000));
 for(let a=monStart(lo);a<=hi;a=addMonth(a,1)){
  if(stepMonths>1&&((date(a).getUTCFullYear()*12+date(a).getUTCMonth())%stepMonths))continue;
  const start=Math.max(lo,a),z=Math.min(hi,addMonth(a,stepMonths)-1),room=(z-start+1)*pxDay;
  const label=unit&&room>=76?month(a):room>=31?fmt(a,{month:'short'}).slice(0,3):'';
  if(!unit&&room>=33)ticks+='<span style="'+loc(start,z)+'">'+date(a).getUTCFullYear()+'</span>';
  months+=`<span title="${month(a)}" style="${loc(start,z)}">${label}</span>`
 }
 for(let n=unit===1?lo:unit===7?wk(lo):monStart(lo);n<=hi;n=unit?n+unit:addMonth(n,stepMonths)){
 if(n<lo)continue;
 const dateLabel=unit?date(n).getUTCDate():fmt(n,{month:'short'}),wid=100*(unit||28)/N;
 if(unit)ticks+=`<button class="${n===today?'now':''}" style="left:${x(n+.5)-wid/2}%;width:${wid}%" data-act="${n<=today?'day':'newmark'}:${n}" title="${long(n)}">${dateLabel}</button>`;
 lines+='<i style="left:'+x(n)+'%"></i>'
 }
 const nav=ib('shift:-1','chevron-left','Earlier')+ib('shift:1','chevron-right','Later')+b('today','Today','quiet');
 const rows=P.slice().sort(byStart).map(p=>{
 const a=Math.max(lo,p.start),z=Math.min(hi,p.end??hi),st=status(p),title=esc(p.name+' · '+long(p.start)+' – '+(p.end==null?'Open':long(p.end)));
 return `<div class="sheetrow"><button class="name" title="${title}" data-act="phase:${p.id}"><span>${esc(p.name)}</span><small>${st}${p.end==null?' · Open':''} · ${records(E.filter(e=>inside(e,p)).length)}</small></button><div class="rail">${a<=z?`<button class="phasebar ${st.toLowerCase()} ${p.end==null?'open':''}" data-act="edit:${p.id}" data-drag="bar" data-id="${p.id}" style="${loc(a,z)};min-width:5px" aria-label="Edit ${title}" title="${title}"><i class="strip" style="${shade(p.id-1)}"></i>${p.start>=lo?'<i class="edge" data-edge="start"></i>':''}${p.end==null||p.end<=hi?'<i class="edge end" data-edge="end"></i>':''}</button>`:b('jump:'+p.id,p.start>hi?'Later →':'← Earlier','quiet')}</div></div>`
 }).join('');
 return `<div class="line bar"><div class="row">${nav}<b>${long(lo)} – ${long(hi)}</b></div><div class="tools"><select id="scale" aria-label="Time scale">${[['fit','Entire project'],['28','4 weeks'],['35','5 weeks'],['84','12 weeks'],['365','1 year'],['1095','3 years']].map(([v,n])=>'<option value="'+v+'" '+(zoom===v?'selected':'')+'>'+n+'</option>').join('')}</select>${b('all','All history '+icon('chevron-right'))}</div></div>
 <div class="plot" tabindex="0" aria-label="Scrollable timeline"><div class="sheet"><div class="lines">${lines}</div>
 <div class="sheetrow header"><div class="sectionname">${b('new:milestone','+ Milestone','quiet')}</div><div class="rail"><div class="ticks">${months}</div><div class="ticks">${ticks}</div></div></div>
 ${labels()}<div class="sheetrow section"><div>Phases</div><div></div></div>${rows}
 <div class="sheetrow"><div>${b('new:phase','+ Phase','quiet')}</div><div class="rail dragarea" data-drag="range"><span class="placeholder">Drag to draw a phase</span></div></div>
 ${lane()}${today>=lo&&today<=hi?'<div class="lines" style="z-index:1"><div class="today" style="left:'+x(today+.5)+'%"></div></div>':''}</div></div>
 <div class="legend"><span><i class="symbol diamond filled" style="background:var(--accent-indicator)"></i>Reached</span><span><i class="symbol diamond" style="background:none"></i>Pending</span>${N<=42?'<span>▤ Report · green by rating</span><span>● Other work</span><span><i></i>Quiet</span><span><i style="opacity:.4"></i>Future</span>':'<span>Numbers count recorded days per '+(N>256?'month':'week')+' · ▤ includes a report</span>'}<span style="color:var(--accent-text)">│ Today · 16 Dec</span></div>`
}
function saveAnchor(){const v=document.activeElement;return v?.dataset.act||''}
function refocus(act){if(!act)return;const t=$$('[data-act]').find(n=>n.dataset.act===act&&!n.closest('[hidden],[inert]'));(t||$('[data-act=expand]'))?.focus({preventScroll:true})}
function visit(s,origin){
 if(tab==='history'){back.push({...scope,focus:origin||saveAnchor(),top:$('.historypage')?.scrollTop||0})}
 else {previous=tab;lastTrigger=origin||saveAnchor();back=[]}
 scope=s;tab='history';sibling=null;render();$('[data-act=back]').focus({preventScroll:true});$('#labbar').scrollIntoView({block:'nearest'});
}
function ret(){if(back.length){scope=back.pop();render();refocus(scope.focus)}
 else {tab=previous;render();refocus(lastTrigger)}}
function eventsList(list,dates=true){
 if(!list.length)return '<p class="muted">No records here. Unrecorded work may still have happened.</p>';
 let last;return list.map(e=>{const h=dates&&last!==e.day?'<h3>'+b('day:'+e.day,long(e.day)+' '+icon('chevron-right'),'quiet inline')+'</h3>':'';last=e.day;
 return h+`<div class="event line"><div class="row" style="flex:1">${icon(type[e.kind][0])}<div class="copy"><small>${type[e.kind][1]}${e.kind==='report'?' · '+(e.score??'Unrated'):''}</small><div>${esc(e.name)}</div><small>${esc(e.detail)}</small></div></div>${e.kind==='report'?b('edit:'+e.id,'Edit','quiet'):''}${e.detail.includes('unavailable')?'<small>No live source</small>':b('source:'+e.id,e.kind==='report'?'View':'Open','quiet')}</div>`}).join('')
}
function field(key,title,n,optional=false,max=''){return `<label>${title}<input type="date" name="${key}" ${optional?'':'required'} value="${n==null?'':iso(n)}" ${max?'max="'+max+'"':''}></label>`}
function grid(a,reports=false,year=false){
 const offset=a-wk(a),z=year?d(iso(a).slice(0,4)+'-12-31'):addMonth(a,1)-1;
 let html=year?'':'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(n=>'<small>'+n+'</small>').join('');
 html+='<i></i>'.repeat(offset);
 for(let i=a;i<=z;i++)html+=cell(i,year?'':date(i).getUTCDate(),reports);
 if(today>z)html=html.replace('tabindex="-1"','tabindex="0"');
 if(!year)return '<div class="month">'+html+'</div>';
 const cols=Math.ceil((offset+z-a+1)/7),width=cols*14;
 const labels=Array.from({length:12},(_,i)=>{const n=addMonth(a,i);return '<small style="left:'+Math.floor((offset+n-a)/7)*14+'px">'+fmt(n,{month:'short'})+'</small>'}).join('');
 return `<div class="annual scrollport"><div style="width:${width+34}px"><div class="monthnames">${labels}</div><div class="weekdaynames">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(s=>'<small>'+s+'</small>').join('')}</div><div class="year" style="grid-template-columns:repeat(${cols},14px)">${html}</div></div></div>`
}
function historyView(){
 let {kind='all',n=today,id}=scope,p=find(id),a=monStart(n),end=addMonth(a,1)-1;
 const top=b('back',icon('arrow-left')+'Back','quiet'),report=b('report:'+Math.min(today,n),'Log progress');
 let body='',head='All history',actions=report;
 if(kind==='phase'&&p){
 const list=E.filter(e=>inside(e,p)).sort((a,b)=>b.day-a.day);
 head=esc(p.name);actions=b('edit:'+id,icon('pencil')+'Edit phase')+(status(p)==='Current'&&p.end!==today?b('finish:'+id,'Finish today'):'')+b('next:'+id,'Start next phase');
 body=`<p>${long(p.start)} – ${p.end==null?'Open':long(p.end)} · ${records(list.length)} during this phase</p><p class="muted">Dates determine this view. Editing a boundary never moves a task, Plan or milestone.</p>${eventsList(list)}`
 } else if(kind==='day'){
 head=long(n);const list=events(n,n),r=list.find(e=>e.kind==='report');
 actions=b('fromday:'+n,'Start a phase here')+(r?b('source:'+r.id,'View report'):report);
 body='<p class="muted">'+(P.filter(p=>n>=p.start&&n<=(p.end??Infinity)).map(p=>esc(p.name)).join(' · ')||'Outside any phase')+'</p>'+eventsList(list,false)
 }else if(kind==='month'||kind==='year'){
 const annual=kind==='year';if(annual){a=d(iso(n).slice(0,4)+'-01-01');end=addMonth(a,12)-1}
 const reports=events(a,end).filter(e=>e.kind==='report');
 head='Reports · '+(annual?date(a).getUTCFullYear():month(a));
 actions=ib('period:-1','chevron-left','Previous period')+ib('period:1','chevron-right','Next period',end>=today?'disabled':'')+report;
 const cal=grid(a,true,annual)+'<p>'+reports.length+' report'+(reports.length===1?'':'s')+' in '+(annual?date(a).getUTCFullYear():month(a))+'</p><p class="muted">Green shows positive ratings. A 0 or an unrated report still appears in the list. Select an elapsed blank day to log progress.</p>';
 body=annual?cal+eventsList(reports):'<div class="historygrid"><div>'+cal+'</div><div>'+eventsList(reports)+'</div></div>';
 }else{
 const first=scope.start??today-9,last=scope.end??today-4;
 const list=events(-Infinity,today),unplanned=list.filter(e=>!P.some(p=>inside(e,p)));
 head='All history · '+records(list.length);
 body=`<div class="historygrid"><div><div class="line">${ib('period:-1','chevron-left','Previous month')}<b>${month(a)}</b>${ib('period:1','chevron-right','Next month',end>=today?'disabled':'')}</div>${grid(a)}
 <p class="muted">▤ Report &nbsp; ● Other work &nbsp; · &nbsp; A blank elapsed day can still be reported.</p>${b('hist:month','Reports · Month')+b('hist:year','Year','quiet')}<p>${records(unplanned.length)} outside phases</p>
 <p class="muted">This example includes only dated entries. A finished Plan with an uncertain day stays in Plan history.</p></div>
 <div><form class="fromto" id="rangeform">${field('a','From',first)}${field('z','Through',last)}<button class="button" type="submit">Create phase</button></form>
 ${eventsList(list)}</div></div>`
 }
 return `<div class="line bar"><div class="row">${top}<h2 class="type-panel" style="overflow-wrap:anywhere">${head}</h2></div><div class="tools">${actions}</div></div><div class="historypage">${body}</div>`
}

function clearUndo(){clearTimeout(clock);undo=null;$('.toast').hidden=true}
function checkpoint(){clearUndo();undo=structuredClone({P,M,E,drawer,scope,back,tab,previous,lastTrigger,zoom,center,scrollX0,scrollY0})}
function notify(text,allow=true){const t=$('.toast');clearTimeout(clock);t.hidden=false;t.innerHTML='<span>'+esc(text)+'</span>'+(allow&&undo?b('undo','Undo','quiet'):'')+ib('dismiss','x','Dismiss');clock=setTimeout(()=>{t.hidden=true},8500)}
function change(msg,act){render();refocus(act||'expand');notify(msg)}
function show(title,body,form=false){
 if(modal.open)modal.close();
 modal.innerHTML='<div class="line"><h2 id="modalname">'+esc(title)+'</h2>'+ib('close','x','Close')+'</div>'+body;
 modal.setAttribute('aria-labelledby','modalname');modal.showModal();
 if(form)modal.querySelector('[name=name]')?.focus()
}
function trace(){
 const rows=[
 ['7 Dec','T17/S1 · Pack kit',7],
 ['8 Dec','T17/S2 · Check route',8],
 ['9 Dec','T17 · Walk route',9],
 ['10 Dec','Report · Filed 16 Dec',10],
 ['11 Dec','No record',11],
 ['12 Dec','O9 · Finished Plan',12]
 ];
 const table=`<div class="tracegrid"><b>Dec 2026</b><b>Quay evidence</b><b>End on 9th</b><b>End on 12th</b>${rows.map(([label,entry,n])=>`<span>${label}</span><span>${entry}</span><span>${n<10?'Fieldwork':n===10?'Outside':n===11?'—':'Analysis'}</span><span class="${n===10||n===12?'added':''}">${n===11?'—':n===12?'Fieldwork + Analysis':'Fieldwork'}</span>`).join('')}<b>Total</b><b>5 records</b><b>3 + 1 in phases</b><b>5 + 1 in phases</b></div>`;
 show('Extend Fieldwork by three days',`<p>Quay · A separate worked example using the proposed Plan fields. Analysis starts on 12 December.</p>${table}<p>The backdated report enters Fieldwork on its report date. The 11th stays quiet. Both phases show the same Plan on the 12th. The project still has <strong>five distinct records</strong>.</p><p class="muted"><strong>With current data, only four are certain.</strong> The shared Plan’s captured task route points to Research. Quay’s ownership cannot be proved from that path. Exclude it from both phase counts until the writer records the owner and local finish day.</p><div class="line end">${b('traceproof','Read the source analysis')+b('close','Return','primary')}</div>`);
 modal.classList.add('trace')
}
modal.addEventListener('close',()=>{if(!modal.open)modal.classList.remove('trace')});
function source(e){
 if(!e)return;let r=e.kind==='report';
 show(r?'Progress report':type[e.kind][1],`<p class="muted">River transects · ${long(e.day)}</p><p><strong>${esc(e.name)}</strong></p><p>${esc(e.detail)}</p>${r?'<p>Rating · '+(e.score??'Unrated')+'</p><details><summary>View work done</summary><p>Report evidence is separate from the live timeline. No evidence snapshot is simulated for this entry.</p></details>':'<p class="muted">Simulated source preview. In Itacan, recheck the original ID and current permission before opening this item.</p>'}<div class="line end">${r?b('edit:'+e.id,'Edit progress'):''}${b('close','Return','primary')}</div>`)
}
let draft;
function edit(kind,item={},a=today,z=null,from='',prevId){
 if(kind==='report'&&!item.id)item=E.find(e=>e.kind==='report'&&e.day===a)||{};
 const r=kind==='report',ph=kind==='phase',id=item.id,title=r?id?'Edit progress':'Log progress':(id?'Edit ':'New ')+kind;
 draft={kind,id,from,prevId};
 const days=r?field('a','Report date',item.day??a,false,iso(today)):ph?field('a','Start',item.start??a)+field('z','End (optional)',item.end??z,true):field('a','Target',item.start??a)+field('z','Reached on (optional)',item.reached,true,iso(today));
 const desc=r?'River transects · Choose a rating or write a reflection.':ph?'Existing work appears automatically for the selected dates.':'Keep the original target when recording an achievement.';
 const rating=['No work','Showed up','Clearly advanced','A few substantive advances','Many substantive advances or one major advance'];
 show(title,`<p class="muted">${desc}</p><form id="editform">${r?`<label>Reflection<textarea name="name" rows="3" maxlength="1000">${esc(item.summary??(item.score!=null&&item.name==='No reflection'?'':item.name))}</textarea></label><label>Rating<select name="score"><option value="">Unrated</option>${rating.map((v,i)=>'<option value="'+i+'" '+(item.score===i?'selected':'')+'>'+i+' · '+v+'</option>').join('')}</select></label>`:`<label>${ph?'Phase':'Milestone'} name<input name="name" required value="${esc(item.name)}" placeholder="${ph?'Winter fieldwork':'Field notes ready'}"></label>`}<div class="dates row">${days}</div>
 ${ph&&prevId?'<label class="row"><input type="checkbox" name="finish" checked> End '+esc(find(prevId).name)+' the day before, or the same day if it just started</label>':''}
 <div role="alert" style="color:var(--error)"></div><div class="line end">${id?b('remove:'+id,'Remove','destructive-entry'):''}${b('close','Cancel')}<button class="button primary" type="submit">${id||r?'Save':'Create'}</button></div></form>`,true);
 if(r&&id)$('#editform [name=a]').readOnly=true;
 if(r&&!id)$('#editform [name=a]').onchange=e=>{const n=d(e.target.value),other=E.find(v=>v.kind==='report'&&v.day===n);if(other){$('#editform [role=alert]').innerHTML='There is already a report on this day. '+b('edit:'+other.id,'View existing report')}else $('#editform [role=alert]').textContent=''}
}
function remove(id,confirmed=false){
 const p=find(id);if(!p)return;
 if(!confirmed){show('Remove '+p.kind+'?',`<p>${esc(p.name)}</p><p>${p.kind==='phase'?'All recorded work and independent milestones stay in place.':'No other record will change.'}</p><div class="line end">${b('close','Cancel')}${b('confirm:'+p.id,'Remove','destructive-confirmation')}</div>`);return}
 checkpoint();P=P.filter(x=>x!==p);E=E.filter(x=>x!==p);M=M.filter(x=>x!==p);modal.close();
 if(scope.id===p.id){back=[];scope={};tab='panel';drawer=!!E.length}
 change('Removed '+p.kind+'. Other records are unchanged.')
}
document.addEventListener('submit',ev=>{
 ev.preventDefault();const f=new FormData(ev.target),a=d(f.get('a')),z=f.get('z')?d(f.get('z')):null;
 if(ev.target.id==='rangeform'){if(a>z)return notify('Choose an end on or after the start.',false);return edit('phase',{},a,z,'range')}
 const name=f.get('name').trim(),{kind,id,from,prevId}=draft,r=kind==='report',score=f.get('score')===''?null:Number(f.get('score'));
 const fail=m=>$('#editform [role=alert]').textContent=m;
 if(r&&!name&&score===null){if(id)return remove(id);return fail('Choose a rating or write a reflection.')}
 if(!r&&!name)return fail('Enter a name.');
 if(kind==='phase'&&z!=null&&z<a)return fail('End must be on or after Start.');
 if(prevId&&f.has('finish')&&find(prevId).start>a)return fail('The next phase starts before the current one.');
 if(r&&E.some(e=>e.kind==='report'&&e.day===a&&e.id!==id))return fail('Open the existing report for this date.');
 checkpoint();const v={kind,id:id??++seq,name:name||'No reflection'};
 if(r)Object.assign(v,{day:a,score,summary:name,detail:'Recorded 16 Dec for '+fmt(a)});
 else Object.assign(v,{start:a},kind==='phase'?{end:z}:{reached:z});
 if(id)Object.assign(find(id),v);else (r?E:kind==='phase'?P:M).push(v);
 if(prevId&&f.has('finish'))find(prevId).end=Math.max(find(prevId).start,a-1);
 modal.close();
 if(!id&&['range','day'].includes(from)){visit({kind:'phase',id:v.id});return notify('Phase created with '+E.filter(e=>inside(e,v)).length+' existing records.')}
 if(tab==='timeline'&&zoom!=='fit'&&(a<lo||a>hi))center=a;
 if(tab==='panel'&&!id&&r&&E.length===1)drawer=true;
 if(tab==='history'&&from==='next')scope={kind:'phase',id:v.id};
 change(r?'Report saved for '+long(a):kind==='phase'?'Phase saved · '+records(E.filter(e=>inside(e,v)).length)+' in range':'Milestone saved',r?'recent':(kind==='phase'&&tab==='panel'?'phase:':'edit:')+v.id)
});
function guide(){
 const g=(title,t,a,l)=>'<div class="guide"><h3>'+title+'</h3><p>'+t+'</p>'+b(a,l,'quiet inline')+'</div>';
 $('#guide').innerHTML='<div class="guides">'+(tab==='panel'?
 g('Start now','Choose Start a phase, name it and press Enter. Today is set. Open the phase to finish it or start its successor.','try:start','Try an open phase →')+
 g('Return after a month','Work only opens with recent records visible. The drawer moves vertically. Try reversing it, then use All history to name a stretch of work.','try:work','Show work only →')+
 g('One item is enough','A lone milestone replaces both starters. Log the first report from + to bring in Recent work.','try:one','Try a single milestone →'):
 tab==='timeline'?
 g('Plan ahead','Drag on the empty phase lane, then enter a name. Click the milestone lane on a date. Drag a bar, either edge or a diamond for a live date. Escape cancels. Undo reverses the last saved change.','try:crowd','Try overlapping phases and labels →')+
 g('Inspect the record','Phase names open dated work. Bars and diamonds open precise fields with Enter. Select a weekly or monthly History cell to see every day in that period. Select a day for its details.','try:years','Inspect three years →')+
 g('Navigate','Use Earlier, Later and Today, or pan with the horizontal scrollbar. On a narrow chart, scroll across the sheet. Use + for keyboard creation. Escape returns to the panel.','pick:05','Compare the two bar styles →'):
 g('Organize the past','Enter two dates in All history, choose Create phase, name it and press Enter. Or open one day and choose Start a phase here.','try:range','Try 7–12 December →')+
 g('Report a quiet day','Select 13 December and Log progress, or click it in Reports. Save a rating, a reflection or both. Unrated reports count.','try:quiet','Open 13 December →')+
 g('Revise the range','Open the only phase, change its start to 10 December and save. Remove it and the same records remain. Open any source preview and return to check your place.','try:last','Review the last phase →'))+'</div>'
}

function menuClose(focus=false){$('.menu')?.remove();const add=$('[data-act=plus]');add?.setAttribute('aria-expanded','false');if(focus)add?.focus()}
function menuOpen(){
 if($('.menu'))return menuClose(true);
 const list=document.createElement('div');list.className='menu';list.setAttribute('role','menu');list.setAttribute('aria-label','Roadmap actions');
 list.innerHTML=[['phase','New phase','calendar-range'],['milestone','New milestone','diamond'],['report','Log progress','clipboard-check']].map(([v,n,i])=>b('new:'+v,icon(i)+n,'quiet','role="menuitem"')).join('');
 panel.append(list);$('[data-act=plus]').setAttribute('aria-expanded','true');list.firstElementChild.focus()
}
let swallow=0;
document.addEventListener('click',ev=>{
 const t=ev.target.closest('[data-act]');if(!t){if(!ev.target.closest('.menu'))menuClose();return}
 if(Date.now()<swallow&&ev.detail&&t.closest('.plot'))return;
 const [a,v,w]=t.dataset.act.split(':'),id=+v,p=find(v);cancelTimers();if(a!=='plus')menuClose(!!t.closest('.menu'));
 switch(a){
 case 'go':return go(v,(['timeline','history'].includes(v)&&!P.length&&!M.length&&!E.length&&!undo)?'both':null);
 case 'layout':layout=v;contextNative=false;break;
 case 'baseline':contextNative=!contextNative;break;
 case 'case':contextNative=false;populate(v);break;
 case 'replay':case 'reverse':return play(a==='reverse');
 case 'contrast':contrast=v;break;
 case 'reset':case 'sample':contextNative=false;populate(a==='sample'?'both':demo);break;
 case 'recent':return fold(!drawer);
 case 'plus':return menuOpen();
 case 'all':return visit({});
 case 'day':return visit({kind:'day',n:id});
 case 'phase':return visit({kind:'phase',id});
 case 'hist':scope={kind:v,n:Math.min(today,scope.n||today)};back=[];break;
 case 'period':if(id<0&&date(scope.n??today).getUTCFullYear()===1&&(scope.kind==='year'||date(scope.n??today).getUTCMonth()===0))return;scope.n=Math.min(today,addMonth(scope.n??today,id*(scope.kind==='year'?12:1)));scope.top=0;break;
 case 'back':return ret();
 case 'expand':sibling=null;tab=tab==='panel'?'timeline':'panel';render();refocus('expand');return;
 case 'switch':sibling=v==='Roadmap'?null:v;break;
 case 'trace':return trace();
 case 'traceproof':modal.close();doc='History';go('evidence');return $('#example').scrollIntoView();
 case 'source':return source(p);
 case 'new':return edit(v);
 case 'newmark':return edit('milestone',{},id);
 case 'edit':return edit(p.kind,p);
 case 'fromday':return edit('phase',{},id,null,'day');
 case 'next':return edit('phase',{},p.end!=null&&p.end<today?today:Math.max(today,p.start),null,'next',p.end==null||p.end>=today?p.id:null);
 case 'finish':checkpoint();p.end=today;return change('Phase finished today.','back');
 case 'report':return edit('report',{},id);
 case 'close':return modal.close();
 case 'remove':case 'confirm':return remove(id,a==='confirm');
 case 'cluster':return show('Milestones',v.split(',').map(id=>b('edit:'+id,esc(find(id).name)+' · '+long(find(id).start),'quiet')).join('<br>'));
 case 'undo':if(!undo)return;({P,M,E,drawer,scope,back,tab,previous,lastTrigger,zoom,center,scrollX0,scrollY0}=undo);clearUndo();render();refocus('expand');return;
 case 'dismiss':$('.toast').hidden=true;return;
 case 'shift':center=Math.floor((lo+hi)/2)+id*Math.max(1,Math.floor(N/2));if(zoom==='fit')zoom=N<=42?'28':N<=150?'84':N<=600?'365':'1095';scrollX0=0;break;
 case 'today':center=today;if(zoom==='fit')zoom='84';scrollX0=0;render();if($('.plot'))$('.plot').scrollLeft=($('.plot').scrollWidth-$('.plot').clientWidth)/2;return refocus('today');
 case 'bin':zoom=Number(w)-id>=28?'35':'28';center=Math.floor((id+Number(w))/2);scrollX0=0;break;
 case 'jump':center=p.start;zoom='84';break;
 case 'license':return show('Lucide icons','<pre>'+esc(license)+'</pre>');
 case 'doc':doc=v;showDoc();return window.scrollTo(0,0);
 case 'evidence':doc=v;go('evidence');if(w)document.getElementById(w)?.scrollIntoView();return;
 case 'pick':go('choices');return $('#rm'+v).scrollIntoView({block:'center'});
 case 'copy':return copy();
 case 'clear':answers={};return drawDecisions();
 case 'try':{
   if(v==='start')return go('panel','empty');
   if(v==='work')return go('panel','work');
   if(v==='one'){populate('structure');P=[];M=[M[3]];return go('panel')}
   if(v==='crowd'){populate('both');M.push(...Array.from({length:6},(_,i)=>({id:31+i,kind:'milestone',name:'Review station '+(i+1),start:today+9+i})));P.push({id:9,kind:'phase',name:'A long overlapping phase for comparing winter water levels with historical measurements',start:today-3,end:null});return go('timeline')}
   if(v==='years'){populate('both');zoom='1095';return go('timeline')}
   if(v==='range'||v==='quiet'){populate('work');go('history');scope=v==='range'?{start:today-9,end:today-4}:{kind:'day',n:today-3};render();return}
   if(v==='last'){populate('both');P=[P[2]];M=[];go('panel');return visit({kind:'phase',id:3})}
   if(v==='motion'){populate('both');go('panel');return play(false)}
   if(v==='pattern'||v==='bands'){contrast=v;return go('timeline','both')}
   return go('timeline','both')
 }
 }
 render();refocus(t.dataset.act)
});
document.addEventListener('change',ev=>{
 const t=ev.target;
 if(t.name?.startsWith('rm')){answers[t.name]=t.value;refreshSummary();return}
 if(t.id==='scale'){center=zoom==='fit'?today:Math.floor((lo+hi)/2);zoom=t.value;scrollX0=0;render();$('#scale').focus({preventScroll:true});return}
 if(!['theme','density','reduce'].includes(t.id))return;
 root.dataset.theme=$('#theme').value;root.dataset.scheme=root.dataset.theme.endsWith('Dark')?'dark':'light';root.dataset.density=$('#density').value;root.dataset.motion=$('#reduce').checked?'Reduced':'System';
 if(t.id!=='reduce')render()
});
function dragDay(ev){const box=drag.rail.getBoundingClientRect();return Math.max(lo,Math.min(hi,lo+Math.floor((ev.clientX-box.left)*N/box.width)))}
function stopDrag(){
 const old=drag;drag=null;if(!old)return;
 old.obj.releasePointerCapture?.(old.pid);old.rail.classList.remove('dragging');$('.ghost')?.remove();$('#feedback')?.remove();
 if(old.moved)swallow=Date.now()+250
}
document.addEventListener('pointerdown',ev=>{
 const obj=ev.target.closest('[data-drag]');if(!obj||ev.button!==0||drag||ev.target.closest('button:not([data-drag])'))return;
 const rail=obj.closest('.rail'),p=find(obj.dataset.id);
 drag={pid:ev.pointerId,obj,rail,p,kind:ev.target.dataset.edge||obj.dataset.drag,x:ev.clientX,y:ev.clientY};
 drag.origin=dragDay(ev);obj.setPointerCapture(ev.pointerId)
});
document.addEventListener('pointermove',ev=>{
 const t=drag;if(!t||t.pid!==ev.pointerId)return;const {p,origin,kind,rail}=t;
 if(!t.moved&&Math.hypot(ev.clientX-t.x,ev.clientY-t.y)<5)return;
 if(kind==='set'){t.moved=true;return}
 t.moved=true;let n=dragDay(ev),delta=n-origin;
 if(!$('.ghost')){rail.classList.add('dragging');rail.insertAdjacentHTML('beforeend','<i class="ghost"></i>');document.body.insertAdjacentHTML('beforeend','<div id="feedback"></div>')}
 let a=p?.start??Math.min(origin,n),z=p?p.end:Math.max(origin,n);
 if(kind==='start')a=Math.min(n,z??hi);
 if(kind==='end')z=Math.max(n,a);
 if(kind==='bar'||kind==='mark'){a+=delta;if(z!=null)z+=delta}
 t.a=a;t.z=z;
 $('.ghost').style.cssText=loc(Math.max(lo,a),Math.min(hi,kind==='mark'?a:z??hi));
 const tip=$('#feedback');tip.textContent=long(a)+(kind==='mark'?'':' – '+(z==null?'Open':long(z)));
 tip.style.left=Math.max(2,Math.min(ev.clientX+10,innerWidth-tip.offsetWidth-5))+'px';tip.style.top=Math.max(0,ev.clientY-45)+'px';
});
document.addEventListener('pointerup',ev=>{
 const t=drag;if(!t||t.pid!==ev.pointerId)return;stopDrag();
 if(t.kind==='set'){if(!t.moved)edit('milestone',{},t.origin);return}
 if(t.kind==='range')return edit('phase',{},t.a??t.origin,t.z??t.origin);
 if(!t.moved)return;
 checkpoint();t.p.start=t.a;if(t.p.kind==='phase')t.p.end=t.z;change('Updated '+t.p.kind+' · '+long(t.a),'edit:'+t.p.id)
});
document.addEventListener('lostpointercapture',ev=>{if(drag?.pid===ev.pointerId&&ev.target===drag.obj)stopDrag()});document.addEventListener('pointercancel',stopDrag);window.addEventListener('blur',stopDrag);
document.addEventListener('keydown',ev=>{
 if(modal.open)return;const key=ev.key,t=ev.target;
 if(key==='Escape'){
 if(drag){ev.preventDefault();return stopDrag()}
 if($('.menu'))return menuClose(true);
 if(tab==='history'&&!sibling)return ret();
 if(tab==='timeline'||sibling){sibling=null;tab='panel';render();refocus('expand')}return}
 if((ev.ctrlKey||ev.metaKey)&&key.toLowerCase()==='z'&&undo&&!t.matches('input,textarea,select')&&!$('#lab').hidden){ev.preventDefault();$('.toast [data-act=undo]')?.click();return}
 const menu=t.closest('.menu,.switch');
 if(menu&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(key)){
 ev.preventDefault();const items=[...menu.querySelectorAll('button')],i=items.indexOf(t);
 items[key==='Home'?0:key==='End'?items.length-1:(i+(['ArrowUp','ArrowLeft'].includes(key)?-1:1)+items.length)%items.length].focus();return
 }
 const cells=t.closest('.month,.year,.historylane');
 if(cells&&key.startsWith('Arrow')){
 ev.preventDefault();const year=cells.classList.contains('year'),hor=year?7:1,ver=year?1:7,delta={ArrowLeft:-hor,ArrowRight:hor,ArrowUp:-ver,ArrowDown:ver}[key];
 const dest=cells.querySelector('[data-day="'+(+t.dataset.day+delta)+'"]:enabled');
 if(dest){t.tabIndex=-1;dest.tabIndex=0;dest.focus()}return
 }
});

const questions=[
 ['How should Recent work open?', ['Open with work alone. Start closed with structure. Remember changes for this visit.','Always start closed.','Remember the last position per Project across restarts.'],0,'People returning without a plan see their work immediately. A structured project keeps a broader view. Remembering across launches can hide new work.','RM-02','Findings:compact-and-expanded','work','Work only'],
 ['Which points stay in the compact panel?', ['Up to five fixed points. Keep the latest current phase and next pending milestone when open.','Scroll the full sequence around Today.'],0,'A fixed view keeps the two anchors in place. Earlier items and extra current phases require expansion. Show the number active and give overdue targets priority.','RM-03','Sources:obsidian-hub','crowd','Overlaps and crowding'],
 ['What happens to an open phase when another starts?', ['Allow overlap. Offer to close the previous phase only through Start next phase.','Prompt about every overlap before saving.'],0,'Independent work can run concurrently. A shortcut closes one previous phase with an explicit, reversible choice. A general warning interrupts legitimate overlaps.','RM-08','History:example','last','Try the handoff'],
 ['Does reaching a milestone keep the target?', ['Keep the target and an optional actual day.','Keep a target and a reached flag only.'],0,'A separate day supports late achievements. Existing reached flags have no proven day. Keep the diamond on its target and show the actual day in detail.','Independent','Sources:standalone-itacan','timeline','Open Route approved'],
 ['How should adjacent phases differ?', ['Stable distinct hues, status in text and a current outline.','A common hue with alternating striped bars and status text.'],0,'Hues are easy to scan. Stripes add texture in low color contrast. The labeled rows carry meaning in either case. Compare Data analysis and Writing and review.','Independent','Findings:compact-and-expanded','bands','Interactive timeline'],
 ['What should the first expanded view show?', ['Fit the project, aggregate long spans and drill to days.','Open near Today at twelve weeks. Keep Entire project one click away.'],0,'Fit shows the whole story. Short phases need a closer look over years. A rolling window favors near-term edits.','RM-07','Findings:compact-and-expanded','years','Three-year overview'],
 ['How should the History row describe activity?', ['Report glyph with rating color, neutral work dot, recorded-day counts at wider scales.','Neutral recorded days only. Reserve rating colors for Reports.'],0,'The glyph separates unrated and zero reports from quiet days. A neutral strip is calmer but hides whether a report exists. Count a day once even if several things happened.','RM-09','Capabilities:reports','quiet','Quiet-day reporting'],
 ['Which reversed completions should be visible?', ['Match report eligibility. Keep later-day reversals labeled and omit same-day corrections.','Show every preserved completion with its reversal label.','Show only completions still in force.'],0,'Matches the reporting rule but differs from Settings History. Re-completion stays a new occurrence. A parent and step are distinct records, never two completed tasks.','Independent','History:dates-and-reopening','range','See a reopened task'],
 ['What belongs in the dated Project record?', ['Use only attributable, dated facts. Keep uncertain Plans in permitted Plan history.','Also show an undated section for safely attributable older Plans.'],0,'The first choice leaves visible gaps. The second restores discoverability but needs a separate list. Neither guesses a day, discloses mixed Plan details or counts scheduling as work.','RM-08','Capabilities:finished-plans','range','See the coverage note'],
 ['Where should Project reporting remain visible?', ['All history → Reports, plus Log progress and the global shortcut.','Also show this month’s report count next to Recent work when space permits.'],0,'The first route preserves the centered invitation. The heatmap and count move off the dashboard. The second gives earlier feedback but squeezes the drawer header.','RM-01 and RM-07','Capabilities:project-controls','motion','Check the disclosure']
];
let answers={};
function mini(i){
 if(i===6)return '<div class="mini">'+['A · Report detail','B · Neutral days'].map((name,k)=>'<div class="sample"><b>'+name+'</b><div class="row">'+['Quiet','Work','Rated 3','Unrated','Future'].map((v,i)=>'<div style="width:54px;text-align:center"><span class="histcell '+(i===4?'future':'')+'" style="'+(!k&&i===2?'background:var(--heat-3);color:#111':'')+'">'+([0,4].includes(i)?'':i===1||k?'●':'▤')+'</span>'+v+'</div>').join('')+'</div></div>').join('')+'</div>';
 if(i===4)return '<div class="mini">'+['dark','light'].flatMap(t=>['bands','pattern'].map(k=>`<div class="sample" style="--panel:${t==='dark'?'#282828':'#f6f6f6'};--ink:${t==='dark'?'#e0e0e0':'#222'}"><b>Classic ${t} · ${k==='bands'?'A':'B'}</b><div class="minirow">Analysis<i class="strip" style="${shade(3,k)}"></i></div><div class="minirow">Writing<i class="strip" style="${shade(4,k)}"></i></div><span>Future · Jan and Feb 2027</span></div>`)).join('')+'</div>';
 const labels=[
 ['A · Work only ⌄','16 Dec   ✓ Check the downstream gauge','B · Recent work ⌃','All history →'],
 ['A · Current + next','● Winter fieldwork ─ ◇ Field notes ready','B · Scroll','↕ Earlier and later points'],
 ['A · Concurrent','1 Dec → open   /   16 Dec → open','A · Handoff','1–15 Dec   /   16 Dec → open'],
 ['A · Route approved','◆ Target 28 Sep · Reached 29 Sep','B · Route approved','◆ 28 Sep · Reached'],
 null,
 ['A · Entire project','Sep ─ Oct ─ Nov ─ Dec ─ Jan ─ Feb','B · Twelve weeks','Nov ─ Dec │ Today ─ Jan'],
 ['A · Rating colors','▤ 15 Dec   ·   ● 16 Dec   ·   □ Quiet','B · Neutral','● 15 Dec   ·   ● 16 Dec   ·   □ Quiet'],
 ['A · Later reversal retained','10 Dec   ✓ Read gauge · Reopened 12 Dec','C · Current state','10 Dec   No active completion'],
 ['A · Dated records only','12 Dec   Finished Plan · P5','B · Separate list','Date unknown   ·   Earlier Plan'],
 ['A · Recent work','All history → Reports','B · Recent work   ·   4 reports','All history → Reports']
 ][i];return '<div class="mini">'+[0,2].map(n=>'<div class="sample"><b>'+labels[n]+'</b><span>'+labels[n+1]+'</span></div>').join('')+'</div>'
}
const number=i=>String(i+1).padStart(2,'0');
function drawDecisions(){
 $('#decisions').innerHTML='<div id="decisionbar"><span></span>'+b('clear','Clear choices','quiet')+b('copy','Copy summary','primary')+'</div>'+questions.map(([q,options,reco,trade,dep,link,demo,label],i)=>{
 const num=number(i);return `<fieldset id="rm${num}" aria-labelledby="question${num}"><h2 id="question${num}"><small>RM-${num}</small>${q}</h2>${mini(i)}<div class="choices">${options.map((v,j)=>{const a='ABC'[j];return `<label><input type="radio" name="rm${num}" value="${a}" ${answers['rm'+num]===a?'checked':''}><span><b>${a}</b> &nbsp;${v}${j===reco?'<small>Recommended</small>':''}</span></label>`}).join('')}</div><p>${trade}</p><div class="line deps"><span>${dep==='Independent'?dep:'Related to '+dep}</span><div class="row">${b('try:'+demo,label+' →','quiet inline')}${b('evidence:'+link,'Evidence','quiet inline')}</div></div></fieldset>`
 }).join('')+'<p class="muted" style="margin-top:20px">Choices stay in this tab until it closes. Nothing is sent or saved to Itacan.</p>';refreshSummary()
}
function refreshSummary(){$('#decisionbar span').textContent=Object.keys(answers).length+' of '+questions.length+' answered'}
async function copy(){
 const summary='Itacan · Project Roadmap\n'+questions.map(([q,options],i)=>{const a=answers['rm'+number(i)];return 'RM-'+number(i)+' · '+q+' '+(a?a+' — '+options['ABC'.indexOf(a)]:'Open')}).join('\n');
 try{await navigator.clipboard.writeText(summary);notify('Decision summary copied.',false)}catch{show('Copy your answers','<textarea rows="15" style="width:100%">'+esc(summary)+'</textarea>');modal.querySelector('textarea').select()}
}
function showDoc(){
 $('#docs').innerHTML='<div class="group">'+group('doc',[['Findings','Release plan'],['History','Work evidence'],['Capabilities','Progress and Plans'],['Sources','Source map']],doc)+'</div>';
 $('article').innerHTML=evidence[doc];
 $$('article a').forEach(el=>{
 const href=el.getAttribute('href'),match=href.match(/^(History|Capabilities|Sources|Findings)\.md(?:#(.+))?$/);
 if(match||href==='Review.html'){el.dataset.act=match?'evidence:'+match[1]+(match[2]?':'+match[2]:''):'go:panel';el.addEventListener('click',e=>e.preventDefault())}
 else if(!href.startsWith('#')){el.target='_blank';el.rel='noopener'}
 });
}
populate('empty');render();
