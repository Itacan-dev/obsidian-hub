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
