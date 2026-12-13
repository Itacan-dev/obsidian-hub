import {Decoration,EditorView,ViewPlugin,keymap} from '@codemirror/view';
import {Prec,StateEffect} from '@codemirror/state';
import {syntaxTree} from '@codemirror/language';
import {localURL,linkToken,liveDestination} from './preview.js';
import {liveMarkdown,liveBlocks,intersects,callout} from './live-syntax.js';
import {liveBuffer,followHint,Marker,Picture,Rendered} from './live-widgets.js';

const refresh=StateEffect.define();
const hide=Decoration.replace({});
const linkName=name=>name==='Link' || name==='Autolink';

function destination(state,node,note) {
  const token=linkToken(state.sliceDoc(node.from,node.to),state.field(liveBlocks).references);
  if(token?.type!=='link_open')return;
  return liveDestination(token.attrGet('href'),note);
}

// CodeMirror normally skips a block widget on vertical movement. Enter its
// first or last line only when native motion would cross the entire block.
function vertical(view,forward){
  const {state}=view,range=state.selection.main;
  if(!range.empty || state.selection.ranges.length!==1)return false;
  const line=state.doc.lineAt(range.head);
  const next=state.field(liveBlocks).blocks.find(b=>forward ? b.from===line.to+1 : b.to===line.from-1);
  if(!next)return false;
  const target=view.moveVertically(range,forward);
  if(forward ? target.head<=line.to : target.head>=line.from)return false;
  const row=state.doc.lineAt(forward?next.from:next.to);
  view.dispatch({selection:{anchor:Math.min(row.to,row.from+range.head-line.from)},scrollIntoView:true,userEvent:'select'});
  return true;
}

function commands(follow,buffer) {
  const invoke=href=>{
    if(!href || !buffer.available())return false;
    follow(href);
    return true;
  };
  return [
    EditorView.domEventHandlers({
      mousedown(event,view){
        if(event.button!==0 || !(event.ctrlKey || event.metaKey))return false;
        const link=event.target.closest('[data-href]');
        return !!link && invoke(link.dataset.href);
      }
    }),
    Prec.high(keymap.of([
      {key:'ArrowDown',run:view=>vertical(view,true)},
      {key:'ArrowUp',run:view=>vertical(view,false)},
      {key:'Mod-Enter',run({state}){
        const {head,empty}=state.selection.main;
        if(!empty)return false;
        for(const side of [-1,1]){
          let link,literal=head<=state.field(liveBlocks).front;
          for(let n=syntaxTree(state).resolveInner(head,side);n;n=n.parent){
            if(n.name==='Image' || n.name==='Blockquote' && callout(state,n))literal=true;
            if(linkName(n.name))link=n;
          }
          if(link && literal)return true;
          if(link && invoke(destination(state,link,buffer.path)))return true;
        }
        return false;
      }}
    ]))
  ];
}

