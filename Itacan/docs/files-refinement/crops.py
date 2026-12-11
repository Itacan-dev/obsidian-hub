"""Crop paired renderer evidence at native pixel scale. Run after both capture drivers."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).parent
hub = json.loads((root / 'prototype/light/observations.json').read_text('utf-8'))['measurements']
app = json.loads((root / 'standalone/observations.json').read_text('utf-8'))['screens']
app.update(json.loads((root / 'standalone/matched-observations.json').read_text('utf-8'))['screens'])
font = ImageFont.truetype('segoeui.ttf', 16)

def pair(file, title, proto, standalone, hub_box, app_box, height):
    # Host capture is the viewport. Standalone capture is clipped to the panel.
    hi = Image.open(root / 'prototype/light' / (proto+'.png')).convert('RGB')
    si = Image.open(root / 'standalone' / (standalone+'.png')).convert('RGB')
    panel = app[standalone]['geometry']['panel']['box']
    x,y,w,_ = hub[proto]['parts'][hub_box]['rect']
    crop1 = hi.crop((round(x),round(y),round(x+w),round(y)+height))
    x,y,w,_ = app[standalone]['geometry'][app_box]['box']
    x,y = round(x-panel[0]),round(y-panel[1])
    crop2 = si.crop((x,y,x+round(w),y+height))
    width=max(crop1.width,crop2.width,int(font.getlength('Standalone  |  '+title))+1)
    sheet = Image.new('RGB',(width+32,2*(height+42)+14),'#e7e7e7')
    d=ImageDraw.Draw(sheet)
    for i,(label,img) in enumerate([('Obsidian',crop1),('Standalone',crop2)]):
        top=8+i*(height+42)
        d.text((16,top),label+'  |  '+title,font=font,fill='#232323')
        sheet.paste(img,(16,top+29))
    sheet.save(root / file)

pair('tree-detail.png','Expanded hierarchy at ordinary panel width','project-ordinary-deep','project-light-compact-deep','.hub-explorer-tree','treeScroll',245)
matched = 'matched-project-light-expanded-preview'
pair('route-detail.png','Same five files and selected note','project-expanded-preview',matched,'.hub-explorer-location','listPane',280)
pair('preview-detail.png','Same filename and document text','project-expanded-preview',matched,'.hub-file-preview','preview',180)
