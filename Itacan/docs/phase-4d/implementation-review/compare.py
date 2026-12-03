"""Compare retained Electron captures without rescaling their pixels."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
rows = [
    ('Command', 'Home', '.calendar-panel header button', 'home', '7', '6'),
    ('Dashboard panel', 'Home', '.calendar-panel', 'home', '13', '8'),
    ('Project card', None, None, 'project-card', '13', '8'),
    ('Dialog', 'Task editor', 'dialog[open]', 'task', '13', '12'),
    ('Action menu', 'File menu', '.action-menu', 'menu', '7', '8'),
    ('Cover', 'Home', '.dashboard-cover', 'home', '13', '10'),
    ('Rail Tasks', 'Desk', '.rail-panels .work-panel', 'desk', '13', '8'),
]
sheet = Image.new('RGB', (612, 54 + 72 * len(rows)), '#f2f2f2')
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype('segoeui.ttf', 15)
for col, version in enumerate(['before', 'after']):
    directory = root / version / 'dark'
    samples = {s['view']: s['rows'] for s in json.loads((directory / 'geometry.json').read_text('utf8'))}
    x = 14 + col * 300
    draw.text((x, 7), 'Phase 4C' if col == 0 else 'Phase 4D', font=font, fill='#222222')
    for i, (name, view, selector, filename, old, approved) in enumerate(rows):
        if view:
            record = samples[view][selector]
            assert record['radius'][0] == (old if col == 0 else approved) + 'px'
            left = round(record['box']['x']) - 5
            top = round(record['box']['y']) - 5
        else:
            left, top = 0, 0
        y = 37 + i * 72
        draw.text((x, y), name + ' · ' + (old if col == 0 else approved) + ' px', font=font, fill='#333333')
        with Image.open(directory / (filename + '.png')) as im:
            sheet.paste(im.crop((left, top, left + min(im.width, 286), top + 44)), (x, y + 22))
sheet.save(root / 'corner-comparison.png')
