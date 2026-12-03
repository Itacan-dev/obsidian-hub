"""Fresh observations using the pre-4F disposable vault and production library drivers.

HUB_REFERENCE points to the shared checkout with installed native-test and Dataview
dependencies. Run from Itacan after launcher.mjs and npm run build.
"""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

package = Path(__file__).resolve().parent
mode = sys.argv[1]
light_host = '--light' in sys.argv and mode != 'standalone'
assert mode in ('native', 'windows', 'standalone')
reference = Path(os.environ.get('HUB_REFERENCE', package.parents[2])).resolve()
def git(*args):
    return subprocess.check_output(['git', '-C', str(reference), *args], text=True).strip()

commit = '5e34df60b0356fd066e7d0d449264a041632ba23'
assert git('rev-parse', 'HEAD') == commit
assert not git('status', '--porcelain', '--', '.obsidian/plugins/hub-project-menu', 'System/Dashboards')
assert json.loads((package/'launcher.json').read_text())['tree'] == git('rev-parse', commit+':Itacan')
os.environ.update(HUB_REFERENCE=str(reference), PROBE_MODE=mode)
output = Path(tempfile.mkdtemp(prefix='itacan-buttons-'+mode+'-'))
print('Retaining observations in', output, flush=True)
# Use the earlier host setup, synthetic seed and view routes only. Replace the observer.
base = package.parent/'phase-4e/collect.py'
setup = base.read_text('utf8')
exec(compile(setup[:setup.rindex('exec(compile(driver')], str(base), 'exec'))
helpers = (package/'ax.cjs').read_text() + '\n' + (package/'states.cjs').read_text()
driver = driver.replace("out=report", "out=output")
driver = driver.replace("tests=app.parent/", "tests=reference/")

if light_host:
    driver = driver.replace("        (scratch/launcher).write_text(code,'utf8')", """        code=code.replace('theme: "obsidian"', 'theme: "moonstone"')
        (scratch/launcher).write_text(code,'utf8')""")
gate = (package/'host-gate.cjs').read_text()
marker = "const settle = () => delay(100);"
driver = driver.replace("(scratch/host).write_text(code,'utf8')", "(scratch/host).write_text(code.replace(marker, marker+'\\n'+gate),'utf8')", 1)
# The host fixture builds before appending its narrow test exports. Compare those
# exact original bytes to the enabled plugin before the first observation.
for filename in ('observe.js','ax.cjs','states.cjs'):
    (output/filename).write_bytes((package/filename).read_bytes())
native_tail = native_tail[:native_tail.index('    const catalog=')] + native_tail[native_tail.index('    for(const [view,expression]'):]
native_tail = helpers+'\n'+native_tail
native_tail = native_tail.replace("await stableHome();await save('Home');", """await stableHome();await save('Home');
    await evaluate("[...document.querySelectorAll('.home-calendar button')].find(e=>e.checkVisibility() && e.textContent==='Week').click();void 0");
    await evaluate("[...document.querySelectorAll('.hub-calendar-period button:last-child')].find(e=>e.checkVisibility()).click();void 0");
    await save('Calendar away');
    await evaluate("[...document.querySelectorAll('.hub-calendar-footer button')].find(e=>e.checkVisibility({visibilityProperty:true}))?.click();void 0");
    await evaluate("[...document.querySelectorAll('.home-calendar button')].find(e=>e.checkVisibility() && e.textContent==='Agenda').click();void 0");""")

native_tail = native_tail.replace('result.samples.push({view,dialogs,...data});', """if(['Home','Planner'].includes(view))await sampleStates(data,call,evaluate);
        await addNames(data,call,evaluate);result.samples.push({view,dialogs,...data});""")
native_tail = native_tail.replace("result.samples.push({view:'File menu',...state});","await addNames(state,call,evaluate);result.samples.push({view:'File menu',...state});")
windows_tail = helpers+'\n'+windows_tail
windows_tail = windows_tail.replace("const ax=await call('Accessibility.getFullAXTree');", """if(['Task editing','Confirmation','Log progress'].includes(view))await sampleStates(result,call,evaluate);
        await addNames(result,call,evaluate);const ax=await call('Accessibility.getFullAXTree');""")
windows_tail = windows_tail.replace('await evaluate("__locationProbe.modal.close();void 0")', """await evaluate("[...document.querySelectorAll('.hub-task-dialog-actions button')].find(e=>e.textContent==='Cancel').focus();void 0");
        await key('Tab','Tab',9);
        const reached=await evaluate("(()=>{const e=document.activeElement,s=getComputedStyle(e);return {label:e.textContent,focus:e.matches(':focus-visible'),outline:s.outline,offset:s.outlineOffset}})()");
        if(reached.label!=='Save'||!reached.focus)throw Error('Hub task keyboard focus '+JSON.stringify(reached));
        await key('Tab','Tab',9,8);await key(' ','Space',32);await delay(200);
        const closed=await evaluate("!document.querySelector('.hub-task-dialog-actions')");
        if(!closed)throw Error('Hub cancel keyboard activation');
        fs.writeFileSync(path.join(dir,'hub-keyboard.json'),JSON.stringify({reached,cancelBySpace:closed},null,2))""")
exec(compile(driver, str(prior/'collect.py'), 'exec'))
for f in output.iterdir():
    if f.suffix in ('.png','.json'):
        target=package/'raw'/(('light-' if light_host else '')+f.name)
        target.parent.mkdir(exist_ok=True)
        target.write_bytes(f.read_bytes())
