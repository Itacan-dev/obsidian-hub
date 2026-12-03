"""Index authored registration sites and label/tooltip mappings; generated bundles and fixtures are excluded."""
import csv,re
from pathlib import Path
out=Path(__file__).resolve().parent
app=out.parents[1]
repo=app.parent
def write(name,roots,rules):
    rows=[]
    for root in roots:
        for p in sorted(root.rglob('*.js')):
            if set(p.relative_to(root).parts)&{'tests','test','node_modules','dist','vendor','build','assets'} or '-DESKTOP-' in p.name:continue
            for line,text in enumerate(p.read_text('utf8',errors='replace').splitlines(),1):
                for family,pattern in rules:
                    match=re.search(pattern,text)
                    if match:
                        a=max(0,match.start()-45)
                        rows.append([family,p.relative_to(repo).as_posix(),line,text[a:a+225].strip()])
    with (out/name).open('w',encoding='utf8',newline='') as f:
        writer=csv.writer(f);writer.writerow(['source family','owner in repository','line','matching source']);writer.writerows(rows)
write('standalone-sites.csv',[app/'renderer'],[
    ('Action or object menu',r'\b(?:onContext|menu)\('),('Pointer or keyboard entry',r'oncontextmenu\s*=|\.oncontextmenu\(|Shift\+F10'),
    ('Child list or management',r'\bcontext\s*:\s*\(|label:.*\bitems:\['),
    ('Native tooltip',r'\.title\s*=([^=]|$)|setAttribute\([\x22\x27]title'),
    ('Accessible description',r'aria-describedby|role.{1,6}tooltip')])
write('hub-sites.csv',[repo/'.obsidian/plugins/hub-project-menu/lib',repo/'System/Dashboards'],[
    ('Host menu construction',r'new (?:\w+\.)?Menu\(|(?:showAtMouseEvent|showAtPosition|showPresetsMenu|showItemMenu)\('),
    ('Menu hierarchy or state',r'\.setChecked\(|\.setDisabled\(|\.setSection\(|\.setSubmenu\(|\.addSeparator\(|\.setWarning\('),
    ('Context trigger',r'["\x27]contextmenu["\x27]|\.oncontextmenu\s*='),
    ('Host or owned hint',r'(?:setHubTooltip|setTooltip|watchHubTooltips|bindHubFocusTooltip|createImmediateHubTooltip|tooltips\.bind)\(|data-tooltip-position|role.{1,6}tooltip'),
    ('Native tooltip or description',r'\.title\s*=[^=]|aria-describedby')])
