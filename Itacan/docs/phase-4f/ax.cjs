// Run in the fixture driver after the DOM observer. Match AX and DOM by backend node ID.
async function addNames(sample,call,evaluate){
  const [dom,tree]=await Promise.all([call('DOMSnapshot.captureSnapshot',{computedStyles:[]}),call('Accessibility.getFullAXTree')]);
  const names=new Map(tree.nodes.filter(n=>!n.ignored).map(n=>[n.backendDOMNodeId,n]));
  const controls=new Map(sample.controls.map(b=>[b.id,b]));
  const nodes=dom.documents[0].nodes, strings=dom.strings;
  for(const [i,attrs] of nodes.attributes.entries()){
    if(!attrs)continue;
    for(let a=0;a<attrs.length;a+=2){
      if(strings[attrs[a]]!=='data-phase4f-probe')continue;
      const b=controls.get(strings[attrs[a+1]]), ax=names.get(nodes.backendNodeId[i]);
      if(b && ax){b.axRole=ax.role?.value;b.axName=ax.name?.value;b.axState=Object.fromEntries((ax.properties||[]).filter(p=>['pressed','disabled','expanded','selected','busy'].includes(p.name)).map(p=>[p.name,p.value.value]));}
    }
  }
  await evaluate("document.querySelectorAll('[data-phase4f-probe]').forEach(n=>n.removeAttribute('data-phase4f-probe'));void 0");
}
