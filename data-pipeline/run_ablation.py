"""Print the preregistered matched commitment ablation."""
import json

from pipeline.minescout.ablation import run

if __name__ == "__main__":
    print(json.dumps(run(), indent=2, sort_keys=True, allow_nan=False))
