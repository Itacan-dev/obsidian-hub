"""Launch existing disposable Hub and standalone fixtures from the ordinary checkout."""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
here=Path(__file__).resolve().parent
app=here.parents[1]
baseline='a0c65aa9c2d3a63eff98d00728cf972d79214e44'
def git(*args):
    return subprocess.check_output(['git',*args],cwd=app,text=True).strip()
assert git('rev-parse','HEAD:Itacan/renderer') == '43f9add6ad5d01155ea7464077e943041766fa27'
assert not git('diff','--name-only',baseline,'--','.',':(exclude)docs',':(exclude)test')
if sys.argv[1]=='standalone':
    # Reuse the production seed, fixed clock and release runner. Redirect only this run's output.
    driver=(here.parent/'phase-4h/implementation-review/review.py').read_text('utf8')
    driver=driver.replace("app=here.parents[2]", "app=here.parents[1]")
    sys.argv=['review.py','after',str(app),sys.argv[2] if len(sys.argv)>2 else 'standalone']
    exec(compile(driver,'release-fixture','exec'))
else:
    scheme=sys.argv[1]
    assert scheme in ('light','dark')
    destination=here/('hub-'+scheme)
    stage=tempfile.TemporaryDirectory(prefix='itacan-4i-host-measurements-')
    output=Path(stage.name)
    os.environ.update(HUB_REFERENCE=str(app.parent),PROBE_MODE='native')
    driver=(here.parent/'phase-4c/collect.py').read_text('utf8')
    driver=driver.replace('out=report','out=output').replace("mode=sys.argv[1]","mode='native'")
    # Resolve the fixture's existing pinned dependencies; its optional scratch installation uses the same lock.
    native=app.parent/'.obsidian/plugins/hub-project-menu/lib/atlas/tests/native/node_modules'
    if not (native/'electron/dist/electron.exe').exists():
        native=Path(tempfile.gettempdir())/'itacan-4i-host-dependencies/node_modules'
    assert (native/'electron/dist/electron.exe').exists() and (native/'@electron/remote/package.json').exists()
    hook="        (scratch/launcher).write_text(code,'utf8')"
    driver=driver.replace(hook,"""        code=code.replace('path.join(plugin, "lib/atlas/tests/native/node_modules/electron/dist/electron.exe")',json.dumps(str(native/'electron/dist/electron.exe'))).replace('path.join(plugin, "lib/atlas/tests/native/node_modules")',json.dumps(str(native)))
"""+hook)
    hook="        (scratch/host).write_text(code,'utf8')"
    driver=driver.replace(hook,"""        code=code.replace('backgroundThrottling: false,', 'offscreen: true, backgroundThrottling: false,')
        code=code.replace('electron.app.exit(1)},150000)', 'electron.app.exit(1)},360000)')
        code=code.replace(str(tests).replace(chr(92),'/')+'/../atlas/tests/native/node_modules/@electron/remote/main', (native/'@electron/remote/main').as_posix())
        remote=json.dumps(str(native/'@electron/remote'))
        preload=fixture('music-obsidian-preload.cjs').replace('path.join('+json.dumps(str(tests))+', "../atlas/tests/native/node_modules/@electron/remote")',remote)
        (scratch/'preload.cjs').write_text(preload,'utf8')
        code=code.replace('path.join('+json.dumps(str(tests))+', "../atlas/tests/native/node_modules/@electron/remote")',remote).replace('path.join('+json.dumps(str(tests))+', "music-obsidian-preload.cjs")',json.dumps(str(scratch/'preload.cjs')))
"""+hook)
    if scheme=='light':
        driver=driver.replace("(scratch/launcher).write_text(code,'utf8')","(scratch/launcher).write_text(code.replace('theme: \"obsidian\"','theme: \"moonstone\"'),'utf8')")
    gate=(here.parent/'phase-4f/host-gate.cjs').read_text('utf8')
    driver=driver.replace("(scratch/host).write_text(code,'utf8')","(scratch/host).write_text(code.replace('const settle = () => delay(100);','const settle = () => delay(100);'+gate),'utf8')",1)
    try:
        exec(compile(driver,'native-fixture','exec'))
        result=json.loads((output/'observations.json').read_text('utf8'))
        assert result.get('sortMarkers') and result['events'][-1]['label']=='Inbox sort Escape'
        from PIL import Image, ImageStat
        for filename in ('inbox-sort.png','project-menu.png'):
            with Image.open(output/filename) as image:
                assert len(image.convert('RGB').getcolors(100000)) > 30, filename
        with Image.open(output/'expansion-hint.png') as image:
            # The right half of the measured dark translucent hint is solid apart from its corners.
            center=image.convert('L').crop((image.width//2,8,image.width-12,image.height-8))
            assert ImageStat.Stat(center).median[0] < 30, 'Tooltip missing from the compositor capture'
        destination.mkdir(exist_ok=True)
        for filename in ('observations.json','host-native.json','inbox-sort.png','project-menu.png','expansion-hint.png'):
            shutil.copyfile(output/filename,destination/filename)
    finally:
        stage.cleanup()
