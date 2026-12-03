"""Verify the standard launcher with the established disposable profile and release digest gate."""
import json
import subprocess
from pathlib import Path
here = Path(__file__).resolve().parent
checkout = here.parents[2]
source = (checkout/'docs/phase-4f/implementation-review/verify-launcher.mjs').read_text('utf8')
source = source.replace("'docs/phase-4f/implementation-review/launcher.json'", json.dumps(str(here/'verification/launcher.json')))
point = "    await btn('New project').click();"
source = source.replace(point, """    const inbox=page.getByRole('button',{name:/^Inbox( \\(|$)/}).first();
    await inbox.click();
    const sort=page.getByRole('dialog').getByRole('button',{name:'Sort by'});
    await sort.press('Enter');
    const menu=page.getByRole('menu',{name:'Inbox sort order',exact:true});
    const marked=menu.getByRole('menuitemradio',{checked:true});
    assert.equal(await marked.count(),1);
    const sortName=await marked.textContent();
    assert.equal(await marked.locator('svg:visible').count(),1);
    assert.equal(await sort.getAttribute('aria-expanded'),'true');
    await page.keyboard.press('Escape');
    assert.equal(await sort.getAttribute('aria-expanded'),'false');
    assert.ok(await sort.evaluate(e=>e===document.activeElement));
    await page.keyboard.press('Escape');
"""+point)
source = source.replace("step,runtime,prefs,served,library:","step,runtime,prefs,served,sortName,library:")
subprocess.run(['node','--input-type=module','-'],cwd=checkout,input=source,encoding='utf8',check=True)
