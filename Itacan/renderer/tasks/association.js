// A Tasks panel is the comparison boundary. Other task faces keep taskRoute's
// single-record policy. Never use comparison keys in a file or work operation.
const compare=name=>name.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
const kind=path=>path.startsWith('Projects/')?'Project':'Resource';
const warning='Location unavailable';

export function associationKey(task){
  return JSON.stringify([task.owner || '',task.location || '',task.missingOwner || '',task.missingLocation || '']);
}

// A live Resource task may be allowed through an attachment even if its root
// is outside the Oath. Check former paths separately before describing them.
export function association(task,allowed=()=>true){
  const owner=task.owner || (task.missingOwner && allowed(task.missingOwner) ? task.missingOwner : '');
  const path=task.location || (task.missingLocation && allowed(task.missingLocation) ? task.missingLocation : '');
  const physical=path.split('/').slice(0,2).join('/');
  const attached=!!(owner && physical && physical!==owner);
  const names=[],typed=[];
  if(owner){
    names.push(owner.split('/').at(-1));
    typed.push(kind(owner)+' '+names.at(-1));
  }
  if(physical && physical!==owner){
    names.push(physical.split('/').at(-1));
    typed.push(kind(physical)+' '+names.at(-1));
  }
  names.push(...path.split('/').slice(2));
  typed.push(...names.slice(typed.length));
  const missing=!!(task.missingOwner || task.missingLocation);
  const status=task.missingOwner && task.missingLocation?'Owner and source missing':
    task.missingOwner?'Owner missing':task.missingLocation?'Source missing':'';
  const full=[missing && warning,status,typed.join(' / ')].filter(Boolean).join(' · ');
  const withheld=!!(task.missingOwner && !owner || task.missingLocation && !path);
  return {owner,path,attached,names,typed,missing,status,full,withheld};
}

function add(index,key,value){
  let group=index.get(key);
  if(!group)index.set(key,group=[]);
  group.push(value);
}

// One identity contributes at most once to a signature. A repeated identity
// with any unheaded occurrence competes across the whole primary bucket.
function conflicts(items){
  if(items.length<2)return [];
  if(items.some(item=>!item.heading))return items;
  const seen=new Set(),repeated=new Set();
  for(const {heading} of items){
    if(seen.has(heading))repeated.add(heading);
    seen.add(heading);
  }
  return items.filter(item=>repeated.has(item.heading));
}

function buckets(items,key){
  const index=new Map();
  for(const item of items)add(index,key(item),item);
  return index.values();
}

// Nearest inner name first, then nearest outer name. Positions are restored
// to their actual order. A null token is a gap, never a path component.
function* positions(end,count){
  if(count===1){
    for(let i=end-1;i>=0;i--)yield [i];
  }else{
    for(let i=end-1;i>=count-1;i--)
      for(const earlier of positions(i,count-1))yield [...earlier,i];
  }
}

function tokens(names,keep){
  const result=[];
  let previous;
  for(const i of keep){
    if(i>previous+1)result.push(null);
    result.push(names[i]);previous=i;
  }
  return result;
}

function distinguish(items){
  const pending=new Set(items);
  for(const group of buckets(items,item=>item.path)){
    if(group[0].path)for(const item of conflicts(group))item.needOwner=true;
  }
  for(const group of buckets(items,item=>item.keys[0])){
    // Only attach a kind to an owner when the ordinary name is ambiguous.
    if(new Set(group.map(item=>item.owner && kind(item.owner))).size>1){
      for(const item of conflicts(group))if(item.owner){
        item.labels[0]=item.typed[0];item.keys[0]=compare(item.labels[0]);
      }
    }
  }
  // When the physical object is shared the distinguishing slot is the
  // logical owner. A Resource name inside an attachment is a different role.
  for(const group of buckets(items,item=>item.keys[0])){
    const shared=new Set(conflicts(group));
    for(const item of group)if(item.needOwner && item.end>0 && item.owner && !shared.has(item)){
      item.keep=[0,item.end];pending.delete(item);
    }
  }
  // An immediate parent says more than the same word higher in a path.
  for(const group of buckets(items,item=>item.keys.at(-2))){
    const shared=new Set(conflicts(group));
    for(const item of group){
      if(item.end===0){
        item.labels=item.typed;item.keep=[0];pending.delete(item);
      }else if(!item.needOwner && !shared.has(item)){
        item.keep=[item.end-1,item.end];pending.delete(item);
      }
    }
  }
  if(!pending.size)return;
  // Skip shared, uninformative ancestors. Always index solved peers too.
  // Limit combinations on unusually deep paths, then retain the full route.
  for(let size=1;pending.size;size++){
    const combinations=items.reduce((sum,item)=>{
      let n=1;
      for(let i=0;i<size;i++)n=n*(item.end-i)/(i+1);
      return sum+n;
    },0);
    if(!combinations || size>1 && combinations>Math.max(50000,items.length*12))break;
    const index=new Map(),choices=new Map();
    for(const item of items){
      const seen=new Set(),candidates=[];
      for(const pos of positions(item.end,size)){
        const key=size===1?item.keys[pos[0]]:JSON.stringify(pos.map(i=>item.keys[i]));
        if(!seen.has(key)){add(index,key,item);seen.add(key);}
        if(pending.has(item) && (!item.needOwner || pos[0]===0))candidates.push({key,pos});
      }
      if(candidates.length)choices.set(item,candidates);
    }
    for(const [key,group] of index)index.set(key,new Set(conflicts(group)));
    for(const [item,candidates] of choices){
      const match=candidates.find(({key})=>!index.get(key).has(item));
      if(match){item.keep=[...match.pos,item.end];pending.delete(item);}
    }
  }
  // The actual origin of an attached source can distinguish it from a
  // local folder with the same spelling, without spelling out every name.
  for(const item of pending){
    if(item.attached && !item.needOwner && item.end>1){
      item.labels[1]=item.typed[1];
      item.keep=[1,item.end];
      continue;
    }
    item.keep=item.names.map((_,i)=>i);
    item.labels=item.typed;
  }
}

