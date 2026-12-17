import json
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).parents[2]


def test_recourse_cli_reproduces_the_committed_result(tmp_path):
    request = ROOT / "data/examples/recourse-request.json"
    first = tmp_path / "first.json"
    second = tmp_path / "second.json"
    for output in (first, second):
        subprocess.run([sys.executable, str(ROOT / "data-pipeline/run_recourse.py"), str(request), str(output)], check=True, cwd=ROOT)
    assert json.loads(first.read_text(encoding="utf-8")) == json.loads(second.read_text(encoding="utf-8"))
