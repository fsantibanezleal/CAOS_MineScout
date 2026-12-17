import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]
REQUEST_SCHEMA = json.loads((ROOT / "docs/contracts/schemas/minescout-recourse-request.schema.json").read_text(encoding="utf-8"))
REQUEST = json.loads((ROOT / "data/examples/recourse-request.json").read_text(encoding="utf-8"))


def test_recourse_request_conforms_to_contract():
    Draft202012Validator.check_schema(REQUEST_SCHEMA)
    Draft202012Validator(REQUEST_SCHEMA).validate(REQUEST)


def test_adversarial_uncertainty_budget_above_contract_limit_is_rejected():
    invalid = {**REQUEST, "uncertainty_budget": 5}
    assert list(Draft202012Validator(REQUEST_SCHEMA).iter_errors(invalid))
