"""Pair original viewport pixels with production tree pixels. Run from Itacan after verify.mjs visual."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).parent
app = json.loads((root / 'visual.json').read_text('utf-8'))['screens']
font = ImageFont.truetype('segoeui.ttf', 15)
for scheme in ['light', 'dark']:
    proto = root.parent / 'prototype' / scheme
    key = 'project-ordinary-deep'
    hub = json.loads((proto / 'observations.json').read_text('utf-8'))['measurements'][key]
    x, y, w, h = hub['parts']['.hub-explorer-tree']['rect']
    first = Image.open(proto / (key+'.png')).convert('RGB')
    id = scheme+'-project-deep'
    area = app[id]['area']
    tx, ty, tw, th = app[id]['tree']
    second = Image.open(root / (id+'.png')).convert('RGB')
    height = min(300, round(h), round(th))
    crops = [
        first.crop((round(x), round(y), round(x+w), round(y)+height)),
        second.crop((round(tx-area[0]), round(ty-area[1]), round(tx-area[0]+tw), round(ty-area[1])+height))
    ]
    sheet = Image.new('RGB',(sum(i.width for i in crops)+30,height+48),'#e7e7e7')
    draw = ImageDraw.Draw(sheet)
    left = 10
    for label, crop in zip(['Obsidian prototype','Standalone F1'],crops):
        draw.text((left,7),label,fill='#232323',font=font)
        sheet.paste(crop,(left,32))
        left += crop.width+10
    sheet.save(root / ('hierarchy-comparison-'+scheme+'.png'))
