"""Validate retained measurements and compose the two mounted references at native scale."""
import csv
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

out = Path(__file__).resolve().parent
app = out.parents[1]


def read(directory, filename):
    return json.loads((directory / filename).read_text(encoding="utf-8"))


def write_csv(name, rows):
    with (out / name).open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


pairs = []
preferences = []
for scheme in ("light", "dark"):
    hub = out / ("hub-" + scheme)
    standalone = out / ("standalone-" + scheme)
    host = read(hub, "observations.json")
    events = {step["label"]: step for step in host["events"]}
    assert "theme-" + scheme in host["scheme"]
    assert sum("mod-checked" in row[1] for row in host["sortMarkers"]) == 1
    assert events["Expansion hover"]["tooltip"]["text"] == "Expand Calendar"
    assert not events["Escape"]["surface"] and not events["Inbox sort Escape"]["surface"]
    runtime = read(hub, "host-native.json")
    assert runtime["zoom"] == 1 and runtime["plugin"] == "1.1.0"
    observed = read(standalone, "observations.json")
    cases = observed["samples"]
    for filename in ("observations.json", "placement.json", "hints.json"):
        identity = read(standalone, filename)["runtime"]
        assert Path(identity["source"]).resolve() == (app / "build/app").resolve()
        for asset, expected in identity["served"].items():
            data = (app / "build/app/public" / asset).read_bytes()
            assert hashlib.sha256(data).hexdigest() == expected
    for case, host_label, feature in (("project-context", "Project card context", "Project context"),
                                      ("dialog-sort", "Inbox sort", "Inbox sort order")):
        for host_type in ("Hub", "Standalone"):
            if host_type == "Hub":
                surface = events[host_label]["surface"]
                row = events[host_label]["rows"][0]
                w, h = (surface["rect"][key] for key in ("width", "height"))
                rw, rh = (row["rect"][key] for key in ("width", "height"))
                paint = surface["background"]
            else:
                surface = cases[case]["surface"]
                row = cases[case]["first"]
                w, h = surface["box"][2:]
                rw, rh = row["box"][2:]
                paint = surface["bg"]
            pairs.append(dict(feature=feature, scheme=scheme, app=host_type,
                              width=w, height=h, surface=paint, ink=surface["ink"],
                              boundary=surface["border"], radius=surface["radius"], shadow=surface["shadow"],
                              padding=surface["padding"], row_width=rw, row_height=rh,
                              row_padding=row["padding"], row_gap=row["gap"], row_font=row["font"]))
    matrix = observed["matrix"]
    assert len({(i["width"], i["density"], i["textSize"], i["accent"]) for i in matrix}) == 60
    for i in matrix:
        assert all(i[k] for k in ("focusVisible", "hover", "held", "hoverWhileFocused")) and not i["labelClipped"]
        assert min(i["rest"], i["hoverText"], i["heldText"]) >= 4.5
        assert min(i["focusContrast"], i["focusOnHover"]) >= 3
        assert i["right"] <= i["width"] and i["bottom"] <= (900 if i["width"] == 1440 else 650)
        preferences.append(dict(scheme=scheme, **i))
    placement = read(standalone, "placement.json")
    combined = placement["combined"]
    assert combined["lastVisible"] and combined["before"]["item"][3] > 1500
    assert combined["trial"]["item"][3] < 150 and combined["restored"]["focus"] != combined["before"]["focus"]
    short = placement["shortViewport"]
    assert short["end"]["visible"] and short["home"]["visible"]
    assert short["end"]["top"] > short["home"]["top"] and short["end"]["content"] > short["end"]["height"]
    assert (standalone / "long-preset.png").read_bytes() == (standalone / "long-preset-trial.png").read_bytes()
    assert placement["longPreset"]["before"] == placement["longPreset"]["trial"] == placement["longPreset"]["restored"]
    assert observed["dialogParent"] == "DIALOG" and len(observed["ax"]["Home"]) == 7
    if scheme == "light":
        assert len(observed["uia"]) == 6 and observed["uia"][0]["focus"]
    hints = {entry["label"]: entry for entry in read(standalone, "hints.json")["samples"]}
    tab = hints["Long document tab keyboard"]
    assert tab["focused"] and tab["width"] == tab["content"]
    assert hints["Open dialog rating hover"]["ax"][2] == "A few substantive advances"

write_csv("paired-measurements.csv", pairs)
write_csv("preference-contrast.csv", preferences)

# Labels and margins are editorial. Every pasted source pixel retains its native dimensions.
sheet = Image.new("RGB", (800, 640), "#ecebe8")
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype("segoeui.ttf", 16)
for col, (name, filename) in enumerate((("Hub · Project", "project-menu"), ("Standalone · Project", "project-context"),
                                       ("Hub · Inbox sort", "inbox-sort"), ("Standalone · Inbox sort", "dialog-sort"))):
    x = 14 + col * 197
    draw.text((x, 7), name, fill="#212121", font=font)
    for row, scheme in enumerate(("light", "dark")):
        source = "hub" if col % 2 == 0 else "standalone"
        with Image.open(out / (source + "-" + scheme) / (filename + ".png")) as crop:
            y = 52 + row * 305
            draw.text((x, y - 20), scheme.title(), fill="#444444", font=font)
            sheet.paste(crop.convert("RGB"), (x, y))
sheet.save(out / "comparison.png")
print(f"{len(pairs)} paired surface measurements and {len(preferences)} preference samples passed")