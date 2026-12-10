import { taskEditor } from '../tasks/tasks.js';
import { el } from '../ui/elements.js';
import { field } from '../ui/field.js';
import { pickPath } from '../ui/forms.js';

export async function fileCapturedText(ctx,kind,items,quick = false) {
  const session=ctx.library.session;
  const text = items.map(item => item.text).join('\n\n');
  const ids = items.map(item => item.id).filter(Boolean);
  if (!text.trim()) throw Error('Enter capture text.');
  if (kind==='task' && items.length>1) {
    const confirm='Create '+items.length+' tasks';
    const path=await pickPath(ctx,'Task location','location',ctx.workspaces.lastWorkspace() || '',{confirm,description:'Choose where these tasks belong.',commit:(path,owner)=>
      ctx.tasks.fileCaptures({ids,path,owner})});
    return !!path;
  }
  if (kind === 'task') {
    const [title,...body] = text.split('\n');
    return taskEditor(ctx,{title,description:body.join('\n'),quick},ids[0]);
  }
  const append = kind === 'append', bulk = items.length>1;
  const fields = el('div','capture-target');
  const suggested = value => value.split('\n').find(s=>s.trim())?.trim().replace(/[<>:"/\\|?*]/g,' ').slice(0,120) || 'Untitled';
  const stamp = new Date().toLocaleString('sv-SE').slice(0,16).replace(':','-');
  const title = !append && !bulk && !quick ? field(fields,'Name','text',suggested(text)) : null;
  if (title) title.required=true;
  const position = append ? field(fields,'Position','select','',[]) : null;
  let positions, original, selectedPath,selection=0;
  async function select(path) {
    const ticket=++selection;
    selectedPath = path;
    if (!position) return;
    position.replaceChildren(); position.parentElement.hidden=!path;
    original = null;
    if (!path) return;
    const source=ctx.documents.open.get(path) || await window.itacan.readNote(session,path);
    const {notePositions}=await import('./positions.js');
    if (ticket!==selection || ctx.library?.session!==session) return;
    original={text:source.text,revision:source.revision};
    positions=notePositions(source.text);
    positions.forEach((p,i)=>position.add(new Option(p.label,i)));
  }
  const completed = new Set();
  const target = await pickPath(ctx,append?'Text location':'Note location',append?'note':'folder','',{
    preferWorkspace:true,fields:fields.childElementCount?fields:undefined,onSelect:position?select:undefined,
    description:append?'Choose a note and insertion position.':bulk?'Choose a folder for these notes.':'Choose where this note belongs.',
    confirm:append?'Add to note':bulk?'Create notes':'Create note',
    async commit(path) {
      if (append) {
        if (!original || selectedPath!==path) throw Error('Select the note again.');
        const buffer=ctx.documents.open.get(path);
        await buffer?.pending;
        if (buffer && buffer.text!==original.text) throw Error('The note changed. Select it again.');
        const point=positions[position.value];
        const {state,saved}=await window.itacan.fileText(session,{
          ids,quick,text,path,draft:original.text,revision:original.revision,offset:point.offset,marker:point.marker
        });
        buffer?.acceptAppend(saved,original.text); ctx.install(state,'capture');
      } else {
        for (const item of items) {
          if (completed.has(item)) continue;
          const name=quick?'Quick Add — '+stamp:bulk?suggested(item.text):title.value.trim();
          try {
            const {state}=await window.itacan.fileText(session,{id:item.id,quick,text:item.text,folder:path,name});
            completed.add(item);ctx.install(state,'capture');
          } catch(error) {
            if(completed.size)throw Error(completed.size+' of '+items.length+' notes filed. '+error.message);
            throw error;
          }
        }
      }
    }
  });
  return !!target;
}
export async function fileAttachments(ctx,items,staged,remove = false) {
  const session=ctx.library.session,remaining=new Set(items);
  async function file(parent) {
    for (const item of remaining) {
      try {ctx.install(await window.itacan.resolveAttachment(session,item.id,parent,staged),'capture');}
      catch(error){
        const done=items.length-remaining.size;
        if(done && parent)throw Error(done+' of '+items.length+' attachments filed. '+error.message);
        throw error;
      }
      remaining.delete(item);
    }
  }
  if(remove){await file(null);return true;}
  const single=items.length===1;
  return !!await pickPath(ctx,'File location','folder','',{preferWorkspace:true,
    description:single?'Choose where this file belongs.':'Choose where these files belong.',
    confirm:single?'Add file':'Add files',commit:file});
}
