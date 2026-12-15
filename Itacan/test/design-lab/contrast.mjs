// Measure the loaded CSS, including the active accent override. All checked roles are opaque sRGB.
export function measureContrast(root) {
  const style = getComputedStyle(root);
  const colors = {};
  const luminances = {};
  const pixel = root.ownerDocument.createElement('canvas').getContext('2d',{willReadFrequently:true});
  const swatch = root.ownerDocument.createElement('span');
  swatch.hidden = true;
  root.append(swatch);
  function luminance(role) {
    if (role in luminances) return luminances[role];
    const color = style.getPropertyValue('--'+role).trim();
    if (!CSS.supports('color',color)) throw Error('Missing or invalid theme colour: --'+role);
    pixel.clearRect(0,0,1,1);
    swatch.style.backgroundColor=color;
    pixel.fillStyle=getComputedStyle(swatch).backgroundColor;
    pixel.fillRect(0,0,1,1);
    const [red,green,blue,alpha]=pixel.getImageData(0,0,1,1).data;
    if (alpha!==255) throw Error('Contrast requires a known backing surface for --'+role);
    const channels=[red,green,blue];
    colors[role]='#'+channels.map(v=>v.toString(16).padStart(2,'0')).join('');
    const [r,g,b] = channels.map(channel=>{
      const v = channel/255;
      return v<=0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4;
    });
    luminances[role] = 0.2126*r + 0.7152*g + 0.0722*b;
    return luminances[role];
  }
  const pairs = [];
  function check(foreground,background,minimum) {
    const a = luminance(foreground), b = luminance(background);
    const ratio = (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
    if (minimum !== undefined) pairs.push({foreground,background,minimum,ratio});
    return ratio;
  }
  for (const surface of ['paper','panel','card','field','button','floating','menu','tint']) {
    for (const text of ['ink','muted','accent-text','error','warning','success','priority-should','priority-must'])
      check(text,surface,4.5);
    for (const mark of ['focus-ring','accent-indicator','control-line',
      'scrollbar-ink','scrollbar-over-ink','scrollbar-held-ink'])
      check(mark,surface,3);
  }
  for (const surface of ['button','tint']) check('danger',surface,4.5);
  for (const fill of ['accent-fill','accent-hover','danger','danger-hover']) {
    check(fill.startsWith('danger')?'on-danger':'on-accent',fill,4.5);
    for (const surface of ['paper','panel','floating']) check(fill,surface,3);
  }
  check('series-primary','series-secondary',3);
  for (const series of ['series-primary','series-secondary']) check(series,'card',3);
  const heat = [];
  for (let i=0;i<=4;i++) heat.push(check('heat-'+i,'panel'));
  swatch.remove();
  return {colors,pairs,heat};
}
