"""Index fresh DOM/AX observations. Source references are relative to each application."""
import csv
import json
from pathlib import Path
import re

base=Path(__file__).resolve().parent
raw=base/'raw'
app=base.parents[1]
hub=app.parent/'.obsidian/plugins/hub-project-menu'
def write_csv(name, fields, records):
    with (base/name).open('w',encoding='utf-8',newline='') as out:
        writer=csv.DictWriter(out,fields,lineterminator='\n')
        writer.writeheader()
        writer.writerows(records)
def pack(x):
    return json.dumps(x,ensure_ascii=False,separators=(',',':')) if isinstance(x,(list,dict)) else x

def standalone(view,b):
    name=b.get('axName') or b['label'] or b['text']
    chain=b['chain']
    if 'explorer-tools' in chain:return 'workspace/workspace','file tools'
    if 'tree-rows' in chain:return 'workspace/tree','tree disclosure' if b['expanded'] is not None else 'tree content'
    if 'file-tree' in chain and 'type-body' in b['cls']:return 'workspace/tree','workspace content'
    if name.startswith('Reorder '):return 'ui/reorder','reorder handle'
    if name=='Clear rating':return 'progress/report','clear local field'
    for fragment,owner,family in [
        ('action-menu','ui/menu','menu item'),('match-list','ui/context-search','search result content'),
        ('collection-card','home/home','collection content'),('inbox-row','capture/inbox','capture content'),('file-row','workspace/workspace','file content'),
        ('heat-day','progress/heatmap','data inspection'),('task-row-title','tasks/tasks','task content'),('agenda-day','home/calendar','calendar content'),
        ('progress-row','progress/panel','history content'),('picker-list','plan/picker' if view=='Plan picker' else 'ui/forms','picker content'),
        ('tab-close','workspace/desk','tab close'),('document-tab','workspace/desk','document tab content'),('rail-toggle','workspace/desk','rail visibility'),
        ('tree-rows','workspace/tree','tree object or disclosure'),('file-tree','workspace/tree','workspace tree'),('rail-heading','workspace/desk','workspace content'),
        ('document-tools','document/document','document tools'),('explorer-tools','workspace/workspace','file tools'),('folder-crumbs','workspace/workspace','breadcrumb'),('file-columns','workspace/workspace','column sort'),
        ('#routes','app','navigation'),('#library-button','index','library chooser'),('#capture-bar','app','global tools'),
        ('icon-button < section-heading','ui/dialog','dialog close'),('task-property','tasks/tasks','property disclosure or local edit'),
        ('#property-','tasks/tasks','local field edit'),('task-preview','tasks/tasks','task location'),('entry-controls','plan/plan','entry operations'),
        ('plan-entry','plan/plan','plan content'),('plan-footer','plan/plan','plan completion'),('capture-destinations','capture/capture' if 'Quick Add' in view else 'capture/inbox','capture destination'),
        ('progress-years','progress/panel','period navigation'),('calendar-agenda','home/calendar','calendar navigation'),('rating-controls','progress/report','rating choice')]:
        if fragment in chain:
            return owner,family
    if name=='App shortcuts': return 'settings/settings','shortcut menu trigger'
    if 'dialog-actions' in chain:
        return 'ui/dialog','dialog footer'
    if 'segmented-controls' in chain:
        return ('home/home' if re.match('Active|Future|Shelved',b['text']) else 'capture/inbox' if view=='Inbox' else 'plan/picker' if view=='Plan picker' else 'progress/statistics' if view=='Statistics' else 'progress/panel'),'persistent choices'
    if name in ('Today','Next week'):return 'home/calendar','calendar navigation'
    if name in ('New plan','Edit plan','Finish plan'):return 'plan/plan','plan access'
    if name in ('Statistics','Show more'):return 'progress/panel','progress commands'
    if name=='New project':return 'home/home','project creation'
    if name=='Add task':return 'tasks/tasks','task creation'
    if name in ('Today’s plan','Roadmap','Attach Resource folder'):return 'workspace/workspace','workspace commands'
    for k,v in [('Oath','oath/oath'),('Quick Add','capture/capture'),('Inbox','capture/inbox'),('Plan','plan/plan'),('Settings','settings/settings'),('Log progress','progress/report'),('task','tasks/tasks'),('Task','tasks/tasks'),('Welcome','home/home')]:
        if k in view:return v,'feature command'
    return 'app','application command'

