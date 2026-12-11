"""Run from Itacan. Reuse the installed-host seed and replace only the disposable fixture's observations."""
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
app = here.parents[2]
scheme = sys.argv[1]
assert scheme in ('light', 'dark')
os.environ.update(HUB_REFERENCE=str(app.parent), PROBE_MODE='native')
destination = here / scheme
destination.mkdir(exist_ok=True)
output = destination
driver = (app/'docs/phase-4i/collect.py').read_text('utf8')
start = driver.index("    os.environ.update(HUB_REFERENCE")
end = driver.index("    try:\n        exec(compile(driver",start)
setup = driver[start:end].replace("here.parent/","app/'docs'/")
exec(compile("if True:\n"+setup,'host-setup','exec'))
# Keep the temp helper's source/vault path ownership while relocating the retained probe.
driver = driver.replace('app=report.parents[1]', 'app=report.parents[2]').replace('Projects/Canopy survey','Projects/Forest survey')
exec(compile(driver,'disposable-native-host','exec'))
