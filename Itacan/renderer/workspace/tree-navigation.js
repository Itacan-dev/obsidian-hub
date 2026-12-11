// The roving stop belongs to the row. The disclosure, label and drag handle keep
// separate pointer targets; arrow movement never invokes their actions.
export function treeNavigation(tree, activate, reorder, fallback) {
  const rows = () => [...tree.querySelectorAll('[role=treeitem]')];
  const parentOf = row => row?.closest('.tree-children')?.previousElementSibling;
  const same = (left,right) => left?.dataset.treePath === right?.dataset.treePath &&
    left?.dataset.doorway === right?.dataset.doorway;
  let stop;

  function choose(row) {
    if (stop && stop !== row) stop.tabIndex = -1;
    stop = row;
    if (stop) stop.tabIndex = 0;
  }
  function focus(row) {
    if (!row) return;
    row.focus({preventScroll:true});
    row.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
  }
  tree.addEventListener('focusin',event => {
    const row = event.target.closest('[role=treeitem]');
    if (!row) return;
    choose(row);
    // Chromium needs the original pressed element until it recognizes a native
    // drag. Returning focus on mousedown can cancel the gesture before dragstart.
    if (event.target.draggable && event.target.matches(':active')) return;
    if (row !== event.target) row.focus({preventScroll:true});
  });
  function finishPointer(event) {
    const row = event.target.closest('[role=treeitem]');
    if (row?.contains(document.activeElement)) row.focus({preventScroll:true});
  }
  for (const type of ['click','contextmenu','dragend']) tree.addEventListener(type,finishPointer,true);
  tree.addEventListener('keydown',event => {
    const row = event.target.closest('[role=treeitem]');
    if (!row || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.altKey) {
      if (event.target.hasAttribute('data-reorder')) return; // Native handle uses reorderRows.
      if (!row.hasAttribute('data-root') || !['ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const roots = [...tree.querySelectorAll('[data-root]')];
      const to = roots.indexOf(row) + (event.key === 'ArrowUp' ? -1 : 1);
      if (roots[to]) reorder(row,to,roots);
      return;
    }
    const visible = rows(), at = visible.indexOf(row);
    switch (event.key) {
      case 'ArrowDown': focus(visible[at+1]); break;
      case 'ArrowUp': focus(visible[at-1]); break;
      case 'Home': focus(visible[0]); break;
      case 'End': focus(visible.at(-1)); break;
      case 'ArrowRight':
        if (row.getAttribute('aria-expanded') === 'false') row.querySelector('[data-toggle]').click();
        else if (parentOf(visible[at+1]) === row) focus(visible[at+1]);
        break;
      case 'ArrowLeft':
        if (row.getAttribute('aria-expanded') === 'true') row.querySelector('[data-toggle]').click();
        else focus(parentOf(row));
        break;
      case 'Enter': activate(row); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
  });
  function replace(fragment) {
    const old = stop, index = rows().indexOf(old);
    const restore = tree.contains(document.activeElement);
    const top = tree.scrollTop, left = tree.scrollLeft;
    // Capture DOM lineage before detaching, including a Project attachment's
    // logical parent. Two doorways can expose the same physical subdirectory.
    const lineage = [];
    for (let row=old; row; row=parentOf(row)) lineage.push(row);
    tree.replaceChildren(fragment);
    const visible = rows();
    let next;
    for (const previous of lineage) {
      next = visible.find(item => same(item,previous));
      if (next) break;
    }
    choose(next || visible.find(item => item.hasAttribute('aria-current')) ||
      visible[Math.min(Math.max(0,index),visible.length-1)]);
    tree.scrollTop = top;
    tree.scrollLeft = left;
    if (restore) (stop || fallback()).focus({preventScroll:true});
  }
  return {replace, current:() => stop};
}
