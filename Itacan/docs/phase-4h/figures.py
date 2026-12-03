"""Assemble unscaled excerpts from the measured viewports for side by side review."""
import json
from math import floor,ceil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

here=Path(__file__).resolve().parent
raw=here/'raw'
out=here/'figures'
out.mkdir(exist_ok=True)
font=ImageFont.truetype('segoeui.ttf',14)

def controls(theme,area,view,match):
    path=raw/f'{area}-{theme}'/'prototype.json'
    sample=next(s for s in json.loads(path.read_text('utf8'))['samples'] if s['view']==view)
    return [c for c in sample['controls'] if match(c)]

def crop(source,boxes):
    rect=(floor(min(x for x,y,w,h in boxes)),floor(min(y for x,y,w,h in boxes)),
          ceil(max(x+w for x,y,w,h in boxes)),ceil(max(y+h for x,y,w,h in boxes)))
    im=Image.open(source)
    assert 0<=rect[0]<rect[2]<=im.width and 0<=rect[1]<rect[3]<=im.height
    return im.crop(rect).convert('RGB')

swatches=[]
for theme in ['light','dark']:
    base=raw/f'standalone-{theme}'
    rows=controls(theme,'native','Home',lambda c:c['name']=='Agenda' and c['group']=='hub-dashboard-segments')
    hub=crop(raw/f'native-{theme}'/'hub-home.png',[rows[0]['groupBox']])
    screenshot=Image.open(raw/f'native-{theme}'/'hub-home.png')
    for name in ['Agenda','Week']:
        c=controls(theme,'native','Home',lambda c:c['name']==name)[0]
        x,y,w,h=c['box'];point=(int(x+4),int(y+h/2))
        swatches.append(dict(theme=theme,control=name,point=point,ink=c['ink'],surface=screenshot.getpixel(point)[:3]))
    picks=controls(theme,'native-targeted','Project two selected',lambda c:'hub-explorer-detail-row' in c['classes'] and c['attrs'].get('aria-selected')=='true')
    hub_objects=crop(raw/f'native-targeted-{theme}'/'selected.png',[c['box'] for c in picks])
    items=[('Hub Home calendar mode · production',hub),('Itacan Home status · production',Image.open(base/'Home.png')),
           ('Itacan Home status · exploratory single seam and focused Future',Image.open(base/'candidate-single-seam.png')),
           ('Hub Project · two selected objects',hub_objects),
           ('Itacan Project · one row of a two-object selection',Image.open(base/'File multiselection.png')),
           ('Itacan Plan picker · exploratory object outline, Forest accent',Image.open(base/'picker-outline-trial.png'))]
    width=max(660,max(im.width for _,im in items)+24)
    sheet=Image.new('RGB',(width,sum(im.height+45 for _,im in items)+10),'#eeeeee' if theme=='light' else '#242424')
    draw=ImageDraw.Draw(sheet);y=10
    for label,im in items:
        draw.text((12,y),label,font=font,fill='#222222' if theme=='light' else '#eeeeee')
        sheet.paste(im.convert('RGB'),(12,y+23));y+=im.height+45
    sheet.save(out/f'{theme}.png')

(here/'hub-raster.json').write_text(json.dumps(swatches,indent=2)+'\n','utf8')
