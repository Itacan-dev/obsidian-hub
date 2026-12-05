export function workspaceName(path) {
  return path.split('/').at(-1);
}
