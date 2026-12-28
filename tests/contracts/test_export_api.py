import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT))
from app.services.content import MissingDocument, UnavailableDocument, read_document  # noqa: E402


def test_export_api_reads_only_indexed_documents():
    root = ROOT / "data/derived"
    index = read_document(root)
    assert index["schema"] == "minescout.bake-index/v1"
    assert read_document(root, "linear-access", "greedy")["schema"] == "minescout.result/v1"
    for mission, kind in [("../linear-access", "greedy"), ("linear-access", "../index"), ("unknown", "request")]:
        with pytest.raises(MissingDocument):
            read_document(root, mission, kind)


def test_export_api_reports_unavailable_documents(tmp_path):
    with pytest.raises(UnavailableDocument):
        read_document(tmp_path)
    directory = tmp_path / "bake"
    directory.mkdir()
    (directory / "index.json").write_text(json.dumps({
        "schema": "minescout.bake-index/v1", "files": {"linear-access/greedy.json": "digest"}
    }), encoding="utf-8")
    with pytest.raises(UnavailableDocument):
        read_document(tmp_path, "linear-access", "greedy")


def test_http_export_routes_return_declared_states(monkeypatch, tmp_path):
    from fastapi.testclient import TestClient
    from app.main import create_app

    monkeypatch.setenv("DATA_DIR", str(ROOT / "data/derived"))
    client = TestClient(create_app())
    assert client.get("/health").json() == {"status": "ok"}
    assert client.get("/api/bake").json()["schema"] == "minescout.bake-index/v1"
    assert client.get("/api/missions/linear-access/greedy").json()["schema"] == "minescout.result/v1"
    assert client.get("/api/missions/unknown/greedy").status_code == 404
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    assert client.get("/api/bake").status_code == 503
