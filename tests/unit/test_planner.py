import importlib.util
import random
from collections import defaultdict
from pathlib import Path

import pytest

MODULE = Path(__file__).parents[2] / "data-pipeline/pipeline/minescout/planner.py"
spec = importlib.util.spec_from_file_location("planner", MODULE)
planner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(planner)


def test_cached_routes_match_reference_on_ties_closures_and_disconnected_nodes():
    rng = random.Random(713)
    graph = defaultdict(list)
    nodes = [str(i) for i in range(15)]
    lengths = {}
    for index in range(45):
        a, b = rng.sample(nodes[:13], 2)
        edge, length, risk = f"e{index:02}", rng.randint(0, 4), rng.choice([0, .5, 1])
        lengths[edge] = length
        graph[a].append((b, edge, length, risk))
        graph[b].append((a, edge, length, risk))
    routes = planner._route_index(graph)
    for start in nodes:
        for goal in nodes:
            reference = planner._path(graph, start, goal)
            if reference is None:
                assert routes(start, goal) is None
            else:
                edges, weighted = reference
                assert routes(start, goal, edges=True) == edges
                assert routes(start, goal) == (sum(lengths[e] for e in edges), weighted)


def scenario():
    return {"schema": "minescout.input/v2", "time_limit_s": 100,
            "nodes": [{"id": x} for x in "abc"],
            "edges": [{"id": "ab", "from": "a", "to": "b", "length_m": 10, "hazard_index": 0},
                      {"id": "bc", "from": "b", "to": "c", "length_m": 10, "hazard_index": 0}],
            "robots": [{"id": "r1", "node": "a", "speed_mps": 1, "battery_wh": 100, "reserve_fraction": .1, "wh_per_m": 1}],
            "tasks": [{"id": "t1", "node": "c", "priority": 1, "duration_s": 2}]}


def test_known_path_energy_and_determinism():
    a = planner.plan(scenario())
    assert a == planner.plan(scenario())
    assert a["assignments"][0]["edge_ids"] == ["ab", "bc"]
    assert a["assignments"][0]["estimated_energy_wh"] == 20
    assert a["unassigned_task_ids"] == []
    assert a["safety_clearance"] is None


def test_closed_edge_refuses_unreachable_task():
    s = scenario()
    s["edges"][1]["closed"] = True
    assert planner.plan(s)["unassigned_task_ids"] == ["t1"]


def test_zero_length_cycles_do_not_create_a_cyclic_route():
    s = scenario()
    s["nodes"].append({"id": "z"})
    s["edges"] = [
        {"id": "z1", "from": "a", "to": "b", "length_m": 0, "hazard_index": 0},
        {"id": "a1", "from": "b", "to": "c", "length_m": 0, "hazard_index": 0},
        {"id": "a0", "from": "c", "to": "a", "length_m": 0, "hazard_index": 0},
        {"id": "last", "from": "c", "to": "z", "length_m": 1, "hazard_index": 0},
    ]
    s["tasks"][0]["node"] = "z"
    result = planner.plan(s)
    assert not result["unassigned_task_ids"]
    assert result["assignments"][0]["estimated_energy_wh"] == 1
    assert len(result["assignments"][0]["edge_ids"]) <= 3


def test_reserve_and_bad_endpoint_are_enforced():
    s = scenario()
    s["robots"][0]["battery_wh"] = 15
    assert planner.plan(s)["unassigned_task_ids"] == ["t1"]
    s["edges"][0]["to"] = "missing"
    with pytest.raises(planner.ScenarioError):
        planner.plan(s)


def test_duplicate_ids_and_nonfinite_values_rejected():
    s = scenario()
    s["nodes"].append({"id": "a"})
    with pytest.raises(planner.ScenarioError):
        planner.validate(s)


def test_adversarial_auction_never_exceeds_reserve_and_is_deterministic():
    s = scenario()
    s["robots"].append({"id": "r2", "node": "b", "speed_mps": 1, "battery_wh": 100, "reserve_fraction": .2, "wh_per_m": 1})
    s["tasks"].extend([
        {"id": "t2", "node": "b", "priority": 3, "duration_s": 2},
        {"id": "t3", "node": "a", "priority": 2, "duration_s": 2},
    ])
    first = planner.auction_plan(s)
    assert first == planner.auction_plan(s)
    assert sum(len(a["task_ids"]) for a in first["assignments"]) + len(first["unassigned_task_ids"]) == len(s["tasks"])
    for robot, assignment in zip(sorted(s["robots"], key=lambda r: r["id"]), first["assignments"]):
        assert assignment["estimated_energy_wh"] <= robot["battery_wh"] * (1 - robot["reserve_fraction"])


def test_adversarial_unknown_method_is_refused():
    with pytest.raises(planner.ScenarioError, match="method"):
        planner.plan_method(scenario(), "unverified")
    s = scenario()
    s["edges"][0]["length_m"] = float("nan")
    with pytest.raises(planner.ScenarioError):
        planner.validate(s)


def test_shortest_path_against_independent_all_pairs_oracle():
    import random
    from collections import defaultdict

    rng = random.Random(731)
    for _ in range(20):
        nodes = list('abcde')
        distance = {(a, b): (0 if a == b else float('inf')) for a in nodes for b in nodes}
        graph = defaultdict(list)
        for i, a in enumerate(nodes):
            for b in nodes[i + 1:]:
                if rng.random() < .35:
                    continue
                length, hazard = rng.randint(1, 20), rng.choice([0, .5, 1])
                edge = a + b
                graph[a].append((b, edge, length, hazard))
                graph[b].append((a, edge, length, hazard))
                distance[a, b] = distance[b, a] = length * (1 + hazard)
        for k in nodes:
            for a in nodes:
                for b in nodes:
                    distance[a, b] = min(distance[a, b], distance[a, k] + distance[k, b])
        for a in nodes:
            for b in nodes:
                path = planner._path(graph, a, b)
                if distance[a, b] == float('inf'):
                    assert path is None
                else:
                    assert path is not None
                    assert path[1] == pytest.approx(distance[a, b])
