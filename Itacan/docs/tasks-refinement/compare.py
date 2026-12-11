"""Make review sheets from retained PNGs. Only the pixel loupe enlarges a crop."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

BASE = Path(__file__).resolve().parent
OUT = BASE / 'comparisons'
OUT.mkdir(exist_ok=True)
THEMES = ['light', 'dark']
NAVY, TEXT, CANVAS = '#18243c', '#f7f9ff', '#e3e8ef'


def font(size, bold=False):
    for name in (['segoeuib.ttf', 'DejaVuSans-Bold.ttf'] if bold else ['segoeui.ttf', 'DejaVuSans.ttf']):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def read(theme, name):
    return Image.open(BASE / 'standalone' / (theme + '-' + name + '.png')).convert('RGB')


def hub(theme, name, part=None):
    root = BASE / 'prototype' / theme
    rec = json.loads((root / 'observations.json').read_text(encoding='utf-8-sig'))['measurements'][name]
    box = rec['rect'] if not part else rec['parts'][part]['rect']
    return cut(Image.open(root / (name + '.png')).convert('RGB'), box)


def cut(im, box):
    x, y, w, h = (int(n + .5) for n in box)
    assert min(x, y, w, h) >= 0 and x+w <= im.width and y+h <= im.height, box
    return im.crop((x, y, x+w, y+h))


def sheet(name, title, rows, heads=('Obsidian  /  Hub', 'Itacan  /  standalone'), scale='1:1'):
    gap = 16
    widths = [max(col.width for col in columns) for columns in zip(*(pair for label, *pair in rows))]
    heights = [max(im.height for im in images) for label, *images in rows]
    W = sum(widths) + gap * (len(widths)+1)
    H = 74 + sum(h+51 for h in heights)
    dest = Image.new('RGB', (W, H), CANVAS)
    pen = ImageDraw.Draw(dest)
    pen.rectangle((0, 0, W, 73), fill=NAVY)
    pen.text((gap, 9), title, font=font(19, True), fill=TEXT)
    pen.text((W-gap, 11), scale, font=font(16, True), fill='#c1d9ff', anchor='ra')
    x = gap
    for head, width in zip(heads, widths):
        pen.text((x, 43), head, font=font(15, True), fill='#c1d9ff')
        x += width + gap
    y = 74
    for (label, *images), height in zip(rows, heights):
        pen.text((gap, y+7), label, font=font(14, True), fill=NAVY)
        x = gap
        for im, width in zip(images, widths):
            dest.paste(im, (x, y+35))
            x += width + gap
        y += height+51
    dest.save(OUT / (name+'.png'))


def pair(name, title, left, right, themes=THEMES, extra=''):
    sheet(name, title, [(t.capitalize(), hub(t+extra, left), read(t, right)) for t in themes])


pair('panels', '01    Home Tasks     /     In Plan, Should and unmarked', 'home', 'in-plan')
pair('plan', '02    Compact Plan     /     live execution', 'plan', 'plan')
pair('groups', '03    Home     /     workspace grouping', 'home-grouped', 'workspace-groups')
pair('add', '04    Add task     /     empty draft', 'add', 'add')
pair('edit', '05    Edit task     /     checklist open', 'edit', 'edit-steps')
pair('importance', '06    Importance     /     configured', 'edit-necessity', 'importance')
pair('dates', '07    Due     /     native date and time', 'edit-due', 'dates')
pair('enlarged', '08    Home     /     620 x 710, 19 px preference and Extra large', 'home-narrow', 'constrained', extra='-large')
pair('editor-small', '09    Due     /     constrained editor', 'due-narrow', 'date-constrained', extra='-large')
sheet('workspaces', '10    Local Tasks     /     relative locations',
      [(t.capitalize()+'   /   '+k.capitalize(), hub(t, k), read(t, k)) for t in THEMES for k in ('project','resource')])
sheet('desk', '11    Document desk     /     Tasks at 564 rail',
      [(t.capitalize(), hub(t,'desk','project-panel project-tasks'), cut(read(t,'desk'), (12,655,540,228))) for t in THEMES])
sheet('steps', '12    Ordinary row     /     checklist open',
      [(t.capitalize(), hub(t,'home-steps','home-task-row hub-planned-task-row has-description'), read(t,'pointer-step')) for t in THEMES])
sheet('minimum', '13    Itacan desk     /     title and deadline collision',
      [(t.capitalize(), *[read(t,k) for k in ['minimum-standard','minimum-first','half-first','half-standard']]) for t in THEMES],
      ['170   /   Standard','170   /   XL','204   /   XL','282   /   Standard'])

# Fixed local 28 x 28 samples around actual check centers, including focus paint.
def pixels(theme, name, state, hub_side):
    if hub_side:
        root = BASE / 'prototype' / theme
        measure = json.loads((root / 'observations.json').read_text(encoding='utf-8-sig'))['measurements'][name]
        el = {'Done':'home-task-checkbox checked', 'Step':'INPUT'}.get(state,'home-task-checkbox')
        x,y,w,h = measure['parts'][el]['rect']
        im = Image.open(root / (name+'.png')).convert('RGB')
        x, y = x+w/2, y+h/2
    else:
        im = read(theme, name)
        x,y = {'Rest':(39,72), 'Step':(77,93)}.get(state,(24,20))
    return cut(im, (x-14, y-14, 28, 28)).resize((140,140), Image.Resampling.NEAREST)


states = ['Rest','Hover','Focus','Done','Step']
samples = []
for t in THEMES:
    for label, names, side in [
        ('Hub', ['home','check-hover','check-focus','home-checked','home-steps'], True),
        ('Itacan', ['home','pointer-check','key-check','completed','pointer-step'], False)]:
        samples.append((t.capitalize()+'   /   '+label, *[pixels(t,n,k,side) for k,n in zip(states,names)]))
sheet('checks', '14    Checkboxes     /     unfiltered pixel detail', samples, states, '5x')
