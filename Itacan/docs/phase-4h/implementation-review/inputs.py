"""Replay the closed 4G production regression and retain this run beside the selection evidence."""
from pathlib import Path
import tempfile,subprocess
here=Path(__file__).resolve().parent
legacy=here.parents[1]/'phase-4g/implementation-review'
with tempfile.TemporaryDirectory(prefix='selection-input-regression-') as tmp:
    entry=Path(tmp)/'inputs.mjs'
    code=(legacy/'persistence.mjs').read_text('utf8').replace("'./trials.mjs'",repr((legacy/'trials.mjs').as_uri()))
    code=code.replace('function checkPersistence(', 'function run(').replace("new URL('after/'+theme+'/workflow.json',import.meta.url)","new URL('after/'+theme+'/input-regression.json',"+repr((here/'review.py').as_uri())+")")
    entry.write_text(code,'utf8')
    subprocess.run(['python',str(here/'review.py'),'after',str(here.parents[2]),str(entry.with_suffix(''))],check=True)
