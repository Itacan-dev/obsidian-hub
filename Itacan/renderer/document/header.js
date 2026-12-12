import {el, quietIconCommand} from '../ui/elements.js';
import {menu, menuTrigger} from '../ui/menu.js';

export function documentHeader(path, command, markdownItems) {
  const toolbar=el('header','document-tools');
  const heading=el('h1','note-name');
  const parts=path.replace(/\.md$/i,'').split('/');
  const name=parts.pop();
  heading.setAttribute('aria-label',name);
  if(parts.length)heading.append(el('span','note-path',parts.join(' / ')+' / '));
  heading.append(el('span','note-leaf',name));
  heading.tabIndex=0;
  heading.title=heading.textContent;
  heading.setAttribute('aria-description',path);
  let menuSave;
  const more=menuTrigger(quietIconCommand('Document actions for '+path.split('/').at(-1),'documentActions',()=>{
    const list=menu(more,[
      ...(markdownItems?.() || []),
      {label:'Reveal in Workspace',separator:!!markdownItems,run:()=>command('reveal',more)},
      {label:'Copy path',run:()=>command('copy',more)}
    ]);
    menuSave=list?.querySelector('[aria-label="Save"]');
  }));
  more.classList.add('document-menu');
  const identity=el('div','document-location');
  identity.append(heading,more);
  const controls=el('div','document-commands');
  toolbar.append(identity,controls);
  // A queued or automatic save can settle while the menu is still open.
  function syncSave(disabled) {
    if (!menuSave?.isConnected || menuSave.disabled===disabled) return;
    if (disabled && document.activeElement===menuSave)
      menuSave.closest('[role=menu]').querySelector('[aria-checked=true]')?.focus();
    menuSave.disabled=disabled;
  }
  return {toolbar,controls,name,syncSave};
}

// One presentation of the buffer's existing save state, even in a background tab.
export function saveFeedback(buffer) {
  const state=buffer.failed ? 'error' : buffer.draftError || buffer.recovered || buffer.activityWarning ? 'warning' :
    buffer.pending || buffer.dirty ? 'pending' : 'saved';
  const message=buffer.failed || (buffer.recovered ? 'Recovered draft' : buffer.pending ? 'Saving…' : buffer.dirty ? 'Unsaved changes' : 'Saved');
  const label=[message,buffer.draftError,buffer.activityWarning].filter(Boolean).join(' · ');
  return {state,label,canSave:buffer.dirty || !!buffer.draftError,exceptional:state==='warning' || state==='error'};
}
