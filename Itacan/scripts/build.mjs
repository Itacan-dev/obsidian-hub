import { build } from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { iconNames } from '../renderer/ui/icon-names.mjs';
import { buildScrollbarPolicy, releaseScrollbarPolicy } from './scrollbar-policy.mjs';

// Catch a typo even when its feature is closed, before replacing the previous build.
const iconModules = new Set(await readdir('node_modules/lucide/dist/esm/icons'));
for (const [intent, name] of Object.entries(iconNames)) {
  if (name === 'index' || !iconModules.has(name + '.mjs')) {
    throw new Error('Unavailable Lucide icon "' + name + '" for "' + intent + '". Check renderer/ui/icon-names.mjs against the installed lucide version.');
  }
}

const out = 'build/app';
await releaseScrollbarPolicy(out);
await rm(out, { recursive: true, force: true });
await mkdir(out + '/public', { recursive: true });
const { name, productName, version, main, description } = JSON.parse(await readFile('package.json', 'utf8'));
await writeFile(out + '/package.json', JSON.stringify({ name, productName, version, main, description }, null, 2));
await Promise.all([
  cp('main', out + '/main', { recursive: true }).then(() => buildScrollbarPolicy(out + '/main')),
  cp('contracts', out + '/contracts', { recursive:true }),
  cp('examples/Field Library', out + '/examples/Field Library', { recursive:true }),
  cp('node_modules/pdfjs-dist/build/pdf.worker.min.mjs',out+'/public/pdf/pdf.worker.min.js'),
  ...['cmaps','standard_fonts','wasm','iccs'].map(folder=>cp('node_modules/pdfjs-dist/'+folder,out+'/public/pdf/'+folder,{recursive:true})),
  cp('assets', out + '/public/assets', { recursive: true }),
  cp('renderer/index.html', out + '/public/index.html')
]);
const result = await build({
  entryPoints: ['renderer/app.js'], outdir: out + '/public', bundle: true, format: 'esm', splitting: true,
  chunkNames: 'chunks/[name]-[hash]', assetNames: 'fonts/[name]-[hash]',
  loader: { '.woff2': 'file', '.woff': 'file', '.ttf': 'file' },
  external: ['/assets/*'], minify: true, metafile: true, legalComments: 'eof', logLevel: 'warning'
});
// Carry license texts for the packages actually bundled, including the local fonts.
const packages = new Set();
for (const input of Object.keys(result.metafile.inputs)) {
  const match = input.match(/^(.+\/node_modules\/|node_modules\/)(@[^/]+\/[^/]+|[^/]+)\//);
  if (match) packages.add(match[1] + match[2]);
}
const notices = [];
for (const directory of [...packages].sort()) {
  for (const file of await readdir(directory)) {
    if (/^(license|licence|ofl)(\.(txt|md))?$/i.test(file)) {
      notices.push(directory + '\n' + await readFile(directory + '/' + file, 'utf8'));
    }
  }
}
await writeFile(out + '/THIRD-PARTY-NOTICES.txt', notices.join('\n\n'));
