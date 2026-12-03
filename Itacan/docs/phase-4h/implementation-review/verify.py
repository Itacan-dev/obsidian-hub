"""Check published evidence by default. A fresh capture can compare a disposable baseline build."""
import hashlib,json,re,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
app=here.parents[2]
read=lambda f:json.loads(f.read_text('utf8'))
sha=lambda data:hashlib.sha256(data).hexdigest()
def git(*args):
    return subprocess.check_output(['git',*args],cwd=app,encoding='utf8').strip()
def files(root):
    return {f.relative_to(root).as_posix():f for f in root.rglob('*') if f.is_file()}
baseline='bf7e6f9950c55b002c4ff9d86a36daad4a92d1dc'
start='7bae97a13fbffc00881eddc9e360fb34563dd1a3'
if len(sys.argv)==1:
    closure='3b2953aa2669b3836a72d251959b50e546be48a8'
    record=read(here/'verification/release.json')
    revision=record['implementation']
    for path,tree in {'Itacan':record['standaloneTreeAtImplementation'],'Itacan/renderer':record['rendererTree']}.items():
        if git('rev-parse',revision+':'+path)!=tree:
            sys.exit('Recorded Git tree differs for '+path)
    if git('rev-parse',closure+':Itacan/renderer')!=record['rendererTree']:
        sys.exit('Published renderer differs from the implementation')
    for item in ['before','after','verification','selection-light.png','selection-dark.png','objects-light.png','objects-dark.png','choice-consumers.png']:
        subprocess.run(['git','diff','--exit-code',closure,'--',str(here/item)],cwd=app,check=True)
    print('Published Phase 4H source identities and retained evidence match.')
    sys.exit(0)
if len(sys.argv)!=4 or sys.argv[1]!='--baseline-build':
    sys.exit('Usage: verify.py [--baseline-build BUILD_DIRECTORY IMPLEMENTATION_COMMIT]')
prior=Path(sys.argv[2]).resolve()
commit=sys.argv[3]
branch=git('branch','--show-current')
subprocess.run(['git','merge-base','--is-ancestor',start,commit],cwd=app,check=True)
assert git('rev-parse',baseline+':Itacan/renderer')==git('rev-parse',start+':Itacan/renderer')=='a6383a3e615cb2708dece2e2ff2172cffebd6e85'
assert all(p.startswith('Itacan/docs/phase-4h/') for p in git('diff','--name-only',baseline,start).splitlines())
assert not git('diff',commit,'--','renderer','main','contracts','assets','examples','scripts','package.json','package-lock.json','Open Itacan.cmd')
root=app/'build/app'
assert prior!=root.resolve()
bl,release=files(prior),files(root)
hashes={p:sha(file.read_bytes()) for p,file in release.items()}
diffs={'bundle':[],'added':sorted(release.keys()-bl.keys()),'replaced':sorted(bl.keys()-release.keys()),'lineEndings':[]}
for p in sorted(bl.keys()&release.keys()):
    a,b=release[p].read_bytes(),bl[p].read_bytes()
    if a==b:continue
    field='lineEndings' if a.replace(b'\r\n',b'\n')==b.replace(b'\r\n',b'\n') else 'bundle'
    diffs[field].append(p)
assert diffs['bundle']==['public/app.css','public/app.js']
assert all(p.startswith('examples/Field Library/') for p in diffs['lineEndings'])
assert all(p.startswith('public/chunks/') for p in diffs['added']+diffs['replaced'])
launcher=read(here/'verification/after-launcher.json')
assert Path(launcher['source']).resolve()==app and Path(launcher['build']).resolve()==root
assert launcher['buildFiles']==len(release)==len(bl)==326 and launcher['publicFiles']==292
assert [r['step'] for r in launcher['sessions']]==['fresh','choose','reopen']
served=launcher['sessions'][0]['served']
assert len({r['runtime']['pid'] for r in launcher['sessions']})==3
for session in launcher['sessions']:
    assert session['served']==served and Path(session['runtime']['source']).resolve()==app
    assert all(sha((root/'public'/k).read_bytes())==v for k,v in served.items())
report={'branch':branch,'worktree':str(app),'baseline':baseline,'investigation':start,'implementation':commit,
 'standaloneTreeAtImplementation':git('rev-parse',commit+':Itacan'),'rendererTree':git('rev-parse',commit+':Itacan/renderer'),
 'productionTrees':{p:git('rev-parse',commit+':Itacan/'+p) for p in ['main','contracts','assets','examples','scripts']},
 'codeChangePaths':git('diff','--name-only',start,commit,'--','renderer').splitlines(),
 'releaseFiles':len(release),'publicFiles':launcher['publicFiles'],'fileManifestSHA256':sha(json.dumps(hashes,sort_keys=True).encode()),
 'releaseComparedTo4G':diffs,'served':served,'counts':{},'contrastMinima':{},'groups':{},'adjustments':{}}
