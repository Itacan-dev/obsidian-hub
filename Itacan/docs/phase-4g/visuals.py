"""Make one-to-one crops of captured browser pixels. Run from Itacan."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
raw = root / 'raw'

def read(path):
    return json.loads(path.read_text(encoding='utf8'))

def at(samples, view):
    return next(s for s in samples if s['view'] == view)

def field(sample, name):
    return next(c for c in sample['controls'] if (c.get('axName') or c['name']) == name)['box']

def crop(directory, filename, x, y, width, height):
    with Image.open(directory / filename) as im:
        x, y = round(x), round(y)
        return im.convert('RGB').crop((x, y, x + width, y + height))

def font(size):
    try:
        return ImageFont.truetype('segoeui.ttf', size)
    except OSError:
        return ImageFont.load_default(size=size)

for scheme in ('light', 'dark'):
    shell = raw / ('native-' + scheme)
    window = raw / ('windows-' + scheme)
    standalone = raw / 'standalone' / scheme
    s = read(standalone / 'observations.json')['samples']
    h = read(window / 'prototype-windows.json')
    project = at(read(shell / 'prototype.json')['samples'], 'Project')
    bar = project['groups'][0]['group']['box']
    hub_title = field(at(h, 'Task editing'), 'Complete task: Task')
    hub_date = field(at(h, 'Task Add start date'), 'Start date')
    title = field(at(s, 'Task editor'), 'Task complete')
    with Image.open(standalone / 'Task editor.png') as dialog:
        dx, dy = [(size - actual) / 2 for size, actual in zip((1440, 900), dialog.size)]

    canvas = Image.new('RGB', (930, 418), '#f2f1ed' if scheme == 'light' else '#242424')
    draw = ImageDraw.Draw(canvas)
    ink = '#292824' if scheme == 'light' else '#e3e1dc'
    mute = '#55544f' if scheme == 'light' else '#b6b4af'
    def label(x, y, text, size=14):
        draw.text((x, y), text, font=font(size), fill=ink if size > 15 else mute)
    label(18, 8, 'Obsidian Hub', 22)
    label(475, 8, 'Itacan  /  Classic ' + scheme.title(), 22)
    label(18, 45, 'Project toolbar and search')
    label(475, 45, 'Workspace scope and focused search')
    canvas.paste(crop(shell, 'hub-project.png', bar[0]+98, bar[1], 437, 45), (18, 69))
    canvas.paste(crop(standalone, 'Project search 1440.png', 0, 0, 437, 45), (475, 69))
    label(18, 131, 'Task completion and editable title')
    label(475, 131, 'Task completion and editable title')
    canvas.paste(crop(window, 'hub-task.png', hub_title[0]-7, hub_title[1]-19, 437, 51), (18, 155))
    canvas.paste(crop(standalone, 'Task editor.png', title[0]-dx-7, title[1]-dy-19, 437, 51), (475, 155))
    label(18, 222, 'Start date and unavailable time')
    label(475, 222, 'Start date and unavailable time')
    canvas.paste(crop(window, 'hub-dates.png', hub_date[0]-4, hub_date[1]-5, 429, 48), (18, 248))
    canvas.paste(crop(standalone, 'Task Start date.png', 6, 8, 437, 74), (475, 240))
    label(18, 325, 'Standalone seam trial  /  scope focused')
    label(475, 325, 'Standalone seam trial  /  input focused')
    canvas.paste(crop(standalone, 'Preview scope focus.png', 0, 0, 437, 45), (18, 349))
    canvas.paste(crop(standalone, 'Preview search focus.png', 0, 0, 437, 45), (475, 349))
    canvas.save(root / ('classic-' + scheme + '.png'))
