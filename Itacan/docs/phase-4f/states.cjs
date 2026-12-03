// Isolate CSS combinations on actual mounted elements. Keyboard paths are tested separately.
async function sampleStates(sample, call, evaluate) {
  await call('DOM.enable');await call('CSS.enable');
  const {root}=await call('DOM.getDocument');
  const wanted=/^(Add task|New task|Edit plan|Edit day plan|Today|Save|Save settings|Save progress|Delete task|Delete|Remove|Cancel|Home|Active(?: \(\d+\))?|Reports|App shortcuts|Keep Oath|Break Oath|Close dialog|Send to Inbox|Create|Sort files|Show statistics)$/i;
  const seen=new Set();
  for(const b of sample.controls){
    const name=b.label||b.text||b.title;
    if(!wanted.test(name)||seen.has(name))continue;
    seen.add(name);
    const selector='[data-phase4f-probe="'+b.id+'"]';
    const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector});
    if(!nodeId)continue;
    b.forced={};
    for(const [state,pseudo] of Object.entries({rest:[],hover:['hover'],pressed:['hover','active'],keyboardFocus:['focus','focus-visible'],hoverFocus:['hover','focus','focus-visible'],pressedFocus:['hover','active','focus','focus-visible']})){
      await call('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:pseudo});
      b.forced[state]=await evaluate('('+function(sel){
        const e=document.querySelector(sel), c=getComputedStyle(e), p=getComputedStyle(e,'::before');
        let surface=e, bg;
        while(surface){
          const s=getComputedStyle(surface);
          if(s.backgroundImage!=='none'){bg='image';break;}
          if(s.backgroundColor!=='rgba(0, 0, 0, 0)'){bg=s.backgroundColor;break;}
          surface=surface.parentElement;
        }
        return [c.color,c.backgroundColor,bg,c.outlineColor,c.outlineWidth,c.outlineOffset,p.content==='none'?null:p.backgroundColor];
      }+')('+JSON.stringify(selector)+')');
    }
    await call('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]});
  }
}
