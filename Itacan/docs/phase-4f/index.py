"""Index and compare the Phase 4F captures. Run after the three collection modes."""
import csv
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE.parents[1]
ROOT = APP.parent
HUB = ROOT / ".obsidian/plugins/hub-project-menu"


def read(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"))


def write(name, records):
    with (HERE / name).open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=records[0])
        writer.writeheader()
        writer.writerows(records)


def owners(app, names, style=False):
    result = []
    for name in names.split(";"):
        if name == "-":
            continue
        if name in ("host", "view-host"):
            result.append("Installed Obsidian host CSS" if style else "Installed Obsidian workspace / Modal")
            continue
        if app == "hub":
            path = {"HOME": ROOT / "System/Dashboards/Home/view.js", "HOMECSS": ROOT / "System/Dashboards/Home/view.css",
                    "PLUGIN": HUB / "plugin.js", "plugin": HUB / "styles.css"}.get(name, HUB / "lib/ui" / (name + ".js"))
        else:
            path = APP / "renderer" / (("ui/shared" if name == "shared" else name) + (".css" if style else ".js"))
        if not path.is_file():
            raise ValueError(f"Unknown source owner {path}")
        result.append(path.relative_to(ROOT).as_posix())
    return " + ".join(result)


def matches(row, pattern):
    if " => " in pattern:
        parent, pattern = pattern.split(" => ",1)
        if not re.search(parent,row["ancestry"][0],re.I):
            return False
    return any(re.search(pattern, value, re.I) for value in [row["element"],row["ancestry"][0],
               row["aria"],row["label"],row["title"]] if value)


hub = read("prototype.json")
windows = read("prototype-windows.json")
runs = {"hub": [("Hub dark", "mounted production", s) for s in hub["samples"]] +
               [("Hub dark", "isolated host window", s) for s in windows if s["mounted"]],
        "standalone": [(theme, "mounted production", s) for theme in ["dark","light"]
                       for s in read("standalone-"+theme+".json")["samples"]]}
with (HERE / "families.tsv").open(encoding="utf-8") as file:
    families = list(csv.DictReader(file, delimiter="\t"))


def composition(row):
    icons = row["icons"]
    if len(icons)>1:
        return "multiple icons + label" if row["label"] else "icons"
    if icons and not row["label"]:
        return "icon only"
    if icons and row["direction"] == "column":
        return "stacked icon and label"
    if icons and row["textRects"]:
        return "trailing icon" if icons[0]["rect"][0] > row["textRects"][0][0] else "leading icon"
    return "text" if row["label"] else "CSS/host affordance"


def appearance(row, app, kind):
    el = row["element"]
    if row["destructive"] or ".mod-warning" in el:
        return "filled destructive confirmation"
    if ".primary" in el or ".mod-cta" in el:
        return "filled principal"
    if "hub-task-remove" in el:
        return "destructive foreground on ordinary surface"
    if kind in {"content","selection","navigation","menu","data","external"}:
        return kind + " (feature or host treatment)"
    if row["background"] == "rgba(0, 0, 0, 0)":
        return "transparent supporting control"
    return "ordinary surface"