def prototype(view,b):
    n=b.get('axName') or b['label'] or b['text']
    c=b['chain']
    if b['cls'].startswith('hub-project-wizard-category-button'):return 'plugin.js (ProjectWizardModal)','category content'
    if 'hub-settings-swatch' in b['cls'] or 'checkbox-container' in b['cls']:return 'ui/appearance-controls','preference choice'
    if b['cls'] in ('hub-quick-add-button','hub-inbox-button') or 'hub-quick-add-button' in b['cls'] or 'hub-inbox-button' in b['cls']:return 'ui/capture-controls','global tools'
    if b['cls'].startswith('menu-item'):return 'Obsidian Menu + ui/workspace-explorer-menu','menu item'
    if 'modal-header-button' in c or 'workspace-tab-header' in c or 'view-header' in c or 'sidebar-toggle' in c:return 'Obsidian shell','host chrome'
    for token,owner,family in [
        ('hub-plan-title','ui/plan-list','plan content'),('task-text','ui/task-card','task content'),('home-project-card','System/Dashboards/Home/view.js','collection content'),
        ('home-resource-card','System/Dashboards/Home/view.js','collection content'),('hub-explorer-detail-row','ui/workspace-explorer','file content'),
        ('nav-button','ui/dashboard-ui','navigation'),('hub-shell-shortcut','ui/app-shortcuts','shortcut'),('hub-capture-destination','ui/capture-actions','capture destination'),
        ('hub-daily-brief','ui/daily-brief-control','global tools'),('hub-settings-button','ui/settings','global tools'),('hub-quick-add-button','ui/capture-controls','global tools'),('hub-log-progress','ui/progress-editor','global tools'),('hub-inbox-button','ui/capture-controls','global tools'),('hub-oath-button','ui/oath','global tools'),
        ('hub-expansion-trigger','ui/expanded-panels','panel expansion'),('hub-calendar','ui/dashboard-calendar','calendar navigation'),('hub-dashboard-segments','ui/controls','persistent choices'),
        ('hub-rail-toggle','ui/note-rail','rail visibility'),('hub-explorer','ui/workspace-explorer','file commands'),('hub-task-mode','ui/task-workspace','persistent choices'),
        ('hub-task-config','ui/task-compact-form','property disclosure'),('hub-task-location','ui/task-location-picker','task location'),('hub-task-steps','ui/task-compact-form','task steps'),
        ('hub-plan-finish','ui/plan-finish','plan completion'),('hub-plan-note','ui/plan-home','plan edit'),('hub-plan-delete','ui/plan-delete','plan deletion'),
        ('home-focus-edit','ui/plan','planner access'),('hub-icon-action','ui/controls','header icon command'),
        ('hub-task-dialog-actions','ui/task-editor','task footer'),('hub-settings','ui/settings','settings controls'),('hub-planner','ui/planner','planner controls'),
        ('hub-project-wizard','plugin.js (ProjectWizardModal)','creation workflow'),('hub-project-advancement-actions','ui/progress-editor','report footer')]:
        if token in c:return owner,family
    owners={'Confirmation':'ui/capture-modal','Settings':'ui/settings','Quick Add':'ui/quick-add','Oath setup':'ui/oath','Planner':'ui/planner','Log progress':'ui/progress-editor','Task editing':'ui/task-editor','Project wizard':'plugin.js (ProjectWizardModal)'}
    return owners.get(view,'ui/dashboard-ui'),'window command' if view in owners else 'dashboard command'

