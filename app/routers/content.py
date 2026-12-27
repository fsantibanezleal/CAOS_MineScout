"""Read-only HTTP access to the indexed synthetic exports."""
from pathlib import Path

from fastapi import APIRouter, HTTPException

from ..config import REPO_ROOT, Settings
from ..services.content import MissingDocument, UnavailableDocument, read_document

router = APIRouter(prefix="/api")


def document(mission: str | None = None, kind: str | None = None) -> dict:
    root = Path(Settings().data_dir)
    if not root.is_absolute():
        root = REPO_ROOT / root
    try:
        return read_document(root, mission, kind)
    except MissingDocument as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except UnavailableDocument as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/bake")
def index() -> dict:
    return document()


@router.get("/missions/{mission}/{kind}")
def mission_document(mission: str, kind: str) -> dict:
    return document(mission, kind)
