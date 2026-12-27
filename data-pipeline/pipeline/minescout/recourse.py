"""Exact tiny-instance recourse under a finite, budgeted synthetic uncertainty set."""
from __future__ import annotations

from copy import deepcopy
from itertools import combinations
import hashlib
import json
import math
from collections import defaultdict
from typing import Any

from .planner import ScenarioError, _path, validate


def _scenarios(request: dict[str, Any]) -> list[dict[str, Any]]:
    edges = request.get("uncertain_edge_ids", [])
    scales = request.get("battery_scales", [])
    budget = request.get("uncertainty_budget")
    if not isinstance(edges, list) or len(edges) > 8 or any(not isinstance(x, str) for x in edges) or len(set(edges)) != len(edges):
        raise ScenarioError("uncertain_edge_ids must contain at most 8 unique strings")
    if not isinstance(scales, list) or any(isinstance(x, bool) or not isinstance(x, (int, float)) or not math.isfinite(x) or x <= 0 or x > 1 for x in scales):
        raise ScenarioError("battery_scales must be finite values in (0, 1]")
    if len(scales) > 4 or len(set(scales)) != len(scales):
        raise ScenarioError("battery_scales must contain at most 4 unique values")
    if isinstance(budget, bool) or not isinstance(budget, int) or not 0 <= budget <= 4:
        raise ScenarioError("uncertainty_budget must be an integer from 0 through 4")
    mission = request.get("mission")
    validate(mission)
    known = {edge["id"] for edge in mission["edges"]}
    if not set(edges) <= known:
        raise ScenarioError("uncertain edge does not exist in mission")
    if len(mission["tasks"]) > 6 or len(mission["robots"]) > 3:
        raise ScenarioError("exact recourse is limited to 6 tasks and 3 robots")
    levels = sorted({float(scale) for scale in scales if float(scale) < 1.0})
    scenarios = [{"scenario_id": "base", "closed_edge_ids": [], "battery_scale": 1.0}]
    for count in range(1, min(len(edges), budget) + 1):
        for selected in combinations(sorted(edges), count):
            scenarios.append({"scenario_id": "closed-" + "-".join(selected), "closed_edge_ids": list(selected), "battery_scale": 1.0})
    if budget >= 1:
        for scale in levels:
            scenarios.append({"scenario_id": f"battery-{scale:g}", "closed_edge_ids": [], "battery_scale": scale})
    for scale in levels:
        for count in range(1, min(len(edges), budget - 1) + 1):
            for selected in combinations(sorted(edges), count):
                scenarios.append({"scenario_id": "mixed-" + "-".join(selected) + f"-battery-{scale:g}", "closed_edge_ids": list(selected), "battery_scale": scale})
    if len(scenarios) > 128:
        raise ScenarioError("uncertainty set exceeds the 128-scenario product limit")
    return scenarios


