"""Run one release fixture using the established production seed and isolated profile."""
import json,os,re,subprocess,sys,tempfile
from pathlib import Path
here=Path(__file__).resolve().parent
app=here.parents[2]
stage=sys.argv[1]
assert stage in ('before','after')
checkout=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else app
scenario=sys.argv[3] if len(sys.argv)>3 else 'views'
seed=app/'docs/baselines/0.4.0-internal.1/capture.mjs'
source=seed.read_text('utf8')
for ref in re.findall(r"from '([.][^']+)'",source):
    source=source.replace("from '"+ref+"'","from '"+(seed.parent/ref).resolve().as_uri()+"'")
source=source.replace("from 'playwright-core'","from '"+(app/'node_modules/playwright-core/index.mjs').as_uri()+"'")
source=source.replace("createRequire(import.meta.url)('electron')",json.dumps(str(checkout/'node_modules/electron/dist/electron.exe')))
long='Review canopy measurements, compare the stations across repeated intervals and document every discrepancy in the sampling record. '*3
source=source.replace("  await store.command('plan','note'", "  await store.command('task','save',{owner:project,title:"+json.dumps(long.strip())+",due:'2026-11-28'});\n  await store.command('plan','note'")
source=source.replace("{theme:preferences.choices","{saveMode:'manual',theme:preferences.choices")
start=source.index("    if (process.argv.includes('--buttons'))",source.index('async function close()'))
end=source.index('  } finally {',start)
module=(here/(scenario+'.mjs')).as_uri()
call="    await (await import("+json.dumps(module)+")).run({app,page,theme,btn,db,dlg,close,task,size,settle,openLibrary,populated,project,stage:"+json.dumps(stage)+",out:"+json.dumps(str(here))+"});\n    if(errors.length)throw Error(JSON.stringify(errors));\n"
source=source[:start]+call+source[end:]
source=source.replace("process.argv.includes('--spacing-closure') ? ['light'] : ['light','dark']",json.dumps([os.environ['REVIEW_SCHEME']] if 'REVIEW_SCHEME' in os.environ else ['light','dark']))
with tempfile.TemporaryDirectory(prefix='selection-implementation-') as tmp:
    entry=Path(tmp)/'driver.mjs'
    entry.write_text(source,'utf8')
    subprocess.run(['node',str(entry),tmp],cwd=checkout,check=True)
