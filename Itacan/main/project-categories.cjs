const fs = require('node:fs/promises');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {validName} = require('./library.cjs');
const {resourceFolder} = require('./workspaces.cjs');
const {prepareMove, prepareFiling, identity} = require('./recovery.cjs');
const {recordActivity} = require('./progress.cjs');
const {prepareArtwork, installArtwork, removeArtwork} = require('./category-artwork.cjs');

function findCategory(state, id) {
  const category = state.projectCategories?.find(entry => entry.id === id);
  if (!category) throw Error('This category is unavailable. Choose an existing category.');
  return category;
}

async function foldersFor(library, folders) {
  if (!Array.isArray(folders)) throw Error('Choose a list of Resource folders.');
  const result = [];
  for (const folder of folders) result.push(await resourceFolder(library,folder,result));
  return result;
}

async function saveCategory(state, raw, data, library) {
  const existing = data.id === undefined ? undefined : findCategory(state,data.id);
  const categories = state.projectCategories ||= [];
  if (typeof data.name !== 'string') throw Error('Enter a category name.');
  const name = data.name.trim().normalize('NFC');
  try { validName(name); } catch { throw Error('Enter a category name that works on both Mac and Windows.'); }
  if (categories.some(category => category !== existing && category.name.toLowerCase() === name.toLowerCase()))
    throw Error('A category already has that name.');
  const folders = await foldersFor(library,data.folders);
  const image = data.artwork == null ? null : prepareArtwork(data.artwork);
  const artwork = data.artwork === undefined ? existing?.artwork || '' : image?.relative || '';
  const previous = existing?.artwork;
  const category = existing || {id:randomUUID()};
  Object.assign(category,{name,artwork,folders});
  if (!existing) categories.push(category);
  const rollback = image && await installArtwork(library,image,
    () => prepareFiling(library,raw,state,image.relative,null,image.checksum));
  return artworkChange(library,categories,previous,rollback);
}

function artworkChange(library,categories,previous,rollback) {
  const obsolete = previous && !categories.some(category => category.artwork === previous);
  return {rollback, afterCommit:obsolete ? () => removeArtwork(library,previous).catch(() => {}) : undefined};
}

async function createProject(state, raw, data, library) {
  const name = validName(data.name);
  const category = findCategory(state,data.categoryId);
  const folders = await foldersFor(library,category.folders);
  const project = 'Projects/'+name;
  const directory = await library.resolve('Projects',1);
  if (await identity(library,project)) throw Error('An item already has that name.');
  if (state.projectCategoriesByPath?.[project] || state.sharedFolders?.[project])
    throw Error('This path has existing Project data. Restore the missing Project or choose another name.');
  (state.projectCategoriesByPath ||= {})[project] = category.id;
  if (folders.length) (state.sharedFolders ||= {})[project] = folders;
  recordActivity(state,'project-created',project);

  // The pending-move journal ties the directory identity to this exact work revision.
  // An interruption before the rename leaves the same empty staging directory for retry.
  const staging = path.join(library.root,'.itacan-staging');
  const staged = path.join(staging,'Project');
  const source = '.itacan-staging/Project';
  const destination = path.join(directory,name);
  await fs.mkdir(staging,{recursive:true});
  if (!(await fs.lstat(staging)).isDirectory()) throw Error('Invalid Project staging directory.');
  await fs.mkdir(staged,{recursive:true});
  if (!(await fs.lstat(staged)).isDirectory() || (await fs.readdir(staged)).length) throw Error('The Project staging directory needs review.');
  const original = await prepareMove(library,raw,{...state,revision:(state.revision || 0)+1},source,project);
  if (await identity(library,source) !== original || await identity(library,project) !== null)
    throw Error('The Project destination changed before creation.');
  await fs.rename(staged,destination);
  return async () => {
    if (await identity(library,project) === original && await identity(library,source) === null && !(await fs.readdir(destination)).length)
      await fs.rename(destination,staged);
  };
}

async function categoryAction(state, raw, action, data, library) {
  if (state.oath?.status === 'active') throw Error('Finish or break the active Oath before managing Projects and categories.');
  if (action === 'save') return saveCategory(state,raw,data,library);
  if (action === 'create-project') return createProject(state,raw,data,library);
  if (action === 'assign') {
    const category = findCategory(state,data.categoryId);
    if (typeof data.project !== 'string' || !/^Projects\/[^/]+$/.test(data.project)) throw Error('Choose a Project.');
    const directory = await fs.realpath(await library.resolve(data.project));
    if (!(await fs.stat(directory)).isDirectory()) throw Error('Choose a Project.');
    (state.projectCategoriesByPath ||= {})[library.relativePath(directory)] = category.id;
    return;
  }
  if (action === 'delete') {
    const category = findCategory(state,data.id);
    if (Object.values(state.projectCategoriesByPath || {}).includes(category.id))
      throw Error('This category is in use. Reassign its Projects before deleting it.');
    state.projectCategories = state.projectCategories.filter(entry => entry !== category);
    return artworkChange(library,state.projectCategories,category.artwork);
  }
  throw Error('Unknown category operation.');
}

function rewriteCategoryRefs(state, from, to) {
  const memberships = state.projectCategoriesByPath;
  if (memberships?.[from]) {
    if (to) memberships[to] = memberships[from];
    delete memberships[from];
  }
  for (const category of state.projectCategories || []) {
    category.folders = category.folders.map(folder => {
      if (folder !== from && !folder.startsWith(from+'/')) return folder;
      return to.startsWith('Resources/') ? to+folder.slice(from.length) : '';
    }).filter(Boolean);
  }
}

module.exports = {categoryAction,rewriteCategoryRefs};
