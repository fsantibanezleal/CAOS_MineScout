"""Render vector figures from the committed synthetic study and CPU measurements."""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "manuscripts/shared/figures"
METHODS = ("greedy", "auction", "recourse")


def save(name, xlabel, ylabel):
    plt.xlabel(xlabel)
    plt.ylabel(ylabel)
    plt.grid(axis="y", alpha=0.25)
    plt.tight_layout()
    plt.savefig(OUTPUT / f"{name}.pdf", metadata={"CreationDate": None, "ModDate": None})
    plt.close()


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    study = json.loads((ROOT / "docs/evidence/synthetic-study-v2.json").read_text(encoding="utf-8"))
    cpu = json.loads((ROOT / "docs/evidence/cpu-benchmark.json").read_text(encoding="utf-8"))
    missions = study["missions"]
    index = list(range(1, len(missions) + 1))
    coverage = {m: [r["worst_coverage"][m] for r in missions] for m in METHODS}
    base = {m: [r["evaluation"]["scenarios"][0]["methods"][m] for r in missions] for m in METHODS}
    plt.rcParams.update({"font.size": 9, "figure.figsize": (5.8, 3.3), "axes.spines.top": False,
                         "axes.spines.right": False, "pdf.fonttype": 42})

    for baseline in METHODS[:2]:
        plt.figure()
        delta = [a - b for a, b in zip(coverage["recourse"], coverage[baseline], strict=True)]
        plt.bar(index, delta, color="0.35", hatch="//")
        save(f"difference-{baseline}", "Synthetic mission index", "Priority difference")
    plt.figure()
    for m, style in zip(METHODS, ("o-", "s--", "^:"), strict=True):
        plt.plot(index, coverage[m], style, label=m, markersize=3)
    plt.legend()
    save("worst-coverage", "Synthetic mission index", "Worst covered priority")

    for field, label, name in (("total_time_s", "Base summed time (s)", "base-time"),
                               ("total_energy_wh", "Base summed energy (Wh)", "base-energy")):
        plt.figure()
        for m, style in zip(METHODS, ("o", "s", "^"), strict=True):
            plt.scatter([r["covered_priority"] for r in base[m]], [r[field] for r in base[m]],
                        marker=style, facecolors="none", edgecolors="0.25", label=m)
        plt.legend()
        save(name, "Base covered priority", label)

    plt.figure()
    for m, style in zip(METHODS, ("o-", "s--", "^:"), strict=True):
        gaps = [r["evaluation"]["scenarios"][0]["oracle_covered_priority"] - base[m][i]["covered_priority"]
                for i, r in enumerate(missions)]
        plt.plot(index, gaps, style, label=m, markersize=3)
    plt.legend()
    save("oracle-gap", "Synthetic mission index", "Base oracle priority gap")

    plt.figure()
    counts = [len(r["evaluation"]["scenarios"]) for r in missions]
    plt.bar(index, counts, color="0.5")
    save("scenario-count", "Synthetic mission index", "Finite scenarios")

    plt.figure()
    for method, style in (("greedy", "o-"), ("auction", "s--")):
        rows = [r for r in cpu["workloads"] if r["method"] == method]
        plt.plot([r["size"][0] for r in rows],
                 [max(s["plan_including_validation_s"] for s in r["samples"]) for r in rows], style, label=method)
    plt.legend()
    save("cpu-time", "Graph nodes", "Maximum observed plan time (s)")
    plt.figure()
    for method, style in (("greedy", "o-"), ("auction", "s--")):
        rows = [r for r in cpu["workloads"] if r["method"] == method]
        plt.plot([r["size"][0] for r in rows], [r["peak_rss_bytes"] / 2**20 for r in rows], style, label=method)
    plt.legend()
    save("cpu-memory", "Graph nodes", "Peak worker RSS (MiB)")

    plt.figure()
    for baseline, offset, hatch in (("greedy", -0.18, "//"), ("auction", 0.18, "..")):
        c = study["comparisons"][baseline]
        plt.bar([i + offset for i in range(3)], [c[k] for k in ("wins", "ties", "losses")],
                width=0.36, label=baseline, color="0.65", hatch=hatch)
    plt.xticks(range(3), ("Win", "Tie", "Loss"))
    plt.legend()
    save("paired-counts", "Recourse versus baseline", "Mission count")

    plt.figure()
    for m, style in zip(METHODS, ("o-", "s--", "^:"), strict=True):
        nominal = [r["covered_priority"] for r in base[m]]
        plt.plot(index, [a - b for a, b in zip(nominal, coverage[m], strict=True)], style, label=m, markersize=3)
    plt.legend()
    save("nominal-drop", "Synthetic mission index", "Base minus worst priority")


if __name__ == "__main__":
    main()
