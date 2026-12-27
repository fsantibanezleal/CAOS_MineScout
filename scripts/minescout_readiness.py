"""Read-only admission of the product's deterministic synthetic export."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_minescout_bake import validate as validate_bake


def validate(root: Path) -> None:
    validate_bake(root)
