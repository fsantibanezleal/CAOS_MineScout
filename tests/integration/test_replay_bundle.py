import json
import subprocess
import sys
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]


def test_replay_bundle_is_valid_and_repeatable(tmp_path):
    source = ROOT / "data/examples/linear-drift.json"
    outputs = [tmp_path / "first.json", tmp_path / "second.json"]
    for output in outputs:
        subprocess.run([sys.executable, str(ROOT / "data-pipeline/run_minescout.py"), str(source), str(output)], check=True, cwd=ROOT)
    first, second = [json.loads(path.read_text(encoding="utf-8")) for path in outputs]
    assert first == second
    schema = json.loads((ROOT / "docs/contracts/schemas/minescout-result.schema.json").read_text(encoding="utf-8"))
    Draft202012Validator(schema).validate(first)
