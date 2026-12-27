"""Deterministic synthetic graph world with ordered observations and resource transitions.

This is a symbolic simulation. Events are applied in list order and do not model
continuous flight, mine physics or real safety conditions.
"""
from __future__ import annotations

from copy import deepcopy
from typing import Any

from .planner import ScenarioError, validate


def simulate(request: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(request, dict) or request.get("schema") != "minescout.world-request/v1":
        raise ScenarioError("schema must be minescout.world-request/v1")
    mission = request.get("mission")
    validate(mission)
    actions = request.get("actions")
    if not isinstance(actions, list) or len(actions) > 5000:
        raise ScenarioError("actions must be an array of at most 5000 events")
    edges = {e["id"]: deepcopy(e) for e in mission["edges"]}
    robots = {r["id"]: r for r in mission["robots"]}
    tasks = {t["id"]: t for t in mission["tasks"]}
    state = {r["id"]: {"node": r["node"], "elapsed_s": 0.0, "energy_wh": 0.0} for r in robots.values()}
    completed: set[str] = set()
    history = []
    for index, action in enumerate(actions):
        if not isinstance(action, dict):
            raise ScenarioError(f"action {index} must be an object")
        kind = action.get("kind")
        if kind == "observe_closure":
            edge_id = action.get("edge_id")
            if not isinstance(edge_id, str) or edge_id not in edges or not isinstance(action.get("closed"), bool):
                raise ScenarioError(f"action {index}: invalid closure observation")
            edges[edge_id]["closed"] = action["closed"]
        elif kind in ("move", "inspect"):
            robot_id = action.get("robot_id")
            if not isinstance(robot_id, str) or robot_id not in robots:
                raise ScenarioError(f"action {index}: unknown robot")
            robot, current = robots[robot_id], state[robot_id]
            if kind == "move":
                edge_id = action.get("edge_id")
                if not isinstance(edge_id, str) or edge_id not in edges:
                    raise ScenarioError(f"action {index}: unknown edge")
                edge = edges[edge_id]
                if edge.get("closed", False) or current["node"] not in (edge["from"], edge["to"]):
                    raise ScenarioError(f"action {index}: edge is closed or not incident to robot")
                node = edge["to"] if current["node"] == edge["from"] else edge["from"]
                elapsed = current["elapsed_s"] + edge["length_m"] / robot["speed_mps"]
                energy = current["energy_wh"] + edge["length_m"] * robot["wh_per_m"]
            else:
                task_id = action.get("task_id")
                if not isinstance(task_id, str) or task_id not in tasks or task_id in completed:
                    raise ScenarioError(f"action {index}: unknown or completed task")
                task = tasks[task_id]
                if current["node"] != task["node"]:
                    raise ScenarioError(f"action {index}: robot is not at task node")
                node, elapsed, energy = current["node"], current["elapsed_s"] + task["duration_s"], current["energy_wh"]
            if elapsed > mission["time_limit_s"] or energy > robot["battery_wh"] * (1 - robot["reserve_fraction"]):
                raise ScenarioError(f"action {index}: resource limit exceeded")
            current.update(node=node, elapsed_s=elapsed, energy_wh=energy)
            if kind == "inspect":
                completed.add(task_id)
        else:
            raise ScenarioError(f"action {index}: unknown kind")
        history.append({"event_index": index, "robots": deepcopy(state), "completed_task_ids": sorted(completed),
                        "closed_edge_ids": sorted(e["id"] for e in edges.values() if e.get("closed", False))})
    return {"schema": "minescout.world-result/v1", "synthetic_only": True, "safety_clearance": None,
            "robots": state, "completed_task_ids": sorted(completed), "history": history}
