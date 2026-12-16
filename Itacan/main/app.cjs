const { app, BrowserWindow, dialog, ipcMain, clipboard, Menu, nativeTheme, protocol, session, shell, powerMonitor } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { openLibrary, atomicReplace, confirmReadableFile, imageTypes } = require('./library.cjs');
const { managedArtwork, artworkPath } = require('./category-artwork.cjs');

const { LibrarySearch } = require('./search.cjs');
const { readFilePreview } = require('./file-preview.cjs');
const { captureResponse } = require('./capture-attachment.cjs');
const { DeviceDrafts } = require('./drafts.cjs');
const { oathAllows, oathOwners } = require('../contracts/oath-scope.cjs');
const { visibleWork } = require('./visible-work.cjs');
const { allowsLayout } = require('../contracts/oath-layout.cjs');
const { nextPlanBoundary } = require('./plan.cjs');
const { audioPath, audioTypes } = require('./music.cjs');
const { createReadStream } = require('node:fs');
const { Readable } = require('node:stream');
const { installDeviceShortcuts, readWindowBounds, rememberWindowBounds } = require('./settings.cjs');
const { watchScrollbarPolicy } = require('./scrollbar-policy.cjs');
const search = new LibrarySearch();

const appURL = 'itacan://app/index.html';
protocol.registerSchemesAsPrivileged([{ scheme: 'itacan', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.isPackaged && !app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', path.join(app.getPath('appData'), 'Itacan Development'));
}
const settingsFile = path.join(app.getPath('userData'), 'settings.json');
const fromSource = !app.isPackaged && app.commandLine.hasSwitch('itacan-dev');
const publicDir = fromSource ? path.join(app.getAppPath(), 'build/app/public') : path.join(__dirname, '../public');
const types = { ...imageTypes, '.js': 'text/javascript', '.mjs':'text/javascript', '.bcmap':'application/octet-stream', '.pfb':'application/octet-stream', '.wasm':'application/wasm', '.bin':'application/octet-stream', '.icc':'application/octet-stream', '.otf':'font/otf', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: itacan://image itacan://media; media-src 'self' itacan://audio; worker-src 'self'; font-src 'self' blob:; connect-src 'self' itacan://media; base-uri 'none'; form-action 'none'; frame-src 'none'";
const { statisticsNotes } = require('./progress.cjs');
const { explorerPlanRelevance } = require('./plan-relevance.cjs');
const { LibraryWork } = require('./work.cjs');
const { createItem, saveDocument, copyItem, moveItem, importFiles, captureFiles, resolveAttachment, fileText } = require('./files.cjs');
let library;
let work;
let scopeGeneration = 0;
let win;
let closeRequested = false;
let closeApproved = false;
let startupMessage = '';

async function serve(request) {
  try {
    const url = new URL(request.url);
    if(url.hostname==='app' && url.pathname.startsWith('/capture/')){
      const generation=scopeGeneration;
      return await captureResponse(request,url,library,()=>generation===scopeGeneration?work:null,csp);
    }
    let relative = decodeURIComponent(url.pathname.slice(1));
    const media = url.hostname === 'media' || (url.hostname === 'app' && relative.startsWith('media/'));
    if (media && url.hostname === 'app') relative = relative.slice(6);
    let file, type;
    if (url.hostname === 'audio') {
      if (!library || !work?.latest || url.searchParams.get('library') !== library.session || !oathAllows(work.latest,relative)) return new Response(null,{status:404});
      file = await audioPath(library,relative);
      const {size} = await fs.stat(file);
      const range = request.headers.get('range');
      let start=0, end=size-1;
      if (range) {
        const match=/^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match || !match[1] && !match[2]) return new Response(null,{status:416});
        start=match[1] ? Number(match[1]) : Math.max(size-Number(match[2]),0);
        end=match[1] && match[2] ? Math.min(size-1,Number(match[2])) : size-1;
        if (!Number.isSafeInteger(start) || start>end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
      }
      const headers={'Content-Type':audioTypes[path.extname(relative).toLowerCase()],'Accept-Ranges':'bytes','Content-Length':String(end-start+1)};
      if (range) headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
      const stream = size && request.method!=='HEAD' ? Readable.toWeb(createReadStream(file,{start,end,signal:request.signal})) : null;
      return new Response(stream,{status:range?206:200,headers});
    }
    if (url.hostname === 'image' || media) {
      type = imageTypes[path.extname(relative).toLowerCase()];
      if (!type && media && /\.pdf$/i.test(relative)) type = 'application/pdf';
      if (!type || !library || !work?.latest || url.searchParams.get('library') !== library.session) return new Response(null, { status: 404 });
      if (url.hostname === 'image') {
        const selected=library;
        relative=await selected.researchLinkPath(relative);
        if (selected!==library) return new Response(null,{status:404});
      }
      if (url.hostname === 'image' && managedArtwork.test(relative)) {
        const state = work?.latest;
        const owners = state.oath?.status === 'active' ? oathOwners(state.oath) : null;
        const allowed = state?.projectCategories?.some(category => category.artwork === relative &&
          (!owners || owners.some(owner=>state.projectCategoriesByPath?.[owner] === category.id)));
        if (!allowed) return new Response(null,{status:403});
        file = await artworkPath(library,relative);
      } else {
        if (!oathAllows(work?.latest || {},relative)) return new Response(null,{status:403});
        file = await library.attachmentPath(relative);
      }
    } else {
      if (url.hostname !== 'app' || relative.split('/').some(part => !part || !/^[a-z0-9_.-]+$/i.test(part) || part.startsWith('.'))) {
        return new Response(null, { status: 404 });
      }
      file = path.join(publicDir, relative);
      type = types[path.extname(file)];
      if (!type) return new Response(null, { status: 404 });
    }
    const mediaHeaders = {};
    if (media) {
      const stat = await fs.stat(file);
      Object.assign(mediaHeaders, {
        'ETag':'"'+stat.size+'-'+stat.mtimeMs+'"','Last-Modified':stat.mtime.toUTCString(),
        'Cache-Control':'no-store','Access-Control-Expose-Headers':'ETag, Last-Modified'
      });
    }
    const body=request.method==='HEAD' ? null : await fs.readFile(file);
    if (url.hostname==='image' && !managedArtwork.test(relative)) {
      // The note may still be open when its attached Resource leaves scope.
      if (!library || library.session!==url.searchParams.get('library') || !work?.latest ||
          !oathAllows(work.latest,relative)) return new Response(null,{status:403});
      mediaHeaders['Cache-Control']='no-store';
    }
    return new Response(body, { headers: {
      ...mediaHeaders,
      ...(url.hostname === 'media' ? {'Access-Control-Allow-Origin':'itacan://app'} : {}),
      'Content-Type': type, 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff'
    } });
  } catch { return new Response(null, { status: 404 }); }
}

function handle(channel, action) {
  ipcMain.handle(channel, async (event, ...args) => {
    if (event.sender !== win?.webContents || event.senderFrame !== win.webContents.mainFrame ||
        event.senderFrame.url !== appURL) throw Error('Unknown window.');
    const previousStore=work, previousRevision=work?.latest?.revision, previousScope=scopeGeneration;
    try {
      const value = await action(...args);
      const state=value?.state || value;
      if(Array.isArray(state?.tasks) && Array.isArray(state?.inbox)) {
        const selected=current(args[0]);
        // A delayed file response can cross an Oath boundary. Never send
        // an older, less restricted work snapshot, even for an instant.
        let generation,payload;
        do {
          generation=scopeGeneration;
          payload=await visibleWork(generation===previousScope ? state : work.latest,selected);
          current(args[0]);
        } while(generation!==scopeGeneration);
        return {value:value.state ? {...value,state:payload} : payload};
      }
      return {value};
    }
    catch (error) {
      if (work && work===previousStore && work.latest?.revision!==previousRevision && !win.isDestroyed()) {
        win.webContents.send('work-changed',work.library.session);
      }
      return {error:error.message || 'The operation failed.'};
    }
  });
}

function current(sessionId) {
  if (!library || sessionId !== library.session) throw Error('The library changed. Open the document again.');
  return library;
}

async function start() {
  // Build only after acquiring the window's single-instance lock.
  if (fromSource) {
    process.chdir(app.getAppPath());
    const { pathToFileURL } = require('node:url');
    await import(pathToFileURL(path.join(app.getAppPath(), 'scripts/build.mjs')).href);
  }
  try {
    const settings = JSON.parse(await fs.readFile(settingsFile, 'utf8'));
    library = await openLibrary(settings.directory);
  } catch (error) {
    if (error.code !== 'ENOENT' || await fs.stat(settingsFile).then(() => true, () => false)) {
      startupMessage = 'The last library could not be opened. Choose its folder to reconnect.';
    }
  }
  const drafts = new DeviceDrafts(app.getPath('userData'));
  let recoverySession;
  let deadlineTimer, lastScope, oathFullscreen = false, beforeFullscreen = false;
  function refreshClock(state) {
    clearTimeout(deadlineTimer);
    const oath = state.oath;
    const active = oath?.status === 'active';
    const scope = JSON.stringify(active ? [oath.id,oathOwners(oath),oath.files,state.sharedFolders] : null);
    if (scope !== lastScope) { search.clear(); scopeGeneration++; lastScope = scope; }
    if (win && !win.isDestroyed() && active !== oathFullscreen) {
      if (active) beforeFullscreen = win.isFullScreen();
      oathFullscreen = active;
      win.setFullScreen(active || beforeFullscreen);
    }
    const oathAt = oath?.status === 'scheduled' ? oath.startsAt : oath?.restUntil || (!oath?.fulfilledAt && oath?.endsAt);
    const now = Date.now();
    const at = Math.min(nextPlanBoundary(state,now), oathAt ? Date.parse(oathAt) : Infinity);
    if (Number.isFinite(at)) {
      // An awake system's wall clock can change while a monotonic timeout is pending.
      // Re-arm the same timer without reading the work file until its boundary is due.
      deadlineTimer = setTimeout(()=>{
        if (Date.now()>=at) void wake();
        else if (work?.latest) refreshClock(work.latest);
      },Math.min(60000,Math.max(1,at-now)));
      deadlineTimer.unref();
    }
  }
  async function wake() {
    const store = work;
    if (!store?.latest || !win || win.isDestroyed()) return;
    try {
      await store.transaction();
      if (work === store && !win.isDestroyed()) win.webContents.send('work-changed',store.library.session);
    } catch (error) {
      if (work !== store || win.isDestroyed()) return;
      clearTimeout(deadlineTimer);
      deadlineTimer = setTimeout(wake,5000);
      win.webContents.send('library-notice',error.message);
      win.webContents.send('work-changed',store.library.session);
    }
  }
  function checked(id,file) {
    const selected = current(id);
    if (!work?.latest || !oathAllows(work.latest,file)) throw Error('This item is outside your active Oath.');
    return selected;
  }
  function readableSource(id,file) {
    // Recovery can browse portable files when this session has never had readable work metadata.
    // If metadata fails during use, the last known Oath still governs these reads.
    if (recoverySession===id && !work?.latest) return current(id);
    return checked(id,file);
  }
  function checkExternal() {
    if (work?.latest?.oath?.status === 'active') throw Error('Finish or break the active Oath before opening an external shortcut.');
  }
  protocol.handle('itacan', serve);
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, reply) => reply(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  handle('home', async () => {
    if (library && !work?.latest) await currentWork(library.session).transaction().catch(()=>{});
    return { library: library ? await library.home() : null, message: startupMessage };
  });
  handle('choose-library', async mode => {
    if (['active','rest'].includes(work?.latest?.oath?.status)) throw Error('Finish or break the active Oath before switching libraries.');
    const sample = mode === 'sample';
    const result = await dialog.showOpenDialog(win, { title: sample ? 'Choose where to create your example library' : 'Choose an Itacan library or an empty folder',
      properties: ['openDirectory', 'createDirectory'] });
    if (result.canceled) return null;
    const directory = sample ? await require('./sample.cjs').copySample(
      path.join(app.getAppPath(),'examples','Field Library'),result.filePaths[0]) : result.filePaths[0];
    const next = await openLibrary(directory, true);
    const overview = await next.home();
    await atomicReplace(settingsFile, JSON.stringify({ directory: next.root }, null, 2) + '\n');
    search.clear();
    library = next;
    clearTimeout(deadlineTimer);
    work = null;
    await currentWork(next.session).transaction().catch(()=>{});
    startupMessage = '';
    return overview.refreshAfterWorkRead ? next.home() : overview;
  });
  function currentWork(id) {
    const selected = current(id);
    if (work?.library !== selected) work = new LibraryWork(selected, () => nativeTheme.shouldUseDarkColors, {
      drafts, onState: state => { if (work?.library === selected) refreshClock(state); }
    });
    return work;
  }
  installDeviceShortcuts({handle:(channel,action)=>handle(channel,(...args)=>{
    if(channel==='launch-device-app') checkExternal();
    return action(...args);
  }),app,dialog,shell,window:()=>win});
  handle('search', (id,request)=>{
    const selected = current(id);
    if (!work?.latest) throw Error('Open the library before searching.');
    return search.query(selected,work.latest,request,
    request.phase === 'content' && request.stream ? matches=>{
      if (library?.session === id && !win.isDestroyed()) win.webContents.send('search-matches',id,request.token,matches);
    } : undefined);
  });
  handle('cancel-search', (id,token)=>{current(id);search.cancel(token);});
  handle('file-preview',(id,file)=>{
    const selected = current(id), generation = scopeGeneration;
    return readFilePreview(selected,file,()=>library === selected && generation === scopeGeneration &&
      !!work?.latest && oathAllows(work.latest,file));
  });
  handle('get-draft',async(id,file)=>{
    const value=await drafts.get(checked(id,file),file);
    checked(id,file);
    return value;
  });
  handle('document-link',async(id,file)=>{
    const target=await current(id).researchLinkPath(file);
    checked(id,target);
    return target;
  });
  handle('put-draft',(id,file,draft)=>drafts.put(checked(id,file),file,draft,()=>checked(id,file)));
  handle('document-path',async (id,file,requireReadable)=>{
    const selected = checked(id,file);
    const resolved=await selected.documentPath(file);
    if(requireReadable)await confirmReadableFile(resolved);
    return checked(id,file).relativePath(resolved);
  });
  handle('statistics-notes',async id=>{
    function permittedLibrary() {
      const selected=current(id);
      if (!work?.latest || work.latest.oath?.status === 'active') throw Error('Library-wide Statistics are unavailable during an active Oath.');
      return selected;
    }
    const notes=await statisticsNotes(permittedLibrary());
    permittedLibrary();
    return notes;
  });
  handle('work-read', async id => {
    const store=currentWork(id);
    try {
      const state=await store.transaction();
      if (recoverySession===id) recoverySession=undefined;
      return state;
    } catch (error) {
      if (store===work && !store.latest) recoverySession=id;
      throw error;
    }
  });
  for (const group of ['task','event','workspace','category','oath','roadmap','music','settings','progress','layout','plan','capture','inbox']) {
    handle(group+'-operation',(id,action,data)=>currentWork(id).command(group,action,data));
  }
  handle('move-item', async (id, from, parent, name, trash) => {
    const {state, removed} = await moveItem(currentWork(id), from, parent, name, trash, ()=>current(id));
    if (removed) await shell.trashItem(removed).catch(() => {}); // Library Trash retains the item if the OS cannot accept it.
    return state;
  });
  handle('copy-item',(id,source,parent)=>copyItem(currentWork(id),source,parent));
  handle('copy-paths',async (id,paths)=>{
    const library = current(id);
    for (const path of paths) await checked(id,path).resolve(path);
    clipboard.writeText(paths.join('\n'));
  });
  handle('reveal-item',async(id,path)=>shell.showItemInFolder(await readableSource(id,path).resolve(path)));
  handle('capture-files', async (id) => {
    const selected = await dialog.showOpenDialog(win, {title:'Capture files', properties:['openFile','multiSelections']});
    const store = currentWork(id);
    return selected.canceled ? null : captureFiles(store, selected.filePaths, '', true);
  });
  handle('import-files',(id,parent,files,workspace)=>
    importFiles(currentWork(id),parent,files,{workspace,authorize:()=>current(id)}));
  handle('stage-files', (id, files) => captureFiles(currentWork(id), files, '', true));
  handle('file-text', (id, data) => fileText(currentWork(id), data));
  handle('resolve-attachment', (id, capture, parent, staged) => resolveAttachment(currentWork(id), capture, parent, staged));
  handle('entries', (id, folder, times) => readableSource(id,folder).entries(folder,2,times));
  handle('explorer-plan-relevance',async(id,workspace)=>{
    const selected=checked(id,workspace),generation=scopeGeneration;
    const markers=await explorerPlanRelevance(await visibleWork(work.latest,selected),selected,workspace);
    return library===selected && generation===scopeGeneration ? markers : [];
  });
  handle('create', (id, parent, name, kind, text, source, destination) =>
    createItem(currentWork(id),parent,name,kind,text,source,{...destination,authorize:()=>current(id)}));
  handle('read-note', async (id,file) => {
    const record=await readableSource(id,file).readNote(file);
    readableSource(id,file);
    return record;
  });
  handle('verify-note', async (id,file,text,format) => {
    const result=await checked(id,file).verifyNote(file,text,format);
    checked(id,file);
    return result;
  });
  handle('resolve-layout', (id, layout) => {
    const selected = current(id);
    if (!work?.latest || !allowsLayout(work.latest,layout)) throw Error('This preset includes content outside the active Oath.');
    return selected.resolveLayout(layout);
  });
  handle('open-attachment', async (id, file) => {
    checkExternal();
    const problem = await shell.openPath(await checked(id,file).attachmentPath(file));
    if (problem) throw Error(problem);
  });
  handle('save-note', async (id, file, text, revision) => {
    // Associate an activity warning with this particular successful write.
    let activityWarning=false;
    const saved=await saveDocument(currentWork(id),file,text,revision,()=>{activityWarning=true;},()=>checked(id,file));
    return {revision:saved,activityWarning};
  });
  handle('web-link', async value => {
    checkExternal();
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol)) throw Error('Unsupported link type.');
    await shell.openExternal(url.href);
  });
  handle('close-answer', allowed => {
    if (!closeRequested) return;
    closeRequested = false;
    const oath = work?.latest?.oath;
    closeApproved = allowed === true && !(oath?.model === 'plan-time' && !oath.fulfilledAt);
    if (closeApproved) win.close();
  });

  const savedWindow = await readWindowBounds(app);
  win = new BrowserWindow({ width: 1160, height: 800, ...savedWindow.bounds, minWidth: 680, minHeight: 480, show: false,
    title: 'Itacan', webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false
    } });
  rememberWindowBounds(app,win);
  const scrollbars = watchScrollbarPolicy(require('electron'), path.resolve(publicDir, '../main'), value => {
    if (!win.isDestroyed() && win.webContents.getURL() === appURL) win.webContents.send('scrollbar-policy', value);
  });
  handle('scrollbar-policy', scrollbars.read);
  win.on('leave-full-screen',()=>{ if (oathFullscreen) win.setFullScreen(true); });
  powerMonitor.on('resume',wake);
  win.on('focus',wake);
  win.on('closed',()=>{
    scrollbars.close();
    clearTimeout(deadlineTimer);
    powerMonitor.removeListener('resume',wake);
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.on('close', event => {
    if (closeApproved || win.webContents.isCrashed()) return;
    event.preventDefault();
    if (!closeRequested) {
      closeRequested = true;
      const request = () => win.webContents.send('request-close');
      if (win.webContents.isLoadingMainFrame()) win.webContents.once('did-finish-load',request);
      else request();
    }
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [{ role: 'close', accelerator:process.platform==='darwin'?'Shift+Command+W':'Alt+F4' }] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'togglefullscreen', accelerator: process.platform === 'darwin' ? 'Control+Command+F' : 'F11' }] }
  ]));
  win.once('ready-to-show', () => { if (savedWindow.maximized) win.maximize(); win.show(); });
  await win.loadURL(appURL);
}
if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => { if (win?.isMinimized()) win.restore(); win?.focus(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(start).catch(error => { dialog.showErrorBox('Itacan could not start', error.message); app.quit(); });
} else app.quit();
