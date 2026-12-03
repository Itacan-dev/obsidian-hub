"""Run existing checks against the implementation. Keep each attempt's exit code and transcript."""
from pathlib import Path
import json, os, shutil, subprocess, sys, tempfile
app=Path.cwd()
here=Path(__file__).resolve().parent
logs=here/'verification'
logs.mkdir(exist_ok=True)
scratch=Path(tempfile.mkdtemp(prefix='itacan-input-regressions-'))
env=dict(os.environ,TEMP=str(Path(tempfile.gettempdir()).resolve()),TMP=str(Path(tempfile.gettempdir()).resolve()))
capture='docs/baselines/0.4.0-internal.1/capture.mjs'
tests={key:['node',capture,str(scratch/key),'--'+key] for key in ['buttons','typography','boundaries','icons','spacing']}
tests.update(domain=['npm.cmd','test'], lab=['node','test/design-lab.desktop.mjs',str(scratch/'lab')], appearance=['node','test/design-appearance.desktop.mjs'],
             desktop=['npm.cmd','run','test:desktop'], preset=['node','test/preset-save.desktop.mjs'])
for test in ['commitments','recovery','manuscript']:
    tests[test]=['node','test/'+test+'.desktop.mjs']
tests['navigation']=['node','test/navigation-desktop.mjs']
failed=False
for name in sys.argv[1:]:
    args=tests[name]
    result=subprocess.run(args,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    with (logs/(name+'.txt')).open('a',encoding='utf8') as f:
        f.write('Command '+subprocess.list2cmdline(args)+'\n'+result.stdout.decode('utf8','replace').replace('\r\n','\n')+'\nExit '+str(result.returncode)+'\n')
    if name=='buttons' and result.returncode==0:
        comparison={}
        for scheme in ['light','dark']:
            relative=Path('after')/scheme/'observations.json'
            approved=json.loads((app/'docs/phase-4f/implementation-review'/relative).read_text('utf8'))
            current=json.loads((scratch/'buttons'/relative).read_text('utf8'))
            relationships=['bottom','widths','thresholds','contrast','confirmInitial','confirmReturn','oathInitial']
            checked={key:current[key]==approved[key] for key in relationships}
            assert all(checked.values()), (scheme,checked)
            comparison[scheme]={**checked,'footerSamples':len(current['widths'])}
        (logs/'button-comparison.json').write_text(json.dumps(comparison,indent=2)+'\n','utf8')
    if name=='lab' and result.returncode==0:
        for scheme in ['dark','light']:
            shutil.copyfile(scratch/'lab'/(scheme+'-fields.png'),here/('fields-'+scheme+'.png'))
    print(name,result.returncode,flush=True)
    failed |= result.returncode!=0
sys.exit(int(failed))