def make_row(side,theme,evidence,view,s,b):
    sa=side=='standalone'
    owner,family=(standalone if sa else prototype)(view,b)
    cls=b['cls'];name=b.get('axName') or b['label'] or b['text'] or b['title'] or ''
    size='content' if 'content' in family or family=='data inspection' else 'feature/host'
    if not sa and family=='host chrome':size='host chrome'
    if sa and size!='content':
        size={'dialog close':'28px close','tab close':'24px close','rail visibility':'26px rail','period navigation':'compact','file tools':'41px file tool','capture destination':'tile or row'}.get(family,'ordinary' if float(b['min'][1].replace('px',''))==36 else 'feature/compact')
    if not sa: variant='host CTA' if 'mod-cta' in cls else 'host warning' if 'mod-warning' in cls else 'destructive text' if 'hub-task-remove' in cls else 'selected' if b['pressed']=='true' or 'is-active' in cls or 'is-selected' in cls else 'quiet/clear' if b['background']=='rgba(0, 0, 0, 0)' else 'ordinary/feature surface'
    else: variant='solid destructive' if b['destructive'] else 'primary' if 'primary' in cls.split() else 'quiet' if set(cls.split()) & {'quiet','icon-button','tab-close'} else 'surface'
    if size=='content':variant='feature content'
    if sa and 'dialog-actions' in b['chain'] and view.startswith('Quick Add'):owner='capture/capture'
    if sa and owner in ('index','app'):construction=('renderer/index.html' if owner=='index' else 'renderer/app.js')
    elif sa:construction='renderer/'+owner+'.js'
    else:construction=('lib/'+owner+'.js' if owner.startswith('ui/') else owner)
    if sa:
        style='renderer/ui/shared.css'
        for part,path in [('document','document/document.css'),('rail','workspace/desk.css'),('tab close','workspace/desk.css'),('file tools','workspace/workspace.css'),('workspace tree','workspace/workspace.css'),('property disclosure','tasks/tasks.css'),('task location','tasks/tasks.css'),('capture destination','capture/capture.css'),('collection content','home/home.css'),('period navigation','progress/progress.css')]:
            if part in family: style+=' + renderer/'+path;break
    else:style='Obsidian host' if family=='host chrome' else 'Obsidian host + hub-project-menu/styles.css'
    composed='stacked' if b['direction']=='column' and b['icons'] and b['text'] else 'leading/trailing SVG and text' if b['icons'] and b['text'] else 'icon only' if b['icons'] else 'text' if b['text'] else 'host/empty'
    if sa:
        if 'type-meta' in cls:type_role='metadata'
        elif 'type-body' in cls or family in ('menu item','picker content','search result content','file content','capture content'):type_role='body'
        elif family=='collection content':type_role='card caption / body'
        elif not b['text']:type_role='control; no visible label'
        else:type_role='control'
    else:type_role='host or feature font (computed metrics supplied)'
    exception='content contract' if size=='content' else {
        'file tools':'41px file target' if sa else 'Hub toolbar target',
        'host chrome':'platform-owned','period navigation':'text-sensitive height',
        'tab close':'centered target, reveal on hover/focus','rail visibility':'feature target',
        'dialog close':'28px independent target','navigation':'route allocation',
        'document tools':'28px document toolbar','capture destination':'feature group layout',
        'menu item':'menu anatomy','persistent choices':'selection owner',
        'preference choice':'field or selection','property disclosure or local edit':'full-width row or nested property controls'
    }.get(family,'')
    return dict(view=view,scheme=theme,evidence=evidence,operation=name,visible_text=b['text'],family=family,construction=construction,style=style,variant=variant,prominence='unavailable' if b['disabled'] else 'filled emphasis' if variant in ('solid destructive','primary','host CTA','host warning') else 'semantic emphasis' if variant=='destructive text' else 'contextual' if b['pressed']=='true' else 'supporting',size=size,composition=composed,typography_role=type_role,exception=exception,ax_role=b.get('axRole'),ax_name=b.get('axName'),aria_label=b['label'],title=b['title'],tooltip_position=b.get('tooltipPosition'),disabled=b['disabled'],inert=b['inert'],pressed=b['pressed'],expanded=b['expanded'],selected=b['selected'],current=b['current'],focus=b['focus'],pointer_down=b['active'],hover=b['hover'],font=b['font'],font_size=b['fontSize'],line_height=b['lineHeight'],padding=b['padding'],gap=b['gap'],peer_gap=b['peerGap'],minimum=b['min'],target=b['rect'][2:],icons=b['icons'],border=b['border'],radius=b['radius'],surface=b['background'],foreground=b['foreground'],backing=b['surfaces'],opacity=b['opacity'],focus_outline=b['outline'],outline_offset=b['offset'],pseudo_surface=b['before'],inline=b.get('inline'),center_hit=b['centerHit'],context=b['chain'],equivalent_rows=b['equivalents'],sample_id=b['id'])
