"""Sample solid native artwork inside cropped production controls at device scale one."""
from collections import Counter
import csv
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent

def luminance(rgb):
    channels = [v / 255 for v in rgb]
    linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in channels]
    return sum(a * b for a, b in zip(linear, (.2126, .7152, .0722)))

def contrast(a, b):
    low, high = sorted([luminance(a), luminance(b)])
    return round((high + .05) / (low + .05), 3)

rows = []
for scheme in ['light', 'dark']:
    dest = root / 'raw/standalone' / scheme
    for part in ['date', 'time', 'select']:
        im = Image.open(dest / (part + '-value.png')).convert('RGB')
        w, h = im.size
        pixels = Counter(im.crop((w - 32, 6, w - 3, h - 6)).getdata())
        backing = pixels.most_common(1)[0][0]
        ink = max((c for c in pixels if pixels[c] >= 3), key=lambda c: contrast(c, backing))
        rows.append((scheme, part + ' indicator core', 'field', ink, backing, contrast(ink, backing), pixels[ink]))
    for accent in ['Theme default', 'Blue']:
        for state in ['true', 'false']:
            im = Image.open(dest / ('checkbox-focus-' + accent + '-' + state + '.png')).convert('RGB')
            palette = Counter(im.getdata())
            outer, focus = [c for c, n in palette.most_common(2)]
            rest = Image.open(dest / ('checkbox-' + accent + '-' + state + '.png')).convert('RGB')
            fill = Counter(rest.getdata()).most_common(2)[1][0]
            for label, adj in [('outer panel', outer), ('interior fill', fill)]:
                rows.append((scheme, accent + ' checkbox focus, checked=' + state, label, focus, adj, contrast(focus, adj), palette[focus]))

with (root / 'native-paint.csv').open('w', encoding='utf8', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(['scheme', 'part', 'adjacent', 'core RGB', 'background RGB', 'ratio', 'core pixels'])
    writer.writerows(rows)
