import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import { checkRendererStyles } from '../scripts/renderer-styles.mjs';

test('a lazy view stylesheet must reach the stylesheet loaded by the window', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'itacan-style-check-'));
  t.after(() => rm(root, {recursive:true, force:true}));
  const renderer = path.join(root, 'renderer');
  await mkdir(path.join(renderer, 'desk'), {recursive:true});
  await writeFile(path.join(renderer, 'app.js'), "import './shared.css';");
  await writeFile(path.join(renderer, 'desk/view.js'), "import './view.css';");
  await writeFile(path.join(renderer, 'desk/view.css'), '.view { display: grid; }');
  const shared = path.join(renderer, 'shared.css');
  await writeFile(shared, 'body { margin: 0; }');
  async function check() {
    // Separate entry points model a stylesheet present in another bundle only.
    const result = await build({absWorkingDir:root, entryPoints:['renderer/app.js','renderer/desk/view.js'],
      outdir:'public', bundle:true, write:false, metafile:true});
    const outputs = result.metafile.outputs;
    assert.ok(Object.hasOwn(outputs['public/desk/view.css'].inputs, 'renderer/desk/view.css'));
    await checkRendererStyles(outputs['public/app.css'].inputs, renderer);
  }
  await assert.rejects(check, /Renderer stylesheet missing from app\.css: renderer\/desk\/view\.css/);
  await writeFile(shared, "@import './desk/view.css';");
  await check();
});
