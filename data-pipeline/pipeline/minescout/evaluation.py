"""Paired synthetic evaluation. Scenario-wise oracle is a perfect-information upper bound."""
from __future__ import annotations

from copy import deepcopy
from functools import lru_cache
import argparse
import heapq
import json
import math
from pathlib import Path

from .planner import plan_method, ScenarioError
from .recourse import _scenarios, plan_recourse


def oracle(mission: dict) -> float:
    """Maximum covered priority over all task orders and robot assignments, for tiny graphs."""
    if len(mission["tasks"]) > 5 or len(mission["robots"]) > 3:
        raise ScenarioError("evaluation oracle supports at most 5 tasks and 3 robots")
    graph = {n["id"]: [] for n in mission["nodes"]}
    for edge in mission["edges"]:
        if edge.get("closed", False):
            continue
        cost = edge["length_m"] * (1 + edge["hazard_index"])
        for a, b in ((edge["from"], edge["to"]), (edge["to"], edge["from"])):
            graph[a].append((b, cost, edge["length_m"], edge["id"]))

    @lru_cache(maxsize=None)
    def distance(start, goal):
        costs, previous = {start: 0.0}, {}
        settled = set()
        queue = [(0.0, start)]
        while queue:
            cost, node = heapq.heappop(queue)
            if cost != costs[node] or node in settled:
                continue
            settled.add(node)
            if node == goal:
                break
            for dest, weight, metres, edge_id in sorted(graph[node]):
                if dest in settled:
                    continue
                candidate = cost + weight
                if candidate < costs.get(dest, math.inf) or (candidate == costs.get(dest, math.inf) and edge_id < previous.get(dest, ("", "~", 0))[1]):
                    costs[dest] = candidate
                    previous[dest] = (node, edge_id, metres)
                    heapq.heappush(queue, (candidate, dest))
        if goal not in costs:
            return math.inf
        length = 0.0
        while goal != start:
            goal, _, metres = previous[goal]
            length += metres
        return length

    robots = mission["robots"]
    tasks = mission["tasks"]
    best = 0.0
    def search(node, energy, elapsed, remaining, covered):
        nonlocal best
        best = max(best, covered)
        for index in remaining:
            task = tasks[index]
            for r, robot in enumerate(robots):
                length = distance(node[r], task["node"])
                e = energy[r] + length * robot["wh_per_m"]
                t = elapsed[r] + length / robot["speed_mps"] + task["duration_s"]
                if e > robot["battery_wh"] * (1 - robot["reserve_fraction"]) or t > mission["time_limit_s"]:
                    continue
                new_node, new_energy, new_time = node.copy(), energy.copy(), elapsed.copy()
                new_node[r], new_energy[r], new_time[r] = task["node"], e, t
                search(new_node, new_energy, new_time, remaining - {index}, covered + task["priority"])
    search([r["node"] for r in robots], [0.0] * len(robots), [0.0] * len(robots), set(range(len(tasks))), 0.0)
    return best


def evaluate(request: dict) -> dict:
    """Compare policies on identical declared scenarios without asserting superiority."""
    robust = plan_recourse(request)
    scenarios = _scenarios(request)
    mission = request["mission"]
    if len(mission["tasks"]) > 5 or len(mission["robots"]) > 3:
        raise ScenarioError("evaluation oracle supports at most 5 tasks and 3 robots")
    priority = {t["id"]: t["priority"] for t in mission["tasks"]}
    rows = []
    for scenario, recourse in zip(scenarios, robust["scenario_results"], strict=True):
        current = deepcopy(mission)
        closed = set(scenario["closed_edge_ids"])
        for edge in current["edges"]:
            edge["closed"] = edge.get("closed", False) or edge["id"] in closed
        for robot in current["robots"]:
            robot["battery_wh"] *= scenario["battery_scale"]
        methods = {}
        for method in ("greedy", "auction"):
            result = plan_method(current, method)
            methods[method] = {
                "covered_priority": sum(priority[t] for a in result["assignments"] for t in a["task_ids"]),
                "total_time_s": sum(a["elapsed_s"] for a in result["assignments"]),
                "total_energy_wh": sum(a["estimated_energy_wh"] for a in result["assignments"]),
            }
        methods["recourse"] = {k: recourse[k] for k in ("covered_priority", "total_time_s", "total_energy_wh")}
        rows.append({"scenario_id": scenario["scenario_id"], "oracle_covered_priority": oracle(current), "methods": methods})
    return {"schema": "minescout.paired-evaluation/v1", "synthetic_only": True,
            "oracle_scope": "perfect-information, all task orders, same route cost model",
            "scenarios": rows, "superiority_claim": None}


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate paired synthetic mission scenarios")
    parser.add_argument("request", type=Path, help="recourse request JSON")
    args = parser.parse_args()
    request = json.loads(args.request.read_text(encoding="utf-8-sig"))
    print(json.dumps(evaluate(request), indent=2, sort_keys=True, allow_nan=False))


if __name__ == "__main__":
    main()
