"""Use the existing synthetic library, native-vault launchers and host constructors."""
from pathlib import Path
import json, os, shutil, subprocess, sys, tempfile
package=Path(__file__).resolve().parent
app=package.parents[1]
reference=Path(os.environ['HUB_REFERENCE']).resolve()
mode=sys.argv[1]
assert mode in ('standalone','native','windows')
revision='083a9f3b99cfa74d834dec3ad4e55f928cb1c9d5'
def git(root,*args):
    return subprocess.check_output(['git','-C',str(root),*args],text=True).strip()
assert git(reference,'rev-parse','HEAD')==revision
assert git(app,'rev-parse','HEAD:Itacan/renderer')==git(reference,'rev-parse',revision+':Itacan/renderer')
assert not git(reference,'status','--porcelain','--','.obsidian/plugins/hub-project-menu','System/Dashboards')
output=package/'raw'/('standalone' if mode=='standalone' else mode+('-light' if '--light' in sys.argv else '-dark'))
output.mkdir(parents=True,exist_ok=True)
setup=(package.parent/'phase-4e/collect.py').read_text('utf8')
exec(compile(setup[:setup.rindex('exec(compile(driver')],str(package/'collect.py'),'exec'))
driver=driver.replace("out=report","out=output").replace("tests=app.parent/","tests=reference/")
# Keep the seed's short canonical document name used by the navigation checks.
driver='\n'.join(l for l in driver.splitlines() if not l.strip().startswith('code=code.replace("await library.create') and not l.strip().startswith('code=code.replace("ref:project'))
shutil.copyfile(package/'observe.js',output/'observe.js')
ax=(package.parent/'phase-4f/ax.cjs').read_text('utf8').replace('data-phase4f-probe','data-input-probe').replace("'pressed','disabled','expanded','selected','busy'","'checked','disabled','readonly','required','expanded','invalid','focused','valuemin','valuemax'").replace('b.axRole=ax.role?.value;', 'b.axValue=ax.value?.value;b.axRole=ax.role?.value;')
(output/'ax.cjs').write_text(ax,'utf8')
if mode!='standalone':
    os.environ['PROBE_MODE']=mode
    if '--light' in sys.argv:
        driver=driver.replace("        (scratch/launcher).write_text(code,'utf8')","        code=code.replace('theme: \"obsidian\"','theme: \"moonstone\"')\n        (scratch/launcher).write_text(code,'utf8')")
    gate_marker="const settle = () => delay(100);"
    gate=(package.parent/'phase-4f/host-gate.cjs').read_text('utf8')
    driver=driver.replace("(scratch/host).write_text(code,'utf8')","(scratch/host).write_text(code.replace(gate_marker, gate_marker+'\\n'+gate),'utf8')",1)
    native_tail=native_tail[:native_tail.index('    const catalog=')]+native_tail[native_tail.index('    for(const [view,expression]'):]
    native_tail=ax+'\n'+native_tail.replace('result.samples.push({view,dialogs,...data});','await addNames(data,call,evaluate);result.samples.push({view,dialogs,...data});')
    native_tail=native_tail.replace("await save('Project');","""await save('Project');
    await evaluate("[...document.querySelectorAll('.hub-context-search input')].find(e=>e.checkVisibility())?.focus();void 0");
    await save('Project search focus');
    await call('Emulation.setDeviceMetricsOverride',{width:380,height:650,deviceScaleFactor:1,mobile:false});
    await save('Project narrow');
    await call('Emulation.clearDeviceMetricsOverride');""")
    windows_tail=ax+'\n'+windows_tail.replace("const ax=await call('Accessibility.getFullAXTree');","await addNames(result,call,evaluate);const ax=await call('Accessibility.getFullAXTree');")
    # Enter the real wizard's naming step, then mount the Roadmap editor through the live planning service.
    wizard="await snapshot('Project wizard','.hub-project-wizard');"
    windows_tail=windows_tail.replace(wizard,wizard+'''
        await evaluate("document.querySelector('.hub-project-wizard-category-button').click();void 0");
        await delay(200);await snapshot('Project name','.hub-project-wizard');
    ''')
    driver=driver.replace("module.exports.__boundaryConfirm=__hubRequire", 'module.exports.__inputRoadmap=__hubRequire("lib/ui/planning-editor.js").openPlanningEditor; module.exports.__boundaryConfirm=__hubRequire')
    next_window='await evaluate("window.hubOpenProjectWizard'
    windows_tail=windows_tail.replace(next_window,'''
        await evaluate("(()=>{const plugin=app.plugins.plugins['hub-project-menu'];window.__inputMilestone=plugin.constructor.__inputRoadmap(plugin.planning,'input-investigation','milestones');return true})()");
        await snapshot('Roadmap milestone','.modal input');await evaluate("__inputMilestone.close();void 0");await delay(200);
        '''+next_window)
    marker='await evaluate("__locationProbe.modal.close();void 0")'
    extra=(package/'task-host.cjs.txt').read_text('utf8')
    windows_tail=windows_tail.replace(marker,extra+'\n        '+marker)
try:
    exec(compile(driver,str(prior/'collect.py'),'exec'))
finally:
    for name in ['observe.js','ax.cjs']:(output/name).unlink(missing_ok=True)
