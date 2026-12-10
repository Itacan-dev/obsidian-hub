export function workspaceName(path) {
  return path.split('/').at(-1);
}

// An attachment is one doorway from the Project root. Its Resource ancestors
// identify that doorway, but are not navigation targets in the Project.
export function relativeFolders(owner,folder,attachments) {
  const shared=attachments.filter(base=>folder===base || folder.startsWith(base+'/'))
    .sort((a,b)=>b.length-a.length)[0];
  const crumbs=shared ? [{path:shared,label:shared.split('/').slice(1).join(' / ')}] : [];
  let parent=shared || owner;
  for(const name of folder.slice(parent.length+1).split('/').filter(Boolean)) {
    parent+='/'+name;
    crumbs.push({path:parent,label:name});
  }
  return crumbs;
}
