"""Run MineScout's CPU planners on a supplied JSON contract."""
import argparse
import json
from pathlib import Path
import sys

from pipeline.minescout.evaluation import evaluate
from pipeline.minescout.planner import plan_method, ScenarioError
from pipeline.minescout.recourse import plan_recourse
from pipeline.minescout.world import simulate


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("method", choices=("greedy", "auction", "recourse", "evaluate", "simulate"))
    parser.add_argument("input", type=Path, help="mission or recourse request JSON")
    args = parser.parse_args()
    try:
        payload = json.loads(args.input.read_text(encoding="utf-8-sig"))
        if args.method == "simulate":
            result = simulate(payload)
        elif args.method == "recourse":
            result = plan_recourse(payload)
        elif args.method == "evaluate":
            result = evaluate(payload)
        else:
            result = plan_method(payload, args.method)
        print(json.dumps(result, indent=2, sort_keys=True, allow_nan=False))
    except (OSError, ValueError, TypeError, KeyError, ScenarioError) as error:
        print(f"MineScout: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
