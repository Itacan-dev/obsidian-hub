import {button,el} from '../ui/elements.js';
import {showDialog} from '../ui/dialog.js';
import {taskRow} from '../tasks/tasks.js';
import {openPlan,openPlanner} from './plan.js';

export function workspacePlan(ctx,owner) {
  const body=el('div','daily-plan'),list=el('div','plan-collection');
  function draw(){
    list.replaceChildren();
    for(const entry of ctx.plans.current()?.entries || []) {
      const task=entry.kind==='task' && ctx.tasks.find(entry.ref);
      if(task ? !ctx.tasks.inWorkspace(owner,task) : ctx.workspaces.contextFor(entry.ref,owner)!==owner)continue;
      if(task)list.append(taskRow(ctx,task,draw));
      else list.append(button(entry.label,async()=>{
        const opened=entry.kind==='workspace'?await ctx.openFolder(entry.ref):await ctx.openNote(entry.ref);
        if(opened)body.closest('dialog')?.close();
      },{appearance:'quiet', variant:'type-body'}));
    }
    if(!list.children.length)list.append(el('p','empty','No entries from this workspace in today’s plan.'));
  }
  body.append(list,button('Edit daily plan',async()=>{
    if(ctx.plans.dated()) await openPlanner(ctx,{selected:ctx.plans.current() || undefined,create:!ctx.plans.current()});
    else {
      if(!ctx.plans.current())await ctx.plans.start({expectEmpty:true});
      await openPlan(ctx,ctx.plans.current());
    }
    draw();
  }));
  draw();
  return showDialog({title:'Today’s plan',description:owner,content:body,actions:[{label:'Done',value:true}]});
}
