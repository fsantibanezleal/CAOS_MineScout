import json
import sys
from copy import deepcopy
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "data-pipeline"))
sys.path.insert(0, str(ROOT))
from app.services.content import MissingDocument, UnavailableDocument, read_document  # noqa: E402
from pipeline.minescout.bake import bake, documents  # noqa: E402
from pipeline.minescout.planner import ScenarioError, plan_method  # noqa: E402
from pipeline.minescout.recourse import plan_recourse  # noqa: E402
from pipeline.minescout.study import run  # noqa: E402
from pipeline.minescout.world import simulate  # noqa: E402


def load(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def test_invalid_mission_references_and_numbers():
    mission = load("data/examples/linear-drift.json")
    mission["edges"][0]["to"] = "absent"
    with pytest.raises(ScenarioError):
        plan_method(mission)
    mission["edges"][0]["to"] = "junction"
    mission["robots"][0]["battery_wh"] = float("nan")
    with pytest.raises(ScenarioError):
        plan_method(mission)


def test_baked_schema_rejects_missing_and_extra_fields():
    result = json.loads(documents()["linear-access/greedy.json"])
    schema = load("docs/contracts/schemas/minescout-result.schema.json")
    validator = Draft202012Validator(schema)
    missing = deepcopy(result)
    del missing["assignments"]
    extra = {**result, "safety_clearance": True}
    assert not validator.is_valid(missing)
    assert not validator.is_valid(extra)


def test_export_refuses_existing_output(tmp_path):
    (tmp_path / "keep.txt").write_text("preserve", encoding="utf-8")
    with pytest.raises(ValueError, match="empty"):
        bake(tmp_path)
    assert (tmp_path / "keep.txt").read_text(encoding="utf-8") == "preserve"


def test_world_rejects_unknown_event():
    request = load("docs/contracts/examples/world-request.json")
    request["actions"].append({"kind": "teleport"})
    with pytest.raises(ValueError):
        simulate(request)


def test_recourse_refuses_unknown_uncertainty():
    request = load("data/examples/recourse-request.json")
    request["uncertain_edge_ids"].append("absent")
    with pytest.raises(ScenarioError):
        plan_recourse(request)


def test_api_refuses_traversal_and_missing_data(tmp_path):
    with pytest.raises(UnavailableDocument):
        read_document(tmp_path)
    with pytest.raises(MissingDocument):
        read_document(ROOT / "data/derived", "../linear-access", "greedy")


def test_study_refuses_changed_policy_digest(tmp_path):
    protocol = load("docs/research/study-protocol.json")
    protocol["source_sha256"][next(iter(protocol["source_sha256"]))] = "0" * 64
    path = tmp_path / "protocol.json"
    path.write_text(json.dumps(protocol), encoding="utf-8")
    with pytest.raises(ValueError, match="source changed"):
        run(path)
