import { el, button, report } from '../ui/elements.js';
import { showDialog } from '../ui/dialog.js';
import { captureTiles, attachmentRow } from './presentation.js';
import { fileCapturedText, fileAttachments } from './actions.js';
export { inbox } from './inbox.js';

export function quickAdd(ctx) {
  const body = el('div','capture-form');
  const editor = el('div','capture-editor scrollport scroll-measure scroll-vertical scroll-edge');
  const input = el('textarea','text-input'); input.setAttribute('aria-label','Capture text');
  input.value=ctx.capture.text(); editor.append(input);
  input.placeholder = 'Start typing…';
  const actions=captureTiles(1,kind=>run(async ()=>{
    if(await fileCapturedText(ctx,kind,[{text:input.value}],true))input.value='';
  }));
  const files = el('div','capture-files scrollport scroll-measure scroll-vertical');
  const feedback = el('small','muted'); feedback.setAttribute('role','status');
  let busy = false;
  const records = () => ctx.capture.files();
  let saveTimer;
  async function checkpoint() {
    clearTimeout(saveTimer);
    if (ctx.capture.text()!==input.value) await ctx.capture.saveDraft({text:input.value});
  }
  async function run(operation) {
    if (busy) return;
    busy = true; body.inert = true;
    try { await checkpoint(); await operation(); }
    finally {
      busy=false;body.inert=false;sync();
      if(body.isConnected)(records().length?choose:input).focus({preventScroll:true});
    }
  }
  const choose = button('Choose files',() => run(async () => {
    const next = await window.itacan.captureFiles(ctx.library.session);
    if (next) ctx.install(next, 'capture');
  }),{symbol:'chooseCaptureFiles'});
  const clear = button('Clear',() => run(async () => {
    await fileAttachments(ctx,[...records()],true,true);
    await ctx.capture.saveDraft({text:''}); input.value = '';
  }));
  const place = button('Add files to…',() => run(() => fileAttachments(ctx,[...records()],true)),{symbol:'fileAttachments'});
  const send = button('Send to Inbox',() => run(async () => {
    await ctx.capture.send({text:input.value});
    input.value = ''; feedback.textContent = 'Sent to Inbox.';
  }),{appearance:'primary'});
  function sync() {
    const attached = records().length > 0, text = !!input.value.trim();
    editor.hidden = attached; files.hidden = !attached; place.hidden = !attached;
    choose.lastChild.data = attached ? 'Choose more files' : 'Choose files'; choose.disabled = text;
    clear.disabled = !attached && !input.value; send.disabled = !attached && !text;
    for (const b of actions.children) b.disabled = !text;
    files.replaceChildren(...records().map(item=>attachmentRow(ctx,item,{
      staged:true,remove:()=>run(()=>fileAttachments(ctx,[item],true,true))
    })));
  }
  input.oninput = () => { feedback.textContent = ''; sync(); clearTimeout(saveTimer); saveTimer=setTimeout(()=>checkpoint().catch(report),300); };
  input.onkeydown = e => { if (e.key==='Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!send.disabled) send.click(); } };
  body.ondragover = e => e.preventDefault();
  body.ondrop = body.onpaste = e => {
    const transfer = e.dataTransfer || e.clipboardData;
    const incoming = [...transfer.files];
    const text = transfer.getData('text/plain') || transfer.getData('text/uri-list');
    if (!incoming.length) {
      if (!text || e.type !== 'drop') return;
      e.preventDefault();
      if (records().length) return report('Remove the files before writing.');
      const inside = e.target===input;
      input.setRangeText((!inside && input.value ? '\n' : '')+text,inside?input.selectionStart:input.value.length,inside?input.selectionEnd:input.value.length,'end');
      input.oninput(); input.focus(); return;
    }
    e.preventDefault();
    if (text.trim() && !text.startsWith('file:')) return report('Add text or files separately.');
    if (input.value.trim()) return report('Clear the text before choosing files.');
    run(async () => ctx.install(await window.itacan.stageFiles(ctx.library.session,incoming),'capture')).catch(report);
  };
  editor.append(actions); body.append(editor,files,choose,feedback); sync();
  const changed=()=>{if(!busy && records().length)sync();};
  document.addEventListener('itacan-work-updated',changed);
  return showDialog({title:'Quick Add',symbol:'windowQuickAdd',description:'Write down a thought, or choose files',content:body,wide:true,actions:[],leadingControl:clear,footerControls:[place,send],
    beforeClose:async () => {
      if (busy) throw Error('Finish the current capture action first.');
      await checkpoint();
    }}).finally(()=>document.removeEventListener('itacan-work-updated',changed));
}
