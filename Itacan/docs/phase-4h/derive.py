"""Join each inventory family to observed controls and calculate COL-10 ratios."""
import csv
import json
import re
from pathlib import Path

here = Path(__file__).resolve().parent
raw = here / 'raw'

def read(path):
    return json.loads(path.read_text('utf8'))

def write_csv(name, rows):
    with (here/name).open('w', encoding='utf8', newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=rows[0], lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)

def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')) if isinstance(value, (dict,list)) else value

def luminance(color):
    if color.startswith('#'):
        rgb = [int(color[i:i+2],16) for i in (1,3,5)]
    else:
        rgb = [float(v) for v in re.search(r'rgb\(([^)]+)\)',color)[1].split(',')]
    components = [v/255 for v in rgb]
    linear = [v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4 for v in components]
    return sum(c*w for c,w in zip(linear,[0.2126,0.7152,0.0722]))

def ratio(a,b):
    lo,hi=sorted([luminance(a),luminance(b)])
    return round((hi+0.05)/(lo+0.05),4)

measured=[]
for system, filenames in [('prototype',['native-{}/prototype.json','native-targeted-{}/prototype.json','windows-{}/prototype-windows.json','windows-targeted-{}/prototype-windows.json']),('standalone',['standalone-{}/observations.json','standalone-{}/membership.json'])]:
    with (here/(system+'-inventory.csv')).open(encoding='utf8') as stream:
        families=list(csv.DictReader(stream))
    for theme in ['light','dark']:
        for pattern in filenames:
            path=raw/pattern.format(theme)
            data=read(path)
            for view in data if isinstance(data,list) else data['samples']:
                for family in families:
                    if family['capture view']!=view['view']:continue
                    for control in view['controls']:
                        key=' '.join((control['name'],control['group'],control['classes'],control['tag'],control.get('axRole',''),str(control['attrs'])))
                        if not re.search(family['control match'],key):continue
                        row=dict(family=family['family'],system=system,theme=theme,view=view['view'],evidence=path.relative_to(here).as_posix(),viewport=compact(view['viewport']),scale=view['scale'])
                        for field in ['id','name','tag','classes','group','attrs','axRole','axName','axState','tab','checked','disabled','inert','focus','box','groupBox','scroll','min','padding','gap','font','ink','background','backing','radius','border','edge','shadow','outline','offset','icon']:
                            row[field]=compact(control.get(field,''))
                        measured.append(row)
write_csv('paired-measurements.csv',measured)

matrix=[]
for scheme in ['light','dark']:
    d=read(raw/f'standalone-{scheme}/observations.json')
    details=read(raw/f'standalone-{scheme}/details.json')
    row=next(c for s in d['samples'] if s['view']=='File multiselection' for c in s['controls'] if c['attrs'].get('aria-selected')=='true' and c['classes']=='file-row')
    for probe in d['matrix']:
        on,off,hover,roles=[probe[k] for k in ('on','off','hover','roles')]
        obj=next(c['object'] for c in details['contrast'] if c['accent']==probe['accent'])
        ratios=dict(activeText=ratio(on['ink'],on['bg']),activeHoverText=ratio(hover['ink'],hover['bg']),
            inactiveText=ratio(off['ink'],off['bg']), activeFillAgainstPanel=ratio(on['bg'],on['panel']),
            activeFillAgainstNeighbor=ratio(on['bg'],off['bg']),hoverFillAgainstPanel=ratio(hover['bg'],on['panel']),
            focusActive=ratio(on['outline'],on['bg']),focusInactive=ratio(off['outline'],off['bg']),
            originalFocusAgainstNewFill=ratio(roles['focus-ring'],on['bg']),pickerEdgeAgainstTint=ratio(obj['edge'],obj['background']),
            pickerText=ratio(obj['ink'],obj['background']),rowStripeAgainstBacking=ratio(roles['accent-indicator'],row['backing']),
            activeFrameAgainstPanel=ratio(on['frame'],on['panel']))
        matrix.append(dict(scheme=scheme,**{k:probe[k] for k in ('width','density','textSize','accent')},**ratios,
            selectedWidth=on['box'][0],selectedHeight=on['box'][1],groupWidth=on['group'][0],groupContent=on['group'][1],textFits=on['textFits'] and off['textFits']))
for row in matrix:
    cuts=read(raw/f"standalone-{row['scheme']}/seams.json")['cuts']
    edges=[]
    for cut in cuts:
        if cut['accent']!=row['accent']:continue
        for left,right in zip(cut['buttons'],cut['buttons'][1:]):
            if left['pressed']==right['pressed']:continue
            neighbor=left if left['pressed']=='false' else right
            edges.append(ratio(right['start'],neighbor['bg']))
    row['selectedSeamAgainstInactive']=min(edges)
write_csv('contrast-and-geometry.csv',matrix)

print(len(measured),'matched controls;',len(matrix),'matrix rows')
for metric in ratios:
    worst=min(matrix,key=lambda v:v[metric])
    print(metric,worst[metric],worst['scheme'],worst['accent'])
for sys in ['standalone','prototype']:
    with (here/(sys+'-inventory.csv')).open(encoding='utf8') as f:
        for family in csv.DictReader(f):
            if family['capture view']!='source only' and not any(r['family']==family['family'] and r['system']==sys for r in measured):
                raise ValueError(f"No measured representative for {sys}: {family['family']}")