for side in ('prototype','standalone'):
    records=[]
    files=['prototype.json','prototype-windows.json','light-prototype.json','light-prototype-windows.json'] if side=='prototype' else ['standalone-light.json','standalone-dark.json']
    for file in files:
        d=json.loads((raw/file).read_text('utf8'))
        samples=d if isinstance(d,list) else d['samples']
        for s in samples:
            if s.get('mounted') is False:continue
            scheme=s['prefs'].get('theme') or s['prefs']['hostScheme']
            for b in s['controls']:
                row=make_row(side,scheme,'isolated host window' if 'windows' in file else 'mounted production',s['view'],s,b)
                records.append({'source_sample':file,**row})
    # These named families were traced in source; their rendered columns deliberately stay empty.
    extra={
      'standalone':[
        ('PDF/image toolbar','Previous page, Next page, Fit, Zoom in/out','renderer/document/media.js','renderer/document/document.css','application commands around external renderer'),
        ('Music','Play/Pause, Previous/Next, Move track up/down, Remove','renderer/music/music.js','renderer/ui/shared.css','conditional playlist; typographic arrows'),
        ('Conflict recovery','Save a copy, Reload from disk','renderer/document/document.js','renderer/document/document.css','dirty or conflicted document'),
        ('Roadmap editor','Save and delete phase or milestone','renderer/plan/project.js','renderer/ui/shared.css','nested destructive confirmation'),
        ('Recovery window','Workspaces, Parent folder, reopen library, read/reveal items','renderer/workspace/recovery.js','renderer/ui/shared.css','recovery-only workflow'),
        ('CodeMirror and native fields','Editor-owned controls, date/calendar/select indicators, file chooser','renderer/document/editor.js; renderer/ui/field.js; Electron/OS','external editor or platform','external controls')],
      'prototype':[
        ('Oath status','Review Oath, Take the Oath, Keep Oath, Break Oath','lib/ui/oath.js','hub-project-menu/styles.css','conditional on eligible/active oath'),
        ('Statistics','Workspace statistics and period/range navigation','lib/ui/statistics.js','hub-project-menu/styles.css','full Statistics route'),
        ('Inbox','Capture organization and file actions','lib/ui/inbox.js; lib/ui/capture-actions.js','hub-project-menu/styles.css','context-dependent action row'),
        ('Search','Scoped combobox and result activation','lib/ui/context-search.js','hub-project-menu/styles.css','input/listbox behavior'),
        ('Preset menu','Restore, save or manage a named preset','lib/ui/presets.js','Obsidian Menu and hub-project-menu/styles.css','menu anatomy'),
        ('Project wizard','Later creation and confirmation steps','plugin.js (ProjectWizardModal)','hub-project-menu/styles.css','stage-dependent footer'),
        ('Host editor','Editor, native picker and platform window controls','Obsidian host','Obsidian/OS','external controls')]}
    for view,operation,owner,style,exception in extra[side]:
        records.append(dict(view=view,operation=operation,evidence='source only',family=view,construction=owner,style=style,exception=exception))
    write_csv(side+'-inventory.csv',records[0].keys(),({k:pack(v) for k,v in row.items()} for row in records))

# Source-only companion. Literal calls, action descriptors and utility definitions;
# symbol names and exact paths make computed and indirect feature consumers searchable.
pattern=re.compile(r"""\b(?:button|createIconAction|createDashboardSegments|navButton|action|setCta|setWarning|addButton|new ButtonComponent)\s*\(|(?:createEl|createElement|el)\(\s*["']button["']|\b(?:primary|destructive)\s*:\s*true|<button\b""",re.I)
sites=[]
for label,roots,relative in [('standalone',[app/'renderer'],app),('prototype',[hub/'lib/ui',app.parent/'System/Dashboards'],app.parent)]:
    files=[f for folder in roots for f in sorted(folder.rglob('*'))]
    if label=='prototype':files.append(hub/'plugin.js')
    for f in files:
        if f.suffix not in ('.js','.html'):continue
        for number,line in enumerate(f.read_text('utf8').splitlines(),1):
            if pattern.search(line):
                sites.append([label,'source only',str(f.relative_to(relative)).replace('\\','/'),number,line.strip()[:360]])
with (base/'construction-sites.csv').open('w',newline='',encoding='utf8') as out:
    w=csv.writer(out,lineterminator='\n');w.writerow(['implementation','evidence','source','line','call or descriptor']);w.writerows(sites)
