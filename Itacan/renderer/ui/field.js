import { el, icon, quietIconCommand } from './elements.js';

// Temporary bare target for task-face until both task drawings migrate in batch 3.
export function nativeCheckTarget(input, tag = 'label') {
  const target = el(tag, 'check-target');
  target.append(input);
  return target;
}

// For passive content the caller supplies the state. Live controls follow :checked.
export function checkFace(checked = false) {
  const face = el('span', checked ? 'check-face is-checked' : 'check-face');
  face.setAttribute('aria-hidden', 'true');
  face.append(icon('checkMark'));
  return face;
}

// Inside a larger text label the bounded target must be a span, not a nested label.
export function checkTarget(input, tag = 'label') {
  const target = nativeCheckTarget(input, tag);
  target.append(checkFace());
  return target;
}

function nativeInput(label, type, value, choices) {
  const input = el(choices ? 'select' : type === 'textarea' ? 'textarea' : 'input');
  input.setAttribute('aria-label', label);
  if (choices) for (const choice of choices) input.add(new Option(choice || 'None', choice));
  else if (input.tagName === 'INPUT') input.type = type;
  input.value = value;
  return input;
}

export function field(parent, label, type = 'text', value = '', choices) {
  const wrap = el('label', 'field');
  wrap.append(type === 'checkbox' ? el('span', 'check-caption', label) : label);
  const input = nativeInput(label, type, value, choices);
  wrap.append(input.type === 'checkbox' ? checkTarget(input, 'span') : input); parent.append(wrap);
  return input;
}

// Keep Chromium's segmented input and picker. The separate removal command
// must sit outside the label so a click cannot also activate the field.
export function dateTimeField(parent, label, type, value = '') {
  const wrap = el('div', 'field date-time-field');
  const caption = el('label', '', label);
  const control = el('div', 'date-time-control');
  const input = nativeInput(label, type, value);
  caption.htmlFor = input.id = 'date-time-' + crypto.randomUUID();
  const notify = () => input.dispatchEvent(new Event('input', {bubbles:true}));
  const remove = quietIconCommand('Remove ' + label.toLowerCase(), 'removeFieldValue', () => {
    input.value = '';
    notify();
    input.focus();
  });
  let incomplete;
  function refresh() {
    incomplete = input.validity.badInput;
    remove.hidden = !input.value && !incomplete;
    remove.disabled = input.disabled || input.readOnly;
  }
  input.addEventListener('input', refresh);
  input.addEventListener('change', refresh);
  // Partial and empty segments both read as ''. Chromium can skip input
  // between those states, including when Delete clears the last segment.
  input.addEventListener('keyup', () => {
    if (incomplete !== input.validity.badInput) notify();
  });
  control.append(input, icon(type === 'date' ? 'datePicker' : 'timePicker'), remove);
  wrap.append(caption, control);
  parent.append(wrap);
  refresh();
  return {input, refresh};
}

// Only a repeated local time needs a choice. The caller owns the zone,
// valid instants and whether an earlier selection still applies.
export function offsetOptions(select,instants,timeZone,selected) {
  select.replaceChildren();
  for (const instant of instants) {
    const label=new Intl.DateTimeFormat(undefined,{timeZone,timeZoneName:'longOffset',hour:'2-digit',minute:'2-digit'}).format(new Date(instant));
    select.add(new Option(label,instant));
  }
  if (instants.includes(selected)) select.value=selected;
  else if (instants.length>1) {
    select.add(new Option('Choose an offset',''),0);
    select.value='';
  }
  select.parentElement.hidden=instants.length<2;
  return select.value;
}
