"""Index dimensional CSS declarations with source lines. Values and selectors are authored text."""
from pathlib import Path
import csv,re
from collections import Counter
report=Path(__file__).resolve().parent
app=report.parents[1]
root=app.parent
files=[*sorted((app/'renderer').rglob('*.css')),root/'.obsidian/plugins/hub-project-menu/styles.css',*(root/'System/Dashboards'/n/'view.css' for n in ['Home','Project'])]
dimension=re.compile(r'^(?:(?:max-|min-)?(?:inline-size|block-size|height|width)|(?:margin|padding|inset|gap|row-gap|column-gap|grid|flex|overflow|align|justify|scroll|contain|container)(?:-.*)?|top|left|bottom|right|box-sizing|aspect-ratio)$')
refs=re.compile(r'--(?:s[1-7]|panel-gap)\b')
rows=[]
for file in files:
    code=file.read_text('utf-8-sig')
    code=re.sub(r'/\*.*?\*/',lambda m:re.sub(r'[^\n]',' ',m[0]),code,flags=re.S)
    stack=[];start=0
    for delimiter in re.finditer('[{};]',code):
        raw=code[start:delimiter.start()]
        item=' '.join(raw.split())
        line=code.count('\n',0,start+len(raw)-len(raw.lstrip()))+1
        if delimiter[0]=='{': stack.append(item)
        elif stack and ':' in item:
            key,value=item.split(':',1);key=key.strip();value=value.strip()
            if dimension.match(key) or key.startswith('--') and (refs.fullmatch(key) or re.search(r'(?:inset|padding|gap|height|width|scroll-room|gutter|offset|clearance|size|top-row|bottom-row)',key) and not key.startswith('--size-')):
                rows.append([str(file.relative_to(root)).replace(chr(92),'/'),line,' '.join(stack[:-1]),stack[-1],key,value])
        if delimiter[0]=='}' and stack:stack.pop()
        start=delimiter.end()
def write(name,data):
    with (report/name).open('w',newline='',encoding='utf8') as f:
        w=csv.writer(f);w.writerow(['file','line','condition','selector','property','authored value']);w.writerows(data)
write('authored.csv',rows)
direct=[r for r in rows if r[0].startswith('Itacan/') and re.search(r'--(?:s[345]|panel-gap)\b',r[-1])]
write('density-consumers.csv',direct)
print(Counter(ref for r in rows if r[0].startswith('Itacan/') for ref in refs.findall(r[-1])))