def luminance(css):
    values=[float(v) for v in re.findall(r'[0-9.]+',css)[:3]]
    if not css.startswith('color(srgb'):values=[v/255 for v in values]
    return sum(k*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for k,v in zip([.2126,.7152,.0722],values))
def contrast(a,b):
    low,high=sorted([luminance(a),luminance(b)])
    return (high+.05)/(low+.05)
for scheme in ['light','dark']:
    d=here/'after'/scheme
    views,flows,matrix,groups=[read(d/(f+'.json')) for f in ['observations','flows','matrix','consumers']]
    markers=read(d/'markers.json')
    assert markers['runtime']['served']==served and all(v['restored'] for v in markers['views'].values())
    assert markers['views']['Workspace']['before']['location']['current']=='location'
    assert markers['views']['Desk']['before']['open']['current']=='page'
    before=read(here/'before'/scheme/'consumers.json')
    for record in [views,flows,matrix,groups]:
        assert record['runtime']['served']==served and Path(record['runtime']['source']).resolve()==root
    for name,g in groups['groups'].items():
        old=before['groups'][name]
        assert g['width']==old['width'] and [b['box'] for b in g['buttons']]==[b['box'] for b in old['buttons']],name
        if name!='Document':assert len(g['accessibility']['options'])==len(g['buttons'])
    report['groups'][scheme]={name:{'width':g['width'],'targetBoxes':[b['box'] for b in g['buttons']]} for name,g in groups['groups'].items()}
    assert len(matrix['combinations'])==60 and len(matrix['boundaries'])==15
    assert all(r['activeHoveredFocus'] for r in matrix['combinations'])
    report['contrastMinima'][scheme]={k:min(r['ratios'][k] for r in matrix['combinations']) for k in matrix['combinations'][0]['ratios']}
    report['contrastMinima'][scheme].update(pickText=min(r['text'] for r in matrix['objects']),pickSupport=min(v for r in matrix['objects'] for v in r['support']),pickInset=min(r['stripe'] for r in matrix['objects']),rowStripe=min(r['stripe'] for r in flows['rows']+groups['rows']),inboxFocus=min(r['focus'] for r in groups['rows']))
    scenes={**views['adjustments'],**flows['adjustments'],**{('Group '+k if k in views['adjustments'] else k):v for k,v in groups['adjustments'].items()}};changed={}
    for scene,rec in scenes.items():
        assert {r['id'] for r in rec['runs']} in (set('ABCDEFGHI'),set('ABCDEFG')) and all(r['restored'] for r in rec['runs'])
        for r in rec['runs']:
            if r['differences']:changed.setdefault(r['id'],[]).append(scene)
            if r['id']=='F':assert set(r['differences'])<={'file','result','inbox1','inbox2'}
            if r['id']=='G':assert set(r['differences'])<={'pick'}
    foreground=[]
    for scene,rec in scenes.items():
        trial=next(r for r in rec['runs'] if r['id']=='B')
        for control,difference in trial['differences'].items():
            if 'ink' in difference:foreground.append(contrast(difference['ink'],rec['before'][control]['bg']))
    assert min(foreground)>=4.5
    report['contrastMinima'][scheme]['temporaryForeground']=min(foreground)
    assert set(changed)==set('ABCDEFGHI')
    assert 'Separate resting mode' in changed['A'] and 'Home active-hover' in changed['C'] and 'Home active-held' in changed['D']
    assert {'Inbox','Search and files'}<=set(changed['F']) and 'Plan' in changed['G'] and 'Home active-focus' in changed['E']
    assert views['narrowAfter']['scroll']==16 and views['narrowAfter']['lastInside']
    assert flows['original']==flows['restored'] and flows['trial']['end']['permitted']==152
    assert all(c['inside'] for c in views['picker']['content'])
    assert len(read(d/'input-regression.json')['checkboxPreferences'])==24
    report['adjustments'][scheme]={'scenes':len(scenes),'passes':sum(len(rec['runs']) for rec in scenes.values()),'changedIn':changed}
    report['counts'][scheme]={'preferences':60,'boundaryPositions':15,'planAccentSets':5,'inputCheckboxStates':24}
uia=read(here/'verification/uia.json');assert uia['runtime']['served']==served and uia['after']['state']=='On'
assert read(here/'verification/components.json')['setChanges']['focus']
for filename in ['selection-light.png','selection-dark.png','objects-light.png','objects-dark.png','choice-consumers.png']:
    assert (here/filename).is_file()
(here/'verification/release.json').write_text(json.dumps(report,indent=2)+'\n','utf8')
print('Verified release, launcher, measured consumers, matrix and reversible evidence.')
