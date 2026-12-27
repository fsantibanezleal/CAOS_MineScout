import copy
import json
import sys
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).parents[2]
REQUEST = json.loads((ROOT / "data/examples/recourse-request.json").read_text(encoding="utf-8"))
sys.path.insert(0, str(ROOT / "data-pipeline"))
from pipeline.minescout import recourse as RECOURSE  # noqa: E402


def test_adversarial_recourse_result_matches_schema_and_is_deterministic():
    result = RECOURSE.plan_recourse(REQUEST)
    schema = json.loads((ROOT / "docs/contracts/schemas/minescout-recourse-result.schema.json").read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    Draft202012Validator(schema).validate(result)
    assert result == RECOURSE.plan_recourse(REQUEST)
    assert result["uncertainty_scenarios"] == len(result["scenario_results"])
    assert result["protected_commitment"] is not None
    protected = result["protected_commitment"]
    for scenario in result["scenario_results"]:
        assert protected["task_id"] in next(row["task_ids"] for row in scenario["assignments"] if row["robot_id"] == protected["robot_id"])


def test_adversarial_budget_expands_the_finite_set_and_closures_are_not_traversed():
    request = copy.deepcopy(REQUEST)
    request["uncertainty_budget"] = 1
    result = RECOURSE.plan_recourse(request)
    assert result["uncertainty_scenarios"] < len(RECOURSE._scenarios(REQUEST))
    for scenario in result["scenario_results"]:
        for assignment in scenario["assignments"]:
            assert not set(assignment["edge_ids"]) & set(scenario["closed_edge_ids"])


def test_adversarial_unknown_uncertainty_edge_is_refused():
    request = copy.deepcopy(REQUEST)
    request["uncertain_edge_ids"] = ["not-in-the-map"]
    try:
        RECOURSE.plan_recourse(request)
    except RECOURSE.ScenarioError as error:
        assert "does not exist" in str(error)
    else:
        raise AssertionError("unknown uncertainty edge was accepted")


def test_adversarial_exact_solver_size_limit_and_unhashable_edge_input_are_refused():
    request = copy.deepcopy(REQUEST)
    request["mission"]["tasks"] = [copy.deepcopy(request["mission"]["tasks"][0]) for _ in range(7)]
    for index, task in enumerate(request["mission"]["tasks"]):
        task["id"] = f"task-{index}"
    try:
        RECOURSE.plan_recourse(request)
    except RECOURSE.ScenarioError as error:
        assert "6 tasks" in str(error)
    else:
        raise AssertionError("task count beyond exact solver bound was accepted")
    request = copy.deepcopy(REQUEST)
    request["uncertain_edge_ids"] = [{}]
    try:
        RECOURSE.plan_recourse(request)
    except RECOURSE.ScenarioError as error:
        assert "unique strings" in str(error)
    else:
        raise AssertionError("unhashable uncertainty edge was accepted")


def test_exact_recourse_can_skip_unreachable_tasks_and_reorder_reachable_tasks():
    from pipeline.minescout.evaluation import oracle

    request = copy.deepcopy(REQUEST)
    mission = request["mission"]
    mission["nodes"].append({"id": "isolated"})
    mission["tasks"].append({"id": "unreachable", "node": "isolated", "priority": 99, "duration_s": 1})
    request["uncertainty_budget"] = 0
    result = RECOURSE.plan_recourse(request)["scenario_results"][0]
    assert "unreachable" in result["unassigned_task_ids"]
    assert result["covered_priority"] == oracle(mission)


def test_exact_recourse_matches_independent_all_order_oracle_on_small_cases():
    from pipeline.minescout.evaluation import oracle
    from pipeline.minescout.study import generate

    for seed in range(8):
        request = generate(seed)
        request["uncertainty_budget"] = 0
        result = RECOURSE.plan_recourse(request)["scenario_results"][0]
        assert result["covered_priority"] == oracle(request["mission"])
