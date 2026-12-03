// Used on the live stylesheet in both production and the isolated laboratory.
export function exerciseTitleMappings({panel,card}) {
  const root=document.documentElement;
  const read=()=>[panel,card].map(selector=>getComputedStyle(document.querySelector(selector)).fontSize);
  const before=read();
  function edit(role,size) {
    const key='--type-'+role, prior=root.style.getPropertyValue(key);
    try {
      root.style.setProperty(key,'600 '+size+'px/1.25 system-ui');
      return read();
    } finally {
      if (prior) root.style.setProperty(key,prior);
      else root.style.removeProperty(key);
    }
  }
  return {before,panel:edit('panel',23),card:edit('card',21),restored:read()};
}
