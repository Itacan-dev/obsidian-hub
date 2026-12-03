"""Compare the two built trees with the source checkout recorded by the launcher."""
import hashlib
import json
import subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
app = here.parents[1]
launcher = json.loads((here / 'launcher.json').read_text('utf8'))
main = Path(launcher['source'])
baseline = '083a9f3b99cfa74d834dec3ad4e55f928cb1c9d5'

def git(directory, *args):
    return subprocess.check_output(['git', '-C', directory, *args], text=True).strip()

def files(directory):
    return {f.relative_to(directory).as_posix(): f.read_bytes() for f in directory.rglob('*') if f.is_file()}

assert git(main, 'rev-parse', 'HEAD') == baseline
a, b = files(app / 'build/app'), files(main / 'build/app')
assert a.keys() == b.keys()
differences = []
for name in sorted(a):
    if a[name] == b[name]:
        continue
    assert a[name].replace(b'\r\n', b'\n') == b[name].replace(b'\r\n', b'\n'), name
    differences.append({'file': name, 'investigationSHA256': hashlib.sha256(a[name]).hexdigest(),
                        'ordinarySHA256': hashlib.sha256(b[name]).hexdigest(), 'CRLFNormalizedEqual': True})
report = {'approvedRevision': baseline, 'branch': git(app, 'branch', '--show-current'),
          'treesAtBaseline': {p: git(main, 'rev-parse', baseline + ':' + p) for p in
          ('Itacan', 'Itacan/renderer', 'Itacan/main', '.obsidian/plugins/hub-project-menu', 'System/Dashboards')},
          'compared': len(a), 'byteIdentical': len(a) - len(differences), 'lineEndingOnly': differences}
(here / 'build-correspondence.json').write_text(json.dumps(report, indent=2) + '\n', 'utf8')
