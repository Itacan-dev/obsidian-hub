import { el, report } from '../ui/elements.js';
export function resizeDivider(label, value, change, commit = () => {}, options = {}) {
  const grip = el('div','divider');
  grip.tabIndex = 0;
  grip.setAttribute('role','separator');
  grip.setAttribute('aria-orientation','vertical');
  grip.setAttribute('aria-label',label);
  const axis = options.axis || (() => 'x');
  let dragging = false;
  grip.onpointerdown = event => {
    if (event.button !== 0 || !event.isPrimary || dragging) return;
    const coord = axis()==='x'?'clientX':'clientY';
    const start = event[coord], initial = value();
    const gesture = options.beginDrag?.(event);
    const cancel = gesture?.cancel || options.rememberSize?.() || (()=>change(initial));
    const listeners = new AbortController();
    const listener = {signal:listeners.signal};
    dragging = true;
    grip.setPointerCapture(event.pointerId);
    function finish(accepted) {
      listeners.abort();
      dragging = false;
      if (grip.hasPointerCapture(event.pointerId)) grip.releasePointerCapture(event.pointerId);
      if (accepted) {
        gesture?.accept();
        Promise.resolve(commit()).catch(report);
      } else cancel();
    }
    let position=start;
    function update(e) {
      if (e[coord] === position) return;
      position=e[coord];
      change(initial + position - start);
    }
    grip.addEventListener('pointermove', e => {
      if (e.pointerId === event.pointerId) update(e);
    },listener);
    grip.addEventListener('pointerup', e => {
      if (e.pointerId !== event.pointerId) return;
      update(e);
      finish(true);
    },listener);
    for (const type of ['pointercancel','lostpointercapture']) {
      document.addEventListener(type, e => {
        if (e.pointerId === event.pointerId) finish(false);
      },{...listener,capture:true});
    }
    window.addEventListener('blur', () => finish(false),listener);
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish(false);
      }
    },{...listener,capture:true});
  };
  grip.onkeydown = options.keydown || (e => {
    const keys=axis()==='x'?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
    if (!keys.includes(e.key)) return;
    e.preventDefault(); change(value() + (e.key === keys[1] ? 16 : -16)); Promise.resolve(commit()).catch(report);
  });
  return grip;
}
