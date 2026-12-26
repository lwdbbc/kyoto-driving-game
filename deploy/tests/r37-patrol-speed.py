"""R37 high-speed patrol regression. R38 supersedes the old forced-capture
expectation with physical first-wave separation, second-wave pursuit and
actual voluntary brake/review. The stronger test retains no-overlap checks."""
import runpy
from pathlib import Path
runpy.run_path(str(Path(__file__).with_name('r38-pursuit.py')),run_name='__main__')
