"""Check retained evidence and create native-scale strips from the measured controls."""
import csv
import json
import math
import re
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
def read(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"))

def named(s, name):
    hits = [r for r in s["controls"] if name in (r["label"],r["aria"],r["title"])]
    if len(hits)!=1:
        raise ValueError((s["view"],name,len(hits)))
    return hits[0]

def rgb(value):
    match = re.fullmatch(r"rgb\((\d+), (\d+), (\d+)\)",value)
    if not match:
        raise ValueError(value)
    return list(map(int,match.groups()))

def luminance(color):
    channels = [v/255 for v in rgb(color)]
    values=[v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4 for v in channels]
    return sum(a*b for a,b in zip(values,[.2126,.7152,.0722]))

def ratio(a,b):
    low,high=sorted([luminance(a),luminance(b)])
    return (high+.05)/(low+.05)

def inspect(theme,s,r):
    # Only use known solid backing. Image and translucent layers require separate inspection.
    background = None
    for _,color,image,opacity in r["stack"]:
        if image or float(opacity)!=1 or color.startswith("rgba") and color!="rgba(0, 0, 0, 0)":
            break
        if color.startswith("rgb("):
            background=color
            break
    result=dict(theme=theme,view=s["view"],accent=s["settings"].get("accent"),control=r["aria"] or r["label"],
                disabled=r["disabled"],foreground=r["color"],effective_surface=background,focus=r["focus"],ratio=None,
                minimum=None,focus_ratio=None,focus_minimum=None,qualification="")
    if r["disabled"]:
        result["qualification"]="Inactive control; described separately"
    elif background:
        result["minimum"]=4.5 if r["label"] else 3
        result["ratio"]=round(ratio(r["color"],background),3)
        if r["focus"]:
            match=re.match(r"rgb\([^)]+\)",r["outline"])
            assert match and "solid 2px" in r["outline"] and r["offset"]=="-2px",r
            result["focus_minimum"]=3
            result["focus_ratio"]=round(ratio(match.group(),background),3)
    else:
        result["qualification"]="Effective background unresolved"
    return result

summary={}
ratios=[]
for scheme in ["light","dark"]:
    run=read("standalone-"+scheme+".json")
    samples={s["view"]:s for s in run["samples"]}
    assert len(samples)==len(run["samples"]) and all(c["passed"] for c in run["checks"])
    assert run["checks"][-1]["name"]=="No uncaught renderer errors"
    sizes={}
    for density in ["Comfortable","Compact"]:
        for size in ["Standard","Large","Extra large"]:
            for accent in ["Theme default","Blue"]:
                s=samples[f"Preferences {density} / {size} / {accent}"]
                assert all(s["settings"][k]==v for k,v in dict(density=density,textSize=size,accent=accent).items())
                assert s["viewport"]==[1440,900] and s["dpr"]==1
                add=named(s,"Add task"); previous=named(s,"Previous year"); following=named(s,"Next year")
                assert add["rect"][3]>=36 and add["padding"]=="6px 12px" and add["gap"]=="8px"
                assert previous["rect"][3]>=24 and previous["gap"]=="4px" and following["disabled"]
                assert add["icons"][0]["rect"][2:]==[16,16] and previous["icons"][0]["rect"][2:]==[14,14]
                assert len(add["textRects"])==1
                sizes[size]=[add["rect"][2:],previous["rect"][2:]]
                for r in [add,previous,following]: ratios.append(inspect(scheme,s,r))
    for title in ["Keyboard focus","Hover and keyboard focus","Pointer held","Space held with keyboard focus","Selected and hovered",
                  "Primary with keyboard focus","Destructive with keyboard focus","Primary hover","Destructive hover",
                  "Ordinary hover / Theme default","Ordinary hover / Blue"]:
        s=samples[title]; r=s["controls"][0]
        if "held" in title: assert r["active"] and r["focus"]
        if "keyboard focus" in title.lower(): assert r["focus"]
        if "hover" in title.lower(): assert r["hover"]
        if title=="Selected and hovered": assert r["pressed"]=="true"
        ratios.append(inspect(scheme,s,r))
    for view,name in [("Task editor","Delete task"),("Quick Add","Create note…"),("Quick Add with text","Create note…"),
                      ("Quick Add with text","Send to Inbox"),("Narrow task footer","Save"),("Task property actions","Apply")]:
        s=samples[view]; ratios.append(inspect(scheme,s,named(s,name)))
    assert named(samples["Quick Add"],"Create note…")["disabled"]
    assert not named(samples["Quick Add with text"],"Create note…")["disabled"]
    assert samples["Narrow task footer"]["viewport"]==[752,800]
    assert all(named(samples["Narrow task footer"],n)["padding"].endswith("16px") for n in ["Delete task","Cancel","Save"])
    summary[scheme]=dict(samples=len(samples),preference_combinations=12,interaction_assertions=run["checks"],sizes=sizes)
with (HERE/"contrast.csv").open("w",encoding="utf-8",newline="") as file:
    writer=csv.DictWriter(file,fieldnames=ratios[0]);writer.writeheader();writer.writerows(ratios)
summary["standalone_contrast"]={
    "readable_or_meaningful":sum(r["ratio"] is not None for r in ratios),
    "focus":sum(r["focus_ratio"] is not None for r in ratios),
    "exceptions":[r for r in ratios if r["ratio"] is not None and r["ratio"]<r["minimum"] or r["focus_ratio"] is not None and r["focus_ratio"]<3],
    "unresolved":sum(r["qualification"]=="Effective background unresolved" for r in ratios)}
hub=read("prototype.json");windows=read("prototype-windows.json")
assert all(s["mounted"] and s["controls"] for s in windows) and len(windows)==8
assert {s["view"] for s in hub["samples"]}>={"Home","Project","Resource","Desk","File menu","Calendar week away"}
assert all(s["dpr"]==1 and s["viewport"]==[1440,900] for s in [*hub["samples"],*windows])
summary["hub"]={"production_views":[s["view"] for s in hub["samples"]],"isolated_windows":[s["view"] for s in windows],
                "unavailable_dashboard_routes":hub.get("unavailable",[])}
reference = []
for view, names in [("Task editing", ["Delete task", "Cancel", "Save"]), ("Confirmation", ["Cancel", "Remove"])]:
    sample = next(s for s in windows if s["view"] == view)
    for name in names:
        row = named(sample, name)
        assert row["stack"][0][2:] == ["", "1"] and not row["disabled"]
        reference.append(dict(view=view, name=name, method="isolated host window", foreground=row["color"],
                              surface=row["background"], text_ratio=round(ratio(row["color"],row["background"]),3)))
summary["hub"]["reference_contrast"] = reference
(HERE/"verification.json").write_text(json.dumps(summary,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")

# Use whole, unscaled groups with a small surrounding inset. Captions are outside each crop.
dark=read("standalone-dark.json")["samples"]
def clip(source,view,png,names):
    s=next(s for s in source if s["view"]==view)
    rects=[named(s,n)["rect"] for n in names]
    x=min(r[0] for r in rects); y=min(r[1] for r in rects)
    right=max(r[0]+r[2] for r in rects); bottom=max(r[1]+r[3] for r in rects)
    with Image.open(HERE/png) as im:
        assert right<=im.width+1 and bottom<=im.height+1,(view,names)
        return im.crop((max(0,math.floor(x)-6),max(0,math.floor(y)-6),min(im.width,math.ceil(right)+6),min(im.height,math.ceil(bottom)+6))).convert("RGB")
dashboard=hub["samples"]
examples=[
 ("Task header",clip(dashboard,"Home","hub-home.png",["Group by","Add task","Expand Tasks"]),clip(dark,"Home","dark-home.png",["Add task"])),
 ("Files toolbar",clip(dashboard,"Project","hub-project.png",["Preview selected file","Sort by","Create item in selected folder","Expand Files"]),clip(dark,"Project","dark-project.png",["New note","New folder","Sort by"])),
 ("Task editor footer",clip(windows,"Task editing","hub-task.png",["Delete task","Cancel","Save"]),clip(dark,"Task editor","dark-task.png",["Delete task","Cancel","Save"])),
 ("Final confirmation",clip(windows,"Confirmation","hub-confirm.png",["Cancel","Remove"]),clip(dark,"Destructive confirmation","dark-confirm.png",["Cancel","Delete"])),
 ("Quick Add destinations, empty draft",clip(windows,"Quick Add","hub-quick-add.png",["Create task...","Create note...","Add to note..."]),clip(dark,"Quick Add","dark-quick-add.png",["Create task…","Create note…","Add to note…"]))]
width=max(im.width for _,a,b in examples for im in [a,b])+20
sheet=Image.new("RGB",(2*width+20,40+sum(36+max(a.height,b.height) for _,a,b in examples)), "#ffffff")
draw=ImageDraw.Draw(sheet);draw.text((10,8),"Obsidian Hub / dark",fill="black");draw.text((width+10,8),"Standalone / Classic Dark",fill="black")
y=32
for label,a,b in examples:
    draw.text((10,y),label,fill="black");y+=19;sheet.paste(a,(10,y));sheet.paste(b,(width+10,y));y+=max(a.height,b.height)+17
sheet.save(HERE/"native-scale.png")