def render_row(row, sample, app, family):
    el = row["element"]
    name = row["aria"] or row["label"] or row["title"]
    ax = sample.get("ax", [])
    if app == "hub":
        ax = [{"name":n,"role":r} for r,n in sample.get("axButtons",[])] or (hub.get("homeAX",[]) if sample["view"]=="Home" else [])
    ax_match = [n for n in ax if n["name"] and n["name"] == name]
    kind = family["classification"]
    size = ("row/object" if kind in {"content","data"} else "compact" if kind=="compact" else
            "tile" if kind=="tile" else "specialized" if kind in {"external","menu","selection","navigation","disclosure"} or
            family["family"] in {"Document save","Quick Add file attachment","File column sort"} else "ordinary command" if app=="standalone" else "Hub feature/host size")
    paint = appearance(row,app,kind)
    if row["disabled"]:
        prominence = "subdued / inactive"
    elif paint.startswith("filled"):
        prominence = "high, filled commitment"
    elif row["pressed"]=="true" or row["selected"]=="true" or row["current"]:
        prominence = "current or selected within group"
    elif paint.startswith("destructive foreground"):
        prominence = "routine entry with a colored warning label"
    elif row["background"]=="rgba(0, 0, 0, 0)":
        prominence = "low, transparent at captured state"
    else:
        prominence = "ordinary outlined or surfaced control"
    if app=="hub":
        type_role = "host / feature typography"
    elif ".type-meta" in el:
        type_role = "metadata"
    elif ".type-body" in el or kind=="menu" or row["role"]=="option" or "picker-list" in row["ancestry"][0]:
        type_role = "body / actionable content"
    elif kind in {"content","data"}:
        type_role = "feature content"
    else:
        type_role = "control"
    return dict(operation=name, element=row["element"],group=row["ancestry"][0],appearance=paint,
                prominence=prominence,size_family=size,typography_role=type_role,
                composition=composition(row),font=row["font"],padding=row["padding"],internal_gap=row["gap"],
                minimum=" × ".join(row["minimum"]),target=" × ".join(map(str,row["rect"][2:])),
                icon_viewports=" + ".join((i["role"] or "host/icon")+" "+" × ".join(map(str,i["rect"][2:])) for i in row["icons"]),
                border=row["border"],radius=row["radius"],surface=row["background"],foreground=row["color"],opacity=row["opacity"],
                target_before_pseudo=row["before"].get("background"),state=", ".join(k for k in ["disabled","hover","active","focus","destructive"] if row[k]) or "rest",
                pressed=row["pressed"],selected=row["selected"],expanded=row["expanded"],current=row["current"],busy=row["busy"],
                accessible_name=name if ax_match else "",name_evidence=("AX role/name present in sample" if ax_match else "DOM hint only" if name else "unresolved"),
                tooltip=row["title"] or ("Hub data-tooltip-position="+str(row["tooltipPosition"]) if row.get("tooltipPosition") else ""),
                group_gap=row["group"]["gap"],group_columns=row["group"]["columns"])


fields = list(render_row(runs["standalone"][0][2]["controls"][0],runs["standalone"][0][2],"standalone",families[0]))
inventory = {"standalone":[], "hub":[]}
ownership = []
for family in families:
    entry = {"family":family["family"],"classification":family["classification"]}
    for app in inventory:
        view = family[app+"_view"]
        owner = owners(app,family[app+"_owner"])
        style = owners(app,family[app+"_style"],True)
        entry[app+"_construction"] = owner
        entry[app+"_style"] = style
        if app=="standalone" and style and "ui/shared.css" not in style:
            entry[app+"_style"] = owners(app,"shared",True)+" + "+style
        if view in {"absent","source"}:
            records = [("", "source only" if view=="source" else "absent counterpart in scoped comparison", {})]
        else:
            records = [(theme,method,render_row(r,s,app,family)) for theme,method,s in runs[app] if s["view"]==view
                       for r in s["controls"] if matches(r,family[app+"_match"])]
            if not records and app=="hub" and view in {"Desk","Planner","Oath setup"}:
                records = [("", "source only; consumer not exposed by this fixture state", {})]
            if not records:
                raise ValueError((app,family["family"],view,family[app+"_match"]))
        for theme,method,data in records:
            inventory[app].append(dict(family=family["family"],classification=family["classification"],view=view,theme=theme,
               evidence=method,construction=owner,style=entry[app+"_style"],**{k:data.get(k,"") for k in fields},
               equivalents_and_exceptions=family["relationship"]))
    ownership.append(dict(**entry,relationship=family["relationship"]))
write("prototype-inventory.csv",inventory["hub"])
write("standalone-inventory.csv",inventory["standalone"])
write("ownership.csv",ownership)

