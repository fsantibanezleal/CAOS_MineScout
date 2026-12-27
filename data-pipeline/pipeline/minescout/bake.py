"""Build reproducible synthetic planning artifacts without training or external services."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from .cases import development_cases
from .evaluation import evaluate
from .planner import plan_method, validate
from .recourse import plan_recourse


def encode(document: object) -> bytes:
    return (json.dumps(document, sort_keys=True, indent=2, allow_nan=False) + "\n").encode("utf-8")


def bake(output: Path) -> dict:
    """Export a deterministic case set to a new or empty output directory."""
    output = output.resolve()
    if output.exists() and any(output.iterdir()):
        raise ValueError("output directory must be empty")
    cases = development_cases()
    documents: dict[str, bytes] = {}
    for name, request in cases.items():
        mission = request["mission"]
        validate(mission)
        documents[f"{name}/request.json"] = encode(request)
        for method in ("greedy", "auction"):
            documents[f"{name}/{method}.json"] = encode(plan_method(mission, method))
        documents[f"{name}/recourse.json"] = encode(plan_recourse(request))
        documents[f"{name}/evaluation.json"] = encode(evaluate(request))
    manifest = {"schema": "minescout.bake-index/v1", "synthetic_only": True,
                "files": {name: hashlib.sha256(data).hexdigest() for name, data in sorted(documents.items())}}
    documents["index.json"] = encode(manifest)
    output.mkdir(parents=True, exist_ok=True)
    for name, data in documents.items():
        path = output / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return manifest
