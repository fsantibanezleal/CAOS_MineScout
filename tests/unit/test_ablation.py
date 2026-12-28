"""Focused tests for matched commitment comparison semantics."""
import json

import pytest

from pipeline.minescout import ablation


def test_matched_control_counts_and_bound():
    result = ablation.run()
    rows = result["missions"]
    summary = result["summary"]
    eligible = [r for r in rows if r["best_nonempty"] is not None]
    assert len(rows) == summary["eligible"] + summary["infeasible"]
    assert len(eligible) == summary["eligible"]
    assert all(r["best_nonempty"]["covered_priority"] <= r["empty"]["covered_priority"]
               for r in eligible)
    assert summary["wins"] == 0
    assert summary["wins"] + summary["ties"] + summary["losses"] == len(eligible)


def test_rejects_changed_source_digest(tmp_path, monkeypatch):
    protocol = json.loads(ablation.PROTOCOL.read_text(encoding="utf8"))
    protocol["source_sha256"] = {"missing-source.py": "invalid"}
    path = tmp_path / "protocol.json"
    path.write_text(json.dumps(protocol), encoding="utf8")
    monkeypatch.setattr(ablation, "PROTOCOL", path)
    with pytest.raises(FileNotFoundError):
        ablation.run()
