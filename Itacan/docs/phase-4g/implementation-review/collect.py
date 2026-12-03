"""Replay the investigated input routes on matched baseline and implementation release bundles."""
from pathlib import Path
import json, os, re, subprocess, sys, tempfile
here=Path(__file__).resolve().parent
prior=here.parent
app=here.parents[2]
before='--before' in sys.argv
source=Path(os.environ['ITACAN_INPUT_BASELINE']).resolve() if before else app
out=here/('before' if before else 'after')
out.mkdir(exist_ok=True)
seed=app/'docs/baselines/0.4.0-internal.1/capture.mjs'
driver=seed.read_text('utf8')
for name in re.findall(r"from '([.][^']+)'",driver):
    driver=driver.replace("from '"+name+"'","from '"+(seed.parent/name).resolve().as_uri()+"'")
driver=driver.replace("from 'playwright-core'","from '"+(app/'node_modules/playwright-core/index.mjs').as_uri()+"'")
driver=driver.replace("createRequire(import.meta.url)('electron')","createRequire("+json.dumps(str(app/'package.json'))+")('electron')")
original="await fs.realpath(path.resolve(process.argv.includes('--buttons')"
i=driver.index(original);j=driver.index(']});',i)
driver=driver[:i]+json.dumps(str(source/'build/app'))+driver[j:]
probe=(prior/'standalone-probe.mjs.txt').read_text('utf8')
start=probe.index("    const gate=");end=probe.index("    const result=",start)
probe=probe[:start]+"""
    const gate=JSON.parse(await fs.readFile(process.env.INPUT_GATE));
    const {createHash}=await import('node:crypto');
    if(await fs.realpath(runtime.source)!==await fs.realpath(process.env.INPUT_BUILD)||runtime.zoom!==1||page.url()!=='itacan://app/index.html')throw Error('Incorrect app');
    for(const [name,hash] of Object.entries(gate.sessions[0].served))
      if(createHash('sha256').update(await fs.readFile(path.join(runtime.source,'public',name))).digest('hex')!==hash)throw Error('Launcher mismatch: '+name);
"""+probe[end:]
probe=probe.replace("const save=()=>", """const review=await createReview({page,app,theme,dest,dlg,db,btn,settle,before:process.env.INPUT_BEFORE==='yes'});
    const save=()=>""")
probe=probe.replace("await settle();const d=await ev","await review.visit(view);await settle();const d=await ev",1)
probe=probe.replace("await size(380,650);await prefs({textSize:'Extra large',density:'Compact'});await settle();","await size(380,650);await prefs({textSize:'Extra large',density:'Compact'});await settle();await review.visit('Constrained task');")
i=probe.index("    const beforeSeam=");j=probe.index("    await scope.selectOption('folder')",i)
probe=probe[:i]+"    await review.visit('Resting project');\n"+probe[j:]
probe=probe.replace("await record('Roadmap milestone');await close();await close();","await record('Roadmap milestone');await close();await db('Add phase').click();await record('Roadmap phase');await close();await close();")
probe=probe.replace("await record('Rename preset');await close();","await record('Rename preset');await review.rename();")
probe=probe.replace("await save();if(errors.length)", "await review.finish();await save();if(errors.length)")
start=driver.index("    if (process.argv.includes('--buttons'))",driver.index('async function close()'))
end=driver.index('  } finally {',start)
runtime_gate=probe[probe.index('    const runtime='):probe.index('    const result=')]
if '--persistence' in sys.argv:
    probe=runtime_gate+"const {checkPersistence}=await import("+json.dumps((here/'persistence.mjs').as_uri())+"); await checkPersistence({theme,page,btn,db,dlg,openLibrary,populated,task});"
if '--narrator' in sys.argv:
    driver=driver.replace("for(const theme of process.argv.includes('--spacing-closure') ? ['light'] : ['light','dark'])await run(theme);","await run('light');")
    probe=runtime_gate+"if(theme==='dark')return; const {inspectNarrator}=await import("+json.dumps((here/'narrator.mjs').as_uri())+"); await inspectNarrator({page,app,btn,dlg,openLibrary,populated,task});"
driver=driver[:start]+probe+'\n'+driver[end:]
driver="import {createReview} from '"+(here/'review.mjs').as_uri()+"';\n"+driver
ax=(prior.parent/'phase-4f/ax.cjs').read_text('utf8').replace('data-phase4f-probe','data-input-probe').replace("'pressed','disabled','expanded','selected','busy'","'checked','disabled','readonly','required','expanded','invalid','focused','valuemin','valuemax'").replace('b.axRole=ax.role?.value;', 'b.axValue=ax.value?.value;b.axRole=ax.role?.value;')
with tempfile.TemporaryDirectory(prefix='input-review-') as tmp:
    temp=Path(tmp);(temp/'ax.cjs').write_text(ax,'utf8');(temp/'observe.js').write_bytes((prior/'observe.js').read_bytes())
    # Preserve the old probe's output convention while keeping helper scripts out of the evidence.
    driver=driver.replace("path.join(process.env.SPACING_REPORT,'observe.js')",json.dumps(str(temp/'observe.js'))).replace("path.join(process.env.SPACING_REPORT,'ax.cjs')",json.dumps(str(temp/'ax.cjs')))
    (temp/'review.mjs').write_text(driver,'utf8')
    subprocess.run(['node',str(temp/'review.mjs'),str(temp)],cwd=app,check=True,env={**os.environ,'INPUT_BEFORE':'yes' if before else 'no','INPUT_BUILD':str(source/'build/app'),'INPUT_GATE':str(here/('baseline-launcher.json' if before else 'launcher.json')),'SPACING_REPORT':str(out)})
