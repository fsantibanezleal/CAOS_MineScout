"""Authored synthetic missions for development comparisons. No mine telemetry is used."""
from copy import deepcopy


def development_cases() -> dict[str, dict]:
    """Return independent request objects with explicit uncertainty budgets."""
    base = {
        "schema": "minescout.recourse-request/v1",
        "mission": {
            "schema": "minescout.input/v2", "time_limit_s": 180,
            "nodes": [{"id": n} for n in ("entry", "junction", "face")],
            "edges": [
                {"id": "e1", "from": "entry", "to": "junction", "length_m": 35, "hazard_index": .1},
                {"id": "e2", "from": "junction", "to": "face", "length_m": 20, "hazard_index": .2},
            ],
            "robots": [
                {"id": "uav-1", "node": "entry", "speed_mps": 1.2, "battery_wh": 600, "reserve_fraction": .25, "wh_per_m": 3},
                {"id": "uav-2", "node": "junction", "speed_mps": 1, "battery_wh": 420, "reserve_fraction": .2, "wh_per_m": 2.8},
            ],
            "tasks": [{"id": "face-check", "node": "face", "priority": 5, "duration_s": 60},
                      {"id": "junction-check", "node": "junction", "priority": 3, "duration_s": 35}],
        },
        "uncertain_edge_ids": ["e1", "e2"], "battery_scales": [.8], "uncertainty_budget": 2,
    }
    cases = {name: deepcopy(base) for name in (
        "linear-access", "alternate-access", "battery-limited", "priority-contention", "time-limited", "isolated-face"
    )}
    alternate = cases["alternate-access"]
    alternate["mission"]["edges"].append({"id": "e3", "from": "entry", "to": "face", "length_m": 75, "hazard_index": .4})
    alternate["uncertain_edge_ids"].append("e3")
    for robot in cases["battery-limited"]["mission"]["robots"]:
        robot["battery_wh"] = 95
    cases["battery-limited"]["battery_scales"] = [.6, .8]
    contention = cases["priority-contention"]["mission"]
    contention["tasks"].extend([
        {"id": "entry-check", "node": "entry", "priority": 2, "duration_s": 40},
        {"id": "face-repeat", "node": "face", "priority": 4, "duration_s": 65},
    ])
    cases["time-limited"]["mission"]["time_limit_s"] = 65
    cases["isolated-face"]["mission"]["edges"][1]["closed"] = True
    cases["isolated-face"]["uncertain_edge_ids"] = ["e1"]
    return cases
