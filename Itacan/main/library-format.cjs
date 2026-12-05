const fs = require('node:fs/promises');
const path = require('node:path');

// The document files need no conversion. Keep the exact pre-upgrade metadata
// before making a change that an older application would not understand.
async function protectFormat(library, raw, atomicReplace) {
  if (library.formatVersion !== 1) return;
  const backup = path.join(library.root,'.itacan-recovery');
  await fs.mkdir(backup).catch(error=>{if (error.code!=='EEXIST') throw error;});
  if (!(await fs.lstat(backup)).isDirectory()) throw Error('Invalid backup directory.');
  const marker = path.join(library.root,'itacan-library.json');
  const previous = await fs.readFile(marker,'utf8');
  const old = JSON.parse(previous);
  if (old.format !== 'itacan-library' || old.version !== 1) throw Error('The library format changed. Reopen it.');
  const file = path.join(backup,'before-format-2.json');
  const snapshot = JSON.stringify({marker:previous,work:raw},null,2)+'\n';
  try {
    const handle = await fs.open(file,'wx',0o600);
    try { await handle.writeFile(snapshot); await handle.sync(); } finally { await handle.close(); }
  } catch(error) { if (error.code !== 'EEXIST') throw error; }
  if (!(await fs.lstat(file)).isFile() || await fs.readFile(file,'utf8') !== snapshot) {
    throw Error('The pre-upgrade backup differs from the current library. Preserve both copies before upgrading.');
  }
  await atomicReplace(marker, JSON.stringify({...old,version:2},null,2)+'\n',undefined,async()=>{
    if (previous !== await fs.readFile(marker,'utf8')) throw Error('Library changed during upgrade.');
  });
  library.formatVersion = 2;
}

// Keep the source bytes even if an earlier application already upgraded the
// library marker. A retry of the same conversion reuses the same snapshot.
async function protectWorkFormat(library,raw,atomicReplace) {
  if (raw===null || JSON.parse(raw).version!==1) return;
  const directory=path.join(library.root,'.itacan-recovery');
  await fs.mkdir(directory,{recursive:true});
  if (!(await fs.lstat(directory)).isDirectory()) throw Error('Invalid recovery directory.');
  const hash=require('node:crypto').createHash('sha256').update(raw).digest('hex');
  const file=path.join(directory,'before-work-format-2-'+hash+'.json');
  async function existing() {
    try {
      if (!(await fs.lstat(file)).isFile() || await fs.readFile(file,'utf8')!==raw) throw Error('The saved original work metadata differs. Preserve it for recovery.');
      return true;
    } catch (error) {if (error.code==='ENOENT') return false; throw error;}
  }
  if (!await existing()) await atomicReplace(file,raw,undefined,existing);
}
module.exports = { protectFormat, protectWorkFormat };
