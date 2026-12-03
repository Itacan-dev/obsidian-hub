"""Index authored CSS in the standalone renderer and the current Hub styling sources."""
import csv,re
from pathlib import Path
out=Path(__file__).resolve().parent
app=out.parents[1]
root=app.parent
plugin=root/'.obsidian/plugins/hub-project-menu'
files=[*sorted((app/'renderer').rglob('*.css')),plugin/'styles.css',*sorted((plugin/'lib/ui').rglob('*.css')), *(root/'System/Dashboards'/name/'view.css' for name in ['Home','Project','Daily'])]
sources={'standalone':[],'prototype':[]}
for file in files:
    stack=[]
    code=file.read_text('utf-8-sig')
    code=re.sub(r'/\*.*?\*/',lambda m:re.sub(r'[^\n]',' ',m[0]),code,flags=re.S)
    # Skip delimiters in quoted content and URLs. Keep media/container and nested selector scope.
    start=0
    for m in re.finditer(r'''(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|url\((?:[^)]*)\))|[{};]''',code):
        if m[0] not in ('{','}',';'):continue
        raw=code[start:m.start()]
        item=' '.join(raw.split())
        if m[0]=='{':stack.append(item)
        elif stack and ':' in item:
            key,value=item.split(':',1)
            key=key.strip()
            coupled = re.search(r'var\(--(?:border-width|hub-dashboard-panel-border)\b', value)
            insertion = '[data-insert=' in stack[-1] and key in ('height','width')
            if coupled or insertion or key.startswith(('border','outline','box-shadow','filter','clip-path','stroke','appearance')) or key.startswith('--') and re.search(r'border|radius|shadow|outline|divider|separator|focus-ring',key):
                line=code.count('\n',0,start+len(raw)-len(raw.lstrip()))+1
                sources['standalone' if file.is_relative_to(app) else 'prototype'].append([file.relative_to(root).as_posix(),line,' '.join(stack[:-1]),stack[-1],key,value.strip()])
        if m[0]=='}' and stack:stack.pop()
        start=m.end()
for name,rows in sources.items():
    with (out/(name+'-authored.csv')).open('w',encoding='utf8',newline='') as f:
        writer=csv.writer(f);writer.writerow(['source','line','scope','selector','property','authored']);writer.writerows(rows)
    print(name,len(rows))
