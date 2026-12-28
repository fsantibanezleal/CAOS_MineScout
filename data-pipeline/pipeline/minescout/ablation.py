"""Matched commitment ablation on prospectively declared synthetic missions."""
from __future__ import annotations

import json
from pathlib import Path

from .recourse import _scenarios, _solve
from .study import digest, generate, interval

ROOT = Path(__file__).resolve().parents[3]
PROTOCOL = ROOT / "docs/research/commitment-ablation-protocol.json"


def summarize(request: dict, protected: tuple[str, str] | None) -> dict | None:
    outcomes = [_solve(request["mission"], scenario, protected) for scenario in _scenarios(request)]
    if any(row is None for row in outcomes):
        return None
    return {
        "covered_priority": min(row["covered_priority"] for row in outcomes),
        "total_time_s": max(row["total_time_s"] for row in outcomes),
        "total_energy_wh": max(row["total_energy_wh"] for row in outcomes),
    }


def run() -> dict:
    protocol = json.loads(PROTOCOL.read_text(encoding="utf8"))
    for name, expected in protocol["source_sha256"].items():
        if digest(ROOT / name) != expected:
            raise ValueError(f"ablation source changed: {name}")
    rows = []
    for seed in range(protocol["first_seed"], protocol["first_seed"] + protocol["missions"]):
        request = generate(seed)
        empty = summarize(request, None)
        candidates = []
        for task in sorted(request["mission"]["tasks"], key=lambda t: t["id"]):
            for robot in sorted(request["mission"]["robots"], key=lambda r: r["id"]):
                pair = (task["id"], robot["id"])
                result = summarize(request, pair)
                if result is not None:
                    score = (-result["covered_priority"], result["total_time_s"],
                             result["total_energy_wh"], *pair)
                    candidates.append((score, pair, result))
        best = min(candidates, default=None)
        rows.append({"seed": seed, "empty": empty, "feasible_nonempty": len(candidates),
                     "best_nonempty_pair": list(best[1]) if best else None,
                     "best_nonempty": best[2] if best else None})
    differences = [r["best_nonempty"]["covered_priority"] - r["empty"]["covered_priority"]
                   for r in rows if r["best_nonempty"] is not None]
    summary = {"eligible": len(differences), "infeasible": len(rows) - len(differences),
               "wins": sum(d > 0 for d in differences), "ties": sum(d == 0 for d in differences),
               "losses": sum(d < 0 for d in differences),
               "paired_mean": sum(differences) / len(differences) if differences else None,
               "bootstrap_95_percentile": interval(differences, protocol["bootstrap_seed"],
                                                   protocol["bootstrap_draws"]) if differences else None}
    return {"schema": "minescout.commitment-ablation/v1", "synthetic_only": True,
            "protocol_sha256": digest(PROTOCOL), "summary": summary, "missions": rows}
