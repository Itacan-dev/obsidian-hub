import { el } from './elements.js';

// A larger text label can contain the bounded target without introducing a second label.
export function checkTarget(input, tag = 'label') {
  const target = el(tag, 'check-target');
  target.append(input);
  return target;
}

export function field(parent, label, type = 'text', value = '', choices) {
  const wrap = el('label', 'field', label);
  const input = el(choices ? 'select' : type === 'textarea' ? 'textarea' : 'input');
  input.setAttribute('aria-label', label);
  if (choices) for (const choice of choices) input.add(new Option(choice || 'None', choice));
  else if (input.tagName === 'INPUT') input.type = type;
  input.value = value;
  wrap.append(input.type === 'checkbox' ? checkTarget(input, 'span') : input); parent.append(wrap);
  return input;
}
