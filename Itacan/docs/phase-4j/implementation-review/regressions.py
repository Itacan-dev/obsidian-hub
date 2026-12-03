"""Run retained regression fixtures in disposable profiles and retain their original assertions."""
from pathlib import Path
import json, os, subprocess, sys, tempfile
here=Path(__file__).resolve().parent
app=here.parents[2]
mode=sys.argv[1]
env=dict(os.environ,TEMP=str(Path(tempfile.gettempdir()).resolve()),TMP=str(Path(tempfile.gettempdir()).resolve()))
source=None
args=['node','--input-type=module','-']
if mode=='launcher':
    source=(app/'docs/phase-4f/implementation-review/verify-launcher.mjs').read_text('utf8').replace("'docs/phase-4f/implementation-review/launcher.json'",json.dumps(str(here/'verification/launcher.json')))
elif mode=='lab':
    source=(app/'docs/phase-4i/implementation-review/lab.mjs').read_text('utf8')
    source=source.replace("'../../../test/design-lab/build.mjs'","'./test/design-lab/build.mjs'").replace('path.dirname(fileURLToPath(import.meta.url))',json.dumps(str(here)))
    source=source.replace('    const choose=',"    report.push(await inspect(page,scheme,out));\n    const choose=")
    source="\n".join(line for line in source.splitlines() if "await page.screenshot(" not in line)
    source="import {inspect} from "+json.dumps((here/'lab-check.mjs').as_uri())+";\n"+source
elif mode.startswith('preset'):
    signal='reduce' if mode=='preset-reduced' else 'no-preference'
    source=(app/'test/preset-save.desktop.mjs').read_text('utf8').replace('page.setDefaultTimeout',f"await page.emulateMedia({{reducedMotion:'{signal}'}});page.setDefaultTimeout")
    anchor="  await page.keyboard.press('Escape');"
    source=source.replace(anchor,"""  await dialog.evaluate(e=>{
        const effect=e.animate([{opacity:1},{opacity:.99}],{duration:240,delay:35});effect.cancel();
      });
      assert.equal(await app.evaluate(()=>globalThis.presetTest.attempts),1);
"""+anchor,1)
elif mode=='domain':
    args=['npm.cmd','test']
else:
    raise ValueError(mode)
result=subprocess.run(args,input=source,cwd=app,env=env,encoding='utf8',errors='replace',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
with (here/'verification'/(mode+'-runs.txt')).open('a',encoding='utf8') as stream:
    stream.write(result.stdout+'\nExit '+str(result.returncode)+'\n')
print(mode, result.returncode)
sys.exit(result.returncode)
