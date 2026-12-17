"""Run the synthetic CPU baseline: python data-pipeline/run_minescout.py INPUT [OUTPUT]."""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pipeline.minescout.planner import plan_method

parser = argparse.ArgumentParser(description="Plan a synthetic inspection mission on a CPU graph.")
parser.add_argument("input", nargs="?", default="data/examples/linear-drift.json")
parser.add_argument("output", nargs="?", default="data/derived/minescout-result.json")
parser.add_argument("--method", choices=("greedy", "auction"), default="greedy")
args = parser.parse_args()
source = Path(args.input)
destination = Path(args.output)
result = plan_method(json.loads(source.read_text(encoding="utf-8")), args.method)
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
print(f"wrote {destination}")
