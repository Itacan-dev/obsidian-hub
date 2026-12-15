import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import preferences from '../contracts/preferences.cjs';

async function dependencies(entry) {
  const result = await build({entryPoints:[entry],outdir:'build-graph',bundle:true,write:false,metafile:true,
    format:'esm',external:['/assets/*'],loader:{'.woff':'file','.woff2':'file','.ttf':'file'}});
  return Object.keys(result.metafile.inputs);
}

test('production and laboratory import the same UI and the lab has no application services',async()=>{
  const [app,lab] = await Promise.all([dependencies('renderer/app.js'),dependencies('test/design-lab/lab.js')]);
  for (const source of ['appearance.js','foundations.css','themes.css','shared.css','elements.js','field.js','menu.js','dialog.js']) {
    assert.ok(app.includes('renderer/ui/'+source),source+' used by production');
    assert.ok(lab.includes('renderer/ui/'+source),source+' used by lab');
  }
  assert.ok(app.every(source=>!source.startsWith('test/')));
  const sharedFeatureFiles = ['renderer/calendar/month.js','renderer/progress/heatmap.js','renderer/progress/heatmap.css',
    'renderer/progress/report-projection.js','renderer/tasks/tasks.css'];
  assert.deepEqual(lab.filter(source=>source.startsWith('main/') || source.startsWith('renderer/') && !source.startsWith('renderer/ui/')).sort(),sharedFeatureFiles.sort());
  for (const file of sharedFeatureFiles) assert.ok(app.includes(file));
  for (const source of lab.filter(source=>source.startsWith('renderer/')))
    assert.doesNotMatch(await readFile(source,'utf8'),/window\.itacan\b|ipcRenderer\b/,source);
});

test('one ordered style entry, CSS accent mappings and shared foundation owners',async()=>{
  const read = file => readFile('renderer/'+file,'utf8');
  const [shared,foundation,theme,appearance,settings] = await Promise.all(
    ['ui/shared.css','ui/foundations.css','ui/themes.css','ui/appearance.js','settings/settings.js'].map(read));
  assert.match(shared,/^@import '\.\/foundations.css';\s*@import '\.\/themes.css';/);
  for (const role of ['--paper','--panel','--ink','--muted','--line','--accent-fill','--on-accent','--focus-ring',
    '--tint','--warning','--heat-0','--pdf-paper']) {
    assert.ok(theme.includes(role+':'),role);
    assert.ok(!shared.includes(role+':') && !foundation.includes(role+':'),role+' has one owner');
  }
  for (const token of ['--platform-sans','--instrument','--baskervville','--mono','--s2','--control-radius','--panel-radius','--card-radius','--menu-radius',
    '--border-width','--surface-frame-width','--control-frame-width','--separator-width','--floating-frame-width','--divider-stroke-width']) {
    assert.ok(foundation.includes(token+':'),token);
    assert.ok(!shared.includes(token+':') && !theme.includes(token+':'),token+' has one owner');
  }
  for (const accent of preferences.choices.accent.filter(accent=>accent!==preferences.defaults.accent))
    assert.ok(theme.includes('[data-accent="'+accent+'"]'));
  assert.doesNotMatch(appearance+settings,/accentColors|#[a-f\d]{6}\b|color-mix\(|setProperty\(['"]--(?:accent|reading-width)/i);
});
