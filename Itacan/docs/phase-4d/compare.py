"""Make the measurement table and native-scale corner sheet from retained snapshots."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out = Path(__file__).resolve().parent

def samples(name):
    value = json.loads((out / (name + '.json')).read_text('utf8'))
    return {s['view']: s['rows'] for s in (value['samples'] if isinstance(value, dict) else value)}

hub = {**samples('prototype-windows'), **samples('prototype')}
app = samples('standalone-dark')
# Analogous purposes, including cases with distinct DOM/paint ownership.
pairs = """
Cover|Home|.home-cover|Home|.dashboard-cover
Navigation wrapper|Home|.home-nav|Home|#navigation
Navigation command|Home|.home-nav-button|Home|#routes button
Bottom bar|Home|.status-bar|Home|#capture-bar
Search boundary / field|Home|.hub-context-bar|Home|.dashboard-context input
Search input itself|Home|.hub-context-search input|Home|.dashboard-context input
Calendar|Home|.home-calendar|Home|.calendar-panel
Plan|Home|.home-glance|Home|.plan-panel
Tasks|Home|.home-upcoming|Home|.work-panel:not(.plan-panel)
Projects|Home|.home-projects|Home|.home-section.panel
Progress|Home|.home-recent|Home|.progress-panel
Resource gallery grid|Home|.home-resource-grid|Home|.resource-grid
Project card painted face|Home|.home-project-surface|Home|.project-grid .collection-card
Project card wrapper|Home|.home-project-card|Home|.project-grid .collection-card
Project caption/content|Home|.home-project-content|Home|.project-grid .card-caption
Resource card painted face|Home|.home-resource-face|Home|.resource-grid .collection-card
Resource artwork|Home|.home-resource-thumbnail|Home|.resource-grid img
Project Files|Project|.hub-workspace-explorer|Project|.files
Project Tasks|Project|.project-tasks|Project|.workspace-summary .work-panel
Project Progress|Project|.project-progress|Project|.workspace-summary .progress-panel
Resource Files|Resource|.hub-workspace-explorer|Resource|.files
Resource Tasks|Resource|.project-tasks|Resource|.workspace-summary .work-panel
Resource Progress|Resource|.project-progress|Resource|.workspace-summary .progress-panel
Desk rail|Desk|.hub-project-rail-pane|Desk|.desk-rail
Desk Tasks|Desk|.project-tasks|Desk|.rail-panels .work-panel
Task row|Home|.home-upcoming .home-task-row|Home|.task-row
File row|Project|.hub-explorer-detail-row|Project|.file-row
Checkbox visual|Home|.home-task-checkbox|Home|.task-row input
First Project mode|Home|.home-project-tabs button:first-child|Home|.segmented-controls button:first-child
Last Project mode|Home|.home-project-tabs button:last-child|Home|.segmented-controls button:last-child
Task window|Task editing|.modal|Task editor|dialog[open]
Task footer group|Task editing|.hub-task-dialog-actions|Task editor|.dialog-actions
Task primary|Task editing|.modal button.mod-cta|Task editor|.dialog-actions .primary
Settings window|Settings|.modal|Settings|dialog[open]
Settings select|Settings|.modal select|Settings|dialog[open] select
Plan window|Planner|.modal|Plan|dialog[open]
Confirmation|Confirmation|.modal|Destructive confirmation|dialog[open]
Destructive command|Confirmation|.modal button.mod-warning|Destructive confirmation|.dialog-actions [data-destructive]
Notice|Project|.notice|Picker failure notice|#message
File menu|File menu|.menu|File menu|.action-menu
File menu command|File menu|.menu-item|File menu|.action-menu button
""".strip().splitlines()

def compact(values):
    return values[0] if len(set(values)) == 1 else '/'.join(values)

def geometry(r):
    b = r['box']
    radius = compact([x.removesuffix('px') for x in r['radius']])
    widths = compact([x.split()[0].removesuffix('px') for x in r['border']])
    return f"{b['width']:g} × {b['height']:g} · {radius} · {widths}"

lines = ['# Matched boundary measurements', '',
    'Dark appearance, 1440 × 900 CSS px, zoom 100%, DPR 1. Each cell gives **outer width × height · corner radius · border width** in CSS px. Multi-value radii start at top left and go clockwise. Multi-value widths run top, right, bottom, left. A computed width can have transparent paint. The two products can assign the visible edge to different elements.', '',
    'Hub Task, Settings and Confirmation use the isolated window fixture. Planner uses the mounted Home route when available and otherwise the isolated constructor. Standalone notice uses a deliberately rejected native chooser. Other paired rows use mounted application views. Hub has a 16 px host root and standalone Standard has a 15 px root. Standalone uses Comfortable density. Hub has its own default dimensions. The table preserves those differences. [Hub views](prototype.json) · [Hub windows](prototype-windows.json) · [Standalone Classic Dark](standalone-dark.json) · [Classic Light](standalone-light.json)', '',
    '| Purpose | Hub | Standalone |', '|---|---|---|']
for row in pairs:
    label,hv,hs,av,as_ = row.split('|')
    lines.append(f'| {label} | {geometry(hub[hv][hs])} | {geometry(app[av][as_])} |')

lines += ['', '## Additional standalone measurements', '',
    '| State or component | Outer box · radius · border width | Outline / offset | Overflow |',
    '|---|---|---|---|']
for label,view,selector in [
    ('Empty Project placeholder','Empty Home','.project-grid .empty'),
    ('Hovered Project card','Project card hover','.project-grid .collection-card'),
    ('Project artwork','Home','.project-grid img'),('Calendar command','Home','.calendar-panel header button'),
    ('Check target','Home','.check-target'),('Disabled year command','Home','.progress-years button:disabled'),
    ('Middle mode','Home','.segmented-controls button:nth-child(2)'),('Scope selector','Project','.search-scope'),
    ('Selected file','Selected file','.file-row[aria-selected=true]'),('Workspace handle','Project','.divider'),
    ('Document handle','Desk','.desk-grid > .divider'),('Document paper','Desk','.document-pane'),
    ('Keyboard search','Keyboard search focus','.dashboard-context input'),
    ('Keyboard end mode, Compact / Extra large / 752 × 800','Narrow compact enlarged keyboard segment','.segmented-controls button:last-child'),
    ('Open search results','Open search results','.search-results'),
    ('Close command','Task editor','.icon-button'),('Close glyph','Task editor','.icon-button svg'),
    ('Nested preview','Task editor','.task-preview'),('Report card','Report','.report-card'),
    ('Task field','Task editor','input.text-input'),('Plan textarea','Plan','dialog[open] textarea')]:
    r=app[view][selector]
    lines.append(f"| {label} | {geometry(r)} | {r['outline']} / {r['offset']} | {r['overflow']} |")
(out/'measurements.md').write_text('\n'.join(lines)+'\n', encoding='utf8')

# Native pixels, identical scale. Only the surrounding canvas and captions are added.
sheet=Image.new('RGB',(568,324),'#eeeeee')
draw=ImageDraw.Draw(sheet)
font=ImageFont.truetype('segoeui.ttf',15)
for col,title in enumerate(['Obsidian Hub','Standalone · Classic Dark']):
    draw.text((10+col*280,5),title,font=font,fill='#222222')
for row,(label,himg,hv,hs,aimg,av,as_) in enumerate([
    ('Cover','hub-home','Home','.home-cover','dark-home','Home','.dashboard-cover'),
    ('Calendar panel','hub-home','Home','.home-calendar','dark-home','Home','.calendar-panel'),
    ('Task editing','hub-task','Task editing','.modal','dark-task','Task editor','dialog[open]')]):
    y=32+row*98
    for col,(img,b) in enumerate([(himg,hub[hv][hs]['box']),(aimg,app[av][as_]['box'])]):
        draw.text((10+col*280,y),label,font=font,fill='#333333')
        x0,y0=round(b['x'])-8,round(b['y'])-8
        with Image.open(out/(img+'.png')) as im:
            assert im.size==(1440,900)
            sheet.paste(im.crop((x0,y0,x0+270,y0+68)),(10+col*280,y+23))
sheet.save(out/'corners.png')
