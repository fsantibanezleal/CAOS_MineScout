"""Print paired results for the authored development cases."""
import json

from pipeline.minescout.cases import development_cases
from pipeline.minescout.evaluation import evaluate


def main() -> None:
    results = {name: evaluate(request) for name, request in development_cases().items()}
    print(json.dumps({"schema": "minescout.development-batch/v1", "cases": results,
                      "synthetic_only": True, "superiority_claim": None}, indent=2, sort_keys=True, allow_nan=False))


if __name__ == "__main__":
    main()
