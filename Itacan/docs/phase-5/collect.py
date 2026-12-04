"""Reuse the pinned production fixtures with the Phase 5 actions and source gate."""
import argparse
import os
import subprocess
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
app = here.parents[1]
baseline = '5063120cb5740080d058a9c97479fb35ee144a4f'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('host', choices=['hub', 'standalone'])
request = parser.parse_args()
subprocess.run(
    ['git', 'diff', '--quiet', baseline, '--', ':/', ':(top,exclude)Itacan/docs/phase-5/**'],
    cwd=app, check=True,
)
if request.host == 'standalone':
    os.environ['REVIEW_SCHEME'] = 'light'
    driver = (here.parent / 'phase-4h/implementation-review/review.py').read_text('utf8')
    driver = driver.replace('app=here.parents[2]', 'app=here.parents[1]')
    sys.argv = ['review.py', 'after', str(app), 'standalone']
else:
    sys.argv = ['collect.py', 'light']
    driver = (here.parent / 'phase-4i/collect.py').read_text('utf8')
    # The source gate above supersedes the older commit check. Keep its host identity gate.
    start = driver.index('assert git(')
    driver = driver[:start] + driver[driver.index('if sys.argv[1]', start):]
    # Substitute this investigation's views for the old menu and tooltip assertions.
    driver = driver[:driver.index('        assert result.get')] + """        required = {
            'home', 'home-collections', 'project', 'project-constrained',
            'expanded-files', 'desk', 'resource', 'quick-add', 'inbox',
        }
        assert required <= result.keys(), required - result.keys()
        assert all((output / (name + '.png')).is_file() for name in required)
        destination.mkdir(exist_ok=True)
        for file in output.iterdir():
            if file.suffix in ('.png','.json'):
                shutil.copyfile(file,destination/file.name)
    finally:
        stage.cleanup()
"""
exec(compile(driver, 'retained-fixture', 'exec'))
