import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).parents[1]


def test_adversarial_uncited_claim_is_refused(tmp_path):
    path = tmp_path / "sources.json"
    path.write_text(json.dumps({"sources": [{"id": "x", "title": "x", "url": "file:///private", "year": 2025}]}), encoding="utf-8")
    result = subprocess.run([sys.executable, str(ROOT / "scripts/check_public_sources.py"), str(path)], capture_output=True, text=True)
    assert result.returncode != 0
