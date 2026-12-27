"""Read only indexed synthetic MineScout exports."""
from __future__ import annotations

import json
from pathlib import Path

KINDS = frozenset({"request", "greedy", "auction", "recourse", "evaluation"})


class MissingDocument(Exception):
    pass


class UnavailableDocument(Exception):
    pass


def read_document(root: Path, mission: str | None = None, kind: str | None = None) -> dict:
    """Read an index or a document named by that index, without accepting arbitrary paths."""
    base = (root / "bake").resolve()
    try:
        index = json.loads((base / "index.json").read_text(encoding="utf-8"))
        if index.get("schema") != "minescout.bake-index/v1" or not isinstance(index.get("files"), dict):
            raise ValueError("invalid index")
    except (OSError, ValueError, AttributeError) as exc:
        raise UnavailableDocument("Synthetic export index is unavailable") from exc
    if mission is None and kind is None:
        return index
    if not mission or not all(c in "abcdefghijklmnopqrstuvwxyz0123456789-" for c in mission) or kind not in KINDS:
        raise MissingDocument("Unknown mission or document")
    relative = f"{mission}/{kind}.json"
    if relative not in index["files"]:
        raise MissingDocument("Unknown mission or document")
    path = (base / relative).resolve()
    if not path.is_relative_to(base):
        raise UnavailableDocument("Export path is outside the data root")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise UnavailableDocument("Synthetic export document is unavailable") from exc