# Source candidates supplement the reviewed family index, including unmounted features.
source = []
for app, dirs in [("standalone",[APP/"renderer"]),("hub",[HUB/"lib/ui",HUB/"plugin.js",ROOT/"System/Dashboards",HUB/"styles.css"])]:
    for folder in dirs:
        for path in sorted(folder.rglob("*")) if folder.is_dir() else [folder]:
            if path.suffix not in {".js",".css",".html"}:
                continue
            for line,text in enumerate(path.read_text(encoding="utf-8-sig").splitlines(),1):
                if re.search(r"""\b(?:button\s*\(|createIconAction\s*\(|hubCreateIconAction\s*\(|setButtonText\s*\(|addButton\s*\(|(?:createEl|createElement|el)\(\s*['"]button['"]|role\s*[:=]\s*['"]button['"]|<button\b)|(?:\.button|\.hub-button|\bbutton\b)[^{]*\{""",text,re.I):
                    source.append(dict(app=app,source=path.relative_to(ROOT).as_posix(),line=line,category="CSS candidate" if path.suffix==".css" else "markup or call-site candidate",excerpt=text.strip()[:360]))
write("source-sites.csv",source)

# Explicit pairings prevent coincident labels or unrelated creation flows being joined.
pairs = [
 ("Navigation","Home","Home","Home","Home"),("Workspaces","Home","Workspace","Home","Workspace"),("Presets","Home","Presets","Home","Presets"),
 ("Add task","Home","Add task","Home","Add task"),("New project","Home","New project","Home","New project"),
 ("Return to today","Calendar week away","Back to today","Home","Today"),("Finish plan","Home","Finish Plan","Home","Finish plan"),
 ("File sort","Project","Sort by","Project","Sort by"),
 ("Rail visibility","Desk","Close folder bar","Desk","Hide workspace rail"),("Tab close","Desk","Close","Desk","Close Western sampling"),
 ("Quick Add access","Home","Quick Add","Home","Quick Add"),("Settings access","Home","Settings","Home","Settings"),
 ("Task properties","Task editing","Set importance","Task editor","Set importance"),("Open delete confirmation","Task editing","Delete task","Task editor","Delete task"),
 ("Task cancel","Task editing","Cancel","Task editor","Cancel"),("Task save","Task editing","Save","Task editor","Save"),
 ("Cancel confirmation","Confirmation","Cancel","Destructive confirmation","Cancel"),("Confirm destructive operation","Confirmation","Remove","Destructive confirmation","Delete"),
 ("Quick Add destination","Quick Add","Create note...","Quick Add","Create note…"),("Choose files","Quick Add","Choose files","Quick Add","Choose files"),
 ("Clear capture","Quick Add","Clear","Quick Add","Clear"),("Send to Inbox","Quick Add","Send to Inbox","Quick Add","Send to Inbox"),
 ("Save progress","Log progress","Save progress","Log progress","Save progress")]
paired=[]
def resolve(app,view,name):
    theme,method,s = next(x for x in runs[app] if x[2]["view"]==view)
    candidates=[r for r in s["controls"] if name in (r["aria"],r["label"],r["title"])]
    if not candidates:
        candidates=[r for r in s["controls"] if r["aria"].startswith(name)]
    if len(candidates)!=1:
        raise ValueError((app,view,name,len(candidates)))
    return method,s,candidates[0]

for operation,hview,hname,sview,sname in pairs:
    result={"operation":operation}
    for app,view,name in [("hub",hview,hname),("standalone",sview,sname)]:
        method,s,r=resolve(app,view,name)
        for k,v in dict(view=view,method=method,label=name,width=r["rect"][2],height=r["rect"][3],minimum=r["minimum"],
            padding=r["padding"],gap=r["gap"],group_gap=r["group"]["gap"],fg=r["color"],bg=r["background"],border=r["border"],
            svg=[i["rect"][2:] for i in r["icons"]],disabled=r["disabled"],hover=r["hover"],dpr=s["dpr"],viewport=s["viewport"]).items():
            result[app+"_"+k]=v
    paired.append(result)
write("paired-measurements.csv",paired)
