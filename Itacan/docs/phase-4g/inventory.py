"""Index the fresh DOM/AX samples and construction sites. Run from Itacan."""
import csv
import json
import re
from pathlib import Path
from collections import Counter
from PIL import Image

root=Path(__file__).resolve().parent
app=root.parents[1]
repo=app.parent
plugin=repo/'.obsidian/plugins/hub-project-menu'
def write(name,rows):
    with (root/name).open('w',encoding='utf8',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for row in rows for k in row)))
        writer.writeheader()
        for row in rows:writer.writerow({k:json.dumps(v,ensure_ascii=False) if isinstance(v,(list,dict)) else v for k,v in row.items()})
def read(path):return json.loads(path.read_text('utf8'))
def views(file):
    d=read(file)
    return d if isinstance(d,list) else d['samples']
def owner(hub,view,c):
    typ=c['type'];name=c.get('axName',c['name'])
    if hub:
        if view=='Project name':return 'plugin.js (ProjectWizardModal)','Hub wizard styles.css and Obsidian input rules'
        if view=='Roadmap milestone':return 'lib/ui/planning-editor.js','Hub planning CSS and Obsidian input rules'
        if c['tag']=='div':return 'Obsidian inline title, view header or CodeMirror (see className)','Obsidian host or CodeMirror'
        if typ=='checkbox':return 'lib/ui/task-card.js, task-form.js, task-compact-form.js or plan-list.js (row context)','Obsidian native input styles and Hub styles.css'
        if typ=='search':return ('lib/ui/workspace-explorer.js' if view=='Desk' else 'lib/ui/context-search.js'),'Hub styles.css and dashboard context bar'
        if view=='Settings':return 'lib/ui/settings-pages.js and appearance-controls.js','Obsidian dropdown and Hub settings CSS'
        if view=='Planner':return 'lib/ui/planner.js','Hub planner CSS / native segments'
        if view=='Quick Add':return 'lib/ui/quick-add.js','Hub capture CSS'
        if typ in ['date','time']:return 'lib/ui/date-time.js','Hub date surface and Obsidian input rules'
        return 'lib/ui/task-compact-form.js, task-live-form.js and task-form.js','Hub task CSS and Obsidian input rules'
    if c['tag']=='div':return 'document/editor.js','CodeMirror and document/document.css'
    if view.startswith(('Scheduled','The Oath')):return 'oath/oath.js'+(' → ui/field.js' if c['parent']=='field' else ''),'ui/shared.css and oath/oath.css'
    if typ=='checkbox' and view!='Roadmap milestone':return 'tasks/tasks.js (native checkbox in task or step)','ui/shared.css and tasks/tasks.css'
    if view=='Task location':return 'ui/forms.js → ui/field.js','ui/shared.css'
    if name.startswith('Search workspace files'):return 'workspace/tree.js','ui/shared.css and workspace/desk.css'
    if c['parent'].startswith('context-search'):return 'ui/context-search.js','ui/shared.css and workspace/workspace.css for scope'
    routes={'Edit plan':('plan/plan.js','plan/plan.css'),'Plan picker':('plan/picker.js','plan/plan.css'),'Roadmap milestone':('plan/project.js','plan/plan.css'),'New project':('ui/dialog.js (askName)','ui/shared.css'),'Save preset':('workspace/presets.js → ui/dialog.js','ui/shared.css'),'Rename preset':('workspace/presets.js → ui/dialog.js','ui/shared.css'),'Create folder':('workspace/workspace.js','workspace/workspace.css'),'Quick Add':('capture/capture.js','capture/capture.css'),'Log progress':('progress/report.js','progress/progress.css'),'Music transport':('music/music.js','ui/shared.css')}
    if view in ('Document settings','Keyboard selected value','Shortcut recorder','Settings'):
        return 'settings/settings.js → ui/field.js','ui/shared.css'
    feature,css=routes.get(view,('tasks/tasks.js','tasks/tasks.css'))
    factory=' → ui/field.js' if c['parent']=='field' and view!='Music transport' else ''
    return feature+factory,('ui/shared.css and ' if css!='ui/shared.css' else '')+css

