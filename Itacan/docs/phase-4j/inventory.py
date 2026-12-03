"""Index authored motion declarations, timing calls and scroll writes at the checked-out revision."""
import csv
import re
import subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
repo = here.parents[2]
plugin = ".obsidian/plugins/hub-project-menu/"
files = subprocess.check_output(["git", "ls-files", "-z", "--", "Itacan/renderer", "Itacan/main",
    "Itacan/contracts", "System/Dashboards", ".obsidian/snippets", plugin + "plugin.js",
    plugin + "styles.css", plugin + "lib"], cwd=repo).decode().split("\0")
pattern = re.compile(r"(?P<preference>prefers-reduced-motion|data-motion)|"
    r"(?P<completion>transitionend|animationend|\.onfinish\b|\.finished\s*(?:$|\.(?:catch|then|finally)))|"
    r"(?P<animation>\.animate\s*\(|@keyframes\b|(?<![\w-])(?:animation|transition)(?:-(?:duration|delay|behavior|property|timing-function|iteration-count))?\s*:|--hub-button-transition\s*:)|"
    r"(?P<scroll>\bscroll(?:To|IntoView|By)\s*\(|\bscroll(?:Top|Left)\s*[+\-]?=(?!=)|scroll-behavior\s*:|[\"']smooth[\"'])|"
    r"(?P<frame>\brequestAnimationFrame\s*\()|(?P<timer>\bset(?:Timeout|Interval)\s*\()")
rows = {"hub": [], "standalone": []}
for name in files:
    if not name or Path(name).suffix not in {".js", ".css", ".ts", ".cjs"}:
        continue
    if any(part in name for part in ("/tests/", "/assets/", "/managed/data/", "/node_modules/",
                                      "/sqlite-taskcore/", "/lib/athena/runtime.cjs")):
        continue
    source = (repo / name).read_text("utf8",errors="replace").splitlines()
    for i, line in enumerate(source):
        if line.lstrip().startswith(("//", "*", "/*")):
            continue
        for match in pattern.finditer(line):
            family = match.lastgroup
            detail = line.strip()
            if name.endswith(".css") and family != "preference" and not match.group().startswith("@"):
                context = "\n".join(source[max(0,i-24):i+1])
                pos = context.rfind(line) + match.start()
                prefix = context[:pos]
                selector = prefix.rsplit("{",1)[0].rsplit("}",1)[-1].rsplit("{",1)[-1]
                following = " ".join([line[match.start():],*source[i+1:i+9]])
                detail = " ".join(selector.split())[-200:]+" | "+" ".join(re.split(r"[;}]",following,1)[0].split())
            elif len(detail)<35 or detail.endswith(("(", "=", "=> {")):
                detail = " ".join(s.strip() for s in source[i:i+5])
            rows["standalone" if name.startswith("Itacan/") else "hub"].append(
                [name,i+1,family,detail[:420].rstrip()])
for product,sites in rows.items():
    with (here/(product+"-sites.csv")).open("w",encoding="utf8",newline="") as stream:
        writer=csv.writer(stream,lineterminator="\n")
        writer.writerow(["source","line","mechanism","declaration or execution context"])
        writer.writerows(sites)
    print(product,len(sites))
