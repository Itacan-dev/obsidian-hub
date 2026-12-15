import {documentHeader} from './header.js';
import {button,el,report,quietIconCommand} from '../ui/elements.js';

export function mediaView(record,position,sourceURL,command) {
  const pdf=record.kind==='pdf';
  // Inbox attachments keep their own title and controls.
  const root=el('section',sourceURL?'document-pane panel':'document-pane');
  const header=sourceURL ? {toolbar:el('header','document-tools')} : documentHeader(record.path,command);
  const {toolbar,controls}=header;
  toolbar.classList.add('media-tools');
  const area=el('div',pdf && !sourceURL ? 'media-area pdf-viewport' : 'media-area');
  area.classList.add('scroll-measure');
  const pageInput=el('input','media-page-number');
  pageInput.type='number';pageInput.min='1';pageInput.setAttribute('aria-label','PDF page');
  const pageCount=el('span','muted');
  let page=Math.max(1,Number(position.page)||1),zoom=Math.max(0,Math.min(4,Number(position.zoom)||0));
  let pdfDocument,loading,worker,port,library,renderTask,disposed=false,serial=0,loadId=0,etag;
  let scrollX=position.scrollX||0,scrollY=position.scrollY||0;
  let surface='loading';
  const url=new URL(sourceURL || 'itacan://app/media/'+record.path.split('/').map(encodeURIComponent).join('/'));
  url.searchParams.set('library',record.session);
  const previous=sourceURL ? button('Previous page',()=>turn(page-1)) : quietIconCommand('Previous page','previousPage',()=>turn(page-1));
  const next=sourceURL ? button('Next page',()=>turn(page+1)) : quietIconCommand('Next page','nextPage',()=>turn(page+1));
  function turn(number) {
    if(!pdfDocument || !Number.isFinite(number))return;
    page=Math.max(1,Math.min(pdfDocument.numPages,Math.trunc(number)));
    scrollY=scrollX=0;return render();
  }
  pageInput.onchange=()=>turn(pageInput.valueAsNumber)?.catch(report);
  const fit=button('Fit',()=>magnify(0));
  function magnify(value){rememberScroll();zoom=value;return render();}
  const decrease=()=>magnify(Math.max(.25,(zoom||1)/1.25));
  const increase=()=>magnify(Math.min(4,(zoom||1)*1.25));
  if(sourceURL) {
    const smaller=button('−',decrease),larger=button('+',increase);
    smaller.setAttribute('aria-label','Zoom out');larger.setAttribute('aria-label','Zoom in');
    if(pdf)toolbar.append(previous,pageInput,pageCount,next);
    toolbar.append(smaller,fit,larger);
  } else {
    if(pdf) {
      const pages=el('div','media-pages'),count=el('div','media-count');
      pages.setAttribute('role','group');pages.setAttribute('aria-label','Page navigation');
      count.append(pageInput,pageCount);
      pages.append(previous,count,next);
      controls.append(pages);
    }
    const scale=el('div','media-zoom');
    scale.setAttribute('role','group');scale.setAttribute('aria-label','Zoom');
    fit.classList.add('quiet','media-fit');
    scale.append(quietIconCommand('Zoom out','zoomOut',decrease),fit,quietIconCommand('Zoom in','zoomIn',increase));
    controls.append(scale);
  }
  root.append(toolbar,area);
  // While the surface is loading, its empty viewport cannot tell us where
  // the user was reading. Keep the requested offsets until first placement.
  function rememberScroll(){
    if(surface!=='ready' || !area.clientWidth || !area.clientHeight)return;
    scrollX=area.scrollLeft;scrollY=area.scrollTop;
  }
  function restore(){
    if(surface!=='sized' || !area.clientWidth || !area.clientHeight)return;
    area.scrollLeft=scrollX;area.scrollTop=scrollY;
    surface='ready';
  }
  async function render() {
    if(disposed)return;
    const ticket=++serial;
    surface='loading';
    // Fit derives page scale from the native client width. Fixed zoom has
    // independent dimensions and can use both shared scrollbar lanes.
    area.classList.toggle('scrollport',!!zoom);
    fit.textContent=zoom ? Math.round(zoom*100)+'% · Fit' : 'Fit';
    if(etag===undefined)return;
    if (!pdf) {
      const picture=el('img','media-image');picture.alt=record.path.split('/').at(-1);
      picture.onload=()=>{
        if(ticket!==serial || disposed)return;
        if(zoom)picture.style.width=picture.naturalWidth*zoom+'px';
        surface='sized';restore();
      };
      picture.onerror=()=>{if(ticket===serial)area.textContent='Image unavailable · '+record.path;};
      if(zoom)picture.classList.add('scaled-image');
      area.replaceChildren(picture);picture.src=url.href+'&v='+loadId;return;
    }
    if(!pdfDocument)return;
    const previousRender=renderTask;
    previousRender?.cancel();
    let sheet;
    try {sheet=await pdfDocument.getPage(page);}
    catch(error){if(ticket===serial && !disposed)throw error;return;}
    if(ticket!==serial || disposed)return;
    const base=sheet.getViewport({scale:1});
    const scale=zoom || Math.max(.1,Math.min(2,((area.clientWidth || 640)-24)/base.width));
    const viewport=sheet.getViewport({scale});
    const paper=el('div','media-paper'),canvas=el('canvas'),layer=el('div','pdf-text-layer');
    paper.style.width=viewport.width+'px';paper.style.height=viewport.height+'px';
    paper.style.setProperty('--total-scale-factor',String(scale*(sheet.userUnit||1)));
    const ratio=Math.min(devicePixelRatio || 1,2,4096/Math.max(viewport.width,viewport.height));
    canvas.width=Math.max(1,Math.floor(viewport.width*ratio));canvas.height=Math.max(1,Math.floor(viewport.height*ratio));
    canvas.setAttribute('aria-label','PDF page '+page);paper.append(canvas,layer);area.replaceChildren(paper);
    previous.disabled=page<=1;next.disabled=page>=pdfDocument.numPages;pageInput.value=page;pageInput.max=pdfDocument.numPages;
    pageCount.textContent='/ '+pdfDocument.numPages;
    // The paper's measured size is final now. A slower canvas or text layer
    // must not scroll the user back after they have started browsing.
    surface='sized';restore();
    const task=sheet.render({canvas,viewport,transform:[ratio,0,0,ratio,0,0]});
    renderTask=task;
    try {
      await task.promise;
      if(ticket!==serial || disposed)return;
      await new library.TextLayer({textContentSource:sheet.streamTextContent(),container:layer,viewport}).render();
    } catch(error){if(ticket===serial && !disposed)throw error;}
  }
  async function release() {
    const task=loading,oldWorker=worker,oldPort=port;
    loading=worker=port=pdfDocument=null;
    try { await task?.destroy(); } finally { oldWorker?.destroy();oldPort?.terminate(); }
  }
  function load() {
    rememberScroll();
    surface='loading';etag=undefined;
    ++serial;
    const ticket=++loadId;
    loadSource(ticket).catch(error=>{if(ticket===loadId)unavailable(error);});
  }
  async function loadSource(ticket) {
    if(pdf)await release();
    if(ticket!==loadId || disposed)return;
    const response=await fetch(url,{method:pdf?'GET':'HEAD',cache:'no-store'});
    if(ticket!==loadId || disposed)return;
    if(!response.ok)throw Error((pdf?'PDF':'Image')+' unavailable · '+record.path);
    etag=response.headers.get('etag');
    if(pdf) {
      const bytes=new Uint8Array(await response.arrayBuffer());
      library=await import('pdfjs-dist/build/pdf.mjs');
      if(ticket!==loadId || disposed)return;
      port=new Worker('/pdf/pdf.worker.min.js',{type:'module'});
      worker=library.PDFWorker.create({port});
      const task=library.getDocument({data:bytes,worker,useWorkerFetch:true,useWasm:false,
        cMapUrl:'itacan://app/pdf/cmaps/',cMapPacked:true,standardFontDataUrl:'itacan://app/pdf/standard_fonts/',
        wasmUrl:'itacan://app/pdf/wasm/',iccUrl:'itacan://app/pdf/iccs/'});
      loading=task;
      const opened=await task.promise;
      if(ticket!==loadId || disposed)return;
      pdfDocument=opened;page=Math.min(page,opened.numPages);
    }
    await render();
  }
  function unavailable(error) {
    if(disposed)return;
    rememberScroll();
    ++serial;++loadId;surface='loading';etag=undefined;
    if(pdf)release().catch(report);
    area.replaceChildren(el('p','empty',error.message || String(error)));
  }
  async function revalidate() {
    if(!mounted || disposed)return;
    const ticket=loadId;
    try {
      const response=await fetch(url,{method:'HEAD',cache:'no-store'});
      if(ticket!==loadId || disposed)return;
      if(!response.ok)throw Error('Document unavailable · '+record.path);
      if(response.headers.get('etag')!==etag)load();
    } catch(error){if(ticket===loadId)unavailable(error);}
  }
  window.addEventListener('focus',revalidate);
  let mounted=false,width;
  const resize=new ResizeObserver(()=>{
    const current=area.clientWidth;
    if(mounted && pdfDocument && !zoom && current && width!==current){
      rememberScroll();render().catch(unavailable);
    } else restore();
    width=current;
  });
  resize.observe(area);
  return {root,display(){},mounted(){if(!mounted){mounted=true;load();}},
    // Moving a retained pane under a new split resets browser scrolling.
    preserveScroll(){
      if(surface!=='ready' || disposed)return;
      rememberScroll();
      surface='sized';
      return restore;
    },
    snapshot(){rememberScroll();return {page,zoom,scrollX,scrollY};},
    dispose(){disposed=true;serial++;loadId++;resize.disconnect();window.removeEventListener('focus',revalidate);release().catch(report);}
  };
}
