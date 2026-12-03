"""Validate captured evidence and assemble the paused Plan frame sheet."""
import csv
import json
from pathlib import Path
from PIL import Image, ImageDraw

here = Path(__file__).resolve().parent
load = lambda file: json.loads((here / file).read_text("utf8"))
hashes = load("../phase-4i/implementation-review/verification/release.json")["served"]
rows = []
for theme in ("light", "dark"):
    hub = load(f"hub-{theme}/observations.json")
    standalone = load(f"standalone-{theme}.json")
    assert standalone["identity"]["served"] == hashes
    assert standalone["freshProcess"]["motion"] == "Reduced"
    assert standalone["freshProcess"]["pid"] != standalone["identity"]["pid"]
    assert len(standalone["traces"]) == 11 and len(standalone["cases"]) == 4
    for case in standalone["cases"]:
        assert case["before"] == case["restored"]
        trial = case["isolatedTrial"]
        reduced = case["root"]["motion"] == "Reduced"
        assert abs(float(trial["transition"][:-1]) - (.00001 if reduced else .2)) < .000001
        assert trial["count"] == "3" and trial["waapi"]["duration"] == 240
        assert case["scrollTrial"]["settled"] == case["scrollTrial"]["instant"] == 200
    assert standalone["liveAppChange"]["after"]["phase"] == "running"
    assert standalone["liveAppChange"]["after"]["setting"] == "Reduced"
    assert standalone["folderOrder"]["initial"] == standalone["folderOrder"]["last"]
    assert hub["realResize"]["copies"] == hub["navigation"]["visibleMoving"] == 0
    assert hub["beforeChange"] and not hub["mediaChange"][-1]["moving"]
    assert hub["isolatedReorder"]["reduce"]["atDrop"]["effects"] == 0
    assert len(hub["isolatedReorder"]["reduce"]["saves"]) == 1
    for run in hub["runs"]:
        frames = run["frames"]
        last = frames[-1]
        assert not last["moving"] and last["copies"] == 0
        if run["media"]:
            assert not any(f["moving"] for f in frames)
        first_settled = next(f for f in frames[1:] if not f["moving"])
        rows.append([theme,run["name"],run["command"],run["interrupt"],run["media"],len(frames),
                     first_settled["ms"],last["focus"],last["pageScroll"],last["bodyMounted"]])
with (here/"panel-timing.csv").open("w",encoding="utf8",newline="") as stream:
    writer=csv.writer(stream,lineterminator="\n")
    writer.writerow(["scheme","panel","action","interruption","OS Reduced","samples","first sample outside moving state (ms from activation probe)","final focus","final page scroll","original body witness still mounted"])
    writer.writerows(rows)

output = Image.new("RGB",(900,5*225),"white")
draw = ImageDraw.Draw(output)
for i,ms in enumerate((0,55,110,165,218)):
    with Image.open(here / f"hub-light/plan-{ms}.png") as source:
        sample = source.convert("RGB")
        sample.thumbnail((900,195), Image.Resampling.LANCZOS)
        assert len(sample.getcolors(1000000)) > 12
        draw.text((12,i*225+3),f"{ms} ms   |   Hub Plan expansion",fill="black")
        output.paste(sample,(0,i*225+23))
output.save(here/"plan-sequence.png")
print(f"Verified {len(rows)} panel traces, 22 standalone interactions, eight preference cases and two fresh-process reopenings.")
