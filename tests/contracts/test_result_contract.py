import json
import importlib.util
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]
SCHEMA = json.loads((ROOT / "docs/contracts/schemas/minescout-result.schema.json").read_text(encoding="utf-8"))
INPUT = json.loads((ROOT / "data/examples/linear-drift.json").read_text(encoding="utf-8"))
SPEC = importlib.util.spec_from_file_location("minescout_planner_contract", ROOT / "data-pipeline/pipeline/minescout/planner.py")
PLANNER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PLANNER)


def test_generated_result_conforms_to_contract():
    Draft202012Validator.check_schema(SCHEMA)
    Draft202012Validator(SCHEMA).validate(PLANNER.plan(INPUT))
