const { oathAllows } = require('./oath-scope.cjs');

function allowsLayout(state, layout) {
  if (state?.oath?.status !== 'active' || !layout) return true;
  const paths = [layout.workspace, layout.folder, layout.explorer?.folder,
    ...(layout.explorer?.expanded || []), ...(layout.expanded || [])];
  for (const pane of layout.panes || []) paths.push(pane.file, ...(pane.tabs || []));
  return paths.every(path => !path || oathAllows(state, path));
}

module.exports = { allowsLayout };
