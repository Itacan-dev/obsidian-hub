import {button, el} from './elements.js';

// The caller commits the value, then presents its current options with update().
export function choiceGroup(label, choose, {allowUnset = false, secondary = false} = {}) {
  const element = el('div', 'segmented-controls mode-choices');
  if (secondary) element.classList.add('secondary-choices');
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', label);
  const buttons = new Map();

  element.addEventListener('focusin', ({target}) => {
    if (!target.matches(':focus-visible') || element.scrollWidth <= element.clientWidth) return;
    const box = target.getBoundingClientRect();
    const left = element.getBoundingClientRect().left + element.clientLeft;
    const right = left + element.clientWidth;
    const distance = box.left < left ? box.left - left : Math.max(0, box.right - right);
    if (distance) element.scrollBy({left: distance, behavior: 'instant'});
  });

  function update(options, selected) {
    const ids = new Set(options.map(option => option.id));
    if (ids.size !== options.length || (options.length && !ids.has(selected) && !(allowUnset && selected === null))) {
      throw new Error('Invalid options or selected value for ' + label);
    }
    for (const [id, control] of buttons) {
      if (!ids.has(id)) { control.remove(); buttons.delete(id); }
    }
    options.forEach(({id, label = id, disabled = false}, index) => {
      let control = buttons.get(id);
      if (!control) {
        control = button(label, () => choose(id));
        buttons.set(id, control);
      }
      if (control.textContent !== label) control.textContent = label;
      // Reserve the bold label's width even when another option is selected.
      if (secondary) control.setAttribute('aria-label', label);
      control.disabled = disabled;
      control.setAttribute('aria-pressed', String(id === selected));
      const next = element.children[index];
      if (next !== control) {
        if (control.parentElement === element) element.moveBefore(control, next ?? null);
        else element.insertBefore(control, next ?? null);
      }
    });
  }
  return {element, update};
}
