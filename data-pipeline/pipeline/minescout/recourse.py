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
    closed = set(scenario["closed_edge_ids"])
    graph: dict[str, list[tuple[str, str, float, float]]] = defaultdict(list)
    for edge in mission["edges"]:
        if edge.get("closed", False) or edge["id"] in closed:
            continue
        graph[edge["from"]].append((edge["to"], edge["id"], float(edge["length_m"]), float(edge["hazard_index"])))
        graph[edge["to"]].append((edge["from"], edge["id"], float(edge["length_m"]), float(edge["hazard_index"])))
    robots = sorted(mission["robots"], key=lambda x: x["id"])
    tasks = sorted(mission["tasks"], key=lambda x: (-x["priority"], x["id"]))
    task_by_id = {task["id"]: task for task in tasks}
    states = {robot["id"]: {"node": robot["node"], "elapsed": 0.0, "energy": 0.0, "edges": [], "tasks": []} for robot in robots}
    lengths = {edge["id"]: float(edge["length_m"]) for edge in mission["edges"]}
    scale = float(scenario["battery_scale"])
    if protected is not None:
        task_id, robot_id = protected
        task = task_by_id[task_id]
        robot = next(item for item in robots if item["id"] == robot_id)
        route = _path(graph, robot["node"], task["node"])
        if route is None:
            return None
        edge_ids, _ = route
        distance = sum(lengths[edge_id] for edge_id in edge_ids)
        energy = distance * float(robot["wh_per_m"])
        elapsed = distance / float(robot["speed_mps"]) + float(task["duration_s"])
        if energy > float(robot["battery_wh"]) * scale * (1 - float(robot["reserve_fraction"])) or elapsed > float(mission["time_limit_s"]):
            return None
        state = states[robot_id]
        state.update(node=task["node"], elapsed=elapsed, energy=energy, edges=list(edge_ids), tasks=[task_id])
        tasks = [item for item in tasks if item["id"] != task_id]

    best: tuple[float, float, float, tuple[tuple[str, tuple[str, ...]], ...]] | None = None
    best_states: dict[str, dict[str, Any]] | None = None

    def visit(index: int) -> None:
        nonlocal best, best_states
        if index == len(tasks):
            covered = sum(float(task_by_id[task_id]["priority"]) for state in states.values() for task_id in state["tasks"])
            total_time = sum(float(state["elapsed"]) for state in states.values())
            total_energy = sum(float(state["energy"]) for state in states.values())
            stable = tuple((robot["id"], tuple(states[robot["id"]]["tasks"])) for robot in robots)
            score = (-covered, total_time, total_energy, stable)
            if best is None or score < best:
                best = score
                best_states = deepcopy(states)
            return
        task = tasks[index]
        for robot in robots:
            state = states[robot["id"]]
            route = _path(graph, state["node"], task["node"])
            if route is None:
                continue
            edge_ids, _ = route
            distance = sum(lengths[edge_id] for edge_id in edge_ids)
            energy = distance * float(robot["wh_per_m"])
            elapsed = distance / float(robot["speed_mps"]) + float(task["duration_s"])
            if state["energy"] + energy > float(robot["battery_wh"]) * scale * (1 - float(robot["reserve_fraction"])):
                continue
            if state["elapsed"] + elapsed > float(mission["time_limit_s"]):
                continue
            old = deepcopy(state)
            state["node"] = task["node"]
            state["elapsed"] += elapsed
            state["energy"] += energy
            state["edges"].extend(edge_ids)
            state["tasks"].append(task["id"])
            visit(index + 1)
            states[robot["id"]] = old
        visit(index + 1)

    visit(0)
    assert best is not None and best_states is not None
    assignments = [{"robot_id": robot["id"], "task_ids": best_states[robot["id"]]["tasks"], "edge_ids": best_states[robot["id"]]["edges"],
                    "estimated_energy_wh": best_states[robot["id"]]["energy"], "elapsed_s": best_states[robot["id"]]["elapsed"]} for robot in robots]
    assigned = {task_id for assignment in assignments for task_id in assignment["task_ids"]}
    covered_priority = sum(float(task["priority"]) for task in task_by_id.values() if task["id"] in assigned)
    return {"assignments": assignments, "unassigned_task_ids": sorted(set(task_by_id) - assigned), "covered_priority": covered_priority,
            "total_time_s": sum(item["elapsed_s"] for item in assignments), "total_energy_wh": sum(item["estimated_energy_wh"] for item in assignments)}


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
    return {"schema": "minescout.recourse-result/v1", "algorithm": "budgeted-common-commitment-exact-recourse/v1",
            "request_sha256": hashlib.sha256(payload).hexdigest(), "uncertainty_budget": request["uncertainty_budget"],
            "uncertainty_scenarios": len(scenarios), "protected_commitment": None if protected is None else {"task_id": protected[0], "robot_id": protected[1]},
            "worst_case": {"covered_priority": -score[0], "uncovered_priority": total_priority + score[0], "total_time_s": score[1], "total_energy_wh": score[2]},
            "scenario_results": outcomes, "synthetic_only": True, "safety_clearance": None}
