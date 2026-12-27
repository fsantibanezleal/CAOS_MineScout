"""Run the frozen synthetic paired study and write its full evidence to stdout."""
import json

from pipeline.minescout.study import run

if __name__ == "__main__":
    print(json.dumps(run(), indent=2, sort_keys=True, allow_nan=False))
