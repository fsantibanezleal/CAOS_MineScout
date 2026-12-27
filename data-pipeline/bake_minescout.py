"""Export the authored MineScout case set to an empty directory."""
import argparse
from pathlib import Path

from pipeline.minescout.bake import bake


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    try:
        manifest = bake(args.output)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(f"Exported {len(manifest['files'])} documents")


if __name__ == "__main__":
    main()
