"""Crop native device-scale Electron captures. Run after the production button review."""
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
font = ImageFont.load_default()


def crop(directory, name):
    metadata = json.loads((directory / 'measurements.json').read_text(encoding='utf-8'))
    rect = metadata['captures'][name]
    with Image.open(directory / (name + '.png')) as source:
        return source.crop((math.floor(rect['x']), math.floor(rect['y']),
                            math.ceil(rect['x'] + rect['width']), math.ceil(rect['y'] + rect['height']))).convert('RGB')


def sheet(filename, rows):
    label_height, pad = 22, 10
    width = max(sum(image.width for image in images) + pad * (len(images) + 1) for _, images in rows)
    height = sum(label_height + max(image.height for image in images) + pad for _, images in rows)
    canvas = Image.new('RGB', (width, height), '#202428')
    pen = ImageDraw.Draw(canvas)
    y = 0
    for label, images in rows:
        pen.text((pad, y + 3), label, fill='white', font=font)
        x = pad
        for image in images:
            canvas.paste(image, (x, y + label_height))
            x += image.width + pad
        y += label_height + max(image.height for image in images) + pad
    canvas.save(root / filename)


def state_images(directory, names):
    return [Image.open(directory / ('state-' + name + '.png')).convert('RGB') for name in names]


dark = root / 'implemented' / 'dark'
sheet('button-consumers.png', [(title, [crop(dark, key)]) for title, key in [
    ('Task editor', 'task'), ('Final confirmation', 'confirmation'), ('Quick Add destinations', 'quick-add')]])
sheet('footer-comparison.png', [(name, [crop(root / side / 'light', 'task')]) for side, name in [
    ('before', 'Investigation build'), ('implemented', 'Implemented')]])
sheet('interaction-comparison.png', [
    (f'{theme.capitalize()} | {side} | ordinary, hover + focus, pointer held, Space held, quiet, entry, primary focus / hold, danger focus / hold',
     state_images(root / side / theme, ['ordinary', 'ordinary-hover-focus', 'ordinary-pointer-held',
                  'ordinary-space-focus', 'quiet', 'entry', 'primary-focus', 'primary-space-focus', 'danger-focus', 'danger-held-focus']))
    for theme in ['light', 'dark'] for side in ['before', 'implemented']])
