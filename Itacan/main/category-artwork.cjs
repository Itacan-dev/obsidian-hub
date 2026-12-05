const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {atomicReplace} = require('./library.cjs');

const directory = 'Category artwork';
const managedArtwork = /^Category artwork\/[a-f0-9]{64}\.(?:png|jpg|gif|webp|avif)$/;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function artworkPath(library, relative) {
  if (!managedArtwork.test(relative) || await fs.realpath(library.root) !== library.root) throw Error('Invalid category artwork.');
  const folder = path.join(library.root,directory);
  const file = path.join(library.root,relative);
  if (!(await fs.lstat(folder)).isDirectory() || !(await fs.lstat(file)).isFile()) throw Error('Invalid category artwork file.');
  return file;
}

function imageExtension(bytes) {
  if (bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))) return '.png';
  if (bytes[0]===0xff && bytes[1]===0xd8 && bytes[2]===0xff) return '.jpg';
  const text = bytes.toString('latin1',0,12);
  if (/^GIF8[79]a/.test(text)) return '.gif';
  if (text.startsWith('RIFF') && text.endsWith('WEBP')) return '.webp';
  if (text.slice(4,8)==='ftyp' && /(?:avif|avis)/.test(bytes.toString('latin1',8,Math.min(bytes.length,64)))) return '.avif';
  return '';
}

function prepareArtwork(image) {
  if (!(image?.bytes instanceof Uint8Array) || !image.bytes.length || image.bytes.length > 16*1024*1024)
    throw Error('Choose an image up to 16 MB.');
  const bytes = Buffer.from(image.bytes);
  const ext = imageExtension(bytes);
  if (!ext || typeof image.name !== 'string' || path.extname(image.name).toLowerCase().replace(/^\.jpeg$/,'.jpg') !== ext)
    throw Error('Choose a PNG, JPEG, GIF, WebP or AVIF image.');
  const checksum = hash(bytes);
  return {relative:directory+'/'+checksum+ext,checksum,bytes};
}

async function installArtwork(library, {relative,bytes}, journal) {
  const folder = path.join(library.root,directory);
  await fs.mkdir(folder,{recursive:true});
  if (!(await fs.lstat(folder)).isDirectory()) throw Error('Invalid category artwork folder.');
  const file = path.join(library.root,relative);
  try {
    if (!(await fs.readFile(await artworkPath(library,relative))).equals(bytes)) throw Error('Stored category artwork has changed on disk.');
    return;
  }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await journal();
  await atomicReplace(file,bytes,undefined,async () => {
    try { await fs.lstat(file); }
    catch (error) { if (error.code === 'ENOENT') return; throw error; }
    throw Error('The category artwork changed on disk. Try again.');
  });
  return () => removeArtwork(library,relative);
}

async function removeArtwork(library, relative) {
  const file = await artworkPath(library,relative);
  if (path.basename(relative,path.extname(relative)) === hash(await fs.readFile(file))) await fs.unlink(file);
}

module.exports = {managedArtwork, artworkPath, prepareArtwork, installArtwork, removeArtwork};
