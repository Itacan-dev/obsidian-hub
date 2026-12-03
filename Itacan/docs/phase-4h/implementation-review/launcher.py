"""Exercise the standard .cmd in the supplied checkout with the established disposable profile."""
import json,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
checkout=Path(sys.argv[1]).resolve()
stage=sys.argv[2]
assert stage in ('before','after')
out=here/'verification'
out.mkdir(exist_ok=True)
code=(checkout/'docs/phase-4f/implementation-review/verify-launcher.mjs').read_text('utf8')
code=code.replace("'docs/phase-4f/implementation-review/launcher.json'",json.dumps(str(out/(stage+'-launcher.json'))))
if stage=='after':
    code=code.replace("    await btn('New project').click();","""    const status=page.getByRole('group',{name:'Project status'});
    const future=status.getByRole('button',{name:/^Future/});
    await future.click();await page.mouse.move(0,0);
    assert.equal(await future.getAttribute('aria-pressed'),'true');
    assert.equal(await future.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(130, 84, 232)');
    await btn('New project').click();""")
subprocess.run(['node','--input-type=module','-'],cwd=checkout,input=code,encoding='utf8',check=True)
