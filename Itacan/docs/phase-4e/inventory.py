"""Build searchable source and measurement indexes from the isolated captures.
Run in Itacan after collect.py native, windows and standalone.
"""
from pathlib import Path
import re, json, csv
from collections import defaultdict

out = Path(__file__).resolve().parent
repo = out.parents[1]
vault = repo.parent
plugin = vault/'.obsidian/plugins/hub-project-menu'
def read(p): return p.read_text(encoding='utf-8-sig')
def data(file): return json.loads(read(out/file))
def write(file, rows):
    with (out/file).open('w',newline='',encoding='utf-8') as f:
        writer=csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

source = repo/'renderer/ui/elements.js'
paths = {v:k for k,v in re.findall(r"^  (\w+): '([^']+)'",read(source),re.M)}
home = data('prototype.json')
windows = data('prototype-windows.json')
groups = {
  'standalone': [(f'{theme} / '+s['view'],s,'mounted renderer') for theme in ['light','dark'] for s in data(f'standalone-{theme}.json')],
  'prototype': [(s['view'],s,'mounted Hub') for s in home['samples']] + [(s['view'],s,'isolated Hub window') for s in windows if s['mounted']]
}
catalog = data('host-definitions.json')
custom = {'rotate-ccw-clock','file-question-mark','clock-arrow-right','goal','circle-dashed-check','notebook-plus','list-sort-descending','list-sort-ascending'}
semantics = dict(library='Library identity (declared)',calendar='Task date property',flag='Task importance',lines='Description',repeat='Recurrence',sort='Choose file sort order',folderPlus='Create folder',notePlus='Create note',folder='Workspace, folder, location or picker item',note='Markdown note or append capture',plus='Create task or project',arrow='Open content card',chevron='Task property disclosure',close='Dismiss dialog or close document tab',back='Hide/show document rail',file='Openable attachment in tree')
indices={b:defaultdict(list) for b in groups}
sites=[]
literal = re.compile(r"""['"]([a-z][A-Za-z0-9-]*)['"]""")
stand=[*sorted((repo/'renderer').rglob('*.js'))]
hub=[plugin/'plugin.js',plugin/'lib/config.js',plugin/'lib/atlas/obsidian/note-context.js',plugin/'lib/atlas/obsidian/integration.js',*sorted((plugin/'lib/services').glob('*.js')),*sorted((plugin/'lib/ui').rglob('*.js')),*sorted((plugin/'lib/domain').glob('*.js')),*sorted((vault/'System/Dashboards').glob('*/view.js'))]
triggers=re.compile(r'(?i)icon|glyph|symbol|disclos|chevron|tooltip|(?:[Aa]ction|[Bb]utton|[Cc]ommand|[Tt]rigger|[Pp]roperty|[Oo]ption|[Mm]enu[Ii]tem)\s*\(|(?:icon|glyph)\s*:')
special={'↓','↑','↕','▸','▾','‹','›'}
for app,files in [('standalone',stand),('prototype',hub)]:
    for f in files:
        if '-DESKTOP-' in f.name:continue
        rel=f.relative_to(repo if app=='standalone' else vault).as_posix()
        for n,line in enumerate(read(f).splitlines(),1):
            t=line.strip()
            if not t or t.startswith(('//','/*','*')):continue
            words=literal.findall(t)
            keys=[]
            if app=='standalone':
                if f==source:keys=[k for k in semantics if t.startswith(k+':')]
                elif triggers.search(t):
                    keys=[k for k in words if k in semantics]
                    if "symbol:entry.kind" in t:keys+=['note','file']
                if 'button(' in t:keys += [k for k in special if "'"+k+"'" in t]
            else:
                if triggers.search(t) or f.name in ['file-icons.js','icons.js'] or len(words)==1 and t.strip(',')==chr(34)+words[0]+chr(34) or re.search(r"""(?:^\[|^\{|\?\s*["']|,\s*["'][a-z-]+["']\s*,)""",t):
                    for word in words:
                        k=word.removeprefix('lucide-')
                        if k in catalog or k in custom:keys.append(k)
                # CSS classes, object type names and option values can coincide with host names.
                # Retain exact source context and mark indirect matches for inspection.
            for k in sorted(set(keys)):
                if app=='prototype' and k in {'album','circle','delete','edit','files','focus','heading','home','leaf','list','milestone','option','scroll','section','split','timeline','type','video','watch','history','text','link'}:
                    explicit = any(x in t for x in [f'icon: "{k}"', f'setIcon("{k}")',f', "{k}");',f'iconName: "{k}"'])
                    if not explicit:continue
                loc=f'{rel}:{n}'
                indices[app][k].append(loc)
                sites.append(dict(application=app,id=k,source=loc,context=t[:460],
                    kind='definition' if f==source else 'literal / inspect binding'))
