"""Use the retained disposable seed and interaction trace with current release assertions."""
import json
import sys
import tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
app = here.parents[2]
driver = (app/'docs/phase-4h/implementation-review/review.py').read_text('utf8')
source = (here.parent/'standalone.mjs').read_text('utf8')
source = source.replace("../phase-4h/implementation-review/measure.mjs", (app/'docs/phase-4h/implementation-review/measure.mjs').as_uri())
source = source.replace("import('playwright-core')", "import("+json.dumps((app/'node_modules/playwright-core/index.mjs').as_uri())+")")
source = source.replace("../phase-4i/implementation-review/verification/release.json","../../phase-4i/implementation-review/verification/release.json")
source = source.replace("assert.deepEqual(result.identity.served,release.served);","assert.equal(result.identity.served['app.js'],release.served['app.js']);assert.equal(result.identity.served['index.html'],release.served['index.html']);assert.notEqual(result.identity.served['app.css'],release.served['app.css']);")
source = source.replace("result.cases.push", """const reduced=mode==='Reduced'||os==='reduce', trial=record.isolatedTrial;
            assert.equal(trial.transition,reduced?'0s':'0.2s');
            assert.equal(trial.transitionDelay,reduced?'0s':'0.07s');
            assert.equal(trial.count,reduced?'1':'3');
            assert.equal(trial.delay,reduced?'0s':'0.09s');
            assert.equal(trial.scroll,reduced?'auto':'smooth');
            assert.equal(trial.waapi.duration,240);
            assert.equal(scrollTrial.settled,200);
            result.cases.push""")
source = source.replace("await page.reload();", "result.settlement=await extra.settlement(page);await page.reload();")
source = source.replace("async function trace(label,action)", "await settings(theme==='dark'?'Reduced':'System');await extra.controls(page,btn,dlg);async function trace(label,action)")
source = source.replace("    await settings('Reduced');\n    const {exe", "    result.divider=await extra.divider(page,divider);await settings('Reduced');\n    const {exe")
source = source.replace("await trace('Keyboard folder reorder", "await extra.countCommands(app);await trace('Keyboard folder reorder")
source = source.replace("const file=page.locator", "result.reorderCommands=await extra.counts(app);assert.deepEqual(result.reorderCommands,['workspace/explorer','workspace/explorer']);const file=page.locator")
source = source.replace("if(box)await trace", "await extra.resetCounts(app);if(box)await trace")
source = source.replace("result.divider=await", "result.cancelCommands=await extra.counts(app);assert.deepEqual(result.cancelCommands,[]);result.divider=await")
source = source.replace("extra.divider(page,divider);", "extra.divider(page,divider);result.acceptCommands=await extra.counts(app);assert.deepEqual(result.acceptCommands,['layout/remember','layout/remember']);")
source = source.replace("return {size:[b.width,b.height]", "return {icon:e.querySelector('svg')?.getBoundingClientRect().width??null,selected:e.getAttribute('aria-pressed'),pageScroll:document.querySelector('#view').scrollTop,size:[b.width,b.height]")
source = source.replace("const {exe,profile,source}=result.identity", "result.scope=await extra.scope(page);const {exe,profile,source}=result.identity")
source = "import * as extra from "+json.dumps((here/'checks.mjs').as_uri())+";\n"+source
driver = driver.replace("source=seed.read_text('utf8')", """source=seed.read_text('utf8').replace("if (process.argv.includes('--icons')) {","{",1)""")
with tempfile.TemporaryDirectory(prefix='itacan-motion-probe-') as scratch:
    module = Path(scratch)/'probe.mjs'
    module.write_text(source,'utf8')
    driver = driver.replace("module=(here/(scenario+'.mjs')).as_uri()", "module="+repr(module.as_uri()))
    sys.argv=['review.py','after',str(app),'motion']
    exec(compile(driver,'release-seed','exec'))
