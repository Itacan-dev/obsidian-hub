"""Launch the gated dashboard or isolated windows fixture against the current Hub."""
from pathlib import Path
import os,json,shutil,sys,subprocess
package=Path(__file__).resolve().parent
reference=Path(os.environ['HUB_REFERENCE']).resolve()
mode=sys.argv[1]
assert mode in ['native','windows']
revision='bf7e6f9950c55b002c4ff9d86a36daad4a92d1dc'
def git(*args):return subprocess.check_output(['git','-C',str(reference),*args],text=True).strip()
assert git('rev-parse','HEAD')==revision
assert not git('status','--porcelain','--','.obsidian/plugins/hub-project-menu','System/Dashboards')
output=package/'raw'/((mode+'-oath' if '--oath' in sys.argv else mode+'-targeted' if '--targeted' in sys.argv or '--choices' in sys.argv else mode)+('-light' if '--light' in sys.argv else '-dark'))
output.mkdir(parents=True,exist_ok=True)
setup=(package.parent/'phase-4e/collect.py').read_text('utf8')
exec(compile(setup[:setup.rindex('exec(compile(driver')],str(package/'hub.py'),'exec'))
driver=driver.replace("out=report","out=output").replace("tests=app.parent/","tests=reference/")
if '--light' in sys.argv:
    driver=driver.replace("        (scratch/launcher).write_text(code,'utf8')","        code=code.replace('theme: \"obsidian\"','theme: \"moonstone\"')\n        (scratch/launcher).write_text(code,'utf8')")
gate_marker="const settle = () => delay(100);"
gate=(package.parent/'phase-4f/host-gate.cjs').read_text('utf8')
driver=driver.replace("(scratch/host).write_text(code,'utf8')","(scratch/host).write_text(code.replace(gate_marker, gate_marker+'\\n'+gate),'utf8')",1)
os.environ['PROBE_MODE']=mode
ax=(package.parent/'phase-4f/ax.cjs').read_text('utf8').replace("'pressed','disabled','expanded','selected','busy'","'pressed','disabled','expanded','selected','busy','checked','multiselectable','focused'")
native_tail=native_tail[:native_tail.index('    const catalog=')]+native_tail[native_tail.index('    for(const [view,expression]'):]
native_tail=ax+'\n'+native_tail.replace('result.samples.push({view,dialogs,...data});','await addNames(data,call,evaluate);result.samples.push({view,dialogs,...data});')
native_tail=native_tail.replace("await save('Project');","""await save('Project');
    await evaluate("document.querySelector('.hub-explorer-detail-row')?.click();void 0");await save('Project inspected');
    await call('Emulation.setDeviceMetricsOverride',{width:380,height:650,deviceScaleFactor:1,mobile:false});
    await save('Project narrow');await call('Emulation.clearDeviceMetricsOverride');""")
native_tail=native_tail.replace("await stableHome();await save('Home');","""await stableHome();await save('Home');
    await evaluate("document.querySelector('.home-project-tabs button:nth-child(2)')?.click();void 0");
    await save('Home second status');
    await evaluate("document.querySelector('.home-project-tabs button:first-child')?.click();void 0");""")
windows_tail=ax+'\n'+windows_tail.replace("const ax=await call('Accessibility.getFullAXTree');","await addNames(result,call,evaluate);const ax=await call('Accessibility.getFullAXTree');")
if '--targeted' in sys.argv:
    assert mode=='native'
    prefix=native_tail[:native_tail.index("    await stableHome();await save('Home');")]
    route=native_tail[native_tail.index("    await evaluate(`(async()=>{const f=app.vault.getAbstractFileByPath('Projects/Canopy survey/Hub.md');"):].split("await save('Project');")[0]
    native_tail=prefix+(package/'hub-targeted.cjs.txt').read_text('utf8').replace('// OPEN_PROJECT',route)
if '--choices' in sys.argv:
    assert mode=='windows'
    extra=''.join('module.exports.__sel'+key+'=__hubRequire("lib/ui/'+file+'.js").'+key+'; ' for key,file in [('InboxModal','inbox'),('PlanPicker','plan-picker'),('StatisticsModal','statistics')])
    driver=driver.replace('module.exports.__iconProgress=',extra+'module.exports.__iconProgress=')
    windows_tail=windows_tail[:windows_tail.index('        await evaluate("__locationProbe.open')]+(package/'hub-windows.cjs.txt').read_text('utf8')
    windows_tail=windows_tail.replace("const sel='","const sel='.hub-inbox-dialog|.hub-plan-picker|.hub-statistics-window|")
if '--oath' in sys.argv:
    assert mode=='native'
    hook="(scratch/launcher).write_text(code,'utf8')"
    export='module.exports.__selOath=__hubRequire("lib/ui/oath.js").openOathSetup; module.exports.__explorerRuntimeApi'
    driver=driver.replace(hook,"code=code.replace('module.exports.__explorerRuntimeApi',"+repr(export)+")\n        "+hook,1)
    native_tail=native_tail[:native_tail.index("    await stableHome();await save('Home');")]+(package/'oath.cjs.txt').read_text('utf8')
shutil.copyfile(package/'observe.js',output/'observe.js')
try:exec(compile(driver,str(prior/'collect.py'),'exec'))
finally:(output/'observe.js').unlink(missing_ok=True)
