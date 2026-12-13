import {markdown,markdownLanguage} from '@codemirror/lang-markdown';
import {StateField} from '@codemirror/state';
import {syntaxTree} from '@codemirror/language';
import {Decoration,EditorView} from '@codemirror/view';
import texmath from 'markdown-it-texmath';
import {collectReference} from './preview.js';
import {Rendered} from './live-widgets.js';

// Let the Markdown parser skip escaped characters, code and destinations first.
// The same dollar boundaries as Read keep currency out of the expression.
const dollars=texmath.rules.dollars.inline;
// A dollar can open a touching expression only after a completed one.
// A failed "$$" opener must not be reinterpreted from its second dollar.
const mathEnd=new WeakMap();
export const liveMarkdown=markdown({base:markdownLanguage,extensions:[{
  defineNodes:['InlineMath','DisplayMath'],
  parseInline:[{
    name:'Math',
    parse(cx,ch,pos){
      if(ch!==36)return -1;
      const i=pos-cx.offset,s=cx.text;
      if(s[i-1]==='$' && mathEnd.get(cx)!==pos)return -1;
      const display=s[i+1]==='$',rule=dollars[display?0:1];
      if(!rule.pre(s,false,i))return -1;
      rule.rex.lastIndex=i;
      const m=rule.rex.exec(s);
      if(!m || !rule.post(s,false,i+m[0].length-1) || !m[1].trim() ||
          (!display && /(^|[^\\])\$/.test(m[1])))return -1;
      mathEnd.set(cx,pos+m[0].length);
      return cx.addElement(cx.elt(display?'DisplayMath':'InlineMath',pos,pos+m[0].length));
    }
  }]
}]});

export const intersects=(state,from,to)=>state.selection.ranges.some(r=>r.from<=to && r.to>=from);

function propertiesEnd(doc) {
  if(doc.line(1).text.trim()!=='---')return -1;
  for(let i=2;i<=doc.lines;i++){
    const line=doc.line(i);
    if(/^(---|\.\.\.)\s*$/.test(line.text))return line.to;
  }
  return -1;
}

export function callout(state,node) {
  return /^>\s*\[!/.test(state.doc.lineAt(node.from).text.trimStart());
}

// Only block replacements may change the line structure. Cache their spans and
// definitions across caret movement. The incremental parser owns all boundaries.
function index(state){
  const blocks=[],env={},front=propertiesEnd(state.doc);
  syntaxTree(state).iterate({enter(n){
    if(n.to<=front || n.name==='Blockquote' && callout(state,n))return false;
    if(n.from<=front && n.name!=='Document')return false;
    if(n.name==='LinkReference'){
      collectReference(state.sliceDoc(n.from,n.to),env);
      return false;
    }
    if(n.name==='Table' || n.name==='DisplayMath'){
      const {from,to}=n;
      const line=state.doc.lineAt(from),end=state.doc.lineAt(to);
      if(n.name==='Table' ? n.node.parent.name==='Document' :
          !line.text.slice(0,from-line.from).trim() && !end.text.slice(to-end.from).trim()){
        blocks.push({from,to,kind:n.name==='Table'?'table':'display'});
      }
      return false;
    }
    if(n.name==='CodeBlock'||n.name==='FencedCode'||n.name==='InlineCode')return false;
  }});
  for(const block of blocks){
    const {from,to,kind}=block;
    const widget=new Rendered(kind,state.sliceDoc(from,to),env.references);
    block.range=Decoration.replace({block:true,widget}).range(from,to);
  }
  return {front,blocks,references:env.references};
}

function layout(state,items=index(state)){
  const marks=[];
  for(const {from,to,range} of items.blocks){
    if(!intersects(state,from,to))marks.push(range);
  }
  return {...items,decorations:Decoration.set(marks)};
}

export const liveBlocks=StateField.define({
  create:state=>layout(state),
  update(previous,tr){
    if(tr.docChanged || syntaxTree(tr.startState)!==syntaxTree(tr.state))return layout(tr.state);
    return tr.selection ? layout(tr.state,previous) : previous;
  },
  provide:field=>EditorView.decorations.from(field,value=>value.decorations)
});
