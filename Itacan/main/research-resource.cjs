const fs = require('node:fs/promises');
const path = require('node:path');
const {researchRoot,formerResearchRoot,atomicReplace} = require('./library.cjs');
const {prepareMove,identity,recoverMove,regularText,serialize} = require('./recovery.cjs');
const {protectFormat,protectWorkFormat} = require('./library-format.cjs');
const {validateStoredWork} = require('./work-format.cjs');
const {historicalOathOwners} = require('../contracts/oath-scope.cjs');

// An absent destination can still belong to missing documents or saved workspace state.
// Check live routes only. Reflections, pledge snapshots, Markdown and user text are evidence.
function* storedRoutes(state) {
  yield state.lastWorkspace; yield state.lastFolder;
  for (const task of state.tasks) { yield task.owner; yield task.location; }
  for (const plan of [state.plan,...state.scheduledPlans || [],...state.history].filter(Boolean)) {
    for (const entry of plan.entries) if (!entry.missing && entry.kind!=='task') yield entry.ref;
  }
  for (const record of [...state.activity || [],...state.reports || []]) {
    if (record.removedWorkspace) continue;
    yield record.owner;
    if (!record.removed) yield record.path;
  }
  for (const oath of state.oathHistory || []) if (!oath.removedWorkspace) yield* historicalOathOwners(oath);
  for (const [owner,folders] of Object.entries(state.sharedFolders || {})) { yield owner; yield* folders; }
  for (const category of state.projectCategories || []) yield* category.folders;
  for (const cover of Object.values(state.settings?.covers || {})) yield cover.path;
  yield* state.playlist || [];
  function* explorer(view) {
    yield view.folder; yield* view.expanded || []; yield* view.order || [];
  }
  for (const [owner,view] of Object.entries(state.explorers || {})) { yield owner; yield* explorer(view); }
  yield* Object.keys(state.workspaceLayouts || {});
  for (const layout of [state.lastLayout,...Object.values(state.workspaceLayouts || {}),...state.presets.map(p=>p.layout)].filter(Boolean)) {
    yield layout.workspace; yield* explorer(layout);
    if (layout.explorer) yield* explorer(layout.explorer);
    for (const pane of layout.panes) {
      yield pane.file; yield* pane.tabs;
      for (const [file,view] of Object.entries(pane.views || {})) { yield file; yield view?.workspace; }
    }
  }
}

// First validated read of a library session, under the existing work queue after clock reconciliation.
async function migrateResearchFolder(library,raw,state,drafts,rewriteRefs) {
  const defer=message=>{library.researchNotice=message;return raw;};
  if (state.oath) return defer('The Research folder rename is pending. Reopen this library after the outstanding Oath ends.');
  const source=await library.resolve(formerResearchRoot).catch(error=>{
    if (error.code!=='ENOENT') throw error;
    return null;
  });
  if (!source) return raw;
  if (await identity(library,researchRoot)) return defer('The Research destination is occupied. Review the existing entries in Resources.');
  const original=await identity(library,formerResearchRoot);
  if (!(await fs.lstat(source)).isDirectory()) return defer('The former Research location is not a folder. Review the Resources directory.');
  if (state.researchFolderMigrated) return defer('This library previously migrated Research. Review the separate folder before assigning it that identity.');
  if (await drafts?.hasResearchDraft(library)) return defer('The Research folder rename is pending. Resolve the recovery drafts for this workspace on this device, then reopen the library.');
  for (const route of storedRoutes(state)) {
    if (typeof route!=='string') continue;
    const root=route.split('/',2).join('/');
    if (root.toLowerCase()===researchRoot.toLowerCase()) return defer('Saved records already refer to Resources/Research. Review those destinations before renaming the existing folder.');
    if (root!==formerResearchRoot && root.toLowerCase()===formerResearchRoot.toLowerCase())
      return defer('Stored workspace paths use different spellings of the former Research folder. Review the paths before renaming it.');
  }
  if (state.revision===Number.MAX_SAFE_INTEGER) throw Error('Library revision exhausted. Preserve the work file for recovery.');
  rewriteRefs(state,formerResearchRoot,researchRoot);
  state.researchFolderMigrated=true;
  state.revision=(state.revision || 0)+1;
  validateStoredWork(state);
  await protectFormat(library,raw,atomicReplace);
  await protectWorkFormat(library,raw,atomicReplace);
  const prepared=await prepareMove(library,raw,state,formerResearchRoot,researchRoot);
  const target=path.join(library.root,researchRoot);
  if (prepared!==original || await identity(library,formerResearchRoot)!==original || await identity(library,researchRoot)!==null ||
      await regularText(path.join(library.root,'itacan-work.json'))!==raw)
    throw Error('The Research migration source, destination or work record changed. Review the pending operation.');
  await fs.rename(source,target);
  // The same identity and byte comparisons finish both an ordinary move and a terminated writer.
  await recoverMove(library,raw!==null);
  return serialize(state);
}

module.exports = {migrateResearchFolder};
