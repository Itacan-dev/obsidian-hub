"""Extract paired measurements and three native-scale contact strips, with no resizing."""
from pathlib import Path
import math, json, csv
from PIL import Image, ImageDraw, ImageFont
out=Path(__file__).resolve().parent
def read(name):return json.loads((out/name).read_text('utf8'))
hub={s['view']:s for s in read('prototype.json')['samples']+read('prototype-windows.json')}
app={s['view']:s for s in read('standalone-dark.json')}
def find(samples,view,label,glyph=None):
    return next(i for i in samples[view]['icons'] if (label is None or i['nameHint']==label) and (glyph is None or i['glyph']==glyph))
def match(view,label,glyph=None):return find(hub,view,label,glyph)
def local(view,label,glyph=None):return find(app,view,label,glyph)
def localprefix(view,prefix):
    return next(i for i in app[view]['icons'] if i['nameHint'].startswith(prefix))
pairs=[
('Create task',match('Home','Add task'),local('Home','Add task')),
('Choose sort order',match('Project','Sort by'),local('Project','Sort by')),
('Set task importance',match('Task editing','Set importance','lucide-flag'),local('Task editor','Set importance')),
('Disclose task importance',match('Task editing','Set importance','lucide-chevron-right'),[i for i in app['Task editor']['icons'] if i['nameHint']=='Set importance'][1]),
('Dismiss window',match('Task editing',None,'lucide-x'),local('Task editor','Close dialog')),
('Document rail toggle',match('Desk','Close folder bar'),local('Desk','Hide workspace rail')),
('Document tab close',match('Desk',None,'lucide-x'),localprefix('Desk','Close Western')),
('Folder identity',match('Project','Projects/Canopy survey','lucide-folder-open'),local('Desk','Canopy survey')),
('Complete task',next(i for i in hub['Task editing']['icons'] if i['glyph']=='input checkbox'),local('Task editor','Task complete')),
('Period navigation (week / year)',match('Home','Previous week'),local('Home','Previous year'))]
def dim(r):return ' × '.join(str(v) for v in r[2:]) if r else '—'
rows=[]
for purpose,h,a in pairs:
    for side,i in [('Hub',h),('Standalone',a)]:
        r=i['rect'];t=i['targetRect'];text=i['textRects'][0] if i['textRects'] else None
        rows.append(dict(purpose=purpose,application=side,name_hint=i['nameHint'],parent=i['parent'],visual_element=dim(r) if i['viewBox'] else ('native box '+dim(r) if i['glyph'].startswith('input') else 'text range '+dim(text)),path_bbox_without_stroke=dim(i.get('pathBounds')),target=dim(t),stroke_css=i['cssStroke'] if i['stroke'] and i['stroke']!='none' else '',glyph_center_minus_target_center_y=round((r[1]+r[3]/2)-(t[1]+t[3]/2),2) if t and i['viewBox'] else '',text_range=dim(text),leading_icon_to_text=round(text[0]-r[0]-r[2],2) if text and i['viewBox'] and text[0]>=r[0]+r[2] else ''))
with (out/'paired-measurements.csv').open('w',newline='',encoding='utf8') as f:
    writer=csv.DictWriter(f,fieldnames=rows[0]);writer.writeheader();writer.writerows(rows)

canvas=Image.new('RGB',(630,300),'#202020')
draw=ImageDraw.Draw(canvas)
font=ImageFont.truetype('segoeui.ttf',14)
def label(x,y,s):draw.text((x,y),s,font=font,fill='#ededed')
label(12,6,'Obsidian Hub');label(315,6,'Standalone · Classic Dark')
for n,(ix,screen) in enumerate([(0,'home'),(1,'project'),(2,'task'),(4,'task')]):
    title,h,a=pairs[ix];y=36+n*64
    for x,side,i in [(12,'hub',h),(315,'dark',a)]:
        label(x,y,title)
        image=Image.open(out/f'{side}-{screen}.png')
        r=i['targetRect']
        left=math.floor(r[0]-4);top=math.floor(r[1]-3)
        clip=image.crop((left,top,min(left+280,math.ceil(r[0]+r[2]+4)),math.ceil(r[1]+r[3]+3)))
        canvas.paste(clip,(x,y+20))
canvas.save(out/'native-scale-comparison.png')
