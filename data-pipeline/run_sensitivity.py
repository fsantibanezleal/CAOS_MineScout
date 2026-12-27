"""Explore event-budget sensitivity on the already observed synthetic missions."""
import json
import sys
from pathlib import Path

from pipeline.minescout.recourse import plan_recourse

ROOT = Path(__file__).resolve().parents[1]


def run():
    source = json.loads((ROOT / "docs/evidence/synthetic-study-v2.json").read_text(encoding="utf-8"))
    rows = []
    for mission in source["missions"]:
        outcomes = []
        for budget in (0, 1, 2):
            request = {**mission["request"], "uncertainty_budget": budget}
            result = plan_recourse(request)
            outcomes.append({"budget": budget, "scenarios": result["uncertainty_scenarios"],
                             "worst_case": result["worst_case"]})
        rows.append({"seed": mission["seed"], "outcomes": outcomes})
    return {"schema": "minescout.synthetic-sensitivity/v1", "synthetic_only": True,
            "scope": "Exploratory reuse of the observed second study missions, not independent validation",
            "missions": rows}


if __name__ == "__main__":
    json.dump(run(), sys.stdout, indent=2, sort_keys=True, allow_nan=False)
    print()
