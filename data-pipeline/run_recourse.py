"""Run the bounded synthetic uncertainty recourse method on a CPU."""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pipeline.minescout.recourse import plan_recourse

parser = argparse.ArgumentParser(description="Run exact tiny-instance recourse over a finite synthetic uncertainty set.")
parser.add_argument("request", nargs="?", default="data/examples/recourse-request.json")
parser.add_argument("output", nargs="?", default="data/derived/recourse-result.json")
args = parser.parse_args()
source = Path(args.request)
destination = Path(args.output)
result = plan_recourse(json.loads(source.read_text(encoding="utf-8")))
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
print(f"wrote {destination}")