def relationship(c,view):
    t=c['type']
    if c['tag']=='div':return 'Editor / host text surface','Host or editor','External editing model'
    if t=='checkbox':return 'Completion or form selection','Native toggle and label; feature updates value','Feature owns target and meaning'
    if t=='range':return 'Playback / volume','Native thumb and keyboard','Media timeline and bounds'
    if t=='select-one':return 'Select one value','Native disclosure, options and keyboard','Scope, task and Settings choices owned by feature'
    if t in ('date','time','datetime-local','number'):return 'Segmented or numeric entry','Chromium segments, picker or spinner','Feature owns pairing, constraints and enablement'
    if c.get('readonly'):return 'Shortcut capture','Settings keyboard recorder','Focusable read-only text'
    if t=='search':return 'Query or filter','Native editing; feature results and scope','Dashboard allocation or picker / rail'
    if t=='textarea':return 'Multiline editing','Native text, selection, scroll and permitted resize','Feature-defined height or shared minimum'
    return 'Single-line editing','Native caret, selection and horizontal scroll','Inline title, step or ordinary labeled field'

inventories={'standalone':[],'prototype':[]};allviews={};contrasts=[]
def lum(rgb):
    channels=[k/255 for k in rgb];return sum(w*(k/12.92 if k<=.04045 else ((k+.055)/1.055)**2.4) for k,w in zip(channels,[.2126,.7152,.0722]))
def ratio(a,b):
    x,y=sorted([lum(a),lum(b)]);return round((y+.05)/(x+.05),3)
def rgb(value):
    m=re.fullmatch(r'rgb\((\d+), (\d+), (\d+)\)',value or '')
    return tuple(map(int,m.groups())) if m else None
for scheme in ['light','dark']:
    for kind,filename in [('standalone','standalone/'+scheme+'/observations.json'),('native','native-'+scheme+'/prototype.json'),('windows','windows-'+scheme+'/prototype-windows.json')]:
        file=root/'raw'/filename;hub=kind!='standalone';product='prototype' if hub else 'standalone'
        for sample in views(file):
            view=sample['view'];allviews[(kind,scheme,view)]=sample
            if not sample.get('mounted',True):continue
            for c in sample['controls']:
                construct,style=owner(hub,view,c)
                row={'classification':'isolated production window' if kind=='windows' else ('reversible CSS trial in mounted production' if view.startswith('Preview ') else 'mounted production'),'scheme':scheme,'view':view,'purpose':c.get('axName') or c['name'],'construction':construct,'style':style,'source':filename,'viewport':sample['viewport'],**c}
                role,affordance,exception=relationship(c,view)
                row.update(family_use=role,affordance_owner=affordance,scope_exception=exception,
                    equivalents='See paired.csv and coverage.md by view and name',
                    validation_owner='Native validity where set; feature or dialog handles submission. See findings.md',
                    typography_owner='Host or Hub CSS' if hub else ('External editor' if c['tag']=='div' else 'Body value; Control for shared field labels; see font and labelFont'))
                inventories[product].append(row)
                if c['type'] in ['checkbox','range'] or c['tag']=='div' or c['disabled']:continue
                bg=rgb(c['backing'])
                if not bg:continue
                pairs=[('value',rgb(c['ink']),4.5)]
                if c.get('placeholder'):pairs.append(('placeholder',rgb(c['placeholderInk']),4.5))
                if c['focus'] and ' solid ' in c['outline']:pairs.append(('focus on interior',rgb(c['outline'].split(')')[0]+')'),3))
                if 'solid' in c['border']:pairs.append(('border on interior',rgb(c['border'].split('solid ')[-1]),3))
                border_ink=rgb(c['border'].split('solid ')[-1]) if 'solid' in c['border'] else None
                outer=rgb(c.get('outerBacking'))
                if outer and border_ink:
                    contrasts.append(dict(product=product,scheme=scheme,view=view,name=row['purpose'],relationship='border on exterior',foreground=border_ink,backing=outer,ratio=ratio(border_ink,outer),threshold=3))
                for use,fg,threshold in pairs:
                    if fg is None:continue
                    contrasts.append(dict(product=product,scheme=scheme,view=view,name=row['purpose'],relationship=use,foreground=fg,backing=bg,ratio=ratio(fg,bg),threshold=threshold))
