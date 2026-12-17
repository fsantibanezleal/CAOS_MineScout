from __future__ import annotations

import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]


def _validator(name: str) -> Draft202012Validator:
    schema = json.loads((ROOT / f"docs/contracts/schemas/{name}.schema.json").read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema)


def test_example_matches_schema() -> None:
    value = json.loads((ROOT / "data/examples/linear-drift.json").read_text(encoding="utf-8"))
    assert list(_validator("minescout-input").iter_errors(value)) == []


def test_committed_result_matches_schema() -> None:
    value = json.loads((ROOT / "data/derived/minescout-result.json").read_text(encoding="utf-8"))
    assert list(_validator("minescout-result").iter_errors(value)) == []
    assert value["synthetic_only"] is True
    assert value["safety_clearance"] is None
