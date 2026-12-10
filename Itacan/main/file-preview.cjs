const fs = require('node:fs/promises');
const path = require('node:path');
const {imageTypes} = require('./library.cjs');

const textLimit = 512 * 1024;
const imageLimit = 24 * 1024 * 1024;

async function readContent(library, relative) {
  const file = await library.resolve(relative, 3);
  const stat = await fs.lstat(file);
  if (!stat.isFile()) return {status:'unreadable'};
  const ext = path.extname(relative).toLowerCase();
  const type = ext === '.bmp' ? 'image/bmp' : imageTypes[ext];
  if (!type && ext !== '.md' && ext !== '.txt') return {status:'unsupported'};
  const limit = type ? imageLimit : textLimit;
  const result=await readMeasuredFile(file,stat,limit);
  if(result.status!=='ready')return result;
  return type ? {status:'image',type,bytes:result.bytes} :
    {status:'text',text:new TextDecoder('utf-8',{fatal:true}).decode(result.bytes)};
}

async function readMeasuredFile(file,stat,limit) {
  if(stat.size>limit)return {status:'oversized'};
  const handle = await fs.open(file, 'r');
  try {
    const opened = await handle.stat();
    if (!opened.isFile() || opened.ino !== stat.ino || opened.dev !== stat.dev) return {status:'unreadable'};
    if (opened.size > limit) return {status:'oversized'};
    // Read only the measured bytes, even if another application keeps appending.
    const bytes = new Uint8Array(opened.size);
    for (let offset = 0; offset < bytes.length;) {
      const {bytesRead} = await handle.read(bytes, offset, bytes.length - offset, offset);
      if (!bytesRead) return {status:'unreadable'};
      offset += bytesRead;
    }
    const after = await handle.stat();
    if (after.size > limit) return {status:'oversized'};
    if (after.size !== opened.size || after.mtimeMs !== opened.mtimeMs) return {status:'unreadable'};
    return {status:'ready',bytes};
  } finally {
    await handle.close();
  }
}

async function readFilePreview(library, relative, permitted) {
  if (!permitted()) return {status:'restricted'};
  let result;
  try {
    result = await readContent(library, relative);
  } catch (error) {
    result = {status:error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 'missing' : 'unreadable'};
  }
  // A library switch or Oath transition may have happened during the disk read.
  return permitted() ? result : {status:'restricted'};
}

module.exports = {readFilePreview,readMeasuredFile,imageLimit,textLimit};
