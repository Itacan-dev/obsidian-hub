import {confirmAction} from '../ui/dialog.js';
import {planTime} from './plan-card.js';

// The target is captured when the user sees the action. Never redirect a stale action to a successor.
export function planTarget(plan) {
  return {planId:plan.id,expectedRevision:plan.revision ?? 0,operationId:crypto.randomUUID()};
}

export function addToCurrentPlan(ctx,item,active=ctx.plans.current()) {
  const items=Array.isArray(item)?item:[item];
  if(active) return ctx.plans.addMany({...planTarget(active),items});
  if(ctx.plans.dated()) return ctx.plans.start({newId:crypto.randomUUID(),operationId:crypto.randomUUID(),items});
  return ctx.plans.addMany({expectEmpty:true,items});
}
export function confirmPlanFinish() {
  return confirmAction('Finish this plan?','Unfinished tasks will stay open.','Finish plan');
}
export function confirmPlanDeletion(plan,scheduled) {
  const label=scheduled?'Cancel scheduled Plan':'Delete Plan';
  const identity=[plan.day,planTime(plan),plan.note?.trim().split('\n')[0]].filter(Boolean).join(' · ');
  return confirmAction(label+'?',identity,label,{destructive:true});
}
