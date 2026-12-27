import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "data-pipeline"))
from pipeline.minescout.study import generate, interval, run  # noqa: E402


def test_study_reproduces_frozen_evidence():
    evidence = json.loads((ROOT / "docs/evidence/synthetic-study-v2.json").read_text(encoding="utf-8"))
    assert run() == evidence
    assert len(evidence["missions"]) == 24
    assert evidence["superiority_claim"] is None


def test_study_refuses_source_drift(tmp_path):
    protocol = json.loads((ROOT / "docs/research/study-protocol-v2.json").read_text(encoding="utf-8"))
    first = next(iter(protocol["source_sha256"]))
    protocol["source_sha256"][first] = "0" * 64
    changed = tmp_path / "protocol.json"
    changed.write_text(json.dumps(protocol), encoding="utf-8")
    with pytest.raises(ValueError, match="source changed"):
        run(changed)


def test_study_sampling_and_interval_are_deterministic():
    assert generate(19) == generate(19)
    assert generate(19) != generate(20)
    assert interval([0, 1, 2], 5, 100) == interval([0, 1, 2], 5, 100)
