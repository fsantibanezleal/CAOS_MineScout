import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]


def test_baked_documents_conform_to_their_contracts():
    schemas = ROOT / "docs/contracts/schemas"
    mapping = {"request": "minescout-recourse-request", "greedy": "minescout-result",
               "auction": "minescout-result", "recourse": "minescout-recourse-result",
               "evaluation": "minescout-paired-evaluation"}
    for path in (ROOT / "data/derived/bake").glob("*/*.json"):
        schema = json.loads((schemas / f"{mapping[path.stem]}.schema.json").read_text(encoding="utf-8"))
        Draft202012Validator(schema).validate(json.loads(path.read_text(encoding="utf-8")))
