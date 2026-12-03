"""Validate the retained release and launcher evidence and pair original pixels for review."""
import csv
import hashlib
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

here=Path(__file__).resolve().parent
app=here.parents[2]
implementation='c88ab99d7d028f52cda39302014840ff9902196c'
def read(path):
    return json.loads(path.read_text('utf8'))
def git(*args):
    return subprocess.check_output(['git',*args],cwd=app,text=True).strip()
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

assets={name:digest(app/'build/app/public'/name) for name in ('app.js','app.css','index.html')}
result={'implementation':implementation,'renderer':git('rev-parse',implementation+':Itacan/renderer'),
        'branch':git('branch','--show-current'),'sourceChanges':git('diff','--name-only',implementation+'^',implementation,'--','renderer').splitlines(),
        'served':assets,'schemes':{}}
rows=[]
states=[('Ordinary object commands','home-context'),('Resting command','command-rest'),('Hover','command-hover'),
        ('Held','command-held'),('Keyboard focus','command-focus'),('Disabled','empty-disabled'),
        ('Checked','files-sort-rest'),('Checked with keyboard focus','files-sort-focused'),('Compound Preset','preset-root')]
images={}
for scheme in ('light','dark'):
    directory=here/('standalone-'+scheme)
    flow=read(directory/'flows.json')
    matrix=read(directory/'matrix.json')
    hints=read(directory/'hints.json')
    trials=read(directory/'trials.json')
    pointer=read(directory/'pointer.json')
    assert pointer['restored'] and len(pointer['events'])==4 and all(e['event']['trusted'] for e in pointer['events'])
    assert pointer['events'][0]['bounds']['x']==4 and pointer['events'][0]['bounds']['y']==4
    for scenario in (flow,matrix,hints,trials,pointer):
        assert scenario['runtime']['served']==assets
        assert scenario['runtime']['zoom']==1 and Path(scenario['runtime']['source']).resolve()==(app/'build/app').resolve()
    assert len(matrix['matrix'])==60 and len(trials['trials'])==24
    assert len(set((x['width'],x['density'],x['textSize'],x['accent']) for x in matrix['matrix']))==60
    assert flow['persisted']=={'inbox':'Oldest','files':['name',-1]}
    assert flow['stress']['row']['client']==[550,143] and flow['unbroken']['client']==[550,117]
    assert all(t['before']==t['restored'] for t in trials['trials'].values())
    assert flow['events'][-1]['mounted']==0
    assert all(v['scale']==1 and v['theme']=='Classic '+scheme.title() for v in flow['captures'].values())
    for case in matrix['matrix']:
        assert min(case[k] for k in ('text','hover','held'))>=4.5
        assert min(case[k] for k in ('focus','focusOnHover','check','hoveredCheck'))>=3
        rows.append({'scheme':scheme,**{k:v for k,v in case.items() if k not in ('bounds','markSize')}})
    result['schemes'][scheme]={'matrix':60,'trials':list(trials['trials']),'events':len(flow['events']),
          'minima':{k:min(x[k] for x in matrix['matrix']) for k in ('text','hover','held','focus','focusOnHover','check','hoveredCheck')}}
    for label,filename in states:
        im=Image.open(directory/(filename+'.png')).convert('RGB')
        if filename.startswith('files-sort'):
            # Both captures show the checked first option. Remove only surrounding rows.
            im=im.crop((8,8,im.width-8,47))
        images[(scheme,label)]=im
    for p in directory.glob('*.png'):
        with Image.open(p) as im: im.verify()
launcher=read(here/'verification/launcher.json')
assert all(s['served']==assets and s['sortName'] for s in launcher['sessions'])
assert len({s['runtime']['pid'] for s in launcher['sessions']})==3
result['launcherFiles']=launcher['buildFiles']
assert not git('diff','--name-only',implementation,'--','renderer','main','assets','package.json','package-lock.json','scripts','contracts')
(here/'verification/release.json').write_text(json.dumps(result,indent=2)+'\n','utf8')
with (here/'contrast.csv').open('w',newline='',encoding='utf8') as f:
    writer=csv.DictWriter(f,fieldnames=rows[0]);writer.writeheader();writer.writerows(rows)

column=max(im.width for im in images.values())+28
height=50+sum(max(images[(scheme,label)].height for scheme in ('light','dark'))+37 for label,_ in states)
sheet=Image.new('RGB',(column*2,height),'#ecebe8')
draw=ImageDraw.Draw(sheet)
heading=ImageFont.truetype('segoeui.ttf',19)
font=ImageFont.truetype('segoeui.ttf',14)
for i,scheme in enumerate(('light','dark')):
    x=12+i*column
    draw.text((x,8),'Classic '+scheme.title(),font=heading,fill='#252525')
    y=45
    for label,_ in states:
        draw.text((x,y),label,font=font,fill='#333333')
        sheet.paste(images[(scheme,label)],(x,y+21))
        y+=max(images[(s,label)].height for s in ('light','dark'))+37
sheet.save(here/'classic-states.png')
print('Matched release assets, 120 matrix cases, 48 reversible records and three launcher sessions.')
