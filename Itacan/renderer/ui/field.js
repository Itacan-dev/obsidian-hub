import { el } from './elements.js';

export function field(parent, label, type = 'text', value = '', choices) {
  const wrap = el('label', 'field', label);
  const input = el(choices ? 'select' : type === 'textarea' ? 'textarea' : 'input');
  input.setAttribute('aria-label', label);
  if (choices) for (const choice of choices) input.add(new Option(choice || 'None', choice));
  else if (input.tagName === 'INPUT') input.type = type;
  input.value = value;
  wrap.append(input); parent.append(wrap);
  return input;
}
