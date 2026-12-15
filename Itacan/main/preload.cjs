const { contextBridge, ipcRenderer, webUtils } = require('electron');

async function call(channel, ...args) {
  const reply = await ipcRenderer.invoke(channel, ...args);
  if (reply.error) throw Error(reply.error);
  return reply.value;
}
function droppedFiles(files) {
  return Promise.all(files.map(async file=>webUtils.getPathForFile(file) ||
    {name:file.name,bytes:new Uint8Array(await file.arrayBuffer())}));
}
contextBridge.exposeInMainWorld('itacan', {
  onScrollbarPolicy:handler=>{
    let closed = false, current;
    function deliver(value) {
      if (value !== 'auto' && value !== 'always') value = 'native';
      if (closed || value === current) return;
      current = value;
      handler(value);
    }
    const listener = (_event,value) => deliver(value);
    ipcRenderer.on('scrollbar-policy',listener);
    // A live change can overtake the initial read.
    const initial = value => { if (!current) deliver(value); };
    call('scrollbar-policy').then(initial,() => initial('native'));
    return () => {
      closed = true;
      ipcRenderer.removeListener('scrollbar-policy',listener);
    };
  },
  statisticsNotes: id => call('statistics-notes',id),
  work: id => call('work-read', id),
  explorerPlanRelevance: (id,workspace) => call('explorer-plan-relevance',id,workspace),
  ...Object.fromEntries(['task','event','workspace','category','oath','roadmap','music','settings','progress','layout','plan','capture','inbox'].map(
    group=>[group,(id,action,data)=>call(group+'-operation',id,action,data)])),
  search:(id,request)=>call('search',id,request),
  onSearchMatches:(id,token,handler)=>{
    const listener=(_event,session,query,matches)=>{if(id===session && token===query) handler(matches);};
    ipcRenderer.on('search-matches',listener);
    return ()=>ipcRenderer.removeListener('search-matches',listener);
  },
  cancelSearch:(id,token)=>call('cancel-search',id,token),
  documentPath:(id,file,requireReadable=false)=>call('document-path',id,file,requireReadable),
  documentLink:(id,file)=>call('document-link',id,file),
  getDraft:(id,file)=>call('get-draft',id,file),
  putDraft:(id,file,draft)=>call('put-draft',id,file,draft),
  readDevicePreferences:()=>call('read-device-preferences'),
  saveDevicePreferences:settings=>call('save-device-preferences',settings),
  listDeviceApps:()=>call('device-apps'),
  chooseDeviceApp:()=>call('choose-device-app'),
  removeDeviceApp:id=>call('remove-device-app',id),
  launchDeviceApp:id=>call('launch-device-app',id),
  onWorkChanged:handler=>ipcRenderer.on('work-changed',(_event,id)=>handler(id)),
  onNotice:handler=>ipcRenderer.on('library-notice',(_event,message)=>handler(message)),
  copyItem: (id,path,parent) => call('copy-item',id,path,parent),
  copyPaths: (id,paths) => call('copy-paths',id,paths),
  revealItem: (id,path) => call('reveal-item',id,path),
  moveItem: (id, from, parent, name, trash) => call('move-item', id, from, parent, name, trash),
  fileText: (id, data) => call('file-text', id, data),
  captureFiles: id => call('capture-files', id),
  stageFiles: async (id,files)=>call('stage-files',id,await droppedFiles(files)),
  importFiles: async (id,parent,files,workspace)=>call('import-files',id,parent,await droppedFiles(files),workspace),
  resolveAttachment: (id, capture, parent, staged) => call('resolve-attachment', id, capture, parent, staged),
  home: () => call('home'),
  chooseLibrary: mode => call('choose-library',mode),
  entries: (id, folder, times) => call('entries', id, folder, times),
  create: (id,parent,name,kind,text,source,destination)=>call('create',id,parent,name,kind,text,source,destination),
  readNote: (id, file) => call('read-note', id, file),
  filePreview: (id, file) => call('file-preview', id, file),
  resolveLayout: (id, layout) => call('resolve-layout', id, layout),
  openAttachment: (id, file) => call('open-attachment', id, file),
  verifyNote: (id,file,text,format) => call('verify-note',id,file,text,format),
  saveNote: (id, file, text, revision) => call('save-note', id, file, text, revision),
  openWebLink: url => call('web-link', url),
  onRequestClose: handler => { ipcRenderer.on('request-close', () => handler()); },
  answerClose: allowed => call('close-answer', allowed)
});