function decorate(view,buffer,access) {
  const {state}=view,tree=syntaxTree(state),doc=state.doc;
  const marks=[],seen=new Set(),{front,references}=state.field(liveBlocks);
  const selected=(a,b)=>intersects(state,a,b);
  const mark=(from,to,spec)=>{
    if(from<to)marks.push(Decoration.mark(typeof spec==='string'?{class:spec}:spec).range(from,to));
  };
  const replace=(from,to,widget)=>{
    if(from<to)marks.push((widget?Decoration.replace({widget}):hide).range(from,to));
  };
  const lineMark=(pos,cls)=>marks.push(Decoration.line({class:cls}).range(doc.lineAt(pos).from));
  const symbol=(from,to,active,widget)=>active ? mark(from,to,'live-syntax') : replace(from,to,widget);

  function image(node) {
    const raw=state.sliceDoc(node.from,node.to);
    const token=linkToken(raw,references);
    if(token?.type!=='image')return;
    try{
      const url=localURL(token.attrGet('src'),buffer.path);
      if(!url)return;
      const path=decodeURIComponent(url.pathname.slice(1));
      const permitted=()=>buffer.available() && buffer.documents.permitted(path);
      access.set(path,permitted());
      if(!access.get(path))return;
      url.searchParams.set('library',buffer.session);
      replace(node.from,node.to,new Picture(url.href,token.content,raw,permitted));
    } catch { /* Invalid percent escapes or URLs remain editable. */ }
  }

  function enter(n) {
    const {name,from,to}=n;
    if(name==='Document')return;
    if(from<=front || name==='LinkReference' || name==='Table' || name==='Blockquote' && callout(state,n))return false;
    const id=name+':'+from;
    if(seen.has(id))return false;
    seen.add(id);
    const line=doc.lineAt(from),active=selected(from,to);
    if(name==='Image'){
      if(!active && line.to>=to)image(n);
      return false;
    }
    if(linkName(name)){
      const href=destination(state,n,buffer.path);
      if(!href)return false;
      const attributes={'data-href':href,title:href+' · '+followHint,'aria-description':followHint};
      mark(from,to,{class:'live-link',attributes});
      const delimiters=n.node.getChildren('LinkMark');
      if(!active && line.to>=to && delimiters.length>1){
        replace(from,delimiters[0].to);
        replace(delimiters[1].from,to);
      }
      if(active)return false;
    }
    if(name==='InlineMath'||name==='DisplayMath'){
      if(!active && line.to>=to)replace(from,to,new Rendered('math',state.sliceDoc(from,to)));
      else if(active)mark(from,to,'live-tex');
      return false;
    }
    const heading=/^(?:ATX|Setext)Heading([1-6])$/.exec(name);
    if(heading){
      lineMark(from,'live-heading live-h'+heading[1]);
      for(const token of n.node.getChildren('HeaderMark')){
        const opening=token.from===from;
        const end=opening ? token.to+(state.sliceDoc(token.to,token.to+1)===' '?1:0) : token.to;
        symbol(token.from,end,active);
        if(!active && name.startsWith('Setext'))lineMark(token.from,'live-rule');
      }
    }
    if(name==='Emphasis'||name==='StrongEmphasis'||name==='Strikethrough'||name==='InlineCode'){
      const tagName={Emphasis:'em',StrongEmphasis:'strong',Strikethrough:'s',InlineCode:'code'}[name];
      mark(from,to,{tagName,class:name==='InlineCode'?'live-code live-inline':''});
      for(let child=n.node.firstChild;child;child=child.nextSibling)
        if(child.name.endsWith('Mark'))symbol(child.from,child.to,active);
      if(name==='InlineCode')return false;
    }
    if(name==='ListMark'){
      const task=n.node.parent.getChild('Task')?.getChild('TaskMarker');
      const raw=state.sliceDoc(from,to);
      const ordered=n.node.parent.parent.name==='OrderedList';
      const editing=selected(from,line.to);
      // A later paragraph in the same item can also parse as Task.
      // Inline replacements must never consume the intervening lines.
      if(task && task.to<=line.to && !state.sliceDoc(to,task.from).trim()){
        const checked=/x/i.test(state.sliceDoc(task.from,task.to));
        if(ordered)symbol(from,to,editing,new Marker('marker',raw));
        symbol(ordered?task.from:from,task.to,editing,new Marker('task'+(checked?' checked':''),checked?'✓':''));
      }else symbol(from,to,editing,new Marker('marker',ordered?raw:'•'));
    }
    if(name==='Blockquote'){
      for(let i=line.number,end=doc.lineAt(to).number;i<=end;i++)lineMark(doc.line(i).from,'live-quote');
    }
    if(name==='QuoteMark')symbol(from,to,selected(line.from,line.to),new Marker('bar',''));
    if(name==='FencedCode'||name==='CodeBlock'){
      const fences=n.node.getChildren('CodeMark');
      for(let i=line.number,end=doc.lineAt(to).number;i<=end;i++)lineMark(doc.line(i).from,'live-code live-block');
      if(fences.length===2){
        for(const fence of fences){
          symbol(fence.from,fence.to,active);
          if(!active && doc.lineAt(fence.from).text.trim()===state.sliceDoc(fence.from,fence.to))lineMark(fence.from,'live-rule');
        }
        const info=n.node.getChild('CodeInfo');
        if(info)mark(info.from,info.to,'live-info');
      }
      return false;
    }
  }
  for(const {from,to} of view.visibleRanges)tree.iterate({from,to,enter});
  return Decoration.set(marks,true);
}

export function livePreview(buffer,follow) {
  return [liveMarkdown,liveBuffer.of(buffer),liveBlocks,commands(follow,buffer),ViewPlugin.fromClass(class {
    constructor(view){
      this.access=new Map();
      this.decorations=decorate(view,buffer,this.access);
      this.check=()=>{
        for(const [path,wasAllowed] of this.access){
          if(wasAllowed!==(buffer.available() && buffer.documents.permitted(path))){
            view.dispatch({effects:refresh.of(null)});
            break;
          }
        }
      };
      document.addEventListener('itacan-work-updated',this.check);
    }
    update(update){
      if(update.docChanged || update.selectionSet || update.viewportChanged || update.focusChanged ||
        update.transactions.some(t=>t.effects.some(e=>e.is(refresh))) || syntaxTree(update.startState)!==syntaxTree(update.state)){
        this.access.clear();
        this.decorations=decorate(update.view,buffer,this.access);
      }
    }
    destroy(){document.removeEventListener('itacan-work-updated',this.check);}
  },{decorations:value=>value.decorations})];
}
