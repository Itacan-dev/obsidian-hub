const fs=require('node:fs/promises');
const {confirmReadableFile}=require('./library.cjs');
const {activePlanWork}=require('../contracts/plan-relevance.cjs');
const {workspaceIncludes}=require('../contracts/workspace.cjs');
const {oathAllows}=require('../contracts/oath-scope.cjs');

// Inspect only live Plan references relevant to this mounted workspace.
// The ordinary safe-path resolver also rejects disconnected and linked destinations.
async function explorerPlanRelevance(state,library,workspace) {
  if (!oathAllows(state,workspace)) return [];
  const levels=new Map(), probes=new Map();
  function locate(path) {
    if (!probes.has(path)) probes.set(path,(async()=>{
      const file=await library.resolve(path);
      const stat=await fs.stat(file);
      if (stat.isFile()) await confirmReadableFile(file);
      else if (stat.isDirectory()) await (await fs.opendir(file)).close();
      return {path:library.relativePath(await fs.realpath(file)),file:stat.isFile(),folder:stat.isDirectory()};
    })().catch(()=>null));
    return probes.get(path);
  }
  function mark(path,level) {
    if (levels.get(path)!=='direct') levels.set(path,level);
  }
  const inside=path=>workspaceIncludes(state,workspace,path) && oathAllows(state,path);
  for (const {kind,owner,path} of activePlanWork(state)) {
    if (kind==='task' && owner===workspace && (await locate(owner))?.folder) mark(workspace,'indirect');
    if (!path || !inside(path)) continue;
    const found=await locate(path);
    if (!found || !inside(found.path)) continue;
    if (kind==='workspace') {
      if (found.folder && found.path===workspace) mark(workspace,'direct');
      continue;
    }
    if (kind==='task' ? !(found.file || found.folder) : !found.file) continue;
    mark(found.path,kind==='task'?'indirect':'direct');
    // An attachment is one doorway from the logical root. Its private Resource
    // ancestors have no row in this Project.
    let parent=found.path;
    while (parent.includes('/')) {
      parent=parent.slice(0,parent.lastIndexOf('/'));
      if (!inside(parent)) break;
      mark(parent,'indirect');
    }
    mark(workspace,'indirect');
  }
  return [...levels];
}
module.exports={explorerPlanRelevance};