for p,rows in inventories.items():write(p+'-inputs.csv',rows)
write('computed-contrast.csv',contrasts)
source=[]
pattern=re.compile(r"""\bfield\s*\(|(?:createEl|createElement|\bel)\s*\(\s*['"](?:input|textarea|select)['"]|\.type\s*=\s*['"](?:checkbox|date|time|number|file|search|text|range|url|color|datetime-local)['"]|\.add(?:TextArea|Text|Dropdown|Slider|Toggle)\(|\.inputPrompt\(|content[Ee]ditable|\b(?:new (?:TextComponent|TextAreaComponent|DropdownComponent)|readOnly\s*=|showOpenDialog\()""")
for product,folders in [('standalone',[app/'renderer',app/'main']),('prototype',[plugin/'lib/ui',plugin/'plugin.js',repo/'System/Dashboards',repo/'System/Scripts'])]:
    for folder in folders:
        for path in ([folder] if folder.is_file() else sorted(folder.rglob('*'))):
            if path.suffix not in ['.js','.cjs','.html']:continue
            for i,line in enumerate(path.read_text('utf8').splitlines(),1):
                if pattern.search(line):source.append(dict(product=product,classification='source site',feature=path.stem,path=path.relative_to(repo).as_posix(),line=i,construction=line.strip()[:360]))
write('construction-sites.csv',source)
pairs=[
 ('Home search','Home','Search Itacan','native','Home','Search Itacan'),('Project search','Project search 1440','Search this project','native','Project','Search this project'),
 ('Resource search','Resource','Search Literature','native','Resource','Search Knowledge'),('Document rail','Document rail','Search workspace files','native','Desk','Search files in this workspace'),
 ('Task title','Task editor','Title','windows','Task editing','Task'),('Task step','Task steps','Step text','windows','Task steps','New step'),
 ('Task completion','Task editor','Task complete','windows','Task editing','Complete task: Task'),('Step completion','Task steps','Step complete','windows','Task steps','New step complete'),
 ('Start date','Task Start date','Start date','windows','Task Add start date','Start date'),('Start time','Task Start date','Start time','windows','Task Add start date','Start date time'),
 ('New project name','New project','Name','windows','Project name','Project name'),
 ('Milestone name','Roadmap milestone','Name','windows','Roadmap milestone','Title'),
 ('Milestone date','Roadmap milestone','Milestone date','windows','Roadmap milestone','Date'),
 ('Milestone achieved','Roadmap milestone','Milestone achieved','windows','Roadmap milestone','Achieved'),
 ('Due time','Task Due date','Due time','windows','Task Add due date','Due date time'),
 ('Due date','Task Due date','Due date','windows','Task Add due date','Due date'),('Description','Task Description','Description','windows','Task Add description','Description'),
 ('Capture','Quick Add','Capture text','windows','Quick Add','Write something'),('Appearance selector','Settings','Theme','windows','Settings','Theme pack')]
paired=[]
for family,view,name,kind,hview,hname in pairs:
    for scheme in ['light','dark']:
        row={'family':family,'scheme':scheme}
        for product,key,n in [('standalone',('standalone',scheme,view),name),('prototype',(kind,scheme,hview),hname)]:
            x=next((c for c in allviews[key]['controls'] if (c.get('axName') or c['name'])==n),None)
            assert x is not None, (product,key,n)
            row[product+' view']=key[-1]
            for k in ['axName','type','box','contentBox','font','padding','gap','radius','border','surface','ink','appearance','labelBox']:
                row[product+' '+k]=x.get(k) if x else 'unmatched'
        paired.append(row)
write('paired.csv',paired)
# Native checkbox pixels are sampled separately from computed CSS.
pixels=[]
for scheme in ['light','dark']:
    for accent in ['Theme default','Blue']:
        for checked in [False,True]:
            im=Image.open(root/'raw/standalone'/scheme/('checkbox-'+accent+'-'+str(checked).lower()+'.png')).convert('RGB')
            pixelsByCount=Counter(im.getdata()).most_common()
            outer,fill,mark=[x[0] for x in pixelsByCount[:3]]
            pixels.append(dict(scheme=scheme,accent=accent,checked=checked,outer=outer,fill=fill,mark_or_edge=mark,edge_or_fill_vs_outer=ratio(fill if checked else mark,outer),mark_or_edge_vs_fill=ratio(mark,fill)))
write('checkbox-pixels.csv',pixels)
print('Measured controls', {k:len(v) for k,v in inventories.items()},'pairs',len(paired),'source sites',len(source))
