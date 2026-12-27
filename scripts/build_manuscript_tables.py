"""Generate manuscript tables directly from committed evidence and case exports."""
from __future__ import annotations

import json
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "manuscripts/shared"
METHODS = ("greedy", "auction", "recourse")


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def table(label, caption, header, rows):
    lines = [r"\begin{table}[ht]\centering", rf"\caption{{{caption}}}\label{{tab:{label}}}",
             r"\begin{tabular}{" + "l" * len(header) + "}", r"\toprule",
             " & ".join(header) + r" \\", r"\midrule"]
    lines.extend(" & ".join(map(str, row)) + r" \\" for row in rows)
    return "\n".join(lines + [r"\bottomrule", r"\end{tabular}", r"\end{table}"])


def main():
    study = read("docs/evidence/synthetic-study-v2.json")
    cpu = read("docs/evidence/cpu-benchmark.json")
    sensitivity = read("docs/evidence/synthetic-sensitivity.json")
    missions = study["missions"]
    tables = {}
    tables["protocol"] = table("protocol", "Design and sampling units for the prospective synthetic study of bounded inspection allocation across generated missions.",
        ("Quantity", "Value"), [("Missions", len(missions)), ("First seed", missions[0]["seed"]),
        ("Last seed", missions[-1]["seed"]), ("Robots per mission", 2), ("Tasks per mission", 3),
        ("Bootstrap draws", 5000), ("Sampling unit", "Mission")])
    tables["comparisons"] = table("comparisons", "Paired worst coverage differences and percentile intervals across complete synthetic missions for both baseline policies.",
        ("Baseline", "Mean", "95\\% interval", "W/T/L"),
        [(m, f"{c['paired_mean']:.3f}", f"{c['bootstrap_95_percentile'][0]:.3f} to {c['bootstrap_95_percentile'][1]:.3f}",
          f"{c['wins']}/{c['ties']}/{c['losses']}") for m, c in study["comparisons"].items()])
    tables["base"] = table("base", "Mean base scenario priority, summed robot time and energy across the twenty four synthetic missions.",
        ("Policy", "Priority", "Time (s)", "Energy (Wh)"),
        [(m, *(f"{mean(r['evaluation']['scenarios'][0]['methods'][m][k] for r in missions):.2f}"
               for k in ("covered_priority", "total_time_s", "total_energy_wh"))) for m in METHODS])
    tables["oracle"] = table("oracle", "Mean base scenario coverage gap to the perfect information oracle on the same synthetic mission graphs.",
        ("Policy", "Mean gap", "Maximum gap"),
        [(m, f"{mean(g):.3f}", f"{max(g):.3f}") for m in METHODS
         for g in [[r["evaluation"]["scenarios"][0]["oracle_covered_priority"] -
                    r["evaluation"]["scenarios"][0]["methods"][m]["covered_priority"] for r in missions]]])
    tables["cpu"] = table("cpu", "Maximum observed planning times and peak worker memory for the measured greedy and auction CPU workloads.",
        ("Nodes", "Policy", "Time (s)", "RSS (MiB)"),
        [(r["size"][0], r["method"], f"{max(s['plan_including_validation_s'] for s in r['samples']):.3f}",
          f"{r['peak_rss_bytes'] / 2**20:.1f}") for r in cpu["workloads"]])
    tables["sensitivity"] = table("sensitivity", "Exploratory event budget sensitivity on reused synthetic missions with mean worst coverage and scenario counts.",
        ("Budget", "Mean coverage", "Scenarios"),
        [(budget, f"{mean(r['outcomes'][budget]['worst_case']['covered_priority'] for r in sensitivity['missions']):.3f}",
          f"{mean(r['outcomes'][budget]['scenarios'] for r in sensitivity['missions']):.2f}") for budget in range(3)])
    cases = read("data/derived/bake/index.json")["files"]
    names = sorted({p.split("/")[0] for p in cases})
    rows = []
    for name in names:
        request = read(f"data/derived/bake/{name}/request.json")
        mission = request["mission"]
        rows.append((name.replace("-", " "), len(mission["nodes"]), len(mission["edges"]),
                     len(mission["robots"]), len(mission["tasks"])))
    tables["cases"] = table("cases", "Dimensions of the six authored synthetic cases distributed with the MineScout static workbench and export.",
        ("Case", "Nodes", "Edges", "Robots", "Tasks"), rows)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "tables-report.tex").write_text("\n\n".join(tables.values()) + "\n", encoding="utf-8", newline="\n")
    (OUT / "tables-study.tex").write_text("\n\n".join(tables[k] for k in ("protocol", "comparisons", "oracle", "sensitivity")) + "\n",
                                          encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
