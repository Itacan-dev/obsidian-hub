"""Check both complete built application directories, including code-split chunks."""
import hashlib
import json
from pathlib import Path
import sys
import subprocess

here=Path(__file__).resolve().parent
def manifest(root):
    root=root.resolve()
    members={f.relative_to(root).as_posix():hashlib.sha256(f.read_bytes()).hexdigest()
             for f in sorted(root.rglob('*')) if f.is_file()}
    encoded=json.dumps(members,sort_keys=True,separators=(',',':')).encode()
    return {'path':str(root),'files':len(members),'sha256':hashlib.sha256(encoded).hexdigest(),
            'members':members}
source=Path(sys.argv[1]) if len(sys.argv)>1 else Path(json.loads((here/'launcher.json').read_text())['source'])
assert subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD:Itacan'],text=True).strip()=='c6b5d26a3d8ca1076b591889ce297127f870a0fd'
roots=[source/'build/app',here.parents[1]/'build/app']
records=[manifest(root) for root in roots]
left,right=[r.pop('members') for r in records]
assert left.keys()==right.keys()
differences=[]
for name in sorted(left):
    if left[name]==right[name]:continue
    assert name.startswith('examples/Field Library/') and Path(name).suffix in ('.md','.json')
    a,b=[(r/name).read_bytes() for r in roots]
    assert a.replace(b'\r\n',b'\n')==b.replace(b'\r\n',b'\n')
    differences.append({'file':name,'launcherBytes':len(a),'investigationBytes':len(b),'difference':'LF/CRLF only'})
payload={'builds':records,'byteIdentical':len(left)-len(differences),'exampleLineEndings':differences,'identicalPublicFiles':sum(k.startswith('public/') for k in left)}
(here/'build-identity.json').write_text(json.dumps(payload,indent=2)+'\n',encoding='utf8')
print(records[0]['files'],records[0]['sha256'])
