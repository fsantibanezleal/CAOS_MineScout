import copy
import json
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]
SCHEMA = json.loads((ROOT / "docs/contracts/schemas/minescout-input.schema.json").read_text(encoding="utf-8"))
FIXTURE = json.loads((ROOT / "data/examples/linear-drift.json").read_text(encoding="utf-8"))


def test_valid_synthetic_input_conforms():
    Draft202012Validator.check_schema(SCHEMA)
    Draft202012Validator(SCHEMA).validate(FIXTURE)


@pytest.mark.parametrize("mutation", [
    lambda data: data["edges"][0].update(length_m=-1),
    lambda data: data["edges"][0].update(hazard_index=1.1),
    lambda data: data["robots"][0].update(speed_mps=0),
    lambda data: data["edges"][0].update(closed="false"),
])
def test_adversarial_invalid_input_is_rejected(mutation):
    invalid = copy.deepcopy(FIXTURE)
    mutation(invalid)
    assert list(Draft202012Validator(SCHEMA).iter_errors(invalid))
