"""Adapt the existing isolated launchers in memory. All retained output belongs to this investigation."""
from pathlib import Path


here = Path(__file__).resolve().parent
prior = here.parent/'phase-4c'
driver = (prior/'collect.py').read_text('utf8')
driver = driver.replace("(report/'windows-probe.cjs.txt')", "(report.parent/'phase-4c/windows-probe.cjs.txt')")
driver = driver.replace("(report/'native-tail.cjs.txt').read_text('utf8')", "native_tail")
native_tail = (prior/'native-tail.cjs.txt').read_text('utf8')
start = native_tail.index("    await call('Emulation.setDeviceMetricsOverride'")
end = native_tail.index('    async function clearDialogs',start)
native_tail = native_tail[:start]+native_tail[end:]
native_tail = native_tail.replace("const selectors='", "const selectors='.home-cover img|.project-cover img|.hub-context-search|.home-resource-name|.home-project-image|.home-project-content|.home-project-tabs button:first-child|.home-project-tabs button:last-child|.home-progress-tabs button:last-child|.hub-explorer-divider|.hub-explorer-tree|.menu|.tooltip|.notice|")
native_tail = native_tail.replace("window.hubPlan.openPlanner();void 0", "document.querySelector('.home-focus-edit')?.click();void 0")
marker = "result.samples.push({view,dialogs,...data});"
native_tail = native_tail.replace(marker,marker+"""
        fs.writeFileSync(path.join(out,'prototype.json'),JSON.stringify(result,null,2));
        if(['Home','Project','Planner'].includes(view)){
            const image=await call('Page.captureScreenshot',{format:'png',fromSurface:true});
            fs.writeFileSync(path.join(out,'hub-'+view.toLowerCase()+'.png'),Buffer.from(image.data,'base64'));
        }
""")
# Mount the production Planner constructor in the same disposable host as the other windows.
driver = driver.replace('module.exports.__spacingSettings=__hubRequire', 'module.exports.__boundaryConfirm=__hubRequire("lib/ui/capture-modal.js").CaptureConfirmation; module.exports.__boundaryPlanner=__hubRequire("lib/ui/plan.js").openPlanner; module.exports.__spacingSettings=__hubRequire')
windows_tail=(prior/'windows-probe.cjs.txt').read_text('utf-8-sig')
windows_tail=windows_tail.replace("const sel='","const sel='.hub-capture-confirmation|.modal button.mod-warning|.hub-planner-window|.hub-planner-card|")
windows_tail=windows_tail.replace('let result;', 'await delay(400);let result;')
windows_tail=windows_tail.replace('await evaluate("window.hubOpenProjectWizard', """await evaluate("(()=>{const C=app.plugins.plugins['hub-project-menu'].constructor.__boundaryConfirm;const modal=new C(app,null,{title:'Remove draft?',message:'Disposable fixture',confirmLabel:'Remove',destructive:true});modal.open();return true})()");await snapshot('Confirmation','.hub-capture-confirmation');await key('Escape','Escape',27);await delay(200);
        await evaluate("(()=>{const plugin=app.plugins.plugins['hub-project-menu'];plugin.constructor.__boundaryPlanner(plugin);return true})()");await snapshot('Planner','.hub-planner-window');await key('Escape','Escape',27);await delay(200);
        await evaluate("window.hubOpenProjectWizard""")
windows_tail=windows_tail.replace("samples.push({view,mounted:", "if(view==='Task editing')fs.writeFileSync(path.join(dir,'hub-task.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png',fromSurface:true})).data,'base64')); samples.push({view,mounted:")
driver=driver.replace("(report.parent/'phase-4c/windows-probe.cjs.txt').read_text('utf-8-sig')", "windows_tail")
# Reuse the baseline fixture in both Classic schemes; record the semantics of each state in the probe.
exec(compile(driver, str(prior/'collect.py'), 'exec'))