write('source-sites.csv',sites)
styles=[]
for f in [*(repo/'renderer').rglob('*.css'),plugin/'styles.css',*(plugin/'lib/ui').rglob('*.css'),*(vault/'System/Dashboards').glob('*/view.css')]:
    content=read(f)
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}',content):
        sel=re.sub(r'/\*[\s\S]*?\*/','',m[1]).strip()
        if not re.search(r'icon|glyph|chevron|::marker|data-insert|pane\[data-drop|divider',sel,re.I):continue
        decl=' '.join(m[2].split())
        styles.append(dict(application='standalone' if f.is_relative_to(repo) else 'prototype',source=f'{f.relative_to(repo if f.is_relative_to(repo) else vault).as_posix()}:{content.count(chr(10),0,m.start(2))+1}',selector=sel,properties=decl))
write('style-owners.csv',styles)

def signature(i,app):
    g=i['glyph']
    if app=='standalone':return paths.get(g,g)
    if (i['parent'] or '').startswith('div.titlebar-button'):return i['parent'].split('.')[-1]+' (host chrome)'
    if g.startswith('lucide-'):return g[7:]
    if g.startswith('M17 10V4a2') and i['nameHint'].startswith('Create note'):return 'notebook-plus'
    if 'sync-status-icon' in i['parent']:return 'sync status (host chrome)'
    if 'sidebar-toggle-button-icon' in g:return 'sidebar toggle (host chrome)'
    if 'history-icon' in i['parent']:return 'rotate-ccw-clock'
    if g.startswith('M10.1 2.182'):return 'circle-dashed-check'
    return g

