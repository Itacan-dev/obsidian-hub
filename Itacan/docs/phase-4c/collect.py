"""Run from Itacan with python docs/phase-4c/collect.py native or standalone."""
from pathlib import Path
import json, os, re, subprocess, sys, tempfile

report=Path(__file__).resolve().parent
app=report.parents[1]
tests=app.parent/'.obsidian/plugins/hub-project-menu/lib/tests'
out=report
mode=sys.argv[1]
with tempfile.TemporaryDirectory(prefix='itacan-4c-probe-') as tmp:
    scratch=Path(tmp)
    if mode in ('native','windows'):
        launcher='run-workspace-explorer-obsidian-test.cjs'
        host='workspace-explorer-obsidian-host.cjs'
        planner='planner-obsidian-checks.cjs'
        def fixture(name):
            return (tests/name).read_text('utf8').replace('__dirname',json.dumps(str(tests)))
        code=fixture(launcher).replace('baseFontSize: 17','baseFontSize: 16').replace('path.join('+json.dumps(str(tests))+', "'+host+'")',json.dumps(str(scratch/host)))
        (scratch/launcher).write_text(code,'utf8')
        code=fixture(host).replace('require("../atlas','require('+json.dumps(str(tests).replace(chr(92),'/')+'/')[:-1]+'../atlas').replace('require("./'+planner+'")','require('+json.dumps(str(scratch/planner))+')')
        code=code.replace('window.setSize(1200, 900);','window.setContentSize(1440,900);window.webContents.setZoomFactor(1);')
        if mode=='native':
            original=tests/'workspace-explorer-obsidian-fixture.cjs'
            fixturejs=original.read_text('utf8').replace('Projects/Explorer fixture','Projects/Canopy survey').replace('Synthetic file task','Calibrate the light meter').replace('One.md','Observations.md')
            fixturejs=fixturejs.replace('require(\"../domain/native-task-location\")','require('+json.dumps(str(tests.parent/'domain/native-task-location.js'))+')').replace("require('../domain/native-task-location')",'require('+json.dumps(str(tests.parent/'domain/native-task-location.js'))+')').replace('__dirname',json.dumps(str(tests)))
            local=scratch/original.name
            local.write_text(fixturejs,'utf8')
            code=code.replace('path.join('+json.dumps(str(tests))+', "workspace-explorer-obsidian-fixture.cjs")',json.dumps(str(local)))
        (scratch/host).write_text(code,'utf8')
        code=fixture(planner).split('    const separators =')[0]
        code=code.replace('const seed=await p.startPlanFixture();','const seed=await p.startPlanFixture();window.__spacingSeed=seed;')
        # Seed the prototype's own configured Home cover paths in the disposable vault.
        marker="const home=app.vault.getAbstractFileByPath('Home.md');"
        image=json.dumps(str(app/'assets/horizon.jpg'))
        seed="""const bytes=require('fs').readFileSync(IMAGE);
            for(const when of ['morning','afternoon','evening','night']){
                const filename=window.hubGetHomeCover(when)?.path;
                if(!filename||app.vault.getAbstractFileByPath(filename))continue;
                const parts=filename.split('/');parts.pop();let folder='';
                for(const part of parts){folder=folder?folder+'/'+part:part;if(!app.vault.getAbstractFileByPath(folder))await app.vault.createFolder(folder);}
                await app.vault.createBinary(filename,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
            }
        """.replace('IMAGE',image)
        # Inject a string into the existing renderer template literal with Windows escapes intact.
        code=code.replace(marker,seed.replace(chr(92),chr(92)*2)+marker,1)
        code+= (report/'native-tail.cjs.txt').read_text('utf8')
        (scratch/planner).write_text(code,'utf8')
        entry=scratch/launcher
        args=['--planner']
        if mode=='windows':
            entry.write_text((scratch/launcher).read_text('utf8').replace('module.exports.__explorerRuntimeApi', 'module.exports.__spacingSettings=__hubRequire("lib/ui/settings.js").SettingsModal; module.exports.__locationRuntimeUi=__hubRequire("lib/ui/task-editor.js"); module.exports.__explorerRuntimeApi'),'utf8')
            hostcode=(scratch/host).read_text('utf8')
            start=hostcode.index('        await evaluate(`require(')
            end=hostcode.rindex('    } catch (error) {')
            tail=(report/'windows-probe.cjs.txt').read_text('utf-8-sig').replace('FIXTURE',json.dumps(str(tests/'task-location-obsidian-fixture.cjs')))
            (scratch/host).write_text(hostcode[:start]+tail+hostcode[end:],'utf8')
    else:
        assert mode=='standalone'
        source=app/'docs/baselines/0.4.0-internal.1/capture.mjs'
        code=source.read_text('utf8')
        for name in re.findall(r"from '([.][^']+)'",code):
            code=code.replace("from '"+name+"'","from '"+(source.parent/name).resolve().as_uri()+"'")
        code=code.replace("from 'playwright-core'","from '"+(app/'node_modules/playwright-core/index.mjs').as_uri()+"'")
        code=code.replace("createRequire(import.meta.url)('electron')","createRequire("+json.dumps(str(app/'package.json'))+")('electron')")
        code=code.replace("await library.create(project,'Observations','note'", "await library.create(project,'Western sampling station afternoon calibration and reference Observations','note'")
        code=code.replace("ref:project+'/Observations.md'", "ref:project+'/Western sampling station afternoon calibration and reference Observations.md'")
        start=code.index("    if (process.argv.includes('--typography'))",code.index('async function close()'))
        end=code.index('  } finally {',start)
        code=code[:start]+(report/'standalone-probe.mjs.txt').read_text('utf8')+'\n'+code[end:]
        code=code.replace("for(const theme of ['light','dark'])await run(theme);","await run('light');")
        entry=scratch/'standalone.mjs'
        entry.write_text(code,'utf8')
        args=[str(scratch)]
    subprocess.run(['node',str(entry),*args],cwd=app,check=True,env={**os.environ,'SPACING_REPORT':str(out)})

