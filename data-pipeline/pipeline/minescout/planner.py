"""Deterministic CPU baseline for synthetic underground inspection scenarios."""
from __future__ import annotations

import hashlib
import heapq
import json
import math
from collections import defaultdict
from functools import lru_cache
from typing import Any


class ScenarioError(ValueError):
    pass


def validate(s: dict[str, Any]) -> None:
    if not isinstance(s, dict):
        raise ScenarioError("scenario must be an object")
    if s.get("schema") != "minescout.input/v2":
        raise ScenarioError("schema must be minescout.input/v2")
    for group in ("nodes", "edges", "robots", "tasks"):
        if not isinstance(s.get(group), list):
            raise ScenarioError(f"{group} must be an array")
    ids: dict[str, set[str]] = {}
    limits = {"nodes": 500, "edges": 2000, "robots": 20, "tasks": 200}
    for group in ("nodes", "edges", "robots", "tasks"):
        if len(s[group]) > limits[group]:
            raise ScenarioError(f"{group} exceeds the {limits[group]} item limit")
        if any(not isinstance(item, dict) for item in s[group]):
            raise ScenarioError(f"{group} entries must be objects")
        id_key = {"nodes": "id", "edges": "id", "robots": "id", "tasks": "id"}[group]
        values = [x.get(id_key) for x in s[group]]
        if any(not isinstance(x, str) or not x for x in values) or len(set(values)) != len(values):
            raise ScenarioError(f"{group} IDs must be nonempty and unique")
        ids[group] = set(values)
    for e in s["edges"]:
        _number(e, "length_m", minimum=0)
        _number(e, "hazard_index", minimum=0, maximum=1)
        if e.get("from") not in ids["nodes"] or e.get("to") not in ids["nodes"]:
            raise ScenarioError("edge endpoint does not exist")
        if not isinstance(e.get("closed", False), bool):
            raise ScenarioError("edge closed must be boolean")
    for r in s["robots"]:
        if r.get("node") not in ids["nodes"]:
            raise ScenarioError("robot node does not exist")
        _number(r, "speed_mps", minimum=0, exclusive=True)
        _number(r, "battery_wh", minimum=0)
        _number(r, "reserve_fraction", minimum=0, maximum=1)
        _number(r, "wh_per_m", minimum=0)
    for t in s["tasks"]:
        if t.get("node") not in ids["nodes"]:
            raise ScenarioError("task node does not exist")
        _number(t, "duration_s", minimum=0)
        _number(t, "priority", minimum=0)
    _number(s, "time_limit_s", minimum=0, exclusive=True)


def _number(obj: dict[str, Any], key: str, *, minimum: float, maximum: float | None = None, exclusive: bool = False) -> float:
    v = obj.get(key)
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        raise ScenarioError(f"{key} must be finite numeric")
    if v <= minimum if exclusive else v < minimum:
        raise ScenarioError(f"{key} below allowed minimum")
    if maximum is not None and v > maximum:
        raise ScenarioError(f"{key} above allowed maximum")
    return float(v)


def _path(graph: dict[str, list[tuple[str, str, float, float]]], start: str, goal: str) -> tuple[list[str], float] | None:
    q = [(0.0, start)]
    best = {start: 0.0}
    prev: dict[str, tuple[str, str]] = {}
    settled: set[str] = set()
    while q:
        d, u = heapq.heappop(q)
        if d != best.get(u) or u in settled:
            continue
        settled.add(u)
        if u == goal:
            break
        for v, eid, length, risk in sorted(graph.get(u, [])):
            if v in settled:
                continue
            cost = length * (1.0 + risk)
            nd = d + cost
            if nd < best.get(v, math.inf) or (nd == best.get(v, math.inf) and eid < prev.get(v, ("", "~"))[1]):
                best[v] = nd
                prev[v] = (u, eid)
                heapq.heappush(q, (nd, v))
    if goal not in best:
        return None
    edges, node = [], goal
    while node != start:
        node, eid = prev[node]
        edges.append(eid)
    return list(reversed(edges)), best[goal]


def _route_index(graph):
    """Cache shortest-path trees per mission; materialize edges only for accepted bids.

    A full tree settles nodes in the same order as _path. Its lifetime is one plan,
    so closures or changes to another mission cannot reuse stale routes.
    """
    @lru_cache(maxsize=None)
    def tree(start):
        queue = [(0.0, start)]
        best, previous, metres = {start: 0.0}, {}, {start: 0.0}
        settled = set()
        while queue:
            distance, node = heapq.heappop(queue)
            if distance != best.get(node) or node in settled:
                continue
            settled.add(node)
            for dest, edge_id, length, risk in sorted(graph.get(node, [])):
                if dest in settled:
                    continue
                candidate = distance + length * (1.0 + risk)
                if candidate < best.get(dest, math.inf) or (
                    candidate == best.get(dest, math.inf) and edge_id < previous.get(dest, ("", "~"))[1]
                ):
                    best[dest] = candidate
                    previous[dest] = (node, edge_id)
                    metres[dest] = metres[node] + length
                    heapq.heappush(queue, (candidate, dest))
        return best, previous, metres

    def route(start, goal, *, edges=False):
        best, previous, metres = tree(start)
        if goal not in best:
            return None
        if not edges:
            return metres[goal], best[goal]
        result, node = [], goal
        while node != start:
            node, edge_id = previous[node]
            result.append(edge_id)
        return list(reversed(result))

    return route


