import {el, quietIconCommand} from '../ui/elements.js';
import {menu, menuTrigger} from '../ui/menu.js';

export function documentHeader(path, command) {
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
  const more=menuTrigger(quietIconCommand('Document actions for '+path.split('/').at(-1),'documentActions',()=>{
    menu(more,[
      {label:'Reveal in Workspace',run:()=>command('reveal')},
      {label:'Copy path',run:()=>command('copy')}
    ]);
  }));
  more.classList.add('document-menu');
  const identity=el('div','document-location');
  identity.append(heading,more);
  const controls=el('div','document-commands');
  toolbar.append(identity,controls);
  return {toolbar,controls,name};
}

// One presentation of the buffer's existing save state, even in a background tab.
export function saveFeedback(buffer) {
  const state=buffer.failed ? 'error' : buffer.draftError || buffer.recovered ? 'warning' :
    buffer.pending || buffer.dirty ? 'pending' : 'saved';
  const message=buffer.failed || (buffer.recovered ? 'Recovered draft' : buffer.pending ? 'Saving…' : buffer.dirty ? 'Unsaved changes' : 'Saved');
  return {state,label:buffer.draftError ? message+' · '+buffer.draftError : message};
}
