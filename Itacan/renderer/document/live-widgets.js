import {Facet} from '@codemirror/state';
import {WidgetType} from '@codemirror/view';
import katex from 'katex';
import {tableHTML} from './preview.js';
import {checkFace} from '../ui/field.js';

export const liveBuffer=Facet.define({combine:values=>values[0]});
export const followHint=(/Mac/.test(navigator.platform)?'Cmd':'Ctrl')+'+click or '+(/Mac/.test(navigator.platform)?'Cmd':'Ctrl')+'+Enter to follow · Click to edit';

// Widgets never own document state. Resolve their current position at the time
// of the gesture, since unrelated edits can move a reused widget.
function followGesture(event){
  return event.type==='mousedown' && (event.ctrlKey || event.metaKey) && event.target.closest('[data-href]');
}

function editable(node,view) {
  node.onmousedown=event=>{
    if(event.button!==0 || !node.isConnected)return;
    if(followGesture(event))return;
    if(node.clientHeight && node.scrollWidth>node.clientWidth && event.clientY>node.getBoundingClientRect().top+node.clientHeight)return;
    event.preventDefault();
    const head=view.posAtDOM(node,0);
    view.focus();
    view.dispatch({selection:{anchor:event.shiftKey?view.state.selection.main.anchor:head,head},scrollIntoView:true});
  };
  return node;
}

export class Rendered extends WidgetType {
  constructor(kind,raw,references){ super();Object.assign(this,{kind,raw,references}); }
  eq(other){return this.kind===other.kind && this.raw===other.raw && this.references===other.references;}
  toDOM(view){
    const inline=this.kind==='math',table=this.kind==='table';
    const node=editable(document.createElement(inline?'span':'div'),view);
    try {
      if(table){
        const html=tableHTML(this.raw,this.references,view.state.facet(liveBuffer).path);
        if(!html)throw Error('Use table source');
        node.innerHTML=html;
        for(const a of node.querySelectorAll('a[href]')){
          a.dataset.href=a.getAttribute('href');
          a.removeAttribute('href');
          a.title=followHint;
        }
      } else {
        const size=this.raw.startsWith('$$')?2:1;
        katex.render(this.raw.slice(size,-size).trim(),node,{displayMode:!inline,trust:false,throwOnError:true});
      }
      node.className='live-'+this.kind;
      node.title='Click to edit source';
    } catch {
      node.textContent=this.raw;
      node.className='live-literal';
    }
    return node;
  }
  ignoreEvent(event){return !event.target.closest('a[data-href]');}
}

export class Picture extends WidgetType {
  constructor(src,alt,raw,permitted) {super();Object.assign(this,{src,alt,raw,permitted});}
  eq(other){return this.src===other.src && this.raw===other.raw;}
  toDOM(view){
    const box=editable(document.createElement('span'),view);
    const image=document.createElement('img');
    image.className='live-image';
    image.alt=this.alt;
    image.draggable=false;
    const fallback=()=>{
      if(!box.isConnected)return;
      box.textContent=this.raw;
      view.requestMeasure();
    };
    image.onerror=fallback;
    image.onload=()=>{
      if(!box.isConnected)return;
      if(!this.permitted())fallback();
      else view.requestMeasure();
    };
    box.append(image);
    image.src=this.src;
    return box;
  }
  ignoreEvent(event){return !followGesture(event);}
  destroy(box){
    const image=box.querySelector('img');
    if(image){
      image.onload=image.onerror=null;
      image.removeAttribute('src');
    }
  }
}

export class Marker extends WidgetType {
  constructor(kind,value){super();this.kind=kind;this.value=value;}
  eq(other){return this.kind===other.kind && this.value===other.value;}
  toDOM(view){
    const node=editable(document.createElement('span'),view);
    node.className='live-'+this.kind;
    if(this.kind==='task'){
      node.classList.toggle('checked',this.value);
      node.setAttribute('role','img');
      node.setAttribute('aria-label',this.value?'Completed':'Open');
      node.append(checkFace(this.value));
    }else node.textContent=this.value;
    return node;
  }
}
