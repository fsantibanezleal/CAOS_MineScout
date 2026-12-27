import sys
from pathlib import Path

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "data-pipeline"))

from pipeline.minescout.cases import development_cases  # noqa: E402
from pipeline.minescout.evaluation import evaluate  # noqa: E402


def test_development_cases_are_independent_and_bound_by_oracle():
    cases = development_cases()
    assert len(cases) == 6
    for request in cases.values():
        result = evaluate(request)
        for scenario in result["scenarios"]:
            for method in scenario["methods"].values():
                assert method["covered_priority"] <= scenario["oracle_covered_priority"]
    cases["linear-access"]["mission"]["tasks"].clear()
    assert development_cases()["linear-access"]["mission"]["tasks"]
    assert cases["alternate-access"]["mission"]["tasks"]
