import json
import sys
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "data-pipeline"))
from pipeline.minescout.planner import ScenarioError  # noqa: E402
from pipeline.minescout.world import simulate  # noqa: E402


def request():
    mission = json.loads((ROOT / "data/examples/recourse-request.json").read_text(encoding="utf-8"))["mission"]
    return {"schema": "minescout.world-request/v1", "mission": mission, "actions": [
        {"kind": "move", "robot_id": "uav-2", "edge_id": "e2"},
        {"kind": "inspect", "robot_id": "uav-2", "task_id": "inspect-face"},
        {"kind": "observe_closure", "edge_id": "e2", "closed": True},
    ]}


def test_world_transition_contract_and_replay():
    schemas = ROOT / "docs/contracts/schemas"
    def read(name):
        return json.loads((schemas / name).read_text(encoding="utf-8"))
    registry = Registry().with_resource("minescout-input.schema.json", Resource.from_contents(read("minescout-input.schema.json")))
    Draft202012Validator(read("minescout-world-request.schema.json"), registry=registry).validate(request())
    result = simulate(request())
    Draft202012Validator(read("minescout-world-result.schema.json")).validate(result)
    assert result == simulate(request())
    assert result["robots"]["uav-2"]["energy_wh"] == 56
    assert result["completed_task_ids"] == ["inspect-face"]
    assert result["history"][-1]["closed_edge_ids"] == ["e2"]
    assert result["history"][0]["completed_task_ids"] == []


def test_world_rejects_closed_edges_and_duplicate_inspection():
    r = request()
    r["actions"].append({"kind": "move", "robot_id": "uav-2", "edge_id": "e2"})
    with pytest.raises(ScenarioError, match="closed"):
        simulate(r)
    r = request()
    r["actions"].append({"kind": "inspect", "robot_id": "uav-2", "task_id": "inspect-face"})
    with pytest.raises(ScenarioError, match="completed"):
        simulate(r)
