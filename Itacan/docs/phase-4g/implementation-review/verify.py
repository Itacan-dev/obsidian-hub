"""Verify the paired release evidence and sample native pixels at device scale one."""
import csv, json, re
from collections import Counter
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parent
def read(file):return json.loads(file.read_text('utf8'))
def rgb(s):
    m=re.fullmatch(r'rgb\((\d+), (\d+), (\d+)\)',s or '')
    return tuple(map(int,m.groups())) if m else None
def luminance(color):
    channels=[v/255 for v in color]
    return sum(k*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for k,v in zip([.2126,.7152,.0722],channels))
def ratio(a,b):
    low,high=sorted([luminance(a),luminance(b)])
    return round((high+.05)/(low+.05),3)
def im(file):return Image.open(file).convert('RGB')
def colors(file):return Counter(im(file).getdata())
def table(name,rows):
    with (root/name).open('w',encoding='utf8',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0]);writer.writeheader();writer.writerows(rows)

native=[];fields=[];sizes=[]
for scheme in ['light','dark']:
    dest=root/'after'/scheme
    review=read(dest/'review.json')
    r=read(dest/'observations.json')
    before=read(root/'before'/scheme/'observations.json')
    checks={c['test']:c for c in r['checks']}
    assert all(checks[k]['open'] for k in ['native date picker keyboard','time picker keyboard','open native select'])
    assert checks['number arrow']['value']=='3' and checks['select all']['end']==285
    assert checks['expanded search result']['selectedOption'] and checks['expanded search result']['offset']==0
    assert checks['narrow task']['footerBottom']<checks['narrow task']['viewport']
    assert len(r['matrix'])==24 and len(r['selectMatrix'])==6
    assert all(row['target']==[24,24] and row['glyph']==[13,13] for row in r['matrix'])
    assert any(e['name']=='Historical Plan' for e in review['events'])
    assert set(a['id'] for a in review['adjustments'] if a['changed'])==set('ABCDEFGHIJ')
    assert all(a['afterEqualsBefore'] for a in review['adjustments'])
    allowed={
        'A':{'name','title','search','select','rail'}, 'B':{'name','title','search','select','slider'},
        'C':{'search','title','name'}, 'D':{'name','title','date','select'}, 'E':{'area','label','body'},
        'F':{'check'}, 'G':{'target'}, 'H':{'scope','search'}, 'I':{'alert'}, 'J':{'date','check','target'}
    }
    for trial in review['adjustments']:
        assert set(trial['changed'])<=allowed[trial['id']], (trial['id'],trial['view'],trial['changed'])
    extra=read(dest/'workflow.json')
    assert all(t['afterEqualsBefore'] and 'focused' not in t['changed'] for t in extra['focus'])
    assert len(extra['roadmap'])==4 and len(extra['focus'])==2 and len(extra['checkboxPreferences'])==24
    for view,name in [('Task Description','Description'),('Roadmap milestone','Milestone date'),('Roadmap phase','Start date'),
            ('Roadmap phase','End date'),('Roadmap milestone','Milestone achieved'),('Task editor','Task complete'),('Quick Add','Capture text'),
            ('Log progress','Reflection for Projects/Canopy survey'),('Edit plan','Plan notes')]:
        both=[]
        for run in [before,r]:
            s=next(s for s in run['samples'] if s['view']==view)
            c=next(c for c in s['controls'] if c['axName']==name)
            both.append(c)
        a,b=both
        sizes.append(dict(scheme=scheme,view=view,control=name,before=a['box'][2:],after=b['box'][2:],beforeMin=a['minHeight'],afterMin=b['minHeight'],resize=b['resize']))
    for s in r['samples']:
        for c in s['controls']:
            if c['disabled'] or c['tag']=='div' or c['type'] in ['checkbox','range']:continue
            bg=rgb(c['backing']);outside=rgb(c.get('outerBacking'))
            if not bg:continue
            edge=rgb(c['border'].split('solid ')[-1])
            uses=[('entered ink',rgb(c['ink']),bg,4.5)]
            if c.get('placeholder'):uses.append(('placeholder',rgb(c['placeholderInk']),bg,4.5))
            if edge:uses.extend([('frame/interior',edge,bg,3),('frame/exterior',edge,outside,3)])
            if c['focus'] and ' solid ' in c['outline']:
                ring=rgb(c['outline'].split(')')[0]+')')
                uses.extend([('field focus/interior',ring,bg,3),('field focus/exterior',ring,outside,3)])
            for key,fg,back,minRatio in uses:
                if fg and back:fields.append(dict(scheme=scheme,view=s['view'],name=c['axName'],role=key,fg=fg,back=back,ratio=ratio(fg,back),minimum=minRatio))
    def add(part,accent,state,fg,back):
        native.append(dict(scheme=scheme,part=part,accent=accent,state=state,foreground=fg,backing=back,ratio=ratio(fg,back)))
    for mode in ['none','active']:
        for accent in (['Theme default','Blue','Forest','Plum','Amber'] if mode=='none' else ['Theme default']):
            for state in ['true','false']:
                stem=mode+'-'+accent+'-'+state+'.png'
                rest=im(dest/('native-'+stem));focused=im(dest/('focus-'+stem))
                # A fractional CSS origin can add one unpainted row to a device-scale crop.
                # Sample the middle of the left stroke and compare the identical resting pixel.
                point=(1,focused.height//2)
                outer=rest.getpixel(point);ring=focused.getpixel(point)
                assert focused.getpixel((1,focused.height//2+1))==ring and ring!=outer
                assert focused.getpixel((3,3))==outer
                palette=Counter(rest.getdata()).most_common()
                if mode=='active':
                    fill=(55,0,110) if state=='true' else outer
                    edge=(255,255,255) if state=='true' else (0,0,0)
                    assert fill in dict(palette) and edge in dict(palette)
                else:fill,edge=[p[0] for p in palette[1:3]]
                add(mode+' focus/panel',accent,state,ring,outer)
                add(mode+' fill or edge/panel',accent,state,fill if state=='true' else edge,outer)
                add(mode+' mark or edge/interior',accent,state,edge,fill)
    for state in ['true','false']:
        shot=im(dest/('form-focused-'+state+'.png'))
        backing,stroke=[p[0] for p in Counter(shot.getdata()).most_common(2)]
        assert stroke==rgb(next(e for e in review['events'] if e['name']=='form keyboard '+state)['outline'].split(')')[0]+')')
        add('form focus/dialog','Theme default',state,stroke,backing)
    # The hovered 15 x 20 native spin part sits just inside the right padding.
    shot=im(dest/'number-stepper.png')
    spin=shot.crop((shot.width-28,10,shot.width-13,30))
    track,arrow=[p[0] for p in Counter(spin.getdata()).most_common(2)]
    add('number native arrow/track','Theme default','hover',arrow,track)
    error=next(a for a in review['adjustments'] if a['id']=='I')['before']['alert']
    # The form alert and the outside of its sibling labeled field share the dialog backing.
    sample=next(s for s in r['samples'] if s['view']=='Shortcut recorder')['controls'][0]
    fg=rgb(error['ink']);back=rgb(sample['outerBacking'])
    fields.append(dict(scheme=scheme,view='Settings collision',name='Form error',role='error/dialog',fg=fg,back=back,ratio=ratio(fg,back),minimum=4.5))
    for name in ['date','time','select']:
        pic=im(dest/(name+'-value.png'))
        w,h=pic.size;palette=Counter(pic.crop((w-32,6,w-3,h-6)).getdata())
        bg=palette.most_common(1)[0][0];ink=max((p for p,n in palette.items() if n>=3),key=lambda p:ratio(p,bg))
        if ink!=bg:add(name+' native core','Theme default','enabled',ink,bg)
    for consumer in ['task','form']:
        pics=[im(dest/('accent-'+consumer+'-'+k+'.png')) for k in ['before','during','after']]
        assert pics[0].tobytes()==pics[2].tobytes() and pics[0].tobytes()!=pics[1].tobytes()
table('native-pixels.csv',native);table('field-contrast.csv',fields);table('geometry.csv',sizes)
print('Native samples',len(native),'field relationships',len(fields),'paired sizes',len(sizes))
for dataset in [native,fields]:
    failures=[r for r in dataset if r['ratio']<r.get('minimum',3)]
    print('Below threshold:',len(failures),failures[:3])

assert all(row['ratio']>=row['minimum'] for row in fields)
assert all(row['ratio']>=3 for row in native)
