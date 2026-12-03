"""Exercise Open Itacan.cmd from the current Itacan checkout, with a disposable profile."""
import subprocess
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
verifier = Path('docs/phase-4f/implementation-review/verify-launcher.mjs').read_text('utf8')
before = '--before' in sys.argv
output = here / ('baseline-launcher.json' if before else 'launcher.json')
verifier = verifier.replace('docs/phase-4f/implementation-review/launcher.json', output.as_posix())
if not before:
    verifier = verifier.replace("assert.equal(widths.length,2);", """
    const name=modal.getByRole('textbox',{name:'Name',exact:true});
    const migrated=await name.evaluate(e=>e.getAttribute('aria-label')==='Name' && e.required && e.maxLength===180 && !!e.labels.length);
    assert.ok(migrated);report.nameFactoryVerified=migrated;
    assert.equal(widths.length,2);""")
subprocess.run(['node','--input-type=module','-'],input=verifier,encoding='utf8',check=True)
