"""Use the existing seeded release fixture in the ordinary checkout."""
import os
import sys
from pathlib import Path
here = Path(__file__).resolve().parent
scenario = sys.argv[1]
assert scenario in ('flows','matrix','trials','hints','reader','corners')
if scenario=='reader':
    os.environ['REVIEW_SCHEME']='light'
sys.argv = ['review.py','after',str(here.parents[2]),scenario]
driver = here.parents[1]/'phase-4h/implementation-review/review.py'
exec(compile(driver.read_text('utf8'),str(driver),'exec'))
