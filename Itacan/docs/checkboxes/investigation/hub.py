"""Run from Itacan. Reuse the offscreen Hub test host with its Tasks seed and a shorter observer."""
from pathlib import Path
import sys
here = Path(__file__).resolve().parent
reference = here.parents[1] / 'tasks-refinement' / 'prototype'
# Keep the original hosts and evidence read-only. Only point the run's output here.
base = (reference / 'capture.py').read_text('utf8').split("mode=next(")[0]
base = base.replace('here / scheme', "here / ('hub-' + scheme)")
setup = (reference.parents[1]/'files-refinement/prototype/capture.py').read_text('utf8').split("exec(compile(driver,'disposable-native-host'")[0]
exec(compile(setup.replace('here / scheme', "here / ('hub-' + scheme)"), 'host-setup', 'exec'))
exec(compile(base[base.index('driver=driver.replace'):], 'task-seed', 'exec'))
driver = driver.replace("(report/'seed.cjs.txt')", "(reference/'seed.cjs.txt')")
driver = driver.replace("(report/'native-tail.cjs.txt').read_text('utf8')", "(reference/'native-tail.cjs.txt').read_text('utf8').split(\"    await snap('home',ht);\")[0]+(report/'observer.cjs.txt').read_text('utf8')")
exec(compile(driver,'checkbox-host','exec'))