def _solve(mission: dict[str, Any], scenario: dict[str, Any], protected: tuple[str, str] | None) -> dict[str, Any] | None:
    """Enumerate feasible task orders, then combine disjoint robot routes exactly.

    Each leg follows the deterministic risk-weighted shortest path. For a fixed
    task subset on one robot, the least elapsed time and then energy dominates
    other routes because robots have independent resources.
    """
    closed = set(scenario["closed_edge_ids"])
    graph: dict[str, list[tuple[str, str, float, float]]] = defaultdict(list)
    lengths = {}
    for edge in mission["edges"]:
        if edge.get("closed", False) or edge["id"] in closed:
            continue
        length, hazard = float(edge["length_m"]), float(edge["hazard_index"])
        lengths[edge["id"]] = length
        graph[edge["from"]].append((edge["to"], edge["id"], length, hazard))
        graph[edge["to"]].append((edge["from"], edge["id"], length, hazard))
    robots = sorted(mission["robots"], key=lambda x: x["id"])
    tasks = sorted(mission["tasks"], key=lambda x: x["id"])
    scale = float(scenario["battery_scale"])
    paths = {}

    def leg(start, goal):
        key = (start, goal)
        if key not in paths:
            route = _path(graph, start, goal)
            paths[key] = None if route is None else (list(route[0]), sum(lengths[e] for e in route[0]))
        return paths[key]

    options = []
    for robot in robots:
        routes = {}
        required = protected[0] if protected and protected[1] == robot["id"] else None
        available = [i for i, t in enumerate(tasks) if not protected or t["id"] != protected[0] or required]
        capacity = float(robot["battery_wh"]) * scale * (1 - float(robot["reserve_fraction"]))

        def extend(mask, node, elapsed, energy, task_ids, edge_ids):
            score = (elapsed, energy, json.dumps(task_ids, separators=(",", ":"), ensure_ascii=False))
            if mask not in routes or score < routes[mask][0]:
                routes[mask] = (score, {"robot_id": robot["id"], "task_ids": task_ids,
                    "edge_ids": edge_ids, "estimated_energy_wh": energy, "elapsed_s": elapsed})
            for i in available:
                task = tasks[i]
                if mask & (1 << i) or (required and not mask and task["id"] != required):
                    continue
                route = leg(node, task["node"])
                if route is None:
                    continue
                edges, distance = route
                e = energy + distance * float(robot["wh_per_m"])
                t = elapsed + distance / float(robot["speed_mps"]) + float(task["duration_s"])
                if e <= capacity and t <= float(mission["time_limit_s"]):
                    extend(mask | (1 << i), task["node"], t, e, task_ids + [task["id"]], edge_ids + edges)

        extend(0, robot["node"], 0.0, 0.0, [], [])
        if required:
            routes.pop(0, None)
        if not routes:
            return None
        options.append(routes)

    # For each union of tasks, retain the best allocation across processed robots.
    allocations = {0: (0.0, 0.0, [])}
    for routes in options:
        following = {}
        for mask, (time, energy, assignments) in allocations.items():
            for other, (_, assignment) in routes.items():
                if mask & other:
                    continue
                union = mask | other
                candidate = (time + assignment["elapsed_s"], energy + assignment["estimated_energy_wh"],
                             assignments + [assignment])
                def key(value):
                    return (value[0], value[1], json.dumps([a["task_ids"] for a in value[2]], separators=(",", ":"), ensure_ascii=False))
                if union not in following or key(candidate) < key(following[union]):
                    following[union] = candidate
        allocations = following
    if not allocations:
        return None
    def objective(item):
        mask, (time, energy, assignments) = item
        priority = sum(float(t["priority"]) for i, t in enumerate(tasks) if mask & (1 << i))
        return (-priority, time, energy, json.dumps([a["task_ids"] for a in assignments], separators=(",", ":"), ensure_ascii=False))
    mask, (time, energy, assignments) = min(allocations.items(), key=objective)
    assigned = {t for a in assignments for t in a["task_ids"]}
    covered = sum(float(t["priority"]) for t in tasks if t["id"] in assigned)
    return {"assignments": assignments, "unassigned_task_ids": sorted(t["id"] for t in tasks if t["id"] not in assigned),
            "covered_priority": covered, "total_time_s": time, "total_energy_wh": energy}


def plan_recourse(request: dict[str, Any]) -> dict[str, Any]:
    """Select one common protected task/robot commitment and exact scenario-specific recourse for tiny inputs."""
    if not isinstance(request, dict) or request.get("schema") != "minescout.recourse-request/v1":
        raise ScenarioError("schema must be minescout.recourse-request/v1")
    scenarios = _scenarios(request)
    mission = request["mission"]
    candidates: list[tuple[str, str] | None] = [None]
    candidates.extend((task["id"], robot["id"]) for task in sorted(mission["tasks"], key=lambda x: x["id"]) for robot in sorted(mission["robots"], key=lambda x: x["id"]))
    total_priority = sum(float(task["priority"]) for task in mission["tasks"])
    winners: list[tuple[tuple[float, float, float, str, str], tuple[str, str] | None, list[dict[str, Any]]]] = []
    for protected in candidates:
        results = []
        for scenario in scenarios:
            result = _solve(mission, scenario, protected)
            if result is None:
                break
            results.append({**scenario, **result})
        if len(results) != len(scenarios):
            continue
        worst_covered = min(item["covered_priority"] for item in results)
        worst_time = max(item["total_time_s"] for item in results)
        worst_energy = max(item["total_energy_wh"] for item in results)
        task_id, robot_id = protected or ("~", "~")
        winners.append(((-worst_covered, worst_time, worst_energy, task_id, robot_id), protected, results))
    if not winners:
        raise ScenarioError("no common commitment is feasible across the declared uncertainty set")
    score, protected, outcomes = min(winners, key=lambda item: item[0])
    payload = json.dumps(request, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    return {"schema": "minescout.recourse-result/v2", "algorithm": "budgeted-common-commitment-exact-recourse/v2",
            "request_sha256": hashlib.sha256(payload).hexdigest(), "uncertainty_budget": request["uncertainty_budget"],
            "uncertainty_scenarios": len(scenarios), "protected_commitment": None if protected is None else {"task_id": protected[0], "robot_id": protected[1]},
            "worst_case": {"covered_priority": -score[0], "uncovered_priority": total_priority + score[0], "total_time_s": score[1], "total_energy_wh": score[2]},
            "scenario_results": outcomes, "synthetic_only": True, "safety_clearance": None}
