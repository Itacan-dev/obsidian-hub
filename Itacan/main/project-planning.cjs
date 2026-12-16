const fs=require('node:fs/promises');
const {randomUUID}=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
const {oathAllows}=require('../contracts/oath-scope.cjs');
const {validDay}=require('../contracts/calendar-time.cjs');
const {validName}=require('./library.cjs');
const {today}=require('./plan.cjs');

const record=v=>v && typeof v==='object' && !Array.isArray(v);
const id=v=>typeof v==='string' && v.trim()!=='' && v.length<=160;
const date=v=>validDay(v) && v>='0001-01-01';
const optional=(v,check)=>v===undefined || check(v);
const bool=v=>typeof v==='boolean';
const phaseFields=new Set(['id','title','kind','start','end','finished','taskIds']);
const milestoneFields=new Set(['id','title','kind','start','achieved','achievedDay']);

function project(owner) {
  if(typeof owner!=='string' || !/^Projects\/[^/]+$/.test(owner))return false;
  try {return !!validName(owner.slice('Projects/'.length));}
  catch {return false;}
}
function validItem(item) {
  if(!record(item) || !id(item.id) || typeof item.title!=='string' || !item.title.trim() || !date(item.start))return false;
  if(item.kind==='phase')return Object.keys(item).every(k=>phaseFields.has(k)) &&
    optional(item.end,v=>date(v) && v>=item.start) && optional(item.finished,bool) &&
    (!item.finished || !!item.end) && optional(item.taskIds,v=>Array.isArray(v) && v.every(id));
  return item.kind==='milestone' && Object.keys(item).every(k=>milestoneFields.has(k)) &&
    optional(item.achieved,bool) && optional(item.achievedDay,v=>date(v) && item.achieved===true);
}
function validRoadmaps(maps) {
  return record(maps) && Object.entries(maps).every(([owner,items])=>project(owner) && Array.isArray(items) &&
    items.every(validItem) && new Set(items.map(item=>item.id)).size===items.length);
}

// Legacy task links never cross IPC or participate in the editor comparison.
// Preserve them in place, including missing and reassigned task IDs.
function publicItem(item) {
  const {taskIds,...fields}=item;
  return fields;
}
function normalized(item) {
  if(!validItem(item))throw Error('Check the name, item type and dates.');
  return Object.fromEntries(Object.entries(publicItem(item)).filter(([,v])=>v!==undefined));
}

// A deletion's private metadata is needed only for its immediate inverse.
// Neither a rollback snapshot nor renderer input may supply these IDs.
const removedLinks=new WeakMap();

async function roadmapAction(state,action,data,library,now=Date.now()) {
  const {owner}=data;
  if(!project(owner) || !oathAllows(state,owner))throw Error('Choose a Project in the current scope.');
  const scope=state.oath?.status==='active'?state.oath.id:null;
  if(data.expectedOath!==undefined && data.expectedOath!==scope)throw Error('The active Oath changed. Reopen this roadmap.');
  const folder=await library.resolve(owner);
  if(!(await fs.stat(folder)).isDirectory() || library.relativePath(await fs.realpath(folder))!==owner) {
    throw Error('Choose an existing Project.');
  }
  let changes=data.changes;
  // The example library generator and retained desktop fixtures create one
  // item this way. Edits and deletions always require an expected item.
  let initialLinks;
  if(action==='save' && data.id===undefined) {
    const {owner:_,taskIds,...fields}=data;
    if(taskIds!==undefined) {
      if(fields.kind!=='phase' || !Array.isArray(taskIds) || taskIds.some(key=>!id(key) ||
         !state.tasks.some(t=>t.id===key && t.owner===owner)))throw Error('Choose tasks from this Project.');
      initialLinks=[...new Set(taskIds)];
    }
    changes=[{before:null,after:{...fields,id:randomUUID()}}];
  } else if(action!=='change')throw Error('Unknown roadmap operation.');
  if(!Array.isArray(changes) || !changes.length || changes.length>2)throw Error('Choose a roadmap change.');

  const items=[...(state.roadmaps?.[owner] || [])],seen=new Set(),removed=new Map();
  const prior=removedLinks.get(library);
  const local=today(new Date(now));
  for(const change of changes) {
    if(!record(change))throw Error('Invalid roadmap change.');
    const before=change.before===null ? null : normalized(change.before);
    const after=change.after===null ? null : normalized(change.after);
    const key=(before || after)?.id;
    if(!key || seen.has(key) || (before && after && (after.id!==key || before.kind!==after.kind))) {
      throw Error('Invalid roadmap change.');
    }
    seen.add(key);
    const index=items.findIndex(item=>item.id===key);
    const existing=items[index];
    if(!isDeepStrictEqual(existing ? publicItem(existing) : null,before)) {
      throw Error('The roadmap changed. Reopen this item and review the current dates.');
    }
    if(!after) {
      if(existing.taskIds)removed.set(key,existing.taskIds);
      items.splice(index,1);
      continue;
    }
    if(after.achievedDay>local && after.achievedDay!==before?.achievedDay)throw Error('Choose today or an earlier achievement date.');
    if(after.finished && after.end>local && (!before?.finished || after.end!==before.end))throw Error('Choose today or an earlier last day.');
    const links=existing?.taskIds || initialLinks || (prior?.owner===owner && prior.items.get(key));
    if(links && after.kind==='phase')after.taskIds=links;
    if(existing)items[index]=after;
    else items.push(after);
  }
  (state.roadmaps ||= {})[owner]=items;
  if(removed.size)return {afterCommit:()=>removedLinks.set(library,{owner,items:removed})};
}
function moveRoadmaps(state,from,to) {
  if(!state.roadmaps?.[from])return;
  if(to) {
    if(state.roadmaps[to]?.length)throw Error('The destination already has a roadmap.');
    state.roadmaps[to]=state.roadmaps[from];
  }
  delete state.roadmaps[from];
}
module.exports={roadmapAction,moveRoadmaps,validRoadmaps,publicItem};
