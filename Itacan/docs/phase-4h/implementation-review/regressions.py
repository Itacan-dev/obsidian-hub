"""Run the retained regression suite and keep this phase's transcripts."""
from pathlib import Path
here=Path(__file__).resolve().parent
suite=(here.parents[1]/'phase-4g/implementation-review/regressions.py').read_text('utf8')
start=suite.index("    if name=='lab' and result.returncode==0:")
suite=suite[:start]+suite[suite.index('    print(name',start):]
exec(compile(suite,str(here/'regressions.py'),'exec'))
