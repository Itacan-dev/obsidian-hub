import {el} from '../ui/elements.js';
import {saveFeedback} from '../document/header.js';

function label(path) {
  return path.split('/').at(-1).replace(/\.md$/i,'');
}

// Compare unique files, not multiple views. Skip equal trailing folders
// so a useful ancestor fits even for two deep, similar locations.
export function tabQualifiers(panes) {
  const groups=new Map(),result=new Map();
  for(const path of new Set(panes.flatMap(p=>p.tabs))) {
    const key=label(path).toLowerCase();
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(path);
  }
  for(const paths of groups.values()) {
    if(paths.length<2)continue;
    const files=paths.map(path=>({
      path,folders:path.split('/').slice(0,-1),
      type:/\.md$/i.test(path)?'Note':/\.pdf$/i.test(path)?'PDF':'Image'
    }));
    const types=new Set(files.map(item=>item.type));
    for(const type of types) {
      // A note called canopy.jpg.md can sit next to canopy.jpg.
      const peers=files.filter(item=>item.type===type);
      if(peers.length===1) {
        result.set(peers[0].path,type);
        continue;
      }
      let depth=1;
      const parts=()=>peers.map(item=>item.folders.at(-depth));
      while(parts().every(Boolean) && new Set(parts()).size===1)depth++;
      const distinct=parts().every(Boolean) && new Set(parts()).size===peers.length;
      for(const {path,folders} of peers) {
        const name=distinct ? folders.at(-depth) : folders.join('/');
        result.set(path,types.size>1 ? type+' · '+name : name);
      }
    }
  }
  return result;
}

export function nameTab(tab,path,qualifier) {
  const name=path.split('/').at(-1);
  const title=el('span','tab-label',label(path));
  // Retain the exact filename for assistive technology and native commands.
  if(/\.md$/i.test(name))title.append(el('span','tab-extension',name.slice(-3)));
  tab.replaceChildren(title);
  if(qualifier)tab.append(el('span','tab-folder',qualifier));
  tab.dataset.path=path;
  const identity=qualifier ? name+' · '+qualifier : name;
  tab.setAttribute('aria-label',identity);
  const close=tab.nextElementSibling;
  close.title='Close '+identity;
  close.setAttribute('aria-label',close.title);
  close.setAttribute('aria-description',path);
}

export function watchTab(tab,buffer) {
  const path=tab.dataset.path;
  function paint() {
    const feedback=buffer && saveFeedback(buffer);
    const detail=feedback && feedback.state!=='saved' ? path+' · '+feedback.label : path;
    if(tab.title===detail && tab.dataset.state===feedback?.state)return;
    tab.title=detail;
    tab.setAttribute('aria-description',detail);
    if(feedback)tab.dataset.state=feedback.state;
    else delete tab.dataset.state;
  }
  paint();
  buffer?.listeners.add(paint);
  return ()=>buffer?.listeners.delete(paint);
}
