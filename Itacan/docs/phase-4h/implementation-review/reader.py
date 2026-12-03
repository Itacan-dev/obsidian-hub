"""Run the retained PID-guarded Narrator fixture with the implemented choice name."""
from pathlib import Path
import tempfile, subprocess, os, json
here=Path(__file__).resolve().parent
app=here.parents[2]
legacy=here.parents[1]/'phase-4g/implementation-review'
with tempfile.TemporaryDirectory(prefix='selection-reader-') as tmp:
    temp=Path(tmp)
    ps=(legacy/'narrator.ps1').read_text('utf8').replace("'Title'","'Active (2)'").replace("-match 'Task complete'","-match 'Future'").replace("'Task complete'","'Future (0)'")
    (temp/'narrator.ps1').write_text(ps,'utf-8-sig')
    script=(legacy/'narrator.mjs').read_text('utf8').replace('inspectNarrator','run').replace('await btn(task).first().click();','')
    script=script.replace("dlg().getByLabel('Task complete',{exact:true})","page.getByRole('group',{name:'Project status'}).getByRole('button',{name:'Future (0)',exact:true})")
    script=script.replace('!(await checkbox.isChecked())',"(await checkbox.getAttribute('aria-pressed'))==='false'").replace('await checkbox.isChecked()',"(await checkbox.getAttribute('aria-pressed'))==='true'")
    script=script.replace("new URL('verification/narrator.json',import.meta.url)",json.dumps(str(here/'verification/narrator.json')))
    (temp/'narrator.mjs').write_text(script,'utf8')
    subprocess.run(['python',str(here/'review.py'),'after',str(app),str(temp/'narrator')],cwd=app,env={**os.environ,'REVIEW_SCHEME':'light'},check=True)
