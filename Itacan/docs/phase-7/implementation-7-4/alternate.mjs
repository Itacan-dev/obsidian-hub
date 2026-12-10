// Review-only navigation on the real Inbox. The application never imports this module.
export async function compareBackLayout(page) {
  await page.evaluate(()=>{
    const body=document.querySelector('dialog[open] .inbox');
    const list=body.querySelector('.inbox-list'),detail=body.querySelector('.inbox-detail');
    const control=document.createElement('button');control.type='button';control.className='button';control.textContent='View selection';
    const bar=body.querySelector('.inbox-selection');bar.insertBefore(control,bar.lastElementChild);
    const original=body.querySelector('.inbox-columns').style;
    original.gridTemplateRows='minmax(0,1fr)';
    let active='list',focusId,listTop=0,detailTop=0;
    detail.hidden=true;
    function enter() {
      if(!list.querySelector('[aria-pressed=true]'))return;
      listTop=list.scrollTop;focusId=list.querySelector(':focus')?.dataset.id || list.querySelector('[aria-pressed=true]').dataset.id;
      active='detail';list.hidden=true;detail.hidden=false;control.textContent='Back to items';
      detail.scrollTop=detailTop;(detail.querySelector('textarea,button') || control).focus({preventScroll:true});
    }
    function back(restoreFocus=true) {
      detailTop=detail.scrollTop;detail.hidden=true;list.hidden=false;control.textContent='View selection';active='list';
      const row=[...list.children].find(r=>r.dataset.id===focusId);
      if(restoreFocus)(row || list.querySelector('[aria-pressed=true]') || control).focus({preventScroll:true});
      list.scrollTop=listTop;
    }
    const observed=new MutationObserver(()=>{
      const selected=list.querySelector('[aria-pressed=true]');
      if(!selected && active==='detail')back(false);
      control.disabled=!selected;
    });
    observed.observe(list,{childList:true});
    body.closest('dialog').addEventListener('close',()=>observed.disconnect(),{once:true});
    control.onclick=()=>active==='detail'?back():enter();
    list.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();enter();}});
    list.addEventListener('dblclick',enter);
  });
}
