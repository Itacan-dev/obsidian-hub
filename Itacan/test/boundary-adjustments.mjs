// Runs in the production renderer against its loaded stylesheet. Each edit is synchronous
// so navigation, persistence and user preferences stay outside the measurement.
export function measureBoundaryEdits() {
  const nodes=[];
  const add=(name,selector,radius,frame,edge='Top')=>{
    for(const node of document.querySelectorAll(selector)){
      if(!node.checkVisibility() || !node.getClientRects().length)continue;
      nodes.push({name,selector,node,radius,frame,edge});
      break;
    }
  };
  add('Calendar','.calendar-panel','panel','protected');
  add('Plan','.plan-panel','panel','protected');
  add('Tasks','.dashboard-panels .work-panel:not(.plan-panel)','panel','protected');
  add('Files','.dashboard-panels .files','panel','protected');
  add('Progress','.dashboard-panels .progress-panel','panel','protected');
  add('Collections','.dashboard-panels .home-section.panel','panel','protected');
  for(const [name,selector] of [['Project card','.project-grid .collection-card'],['Resource card','.resource-grid .collection-card'],
    ['Empty Project','.project-grid .empty'],['Report','.report-card'],['Statistics','.stat-card'],['Preview','.task-preview'],['Roadmap','.plan-collection .content-card']])
    add(name,selector,'card','surface');
  for(const [name,selector] of [['Command','.calendar-panel header button'],['Compact','.progress-years button'],['Close','dialog[open] .icon-button'],
    ['Input','.text-input'],['Title','input[aria-label=Title]'],['Select','.field select'],['Scope','.search-scope'],['Textarea','.field textarea,textarea.text-input'],['Menu item','.action-menu button']])
    add(name,selector,'control','control');
  add('Cover','.dashboard-cover','cover','none');
  add('Dialog','dialog[open]:last-of-type','dialog','floating');
  add('Popover','.action-menu:popover-open','menu','floating');
  add('Results','.search-results','menu','floating');
  add('Notice','#message','retained','floating');
  add('Rail tree','.rail-panels > .file-tree','rail','surface');
  add('Rail Tasks','.rail-panels > .work-panel','rail','surface');
  add('Embedded tree','.folder-browser > .file-tree','retained','none');
  add('Paper','.document-pane','retained','surface');
  add('Illustration','.prose img','retained','none');
  add('Settings preview','.settings-cover','retained','surface');
  add('Location list','.task-location-picker .picker-list','retained','surface');
  add('File row','.file-row','retained','separator','Bottom');
  add('Inbox row','.inbox-row','retained','separator','Bottom');
  add('Task row','.task-row','retained','separator','Bottom');
  add('History row','.progress-row','retained','separator');
  add('Footer','dialog[open]:last-of-type footer','retained','separator');
  add('Window header rule','dialog[open]:last-of-type .dialog-header-rule','retained','separator');
  add('Vertical handle','.divider[aria-orientation=vertical]','retained','divider','Left');
  add('Horizontal handle','.split-divider[aria-orientation=horizontal]','retained','divider');
  add('Selected row','.file-row[aria-selected=true]','retained','separator','Bottom');
  const dialog=document.querySelector('dialog[open]:last-of-type');
  const footer=dialog?.querySelector('footer');
  function metrics({node,edge,name}){
    const css=getComputedStyle(node),r=node.getBoundingClientRect();
    const joined=node.matches('.scoped-search > input');
    if(joined && css.borderStartStartRadius!=='0px')throw Error('Search join lost its square inner corner');
    const m={radius:joined ? css.borderStartEndRadius : css.borderTopLeftRadius,width:css['border'+edge+'Width'],shadow:css.boxShadow,outline:css.outline,
      rect:[r.x,r.y,r.width,r.height],inner:node.clientWidth,minHeight:css.minBlockSize};
    if(node.matches('.dashboard-panels .panel') && node.firstElementChild?.matches('header')){
      m.headerInset=node.firstElementChild.getBoundingClientRect().left-r.left;
    }
    if(name==='Footer' && footer?.firstElementChild){
      const body=dialog.querySelector('.dialog-body');
      if(body){
        const prev=body.querySelector('.settings-fields') || body;
        m.clearance=[r.top-prev.getBoundingClientRect().bottom,footer.firstElementChild.getBoundingClientRect().top-r.top-parseFloat(m.width)];
      }
    }
    if(name==='Horizontal handle' || name==='Vertical handle'){
      m.track=css.cursor==='row-resize'?r.height:r.width;
      m.panes=[...document.querySelectorAll('.pane')].map(e=>[e.clientWidth,e.clientHeight,e.style.flexGrow]);
    }
    return m;
  }
  const expectedRadius={control:6,panel:8,card:8,rail:8,dialog:12,menu:8,cover:10};
  for(const n of nodes){
    const m=metrics(n);
    if(n.radius in expectedRadius)checkInitial(m.radius,expectedRadius[n.radius]+'px',n.name+' radius');
    if(n.frame!=='none')checkInitial(m.width,'1px',n.name+' stroke');
  }
  function checkInitial(actual,expected,label){
    if(actual!==expected)throw Error(label+' measured '+actual+', expected '+expected);
  }
  const rules=[...document.styleSheets].flatMap(sheet=>[...sheet.cssRules]);
  const all=()=>nodes.map(metrics), changes=[];
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const swaps=[
    ['panel','--panel-radius','15px'],['card','--card-radius','4px'],['control','--control-radius','9px'],
    ['menu','--menu-radius','11px'],['cover','border-radius','17px','.dashboard-cover'],
    ['dialog','border-radius','18px','.dialog'],['rail','--rail-panel-radius','14px','.rail-panels'],
    ['control','--control-frame-width','3px'],['surface','--surface-frame-width','3px'],
    ['floating','--floating-frame-width','3px'],['separator','--separator-width','2px'],['divider','--divider-stroke-width','3px'],
    ['dialog','box-shadow','0 8px 26px var(--dialog-shadow)','.dialog']
  ];
  for(const [role,property,value,selector=':root'] of swaps){
    const rule=rules.find(r=>r.selectorText===selector && r.style.getPropertyValue(property));
    if(!rule && role==='rail' && !document.querySelector('.desk'))continue; // lazy desk stylesheet
    check(rule,'Missing owner '+selector+' / '+property);
    const key=property.includes('radius')?'radius':property==='box-shadow'?'shadow':'width';
    const old=rule.style.getPropertyValue(property),priority=rule.style.getPropertyPriority(property);
    const before=all();let during;
    try{rule.style.setProperty(property,value,priority);during=all();}
    finally{rule.style.setProperty(property,old,priority);}
    const after=all();
    check(equal(before,after),'Restoration failed '+property);
    const targets={};
    for(const [i,n] of nodes.entries()){
      const a=before[i],b=during[i];
      const target=(key==='width'?n.frame:n.radius)===role;
      for(const field of ['radius','width','shadow','outline']){
        if(target && field===key){
          check(key==='shadow'?a.shadow!==b.shadow:b[key]===value,n.name+' did not follow '+property+' ('+b[key]+')');
        }else check(a[field]===b[field],property+' leaked to '+n.name+' '+field);
      }
      if(key!=='width')check(equal(a.rect,b.rect),property+' altered '+n.name+' bounds');
      if(n.frame==='protected' && b.headerInset!==undefined)check(Math.abs(b.headerInset-15)<.1,'Header inset '+b.headerInset);
      if(role==='divider' && b.track!==undefined)check(a.track===5 && b.track===5 && equal(a.panes,b.panes),'Divider track or shares moved');
      if(role==='separator' && n.name==='Footer' && a.clearance && dialog?.querySelector('.settings-panel,.task-form')){
        const gap=document.documentElement.dataset.density==='Compact'?12:16;
        for(const m of [a,b])check(m.clearance.every(v=>Math.abs(v-gap)<=1),'Footer clearance '+m.clearance);
      }
      if(target){
        const more=key==='width'?['rect','inner','minHeight','clearance','track','panes']:[];
        const summary=m=>Object.fromEntries([key,...more].filter(k=>k in m).map(k=>[k,m[k]]));
        targets[n.name]=[summary(a),summary(b),summary(after[i])];
      }
    }
    changes.push({selector,property,authored:old,temporary:value,restored:true,compared:nodes.length,targets});
  }
  return changes;
}
