"""Use the existing production regression runner with this review's output directory."""
from pathlib import Path
here=Path(__file__).resolve().parent
driver=here.parents[1]/'phase-4g/implementation-review/regressions.py'
exec(compile(driver.read_text('utf8'),str(driver),'exec'))
