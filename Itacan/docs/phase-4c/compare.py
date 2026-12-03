"""Generate the paired observations from the saved renderer output."""
from pathlib import Path
import json
d=Path(__file__).resolve().parent
def read(f):return json.loads((d/f).read_text('utf-8-sig'))
native={s['view']:s for s in read('prototype.json')['samples']}
windows={s['view']:s for s in read('prototype-windows.json') if s['mounted']}
native.setdefault("Planner",read("prototype-planner.json"))
native.update(windows)
app={s['view']:s for s in read('standalone.json')['detail']}
pairs="""Home|Home|Canvas|.home-main-grid|.home-panels
Home wide|Home wide|Wide canvas|.home-main-grid|.home-panels
Home|Home|Cover|.home-cover|.dashboard-cover
Home|Home|Greeting region|.home-header|.dashboard-heading
Home|Home|Navigation choices|.home-nav|#routes
Home|Home|Navigation action|.home-nav-button|#routes button
Home|Home|Context bar / search region|.hub-context-bar|.context-search
Home|Home|Search input|.hub-context-search input|.context-search input
Home|Home|Bottom chrome|.status-bar|#capture-bar
Home|Home|Calendar panel|.home-calendar|.calendar-panel
Home|Home|Calendar header band|.hub-expansion-header-band|.calendar-panel header
Home|Home|Date group heading|.home-calendar-day-heading|.agenda-day > strong
Home|Home|Event row / action|.home-calendar-row|.agenda-day .button
Home|Home|Plan panel|.home-glance|.plan-panel
Home|Home|Plan task row / navigation entry|.home-task-row|.plan-entry
Home|Home|Plan footer|.hub-plan-home-footer|
Home|Home|Tasks panel|.home-upcoming|.work-panel:has(.task-list)
Home|Home|Task scroll body|.home-tasks-body|.task-list
Home|Home|Task row|.home-upcoming .home-task-row|.task-row
Home|Home|Task checkbox (Hub Plan sample)|.home-task-checkbox|.task-row input
Home|Home|Collections panel|.home-projects|.home-section.panel
Home|Home|Project tile|.home-project-card|.project-grid .collection-card
Home|Home|Project image|.home-project-card img|.project-grid img
Home|Home|Project caption|.home-project-content|.project-grid .card-caption
Home|Home|Resource strip|.home-resource-grid|.resource-grid
Home|Home|Resource tile|.home-resource-card|.resource-grid .collection-card
Home|Home|Resource image or thumbnail|.home-resource-thumbnail|.resource-grid img
Home|Home|Progress panel|.home-recent|.progress-panel
Home|Home|History selector|.home-progress-tabs button|.progress-panel .segmented-controls button
Home|Home|Report history entry|.home-progress-report-row|.progress-row
Home|Home|Compact action examples|.home-project-tabs button|.compact-command
Project|Project|Workspace grid|.project-main-grid|.workspace-work
Project|Project|Files surface|.hub-workspace-explorer|.files
Project|Project|Files header|.hub-explorer-heading|.files > header
Project|Project|File detail row|.hub-explorer-detail-row|.file-row
Project|Project|Explorer tree row|.hub-explorer-tree-row|.tree-line
Project|Project|Workspace Tasks|.project-tasks|.work-panel:has(.task-list)
Project|Project|Workspace Progress|.project-progress|.progress-panel
Resource|Resource|Resource Files|.resource-dashboard .hub-workspace-explorer|.files
Desk|Desk|Document rail|.hub-project-rail-pane|.desk-rail
Desk|Desk|Rail Tasks body|.hub-project-rail .project-tasks-body|.task-list
File menu|Menu|File menu|.menu|.action-menu
File menu|Menu|Menu action|.menu-item|.action-menu .button
Task editing|Task editing|Task window|.modal|dialog[open]
Task editing|Task editing|Task content|.modal-content|.dialog-body
Task editing|Task editing|Task footer|.hub-task-dialog-actions|.dialog footer
Task editing|Task editing|Footer command|.hub-task-dialog-actions button|.dialog footer button
Task editing|Task editing|Close target|.modal-close-button|.dialog .icon-button
Project wizard|New project|Project creation entry window|.modal|dialog[open]
Settings|Settings|Settings window|.modal|dialog[open]
Settings|Settings|Settings body|.hub-settings-body|.dialog-body
Settings|Settings|Select|.modal select|.field select
Planner|Task editing|Planner separator|.hub-modal-separator|"""
def cell(raw,view,selector):
 r=raw.get(view,{}).get('rows',{}).get(selector)
 if not r:return '—'
 b=r['box']
 return f"{b['width']:g} × {b['height']:g} · {r['padding'].replace('px','')} · {r['gap'].replace('px','')}"
lines=['# Paired renderer measurements','','Cells show **width × height · computed padding · computed gap**, all in CSS pixels. A dash means the named node was absent or a direct counterpart was unavailable. Normal is the computed CSS gap keyword. Coordinates, margins, minima, maxima and scroll extents are in the JSON. The Task, wizard and Settings prototype measurements use the separate installed-host window fixture.','', '| Region | Obsidian | Standalone |', '|---|---|---|']
for row in pairs.splitlines():
 a,b,title,x,y=row.split('|');lines.append(f'| {title} | {cell(native,a,x)} | {cell(app,b,y)} |')
lines+=['','[Standalone observations](standalone.json) · [Mounted Obsidian dashboard observations](prototype.json) · [Obsidian window fixture](prototype-windows.json) · [Source declarations with selectors and lines](authored.csv)']
(d/'comparison.md').write_text('\n'.join(lines)+'\n','utf8')