def plan(s: dict[str, Any], seed: int = 0) -> dict[str, Any]:
    validate(s)
    graph: dict[str, list[tuple[str, str, float, float]]] = defaultdict(list)
    for e in s["edges"]:
        if not e.get("closed", False):
            graph[e["from"]].append((e["to"], e["id"], float(e["length_m"]), float(e["hazard_index"])))
            graph[e["to"]].append((e["from"], e["id"], float(e["length_m"]), float(e["hazard_index"])))
    route_index = _route_index(graph)
    robots = sorted(s["robots"], key=lambda x: x["id"])
    tasks = sorted(s["tasks"], key=lambda x: (-x["priority"], x["id"]))
    state = {r["id"]: {"node": r["node"], "elapsed": 0.0, "energy": 0.0, "edges": [], "tasks": []} for r in robots}
    for task in tasks:
        candidates = []
        for robot in robots:
            st = state[robot["id"]]
            found = route_index(st["node"], task["node"])
            if found is None:
                continue
            length, _ = found
            energy = length * robot["wh_per_m"]
            travel = length / robot["speed_mps"]
            new_e = st["energy"] + energy
            new_t = st["elapsed"] + travel + task["duration_s"]
            if new_e <= robot["battery_wh"] * (1.0 - robot["reserve_fraction"]) and new_t <= s["time_limit_s"]:
                candidates.append((new_t, robot["id"], robot, st, st["node"], energy, travel))
        if candidates:
            _, _, robot, st, start, energy, travel = min(candidates, key=lambda x: (x[0], x[1]))
            st["edges"].extend(route_index(start, task["node"], edges=True))
            st["tasks"].append(task["id"])
            st["node"] = task["node"]
            st["energy"] += energy
            st["elapsed"] += travel + task["duration_s"]
    assignments = [{"robot_id": r["id"], "task_ids": state[r["id"]]["tasks"], "edge_ids": state[r["id"]]["edges"],
                    "estimated_energy_wh": state[r["id"]]["energy"], "elapsed_s": state[r["id"]]["elapsed"]} for r in robots]
    payload = json.dumps(s, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    return {"schema": "minescout.result/v1", "algorithm": "priority-greedy-risk-weighted-dijkstra/v1", "input_sha256": hashlib.sha256(payload).hexdigest(),
            "seed": int(seed), "assignments": assignments, "unassigned_task_ids": [t["id"] for t in tasks if not any(t["id"] in a["task_ids"] for a in assignments)],
            "synthetic_only": True, "safety_clearance": None}


def auction_plan(s: dict[str, Any], seed: int = 0) -> dict[str, Any]:
    """Sequential single-item auction using feasible marginal time/risk bids.

    This is a deliberately small graph adaptation of the published auction idea: it has no mesh,
    runtime replanning, behavior trees, onboard autonomy, or 3-D robot dynamics.
    """
    validate(s)
    graph: dict[str, list[tuple[str, str, float, float]]] = defaultdict(list)
    for e in s["edges"]:
        if not e.get("closed", False):
            graph[e["from"]].append((e["to"], e["id"], float(e["length_m"]), float(e["hazard_index"])))
            graph[e["to"]].append((e["from"], e["id"], float(e["length_m"]), float(e["hazard_index"])))
    route_index = _route_index(graph)
    robots = sorted(s["robots"], key=lambda x: x["id"])
    pending = {t["id"]: t for t in s["tasks"]}
    states = {r["id"]: {"node": r["node"], "elapsed": 0.0, "energy": 0.0, "edges": [], "tasks": []} for r in robots}
    while pending:
        bids: list[tuple[float, str, str, dict[str, Any], str, float, float, float]] = []
        for task in pending.values():
            for robot in robots:
                st = states[robot["id"]]
                costs = route_index(st["node"], task["node"])
                if costs is None:
                    continue
                length, weighted_length = costs
                energy = length * float(robot["wh_per_m"])
                travel = length / float(robot["speed_mps"])
                elapsed = travel + float(task["duration_s"])
                if st["energy"] + energy > float(robot["battery_wh"]) * (1.0 - float(robot["reserve_fraction"])):
                    continue
                if st["elapsed"] + elapsed > float(s["time_limit_s"]):
                    continue
                # A larger bid is more priority per unit of marginal travel, risk, and dwell.
                marginal_cost = elapsed + weighted_length * 0.01
                bid = float(task["priority"]) / max(marginal_cost, 1e-9)
                bids.append((bid, task["id"], robot["id"], task, st["node"], length, energy, elapsed))
        if not bids:
            break
        _, task_id, robot_id, task, start, _, energy, elapsed = min(
            bids, key=lambda x: (-x[0], x[1], x[2])
        )
        st = states[robot_id]
        st["edges"].extend(route_index(start, task["node"], edges=True))
        st["tasks"].append(task_id)
        st["node"] = task["node"]
        st["energy"] += energy
        st["elapsed"] += elapsed
        del pending[task_id]
    assignments = [{"robot_id": r["id"], "task_ids": states[r["id"]]["tasks"], "edge_ids": states[r["id"]]["edges"],
                    "estimated_energy_wh": states[r["id"]]["energy"], "elapsed_s": states[r["id"]]["elapsed"]} for r in robots]
    payload = json.dumps(s, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    return {"schema": "minescout.result/v1", "algorithm": "sequential-auction-risk-aware/v1", "input_sha256": hashlib.sha256(payload).hexdigest(),
            "seed": int(seed), "assignments": assignments, "unassigned_task_ids": sorted(pending),
            "synthetic_only": True, "safety_clearance": None}


def plan_method(s: dict[str, Any], method: str = "greedy", seed: int = 0) -> dict[str, Any]:
    if method == "greedy":
        return plan(s, seed)
    if method == "auction":
        return auction_plan(s, seed)
    raise ScenarioError("method must be 'greedy' or 'auction'")
