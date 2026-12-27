"""Prospective synthetic paired study. The mission is the sampling unit."""
from __future__ import annotations

import hashlib
import json
import random
from pathlib import Path

from .evaluation import evaluate

ROOT = Path(__file__).resolve().parents[3]
MANIFEST = ROOT / "docs/research/study-protocol-v2.json"


def digest(path: Path) -> str:
    """Hash UTF-8 text with LF endings so Git checkout settings cannot alter identity."""
    return hashlib.sha256(path.read_text(encoding="utf-8").encode("utf-8")).hexdigest()


def generate(seed: int) -> dict:
    """Draw one small synthetic graph from the preregistered distribution."""
    rng = random.Random(seed)
    nodes = ["entry", "junction", "east", "west"]
    pairs = [(0, 1), (1, 2), (1, 3), (2, 3)]
    if rng.random() < .5:
        pairs.append((0, 3))
    edges = [{"id": f"e{i}", "from": nodes[a], "to": nodes[b],
              "length_m": rng.randint(10, 45), "hazard_index": rng.choice([0, .1, .3, .6])}
             for i, (a, b) in enumerate(pairs)]
    robots = [{"id": f"r{i}", "node": rng.choice(nodes[:2]),
               "speed_mps": rng.choice([1, 1.5, 2]), "battery_wh": rng.randint(120, 360),
               "reserve_fraction": .2, "wh_per_m": rng.choice([2, 3])} for i in range(2)]
    tasks = [{"id": f"t{i}", "node": rng.choice(nodes[1:]), "priority": rng.randint(1, 5),
              "duration_s": rng.randint(15, 60)} for i in range(3)]
    return {"schema": "minescout.recourse-request/v1", "mission": {
        "schema": "minescout.input/v2", "time_limit_s": rng.randint(80, 180),
        "nodes": [{"id": n} for n in nodes], "edges": edges, "robots": robots, "tasks": tasks},
        "uncertain_edge_ids": sorted(e["id"] for e in rng.sample(edges, 2)),
        "battery_scales": [.75], "uncertainty_budget": 2}


def interval(values: list[float], seed: int, draws: int) -> list[float]:
    """Percentile bootstrap of the paired mission-level mean difference."""
    rng = random.Random(seed)
    means = sorted(sum(rng.choices(values, k=len(values))) / len(values) for _ in range(draws))
    return [means[int(.025 * (draws - 1))], means[int(.975 * (draws - 1))]]


def run(protocol_path: Path = MANIFEST) -> dict:
    protocol = json.loads(protocol_path.read_text(encoding="utf-8"))
    for name, expected in protocol["source_sha256"].items():
        if digest(ROOT / name) != expected:
            raise ValueError(f"preregistered source changed: {name}")
    rows = []
    for seed in range(protocol["first_seed"], protocol["first_seed"] + protocol["missions"]):
        request = generate(seed)
        result = evaluate(request)
        scenarios = result["scenarios"]
        worst = {method: min(s["methods"][method]["covered_priority"] for s in scenarios)
                 for method in ("greedy", "auction", "recourse")}
        rows.append({"seed": seed, "request": request, "evaluation": result, "worst_coverage": worst})
    comparisons = {}
    for baseline in ("greedy", "auction"):
        differences = [r["worst_coverage"]["recourse"] - r["worst_coverage"][baseline] for r in rows]
        comparisons[baseline] = {"paired_mean": sum(differences) / len(differences),
                                 "bootstrap_95_percentile": interval(differences, protocol["bootstrap_seed"],
                                                                      protocol["bootstrap_draws"]),
                                 "wins": sum(d > 0 for d in differences),
                                 "ties": sum(d == 0 for d in differences),
                                 "losses": sum(d < 0 for d in differences)}
    return {"schema": "minescout.synthetic-study/v2", "protocol_sha256": digest(protocol_path),
            "synthetic_only": True, "superiority_claim": None, "comparisons": comparisons, "missions": rows}
