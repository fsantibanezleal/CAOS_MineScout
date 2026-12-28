from pathlib import Path


def test_pages_verifies_triggering_ci_sha():
    workflow = (Path(__file__).resolve().parents[2] / ".github/workflows/deploy-pages.yml").read_text(encoding="utf8")
    assert "EXPECTED_SHA: ${{ github.event.workflow_run.head_sha }}" in workflow
    assert 'os.environ["EXPECTED_SHA"]' in workflow
    assert "GITHUB_SHA:" not in workflow
