import hashlib
import json
import sys
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "data-pipeline"))
from pipeline.minescout.bake import bake  # noqa: E402


def test_bake_is_reproducible_and_refuses_overwrite(tmp_path):
    first = bake(tmp_path / "first")
    second = bake(tmp_path / "second")
    schema = json.loads((ROOT / "docs/contracts/schemas/minescout-bake-index.schema.json").read_text(encoding="utf-8"))
    Draft202012Validator(schema).validate(first)
    assert first == second
    assert len(first["files"]) == 30
    for name, digest in first["files"].items():
        assert hashlib.sha256((tmp_path / "first" / name).read_bytes()).hexdigest() == digest
    with pytest.raises(ValueError, match="empty"):
        bake(tmp_path / "first")
