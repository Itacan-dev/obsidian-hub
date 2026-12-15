import {choiceGroup} from '../../renderer/ui/choice.js';
import {button, el} from '../../renderer/ui/elements.js';
import {checkTarget} from '../../renderer/ui/field.js';

export function showChoices(host) {
  let selected = 'Active', count = 2;
  const secondary = choiceGroup('Project status', id => { selected = id; render(); }, {secondary:true});
  const group = choiceGroup('Default selection', id => {
    selected = id;
    render();
  });
  function render() {
    const options = ['Active', 'Future', 'Shelved'].map(id => ({
      id, label: id + ' (' + (id === 'Active' ? count : 0) + ')'
    }));
    group.update(options, selected);
    secondary.update(options, selected);
  }
  render();

  const narrow = el('label', 'actions');
  const check = el('input');
  check.type = 'checkbox';
  check.onchange = () => { secondary.element.style.maxWidth = group.element.style.maxWidth = check.checked ? '195px' : ''; };
  narrow.append(checkTarget(check, 'span'), document.createTextNode('Constrain group width'));
  const actions = el('div', 'actions');
  actions.append(button('Add sample project', () => { count++; render(); }), narrow);
  host.append(group.element, secondary.element, actions);

  const captures = el('details'), image = el('img');
  image.src = 'choice-consumers.png';
  image.alt = 'Production History, multiselected files, search option, Plan membership, Inbox and document modes.';
  captures.append(el('summary', '', 'Production selection examples'), image);
  host.append(captures);
}