def val(v):return '' if v is None else v
def pair(a):return ' × '.join(str(v) for v in a) if a else ''
def geom(a):return pair(a[2:]) if a else ''
def fmt(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))
for app,samples in groups.items():
    rows=[]; used=set()
    for view,s,evidence in samples:
        for i in s['icons']:
            k=signature(i,app); used.add(k)
            svg=bool(i['viewBox']); native=k.startswith(('select','input','summary'))
            sources=indices[app].get(k,[])
            if app=='prototype' and not sources and svg:
                sources=['Obsidian host chrome' if re.search(r'titlebar|workspace-tab|view-header|sidebar',i['parent']) else 'Obsidian icon API / inspect matching parent in style-owners.csv']
            purpose=i['nameHint'] or semantics.get(k,'') or i['parent']
            if 'id=' in purpose:purpose=i['parent']
            t=i['targetRect'];r=i['rect']
            row=dict(id=k,semantic_or_label=purpose,view=view,evidence=evidence,component=i['parent'],target=i['target'] or '',
                definition=('renderer/ui/elements.js#strokes' if app=='standalone' else 'Obsidian registry / Hub factory') if svg else ('Chromium / OS widget' if native else 'component text or pseudo-element'),
                call_sites=' | '.join(sources[:5]),authored_dimensions=pair([str(v or 'unset') for v in i['authoredWH']]) if svg else '',viewBox=val(i['viewBox']),
                glyph_viewport_css=geom(r) if svg else '',path_bounds_css=geom(i.get('pathBounds')),
                control_or_widget_css=geom(t),text_range_css=geom(i['textRects'][0]) if i['textRects'] else '',
                stroke_user=val(i['strokeWidth']),stroke_css=val(i['cssStroke']) if i['stroke'] and i['stroke']!='none' else '',cap=val(i['cap']),join=val(i['join']),fill=val(i['fill']),
                paint=i['stroke'] or i['color'],target_bg=val(i['targetPaint']),state_selected_pressed_expanded_disabled_focus_checked=fmt(i['state']),
                opacity_self_target=fmt(i['opacity']),accessible_name_hint=i['nameHint'],html_title=i['title'],source_owner_note='native ink unavailable' if native else '')
            rows.append(row)
    for k,sources in sorted(indices[app].items()):
        if k in used:continue
        row=dict.fromkeys(rows[0],''); h=catalog.get(k)
        row.update(id=k,semantic_or_label=semantics.get(k,'See source-sites.csv binding and context'),evidence='source only' if app=='standalone' or k in custom else 'source literal; see binding',definition='renderer/ui/elements.js#strokes' if k in semantics and app=='standalone' else ('host registry' if h else 'component or fallback'),call_sites=' | '.join(sources[:6]))
        if app=='standalone' and k in semantics:row.update(viewBox='0 0 24 24',authored_dimensions='unset × unset',stroke_user='1.65',cap='round',join='round',fill='none',paint='currentColor')
        if app=='prototype' and h:row.update(viewBox=h[0],authored_dimensions=pair([str(v or 'unset') for v in h[1:3]]),stroke_user=h[3],cap=h[4],join=h[5],fill=h[6])
        rows.append(row)
    if app=='prototype':
        import xml.etree.ElementTree as ET
        for name in ['overleaf','chatgpt','zotero']:
            logo=vault/'Assets/AppShortcuts'/f'{name}.svg'
            if not logo.is_file():continue
            element=ET.parse(logo).getroot()
            row=dict.fromkeys(rows[0],'')
            row.update(id=f'{name} logo',semantic_or_label=f'Launch {name}',view='Shell shortcuts',evidence='source asset',component='hub-shell-shortcut-icon img',
                definition=logo.relative_to(vault).as_posix(),call_sites='lib/config.js | lib/ui/app-shortcuts.js',authored_dimensions=pair([str(element.get(k,'unset')) for k in ('width','height')]),viewBox=element.get('viewBox','unset'),fill=element.get('fill','internal artwork'),source_owner_note='Brand image. Fixture uses the host fallback.')
            rows.append(row)
    for row in rows:
        k=row['id']; where=row['call_sites']
        if row['evidence'].startswith('source') and not row['component']:
            row['component']=' / '.join(dict.fromkeys(Path(x.split(':')[0]).stem for x in where.split(' | ')))
        if k in custom and app=='prototype' and row['evidence']!='source asset':
            row['definition']='lib/ui/dashboard-ui.js fallback or host' if k=='rotate-ccw-clock' else 'lib/ui/icons.js registration or fallback / host'
        if '(host chrome)' in k:row['definition']='Obsidian host chrome'
        if row['evidence'].startswith('source') and row['semantic_or_label'].startswith('See source'):
            candidates=[e['context'] for e in sites if e['id']==k and e['application']==app]
            labeled=[c for c in candidates if re.search(r'(?:setTitle|label:|title:|createIconAction|configurationAction|createWindowTitle)',c)]
            row['semantic_or_label'] = (labeled or candidates or [k])[0]
        if app=='standalone' and k in {'↑','↓','↕','▸','▾','‹','›'}:
            row['definition']='component text glyph'
            if not row['semantic_or_label'] or row['evidence']=='source only':row['semantic_or_label']={'↑':'Move track up','↓':'Move track down','↕':'Reorder item','▸':'Expand folder','▾':'Collapse folder','‹':'Previous year','›':'Next year'}[k]
    equivalents=defaultdict(set)
    for row in rows:
        equivalents[row['id']].add(row['view'].split(' / ')[-1] or row['component'])
    for row in rows:
        k=row['id']
        row['equivalent_views_or_sources']=' | '.join(sorted(v for v in equivalents[k] if v and not v.startswith(('Preferences ','Properties '))))
        row['tooltip_evidence']=row['html_title'] or ('Hub setHubTooltip(label); see lib/ui/controls.js' if app=='prototype' and 'hub-icon-action-glyph' in row['component'] else '')
        if app=='standalone' and k in semantics:
            row['paint_role']='--muted (card caption)' if k=='arrow' else 'currentColor from component and interaction state'
        else:
            row['paint_role']='component, host or asset; see computed paint and style-owners.csv'
    write(f'{app}-inventory.csv',rows)

# Keep registry attributes only for the app's investigated names. Regenerate full input with collect.py native.
used=set(indices['prototype'])|{signature(i,'prototype') for _,s,_ in groups['prototype'] for i in s['icons']}
(out/'host-definitions.json').write_text(json.dumps({k:v for k,v in sorted(catalog.items()) if k in used},indent=1),encoding='utf8')