function present(item,context){
  const {names,labels,keep,end,missing,owner,attached,full}=item;
  const segments=end<0?[]:tokens(labels,keep);
  if(!missing && !item.ambiguous && end===0 && context===owner)segments.length=0;
  if(missing){
    if(!item.multipleMissing || item.withheld && !item.path)segments.length=0;
    segments.unshift(warning);
  }
  const preview=[];
  // A shorter copy of an already complete distinction adds nothing.
  if(end>0 && keep.length<3 && segments.length){
    const show=new Set(keep);
    function include(i){
      if(show.size<3 && i>=0 && i<end && !(i===0 && owner && owner===context))show.add(i);
    }
    if(owner)include(0);
    if(attached)include(1);
    for(let i=end-1;i>=0 && show.size<3;i--)include(i);
    if(show.size>keep.length || missing && !item.multipleMissing){
      if(missing)preview.push(warning);
      preview.push(...tokens(labels,[...show].sort((a,b)=>a-b)));
    }
  }
  return {segments,preview,full};
}

function validate(items){
  const signature=item=>compare(item.route.segments.map(n=>n??'…').join(' › '));
  // A role, literal ellipsis or unavailable warning may itself be a real
  // filename. Compare actual labels again, across primary buckets.
  const expanded=new Set();
  let changed,unresolved;
  do{
    changed=false;unresolved=[];
    for(const group of buckets(items,signature)){
      const peers=conflicts(group);
      if(!peers.length || !peers[0].route.segments.length)continue;
      if(peers.every(item=>item.withheld))continue;
      unresolved.push(peers);
      for(const item of peers){
        if(!item.route.segments.length || expanded.has(item))continue;
        // A literal chevron in one name is still a single component.
        // Quote it before considering any ordinal for a flattened collision.
        const segments=item.typed.map(name=>name.includes('›')?'“'+name+'”':name);
        if(item.missing)segments.unshift(warning+' · '+item.status);
        item.route={segments,preview:[],full:item.full};
        expanded.add(item);changed=true;
      }
    }
  }while(changed);
  for(const peers of unresolved){
    peers.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    for(const [i,item] of peers.entries()){
      const cue='Location '+(i+1)+' of '+peers.length;
      item.route.cue=cue;
      item.route.full+=' · '+cue;
    }
  }
}

export function panelTaskRoutes(groups,host,open,allowed){
  const headings=new Map(),active=new Map(),routes=new Map();
  for(const group of groups){
    if(group.key.startsWith('Workspace/'))add(headings,compare(group.label),group.key);
  }
  const bindings=[];
  for(const group of groups){
    if(group.disclosure && !open.get(group.key))continue;
    const heading=group.key.startsWith('Workspace/') && headings.get(compare(group.label)).length===1
      ? group.key.slice('Workspace/'.length) : '';
    for(const task of group.tasks){
      const id=associationKey(task),scope=heading && heading===task.owner?heading:'';
      let item=active.get(id);
      if(!item){
        const info=association(task,allowed),end=info.names.length-1;
        item={...info,id,end,heading:scope,keys:info.names.map(compare),labels:[...info.names],keep:[end]};
        active.set(id,item);
      }else if(!scope)item.heading='';
      bindings.push({task,item,scope});
    }
  }
  const items=[...active.values()];
  for(const item of conflicts(items.filter(item=>item.missing)))item.multipleMissing=true;
  for(const group of buckets(items,item=>item.end<0?'empty':(item.missing?'missing/':'live/')+item.keys.at(-1))){
    const peers=conflicts(group);
    if(peers.length && peers[0].end>=0){
      for(const item of peers)item.ambiguous=true;
      distinguish(peers);
    }
  }
  for(const item of items)item.route=present(item,host || item.heading);
  validate(items);
  for(const {task,item,scope} of bindings){
    // Context may change the spare preview slot on just one occurrence.
    if(scope && !item.heading && item.route.preview.length){
      routes.set(task.id,{...item.route,preview:present(item,scope).preview});
    }else routes.set(task.id,item.route);
  }
  return routes;
}
