"""Make labeled, unscaled excerpts from the actual Phase 5 captures."""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

here = Path(__file__).resolve().parent
hub = json.loads((here / "hub-light/observations.json").read_text())
standalone = json.loads((here / "standalone-light/observations.json").read_text())
font = ImageFont.load_default(size=17)


def compare(filename, excerpts):
    pieces = []
    for label, source, bounds in excerpts:
        with Image.open(here / source) as image:
            left, top, right, bottom = map(round, bounds)
            assert 0 <= left < right <= image.width and 0 <= top < bottom <= image.height
            pieces.append((label, image.convert("RGB").crop((left, top, right, bottom))))
    sheet = Image.new("RGB", (max(part.width for _, part in pieces),
                              sum(32 + part.height for _, part in pieces)), "white")
    draw = ImageDraw.Draw(sheet)
    y = 0
    for label, part in pieces:
        draw.text((8, y+5), label, fill="#202020", font=font)
        sheet.paste(part, (0, y+32))
        y += 32 + part.height
    sheet.save(here / filename)


def region(view, prefix):
    return next(row["box"] for row in standalone[view]["regions"]
                if row["region"].startswith(prefix))


trigger = hub["project"]["box"]
preview = hub["expanded-files"]["box"]
files = region("project", "files panel")
compare("detail-headers.png", [
    ("Hub | Project | compact Files and Tasks", "hub-light/project.png",
     (28, trigger["top"]-14, 1410, trigger["bottom"]+17)),
    ("Hub | same Project | expanded Files with panel tabs and persistent actions", "hub-light/expanded-files.png",
     (28, preview["top"]-62, 1410, preview["top"]+13)),
    ("Itacan | Project | compact Files and Tasks", "standalone-light/project.png",
     (28, files["top"]-4, 1410, files["top"]+74)),
])

project_card = hub["home-collections"]["box"]
collection = region("home-collections", "home-section")
compare("detail-collections.png", [
    ("Hub | compact Projects above the Resource strip", "hub-light/home-collections.png",
     (30, project_card["top"]-49, 938, min(850, project_card["bottom"]+215))),
    ("Itacan | compact Projects above the Resource strip", "standalone-light/home-collections.png",
     (28, collection["top"]-4, 938, collection["bottom"]+2)),
])

quick_hub = hub["quick-add"]["box"]
quick_app = region("quick-add", "dialog")
compare("detail-windows.png", [
    ("Hub | Quick Add", "hub-light/quick-add.png",
     (quick_hub["left"]-2, quick_hub["top"]-2, quick_hub["right"]+2, quick_hub["bottom"]+2)),
    ("Itacan | Quick Add", "standalone-light/quick-add.png",
     (quick_app["left"]-2, quick_app["top"]-2, quick_app["right"]+2, quick_app["bottom"]+2)),
])
