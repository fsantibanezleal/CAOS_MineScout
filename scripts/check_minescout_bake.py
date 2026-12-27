"""Check the committed synthetic export against the current CPU producers."""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "data-pipeline"))
from pipeline.minescout.bake import documents  # noqa: E402


def validate(root: Path) -> None:
    expected = documents()
    directory = root / "data/derived/bake"
    actual = {p.relative_to(directory).as_posix() for p in directory.rglob("*") if p.is_file()}
    if actual != expected.keys():
        raise ValueError(f"bake inventory differs: missing={sorted(expected.keys() - actual)}, "
                         f"extra={sorted(actual - expected.keys())}")
    for name, data in expected.items():
        if (directory / name).read_bytes() != data:
            raise ValueError(f"bake differs: {name}")
    index = json.loads(expected["index.json"])
    for name, digest in index["files"].items():
        if hashlib.sha256(expected[name]).hexdigest() != digest:
            raise ValueError(f"invalid index digest: {name}")


if __name__ == "__main__":
    try:
        validate(Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT)
    except (OSError, ValueError) as error:
        sys.exit(f"MineScout bake: {error}")
    print("MineScout bake: all files match the CPU producers")
