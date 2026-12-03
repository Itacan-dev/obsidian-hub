"""Use the baseline seed and release driver with the pinned everyday Electron."""
from pathlib import Path
import json,os,re,subprocess,sys,tempfile
here=Path(__file__).resolve().parent
app=here.parents[1]
main=Path(os.environ['HUB_REFERENCE']).resolve()/'Itacan'
seed=app/'docs/baselines/0.4.0-internal.1/capture.mjs'
source=seed.read_text('utf8')
for ref in re.findall(r"from '([.][^']+)'",source):
    source=source.replace("from '"+ref+"'","from '"+(seed.parent/ref).resolve().as_uri()+"'")
source=source.replace("from 'playwright-core'","from '"+(app/'node_modules/playwright-core/index.mjs').as_uri()+"'")
source=source.replace("createRequire(import.meta.url)('electron')",json.dumps(str(main/'node_modules/electron/dist/electron.exe')))
start=source.index("    if (process.argv.includes('--buttons'))",source.index('async function close()'))
end=source.index('  } finally {',start)
routes=(here/'routes.mjs.txt').read_text('utf8')
options = {'--uia':'uia', '--details':'details', '--membership':'membership', '--seam':'seam', '--narrow':'narrow'}
mode = sys.argv[1] if len(sys.argv)>1 else None
if mode in options:
    prefix=routes[:routes.index("    await record('Home'")]
    routes=prefix+(here/(options[mode]+'.mjs.txt')).read_text('utf8')
if mode=='--membership':
    routes=routes.replace("'observations.json'","'membership.json'")
if mode=='--uia':
    source=source.replace("process.argv.includes('--spacing-closure') ? ['light'] : ['light','dark']","['light']")
source=source[:start]+routes+source[end:]
with tempfile.TemporaryDirectory(prefix='selection-release-') as tmp:
    entry=Path(tmp)/'driver.mjs'
    if '--narrator' in sys.argv:
        adapter=(here/'narrator.py').read_text('utf8')
        exec(compile(adapter,str(here/'narrator.py'),'exec'))
    entry.write_text(source,'utf8')
    subprocess.run(['node',str(entry),tmp],cwd=app,check=True,env={**os.environ,'SELECTION_DIR':str(here)})
