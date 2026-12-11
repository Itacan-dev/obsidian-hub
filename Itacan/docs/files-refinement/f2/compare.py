"""Pair actual pane pixels at 1440 × 940, using the geometry from each renderer."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).parent
screens = json.loads((root / 'visual.json').read_text('utf-8'))['screens']
font = ImageFont.truetype('segoeui.ttf', 16)

for scheme in ['light', 'dark']:
    proto = root.parent / 'prototype' / scheme
    old = json.loads((proto / 'observations.json').read_text('utf-8'))['measurements']['project-expanded-preview']
    key = f'{scheme}-prototype-viewport'
    sources = [
        ('Obsidian prototype', proto / 'project-expanded-preview.png', old['parts']['.hub-explorer-body']['rect']),
        ('Standalone F2', root / (key + '.png'), screens[key]['browser']),
    ]
    crops = []
    for label, file, (x, y, w, _) in sources:
        with Image.open(file) as viewport:
            assert viewport.size == (1440, 940)
            left, top = round(x), round(y)
            crops.append((label, viewport.crop((left, top, left + round(w), top + 247)).convert('RGB')))
    sheet = Image.new('RGB', (max(img.width for _, img in crops) + 20, 574), '#e7e7e7')
    pen = ImageDraw.Draw(sheet)
    for i, (label, crop) in enumerate(crops):
        y = 287 * i
        pen.text((10, y + 4), label, fill='#232323', font=font)
        sheet.paste(crop, (10, y + 31))
    sheet.save(root / ('prototype-comparison-' + scheme + '.png'))
