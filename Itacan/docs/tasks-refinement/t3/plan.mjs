import {plan as verifyPlan} from '../t2/plan.mjs';

// Repeat the T2 mixed Plan and permission controls against the same production UI.
export async function plan(h){
  await verifyPlan({...h,shot:async (key,...rest)=>{
    await h.shot(key,...rest);
    if(key==='oath-group'){
      await h.title(0).press('Enter');
      await h.prop('Change due date').press('Enter');
      await h.shot('oath-editor',h.editor);
      await h.action('Cancel').press('Enter');await h.editor.waitFor({state:'detached'});
    }
  }});
}
