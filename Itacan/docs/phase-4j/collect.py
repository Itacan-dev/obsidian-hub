"""Reuse the phase 4I host gate and disposable standalone seed at the approved baseline."""
import json
import subprocess
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
app = here.parents[1]
phase = here.parent / "phase-4i"
baseline = "36393a95a71f28d74fa26aa547e0938a5785e4b5"
tree = subprocess.check_output(["git","rev-parse","HEAD:Itacan/renderer"], cwd=app, text=True).strip()
assert tree == "966a98bc4990b77aa4d1f9d800493f2983b938ad"
subprocess.run(["git","diff","--quiet",baseline,"--",":/",":(top,exclude)Itacan/docs/phase-4j/**"],cwd=app,check=True)
mode = sys.argv[1]
if mode == "standalone":
    source = (here.parent / "phase-4h/implementation-review/review.py").read_text("utf8")
    source = source.replace("app=here.parents[2]", "app=here.parents[1]")
    anchor = 'source=seed.read_text(\'utf8\')'
    source = source.replace(anchor, anchor + "\nsource=source.replace(\"if (process.argv.includes('--icons')) {\", \"{\", 1)")
    sys.argv = ["review.py", "after", str(app), "standalone"]
else:
    assert mode in ("light", "dark")
    source = (phase / "collect.py").read_text("utf8")
    source = source[source.index("import json"):source.index("assert git(")] + source[source.index("if sys.argv[1]"): ]
    source = source[:source.index("        assert result.get")] + """        assert result["runs"] and result["project"]
        destination.mkdir(exist_ok=True)
        for filename in ("observations.json", "host-native.json"):
            shutil.copyfile(output/filename, destination/filename)
        for image in output.glob("plan-*.png"):
            shutil.copyfile(image, destination/image.name)
    finally:
        stage.cleanup()
"""
exec(compile(source, "disposable-fixture", "exec"))
