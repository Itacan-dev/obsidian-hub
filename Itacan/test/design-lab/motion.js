import {button, el} from '../../renderer/ui/elements.js';

export function showMotion(host, selection, menus) {
  host.id = 'motion-specimen';
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const reduced = () => root.dataset.motion === 'Reduced' || media.matches;
  const policy = el('p'), state = el('p'), result = el('p');
  let sample, effect, timer;

  function finish() {
    clearTimeout(timer);
    if (effect) {
      effect.onfinish = null;
      effect.cancel();
      effect = null;
    }
    sample?.remove();
    sample = null;
  }
  function update() {
    if (reduced()) finish();
    policy.textContent = 'Stored ' + root.dataset.motion + ' · OS ' + (media.matches ? 'Reduced' : 'Ordinary') +
      ' · Effective ' + (reduced() ? 'Reduced' : 'Ordinary');
    const active = document.activeElement;
    const label = active.getAttribute('aria-label') || active.textContent.trim();
    const selected = selection.querySelector('[aria-pressed=true]');
    state.textContent = 'Selected ' + (selected?.textContent || '—') + ' · Focus ' +
      (active === document.body ? 'document' : label.slice(0,55)) + ' · ' + (sample ? 'Probe running' : 'Settled');
  }
  function run() {
    finish();
    sample = button('Sample control', () => {});
    sample.tabIndex = -1;
    sample.classList.add('motion-test-control');
    host.append(sample);
    const css = getComputedStyle(sample);
    result.textContent = 'CSS transition ' + css.transitionDuration + ' · delay ' + css.transitionDelay +
      ' · animation ' + css.animationName + ' · guarded Web Animation ' + (reduced() ? 'skipped' : '240 ms');
    if (!reduced()) {
      effect = sample.animate([{opacity:.85},{opacity:1}], {duration:240,delay:35});
      timer = setTimeout(() => { finish(); update(); }, 650);
    }
    update();
  }
  const jump = (label,target) => button(label, () => target.querySelector('button').focus());
  host.append(policy,state,jump('Inspect selection',selection),jump('Inspect menu',menus),
    button('Run test-only probe',run),result);
  media.addEventListener('change',update);
  new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['data-motion']});
  document.addEventListener('focusin',update);
  document.addEventListener('click',update);
  update();
}
