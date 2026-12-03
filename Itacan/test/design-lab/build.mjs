import { build } from 'esbuild';
import { copyFile } from 'node:fs/promises';
import path from 'node:path';

export async function buildLab(directory) {
  const source = import.meta.dirname;
  await build({
    entryPoints:[path.join(source,'lab.js')], outdir:directory, bundle:true,
    format:'esm', assetNames:'fonts/[name]-[hash]',
    loader:{'.woff':'file','.woff2':'file'}
  });
  await copyFile(path.join(source,'../../docs/phase-4d/implementation-review/corner-comparison.png'),
    path.join(directory,'boundary-corners.png'));
  await copyFile(path.join(source,'../../docs/phase-4e/implementation-review/production-details.png'),path.join(directory,'icon-consumers.png'));
  await copyFile(path.join(source,'../../docs/phase-4f/implementation-review/production-details.png'),path.join(directory,'button-consumers.png'));
  await copyFile(path.join(source,'../../docs/phase-4h/implementation-review/choice-consumers.png'),path.join(directory,'choice-consumers.png'));
  for(const scheme of ['light','dark'])for(const sheet of ['classic','specialized']){
    const image=sheet+'-'+scheme+'.png';
    await copyFile(path.join(source,'../../docs/phase-4g/implementation-review',image),path.join(directory,'input-'+image));
  }
  for (const file of ['index.html','host.cjs'])
    await copyFile(path.join(source,file),path.join(directory,file));
}
