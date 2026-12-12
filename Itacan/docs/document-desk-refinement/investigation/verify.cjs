const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync(path.join(__dirname,file));
const digest = data => require('node:crypto').createHash('sha256').update(data).digest('hex');
const manifest = read('SHA256SUMS').toString().trim().split(/\r?\n/);
for (const line of manifest) {
  const [hash,file] = line.split('  ');
  assert.equal(digest(read(file)), hash, file);
}
const index=JSON.parse(read('evidence/index.json'));
const host=JSON.parse(read('evidence/prototype/prototype-evidence.json')).captures;
const pngs=[...read('Gallery.html').toString().matchAll(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g)];
assert.equal(index.length,103);
assert.equal(pngs.length,103);
assert.equal(new Set(index.map(e=>e.id)).size,103);
for (const [i,e] of index.entries()) {
  const bytes=Buffer.from(pngs[i][1],'base64');
  assert.equal(digest(bytes),e.hash,e.id);
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[e.w,e.h]);
  if(e.id.startsWith('P')) assert.equal(e.hash,host[e.id].sha256,e.id);
}
console.log(manifest.length+' preserved files and 103 embedded PNGs verified.');
