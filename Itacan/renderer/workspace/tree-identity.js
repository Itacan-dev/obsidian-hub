// Browsing identity is independent of the main process's document-opening policy.
export function fileFamily(name) {
  const suffix = name.toLowerCase().split('.').pop();
  if (!name.includes('.')) return 'treeFile';
  if (suffix === 'md') return 'treeMarkdown';
  if (['png','jpg','jpeg','gif','webp','avif','bmp','tif','tiff','svg','ico'].includes(suffix)) return 'treeImage';
  if (suffix === 'pdf') return 'treePdf';
  if (['csv','tsv','xls','xlsx','ods'].includes(suffix)) return 'treeTable';
  return 'treeFile';
}

function browsingName(entry) {
  const name = entry.path.split('/').at(-1);
  return entry.kind === 'folder' ? name : name.replace(/\.md$/i,'') || name;
}

export function treeLabels(entries) {
  const labels = new Map();
  const groups = Map.groupBy(entries, entry => browsingName(entry).toLowerCase());
  for (const siblings of groups.values()) {
    const sources = Map.groupBy(siblings.filter(entry => entry.shared), entry => entry.path.split('/')[1]);
    for (const entry of siblings) {
      const parts = entry.path.split('/');
      const name = siblings.length > 1 && entry.kind !== 'folder' ? parts.at(-1) : browsingName(entry);
      let origin = '';
      if (entry.shared) origin = sources.get(parts[1]).length > 1 ? parts.slice(1,-1).join(' / ') : parts[1];
      labels.set(entry,{name,origin,description:entry.path});
    }
  }
  return labels;
}
