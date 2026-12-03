"""Run one release renderer or disposable native-vault fixture per invocation."""
from pathlib import Path

base = Path(__file__).resolve().parents[1] / 'phase-4d' / 'collect.py'
adapter = base.read_text('utf8')
end = adapter.index('exec(compile(driver')
exec(compile(adapter[:end], str(base), 'exec'))

# The Phase 4D adapter has already redirected captures to this investigation.
# Extend its native Home route with production shell commands on the synthetic vault.
marker = "await stableHome();await save('Home');"
shell = """
    const ax=await call('Accessibility.getFullAXTree');
    result.homeAX=ax.nodes.filter(n=>!n.ignored && ['button','checkbox','searchbox','menuitem'].includes(n.role?.value))
        .map(n=>({role:n.role.value,name:n.name?.value || ''}));
    const catalog=await evaluate(`(()=>{const api=app.plugins.plugins['hub-project-menu'].constructor.__explorerRuntimeApi;
      return Object.fromEntries(api.getIconIds().filter(k=>k.startsWith('lucide-')).map(k=>{
        const v=api.getIcon(k); return [k.slice(7),[v.getAttribute('viewBox'),v.getAttribute('width'),v.getAttribute('height'),v.getAttribute('stroke-width'),v.getAttribute('stroke-linecap'),v.getAttribute('stroke-linejoin'),v.getAttribute('fill')]];
      }));
    })()`);
    fs.writeFileSync(path.join(out,'host-definitions.json'),JSON.stringify(catalog));
    for(const [view,expression] of [['Quick Add',"app.plugins.plugins['hub-project-menu'].captureControls.openQuickAdd()"],['Oath setup',"app.plugins.plugins['hub-project-menu'].oathControl.open()"],['Log progress',"window.hubOpenProgressEditor('2026-12-02')"]]){
        try {
            await evaluate(expression+';void 0');
            for(let t=0;t<20 && !await evaluate("!!document.querySelector('.modal')");t++)await delay(100);
            if(await evaluate("!!document.querySelector('.modal')"))await save(view);
            else (result.unavailable??=[]).push({view,reason:'Shell method did not mount a modal'});
        } catch(error){(result.unavailable??=[]).push({view,reason:error.message});}
        await clearDialogs();
    }
"""
native_tail = native_tail.replace(marker, marker+shell)
# This separate host mounts windows through the task-location fixture.
windows_tail = windows_tail.replace("samples.push({view,mounted:", "const ax=await call('Accessibility.getFullAXTree');const axButtons=ax.nodes.filter(n=>!n.ignored && ['button','checkbox'].includes(n.role?.value)).map(n=>[n.role.value,n.name?.value||'']);samples.push({view,axButtons,mounted:")
windows_tail=windows_tail.replace("const sel='","const sel='.hub-quick-add-dialog|.hub-oath-dialog|.hub-progress-editor|")
driver=driver.replace("module.exports.__boundaryConfirm=__hubRequire", 'module.exports.__iconProgress=__hubRequire("lib/ui/progress-editor.js").ProgressEditor; module.exports.__iconQuick=__hubRequire("lib/ui/quick-add.js").QuickAddModal; module.exports.__boundaryConfirm=__hubRequire')
marker="        fs.writeFileSync(path.join(dir,'prototype-windows.json')"
windows_tail=windows_tail.replace(marker, """
        for(const [view,expression] of [['Quick Add',"(()=>{const p=app.plugins.plugins['hub-project-menu'];const q=new p.constructor.__iconQuick(app,p.inbox);q.open()})()"],['Oath setup',"app.plugins.plugins['hub-project-menu'].oathControl.open()"],['Log progress',"(()=>{const p=app.plugins.plugins['hub-project-menu'];new p.constructor.__iconProgress(p,{date:'2026-12-02'}).open()})()"]]){
            try {
                await evaluate(expression+';void 0');await delay(400);
                const expected={'Quick Add':'.hub-quick-add-dialog','Oath setup':'.hub-oath-dialog','Log progress':'.hub-progress-editor'}[view];
                await snapshot(view,expected);
                await key('Escape','Escape',27);await delay(200);
            } catch(error){console.log(view,error.message);}
        }
"""+marker)
exec(compile(driver, str(prior/'collect.py'), 'exec'))
