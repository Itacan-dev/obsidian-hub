import { field } from './field.js';
import { el, button, icon } from './elements.js';

// Measure at the group's own width. max-content includes text, icons, padding and borders.
function allocateFooter(footer, leading) {
  const peers = [...footer.children].filter(control => control !== leading);
  if (peers.length < 2) return;
  function fit() {
    footer.style.removeProperty('--footer-peer-width');
    const visible = peers.filter(control => control.getClientRects().length);
    if (visible.length < 2) return;
    const widths = visible.map(control => control.getBoundingClientRect().width);
    const gap = parseFloat(getComputedStyle(footer).columnGap);
    const leadingWidth = leading?.getBoundingClientRect().width || 0;
    const available = footer.getBoundingClientRect().width - (leadingWidth ? leadingWidth + gap : 0);
    const room = available - gap * (visible.length - 1);
    const widest = Math.max(...widths);
    // Intrinsic peers keep the row only between the equal and wrapping thresholds.
    if (widest * visible.length <= room || widths.reduce((a,b) => a+b, 0) > room) {
      footer.style.setProperty('--footer-peer-width', widest + 'px');
    }
  }
  fit();
  const resize = new ResizeObserver(fit);
  resize.observe(footer);
  const changes = new MutationObserver(fit);
  changes.observe(footer,{childList:true, characterData:true, subtree:true, attributes:true, attributeFilter:['hidden','class']});
  changes.observe(document.documentElement,{attributes:true,attributeFilter:['data-density','data-text-size','data-theme']});
  document.fonts.addEventListener('loadingdone',fit);
  footer.closest('dialog').addEventListener('close', () => {
    resize.disconnect();
    changes.disconnect();
    document.fonts.removeEventListener('loadingdone',fit);
  }, {once:true});
}

// Native dialog supplies focus trapping, Escape and focus return. Each caller owns its fields.
export function showDialog({ title, symbol, description, metadata, headerControls, content, actions = [], footerControls = [], leadingControl, wide = false, beforeClose, signal }) {
  if (signal?.aborted) return Promise.resolve(null);
  const dialog = el('dialog', wide ? 'dialog wide' : 'dialog');
  dialog.dismissForExit = async () => { await submit({value:null}); return !dialog.open; };
  const heading = el('h2', '', title);
  heading.id = 'dialog-' + crypto.randomUUID();
  dialog.setAttribute('aria-labelledby', heading.id);
  const form = el('form');
  const header = el('header', 'dialog-header');
  const close = button('', () => submit({ value: null }), { appearance:'quiet', variant: 'icon-button' });
  close.append(icon('dismissWindow'));
  close.setAttribute('aria-label', 'Close dialog');
  const titles = el('div','dialog-titles');
  if (metadata) {
    const line = el('div','dialog-title-line');
    line.append(heading, metadata);
    titles.append(line);
  } else titles.append(heading);
  if (description) {
    const sub = el('p', 'dialog-description muted scrollport scroll-measure scroll-vertical', description);
    sub.id = heading.id + '-description';
    dialog.setAttribute('aria-describedby',sub.id);
    titles.append(sub);
  }
  const identity = el('div','dialog-identity');
  if (symbol) identity.append(icon(symbol));
  identity.append(titles);
  header.append(identity);
  if (headerControls) {
    headerControls.classList.add('dialog-context');
    header.append(headerControls);
  }
  header.append(close);
  form.append(header);
  if (content) {
    const rule = el('hr','dialog-header-rule');
    rule.setAttribute('aria-hidden','true');
    content.classList.add('dialog-body');
    if(!content.matches('.scrollport,.system-scroll,.settings-panel,.inbox,.capture-form,.prose,.file-preview-content')){
      content.classList.add('scrollport','scroll-edge');
      if(!content.matches('.planner-body,.task-form'))content.classList.add('scroll-measure','scroll-vertical');
    }
    form.append(rule,content);
  }
  const footer = el('footer', 'dialog-actions');
  if (leadingControl) {
    leadingControl.classList.add('footer-leading');
    footer.append(leadingControl);
  }
  footer.append(...footerControls);
  let resolve;
  const answer = new Promise(done => { resolve = done; });
  let busy = false;
  function finish(value) {
    if (busy) return;
    if (dialog.open) dialog.close();
    dialog.remove();
    resolve(value);
  }
  const primary = actions.find(action => action.primary);
  const error = el('p', 'form-error scrollport scroll-measure scroll-vertical scroll-edge');
  error.setAttribute('role', 'alert');
  form.append(error);
  async function submit(action) {
    if (busy || action.primary && !form.reportValidity()) return;
    const trigger = document.activeElement;
    busy = true;
    form.inert = true;
    try {
      if (await beforeClose?.() === false) return;
      if(await action.run?.()===false)return;
      busy = false;
      finish(action.value);
    } catch (problem) { error.textContent = problem.message; }
    finally {
      busy = false;
      form.inert = false;
      // A nested dialog cannot return focus to an opener in an inert parent.
      if (dialog.open && !dialog.contains(document.activeElement)) {
        (form.contains(trigger) ? trigger : close).focus({preventScroll:true});
      }
    }
  }
  for (const action of actions) {
    const control = button(action.label, () => submit(action), { appearance: action.appearance ?? (action.primary ? 'primary' : '') });
    if (action.primary) control.dataset.submitAction = '';
    footer.append(control);
  }
  // A read-only window can use its header close. A bodyless confirmation has only the footer edge.
  if (footer.childElementCount) form.append(footer);
  dialog.append(form);
  document.body.append(dialog);
  form.onsubmit = event => { event.preventDefault(); if (primary) void submit(primary); };
  dialog.addEventListener('cancel', event => { event.preventDefault(); void submit({ value: null }); });
  dialog.addEventListener('close', () => { dialog.remove(); resolve(null); }, { once: true });
  dialog.showModal();
  if (signal) {
    const withdraw = () => dialog.close();
    signal.addEventListener('abort',withdraw,{once:true});
    dialog.addEventListener('close',()=>signal.removeEventListener('abort',withdraw),{once:true});
  }
  allocateFooter(footer, leadingControl);
  const first = [...(content?.querySelectorAll('input:enabled, textarea:enabled, select:enabled') || [])].find(control => control.getClientRects().length);
  // A destructive confirmation opens on its cancellation action.
  const cancel=actions.findIndex(a=>a.value===false);
  const safeDefault=cancel>=0 && !content ? footer.children[(leadingControl ? 1 : 0)+footerControls.length+cancel] : null;
  (content?.querySelector('[autofocus]') || first || safeDefault || footer.lastElementChild || close).focus({preventScroll:true});
  return answer;
}

export function confirmAction(title, description, label, {destructive = false, signal} = {}) {
  return showDialog({ title, description, signal, actions: [{ label: 'Cancel', value: false }, { label, value: true, primary: true, appearance: destructive ? 'destructive-confirmation' : 'primary' }] });
}

export async function askName(title, initial = '', submitLabel = initial ? 'Save copy' : 'Create', onSubmit, signal) {
  const input = field(document.createDocumentFragment(), 'Name', 'text', initial);
  input.required = true;
  input.maxLength = 180;
  const answer = showDialog({ title, signal, symbol:'windowName', content: input.parentElement, actions: [
    { label: 'Cancel', value: null },
    { label: submitLabel, value: true, primary: true, run: onSubmit && (() => onSubmit(input.value.trim())) }
  ] });
  input.select();
  return await answer ? input.value.trim() : null;
}
