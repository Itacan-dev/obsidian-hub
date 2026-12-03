"""Verify the ordinary Windows launcher against a fresh independent production build."""
import json, os, subprocess
from pathlib import Path
here=Path(__file__).resolve().parent
main=Path(os.environ['HUB_REFERENCE']).resolve()/'Itacan'
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=main,text=True).strip()=='bf7e6f9950c55b002c4ff9d86a36daad4a92d1dc'
subprocess.run(['npm.cmd','run','build'],cwd=main,check=True)
source=(main/'docs/phase-4f/implementation-review/verify-launcher.mjs').read_text('utf8')
source=source.replace('docs/phase-4f/implementation-review/launcher.json',(here/'launcher.json').as_posix())
subprocess.run(['node','--input-type=module','-'],cwd=main,input=source,encoding='utf8',check=True)
probe=(main/'docs/phase-4g/build-correspondence.py').read_text('utf8').replace('083a9f3b99cfa74d834dec3ad4e55f928cb1c9d5','bf7e6f9950c55b002c4ff9d86a36daad4a92d1dc')
exec(compile(probe,'build-correspondence.py','exec'))
