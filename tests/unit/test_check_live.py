import json
import sys
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

spec = spec_from_file_location("minescout_check_live", Path(__file__).resolve().parents[2] / "scripts/check_live.py")
assert spec and spec.loader
check_live = module_from_spec(spec)
spec.loader.exec_module(check_live)


def test_live_check_includes_declared_story_routes(monkeypatch):
    seen = []

    def response(url):
        seen.append(url)
        if "build.json" in url:
            return 200, "application/json", json.dumps({"sha": "abc"}).encode()
        if "__caos_live_missing__" in url:
            return 404, "text/plain", b""
        if "data/bake/index.json" in url:
            return 200, "application/json", b"{}"
        if "/story/" in url:
            return 404, "text/plain", b""
        return 200, "text/html", b"<html></html>"

    monkeypatch.setattr(check_live, "get", response)
    monkeypatch.setattr(sys, "argv", ["check_live", "--url", "https://example.org", "--sha", "abc", "--tries", "1"])
    assert check_live.main() == 1
    assert "https://example.org/story/context" in seen
    assert "https://example.org/story/context/" in seen
