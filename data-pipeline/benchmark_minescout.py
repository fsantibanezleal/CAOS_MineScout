"""Measure bounded CPU planning workloads. Results are synthetic, not field evidence."""
from __future__ import annotations

import argparse
import json
import platform
import random
import subprocess
import sys
import time

from pipeline.minescout.planner import plan_method, validate

SIZES = ((20, 40, 2, 10), (100, 400, 10, 100), (500, 2000, 20, 200))


def workload(size: tuple[int, int, int, int], seed: int) -> dict:
    n, edge_count, robots, tasks = size
    rng = random.Random(seed)
    edges = []
    for offset in range(1, n):
        for start in range(n):
            if len(edges) == edge_count:
                break
            edges.append({"id": f"e{len(edges):04}", "from": f"n{start:03}",
                          "to": f"n{(start + offset) % n:03}",
                          "length_m": rng.randint(5, 40), "hazard_index": rng.randint(0, 5) / 10})
        if len(edges) == edge_count:
            break
    return {"schema": "minescout.input/v2", "time_limit_s": 10000,
            "nodes": [{"id": f"n{i:03}"} for i in range(n)], "edges": edges,
            "robots": [{"id": f"r{i:02}", "node": f"n{rng.randrange(n):03}",
                        "speed_mps": 1.5, "battery_wh": 2000, "reserve_fraction": .2,
                        "wh_per_m": 2} for i in range(robots)],
            "tasks": [{"id": f"t{i:03}", "node": f"n{rng.randrange(n):03}",
                       "priority": rng.randint(1, 5), "duration_s": 15} for i in range(tasks)]}


def peak_rss_bytes() -> int | None:
    if sys.platform == "win32":
        import ctypes
        from ctypes import wintypes

        class Counters(ctypes.Structure):
            _fields_ = [("cb", wintypes.DWORD), ("faults", wintypes.DWORD)] + [
                (name, ctypes.c_size_t) for name in
                ("peak_working", "working", "peak_paged", "paged", "peak_nonpaged",
                 "nonpaged", "pagefile", "peak_pagefile")]

        counters = Counters()
        counters.cb = ctypes.sizeof(counters)
        process = ctypes.windll.kernel32.GetCurrentProcess
        process.restype = wintypes.HANDLE
        query = ctypes.windll.psapi.GetProcessMemoryInfo
        query.argtypes = [wintypes.HANDLE, ctypes.POINTER(Counters), wintypes.DWORD]
        return counters.peak_working if query(process(), ctypes.byref(counters), counters.cb) else None
    import resource
    value = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return int(value if sys.platform == "darwin" else value * 1024)


def worker(index: int, method: str, repetitions: int) -> dict:
    raw = json.dumps(workload(SIZES[index], 713), allow_nan=False)
    samples = []
    for _ in range(repetitions + 1):
        start = time.perf_counter()
        mission = json.loads(raw)
        parsed = time.perf_counter()
        validate(mission)
        validated = time.perf_counter()
        result = plan_method(mission, method)
        planned = time.perf_counter()
        encoded = json.dumps(result, allow_nan=False, sort_keys=True)
        exported = time.perf_counter()
        samples.append({"parse_s": parsed - start, "validate_s": validated - parsed,
                        "plan_including_validation_s": planned - validated,
                        "export_s": exported - planned, "output_bytes": len(encoded.encode())})
    return {"size": SIZES[index], "method": method, "seed": 713, "warmup": samples[0],
            "samples": samples[1:], "peak_rss_bytes": peak_rss_bytes()}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repetitions", type=int, default=10)
    parser.add_argument("--worker", nargs=2, metavar=("SIZE_INDEX", "METHOD"))
    parser.add_argument("--startup", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if not 1 <= args.repetitions <= 100:
        parser.error("repetitions must be between 1 and 100")
    if args.worker:
        print(json.dumps(worker(int(args.worker[0]), args.worker[1], args.repetitions)))
        return
    if args.startup:
        return
    start = time.perf_counter()
    subprocess.run([sys.executable, "-B", __file__, "--startup"], check=True, capture_output=True)
    startup = time.perf_counter() - start
    rows = []
    for index in range(len(SIZES)):
        for method in ("greedy", "auction"):
            start = time.perf_counter()
            result = subprocess.run([sys.executable, "-B", __file__, "--worker", str(index), method,
                                     "--repetitions", str(args.repetitions)],
                                    check=True, capture_output=True, text=True)
            elapsed = time.perf_counter() - start
            row = json.loads(result.stdout)
            row["worker_wall_s"] = elapsed
            rows.append(row)
    print(json.dumps({"platform": platform.platform(), "python": platform.python_version(),
                      "cold_process_startup_s": startup,
                      "synthetic_only": True, "workloads": rows}, indent=2))


if __name__ == "__main__":
    main()
