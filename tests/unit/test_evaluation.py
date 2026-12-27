import json
import sys
from pathlib import Path

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "data-pipeline"))
from pipeline.minescout.evaluation import evaluate, oracle  # noqa: E402


def test_paired_evaluation_is_deterministic_and_oracle_bounds_policies():
    request = json.loads((ROOT / "data/examples/recourse-request.json").read_text(encoding="utf-8"))
    result = evaluate(request)
    assert result == evaluate(request)
    assert result["superiority_claim"] is None
    assert len(result["scenarios"]) == 7
    for row in result["scenarios"]:
        assert set(row["methods"]) == {"greedy", "auction", "recourse"}
        for metrics in row["methods"].values():
            assert metrics["covered_priority"] <= row["oracle_covered_priority"]


def test_oracle_respects_limits():
    mission = {
        "time_limit_s": 15,
        "nodes": [{"id": n} for n in "abc"],
        "edges": [{"id": "ab", "from": "a", "to": "b", "length_m": 5, "hazard_index": 0},
                  {"id": "bc", "from": "b", "to": "c", "length_m": 5, "hazard_index": 0}],
        "robots": [{"id": "r", "node": "a", "speed_mps": 1, "battery_wh": 20,
                    "reserve_fraction": 0, "wh_per_m": 1}],
        "tasks": [{"id": "far", "node": "c", "priority": 5, "duration_s": 2},
                  {"id": "near", "node": "b", "priority": 1, "duration_s": 2}],
    }
    assert oracle(mission) == 6
    mission["robots"][0]["battery_wh"] = 6
    assert oracle(mission) == 1
