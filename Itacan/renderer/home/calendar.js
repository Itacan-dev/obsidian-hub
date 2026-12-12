import {eventEditor} from '../calendar/event-editor.js';
import {openPlanHandoff} from '../oath/oath.js';
import {planKey} from '../plan/plan-card.js';
import {openPlanner} from '../plan/planner.js';
import {taskEditor} from '../tasks/task-editor.js';
import {menu,menuTrigger} from '../ui/menu.js';
import {panelCreate} from '../ui/panel-header.js';
import {eventAgenda} from './event-agenda.js';

const symbols={event:'panelCalendar',plan:'panelPlan',task:'panelTasks'};

export function calendarPanel(ctx) {
  const session=ctx.library.session;
  const create=menuTrigger(panelCreate('Create in Calendar',showMenu));
  const mounted=()=>ctx.library?.session===session && create.isConnected && !create.closest('[inert]');
  const currentEntry=key=>ctx.calendar.project()?.days.flatMap(([,items])=>items).find(item=>item.key===key);
  let list,scope;
  const agenda=eventAgenda({create,symbols,project:ctx.calendar.project,open,canOpen});

  function dismissMenu(){
    if(!list?.matches(':popover-open'))return;
    const restore=list.contains(document.activeElement);
    list.hidePopover();
    if(restore && mounted())create.focus({preventScroll:true});
  }
  async function showMenu(){
    await ctx.reloadWork();
    if(!mounted() || create.disabled)return;
    list=menu(create,[
      {label:'New event',symbol:symbols.event,disabled:!ctx.events.canChange(),run:()=>open('event')},
      {label:'New Plan',symbol:symbols.plan,disabled:!ctx.plans.dated(),run:()=>open('plan')},
      {label:'New task',symbol:symbols.task,run:()=>open('task')}
    ]);
    list?.classList.add('calendar-menu');
  }
  function handoff(row){
    return (row.status==='due' || row.status==='deferred') && ctx.oaths.current()?.model==='plan-time';
  }
  function canOpen(row){
    return !row.timingOnly || handoff(row);
  }
  async function open(kind,entry){
    if(!mounted())return;
    // The event owner performs its own fresh session, permission and existence checks.
    if(kind==='event')return eventEditor(ctx,entry?.id,()=>mounted() && !create.disabled && (!entry || currentEntry(entry.key)));
    await ctx.reloadWork();
    if(!mounted() || create.disabled)return;
    if(!entry){
      if(kind==='task')return taskEditor(ctx,{},undefined,undefined,{expandDue:true});
      if(ctx.plans.dated())return openPlanner(ctx,{create:true});
      return;
    }
    // Resolve against the newly installed projection, including any lifecycle
    // transitions reconciled by the read. Never substitute a different occurrence.
    const row=currentEntry(entry.key);
    if(!row || !canOpen(row))return;
    if(kind==='task'){
      const task=ctx.tasks.find(row.id);
      if(task && ctx.allowsTask(task))return taskEditor(ctx,task);
      return;
    }
    const selected=row.occurrenceId
      ? ctx.plans.history().find(p=>planKey(p)===row.occurrenceId)
      : [ctx.plans.current(),...ctx.plans.scheduled()].find(p=>p?.id===row.id);
    if(!selected)return;
    if(handoff(row))return openPlanHandoff(ctx,selected);
    if(ctx.plans.access(selected)==='full')return openPlanner(ctx,{day:selected.day,selected});
  }
  function refresh(){
    const oath=ctx.oaths.current();
    const next=JSON.stringify([oath?.id,oath?.status,oath?.fulfilledAt,oath?.files,ctx.oathOwners(),ctx.oathRoots()]);
    if(next!==scope)dismissMenu();
    scope=next;
    agenda.refresh();
    if(create.disabled)dismissMenu();
  }
  refresh();
  return {...agenda,refresh,
    unavailable(){dismissMenu();agenda.unavailable();},
    dispose(){dismissMenu();agenda.dispose();}
  };
}
