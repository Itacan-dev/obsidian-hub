import { el, button, icon, report } from './elements.js';

export function menuTrigger(control) {
  control.setAttribute('aria-haspopup','menu');
  control.setAttribute('aria-expanded','false');
  return control;
}

function contextKey(event) {
  return event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
}

// Inbox resolves its current row after flushing edits. Other context menus open immediately.
export function bindContext(control, open) {
  function invoke(event) {
    event.preventDefault();
    event.stopPropagation();
    Promise.resolve().then(() => open(event)).catch(report);
  }
  control.oncontextmenu = invoke;
  control.addEventListener('keydown', event => { if (contextKey(event)) invoke(event); });
}

export function onContext(control, items, options) {
  bindContext(control, event => menu(control, items(), {...options,event}));
}

// A keyboard-generated contextmenu can carry zero coordinates without a pointing device.
function pointerPosition(event) {
  if (!(event instanceof MouseEvent) || !(event.button===2 || event.pointerType || event.ctrlKey)) return null;
  return {x:event.clientX,y:event.clientY};
}

let dismissActive;

function available(node) {
  return node?.isConnected && !node.matches(':disabled') && !node.closest('[inert]') &&
    node.checkVisibility({visibilityProperty:true}) && node.getClientRects().length > 0;
}

export function menu(anchor, items, {name, event, resolveFocus, fallback} = {}) {
  dismissActive?.();
  if (!available(anchor)) return;
  const list = el('div','action-menu scrollport scroll-measure scroll-vertical');
  list.popover = 'auto';
  list.setAttribute('role','menu');
  const dialog = anchor.closest('dialog');
  const host = dialog || document.body;
  const invokedFrom = anchor.contains(document.activeElement) ? document.activeElement : null;
  const trigger = anchor.getAttribute('aria-haspopup') === 'menu';
  const rootName = name || anchor.getAttribute('aria-label') || anchor.textContent.trim();
  const origin = pointerPosition(event);
  let point = origin;
  let parent = null;
  let anchorBox;
  let resizeFrame;
  const lifetime = new AbortController();
  const listen = {signal:lifetime.signal};
  function position() {
    anchorBox = anchor.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    const edge = parseFloat(getComputedStyle(list).getPropertyValue('--menu-clearance'));
    const clamp = (value, limit) => Math.max(edge,Math.min(value,limit-edge));
    let y = point?.y ?? anchorBox.bottom;
    if (!point && y+bounds.height > innerHeight-edge && anchorBox.top-bounds.height >= edge)
      y = anchorBox.top-bounds.height;
    const rtl = getComputedStyle(anchor).direction === 'rtl';
    const x = point?.x ?? (rtl ? anchorBox.right-bounds.width : anchorBox.left);
    list.style.left = clamp(x,innerWidth-bounds.width)+'px';
    list.style.top = clamp(y,innerHeight-bounds.height)+'px';
  }
  function returnFocus() {
    const targets = [invokedFrom,anchor,resolveFocus?.(),fallback?.()];
    for (const target of targets) {
      if (!available(target) || (dialog && !dialog.contains(target))) continue;
      target.focus({preventScroll:true});
      if (document.activeElement===target) break;
    }
  }
  function cleanup() {
    if (lifetime.signal.aborted) return;
    lifetime.abort();
    cancelAnimationFrame(resizeFrame);
    mutations.disconnect();
    size.disconnect();
    if (trigger) anchor.setAttribute('aria-expanded','false');
    if (dismissActive === close) dismissActive = undefined;
    list.remove();
  }
  function close() {
    if (list.matches(':popover-open')) list.hidePopover();
    cleanup();
  }
  function invalidate() {
    const restore = list.contains(document.activeElement) || document.activeElement===document.body;
    close();
    if (restore) returnFocus();
  }
  function focusFirst() {
    const first = list.querySelector('button:enabled');
    (first || anchor).focus({preventScroll:true});
  }
  function child(control, entries, title, pointer) {
    if (parent) return;
    if (control.hasAttribute('aria-haspopup')) control.setAttribute('aria-expanded','true');
    parent = {nodes:[...list.children],control,top:list.scrollTop};
    point = pointer || null;
    render(entries,title);
    position();
    focusFirst();
  }
  function back() {
    const {nodes,control,top} = parent;
    parent = null;
    point = origin;
    if (control.hasAttribute('aria-haspopup')) control.setAttribute('aria-expanded','false');
    list.replaceChildren(...nodes);
    list.setAttribute('aria-label',rootName);
    // A saved layout may have been removed while its management menu was open.
    for (const row of list.querySelectorAll('.menu-row')) {
      if (row.menuAvailable && !row.menuAvailable()) row.remove();
    }
    position();
    list.scrollTop = top;
    if (available(control)) control.focus();
    else focusFirst();
  }
  function render(entries,title) {
    list.replaceChildren();
    list.setAttribute('aria-label',title);
    for (const item of entries.filter(Boolean)) {
      if(item.separator){
        const rule=el('div','menu-separator');
        rule.setAttribute('role','separator');
        list.append(rule);
      }
      const control = button(item.label, async () => {
        if (item.items) return child(control,item.items,item.label);
        close();
        returnFocus();
        await item.run();
      },{appearance:'quiet',symbol:item.symbol});
      control.disabled = !!item.disabled;
      control.setAttribute('role','menuitem');
      if (item.shortcut) {
        control.append(el('kbd','menu-shortcut',item.shortcut));
        control.setAttribute('aria-label',item.label);
        control.setAttribute('aria-description',item.shortcut);
      }
      if (item.name) control.setAttribute('aria-label',item.name);
      if (typeof item.checked === 'boolean') {
        control.setAttribute('role','menuitemradio');
        control.setAttribute('aria-checked',String(item.checked));
        control.append(icon('currentSort'));
      }
      if (item.items) {
        menuTrigger(control);
        control.onkeydown = e => {
          if (e.key==='ArrowRight') { e.preventDefault(); child(control,item.items,item.label); }
        };
      }
      if (!item.context) { list.append(control); continue; }
      const row = el('div','menu-row');
      row.menuAvailable = item.available;
      const title = 'Manage '+item.label;
      const manage = (invoker, pos) => child(invoker,item.context(),title,pos);
      const more = button('…',() => manage(more),{appearance:'quiet'});
      more.classList.add('menu-manage');
      more.setAttribute('role','menuitem');
      more.setAttribute('aria-label',title);
      menuTrigger(more);
      more.disabled = !!item.contextDisabled;
      bindContext(control,e => {
        if (!more.disabled) manage(control,pointerPosition(e));
      });
      control.onkeydown = e => {
        if (e.key==='ArrowRight' && !more.disabled) { e.preventDefault(); manage(control); }
      };
      row.append(control,more);
      list.append(row);
    }
    list.scrollTop = 0;
  }
  function keydown(e) {
    if (!list.contains(e.target) && e.target!==anchor) return;
    if (e.key==='Tab') {
      close();
      returnFocus(); // Chromium continues the single native Tab step from the invoker.
      return;
    }
    if (e.key==='Escape' || (e.key==='ArrowLeft' && parent)) {
      e.preventDefault();
      e.stopPropagation();
      if (parent) back();
      else { close(); returnFocus(); }
      return;
    }
    if (e.altKey || !['ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
    e.preventDefault();
    const enabled = [...list.querySelectorAll('button:enabled')];
    if (!enabled.length) return;
    let index = enabled.indexOf(document.activeElement);
    if (e.key==='Home') index = 0;
    else if (e.key==='End') index = enabled.length-1;
    else index = (index+(e.key==='ArrowDown'?1:-1)+enabled.length)%enabled.length;
    enabled[index].focus();
  }
  const mutations = new MutationObserver(() => {
    if (!list.isConnected || !available(anchor) || (dialog && !dialog.open)) invalidate();
  });
  const size = new ResizeObserver(position);
  render(items,rootName);
  host.append(list);
  list.showPopover();
  if (trigger) anchor.setAttribute('aria-expanded','true');
  dismissActive = close;
  position();
  focusFirst();
  size.observe(list);
  mutations.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','disabled','inert','style','class','open']});
  window.addEventListener('resize',() => {
    if (!available(anchor)) return invalidate();
    position();
    cancelAnimationFrame(resizeFrame);
    // Chromium can adjust an ancestor's scroll offset during the same viewport reflow.
    resizeFrame = requestAnimationFrame(() => { position(); resizeFrame = 0; });
  },listen);
  document.addEventListener('scroll',e => {
    if (!e.target.contains?.(anchor)) return;
    const current = anchor.getBoundingClientRect();
    if (resizeFrame || current.width!==anchorBox.width || current.height!==anchorBox.height) return position();
    if (current.x!==anchorBox.x || current.y!==anchorBox.y) invalidate();
  },{...listen,capture:true});
  document.addEventListener('keydown',keydown,{...listen,capture:true});
  list.addEventListener('toggle',() => { if (!list.matches(':popover-open')) cleanup(); },listen);
  return list;
}
