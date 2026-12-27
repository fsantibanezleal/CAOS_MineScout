"""Fail closed on malformed or uncited public evidence entries."""
import json
import sys
from pathlib import Path
p = Path(sys.argv[1] if len(sys.argv) > 1 else "content/sources.json")
data = json.loads(p.read_text(encoding="utf-8"))
rows = data.get("sources")
if not isinstance(rows, list) or not rows:
    raise SystemExit("sources must be a nonempty list")
ids = [x.get("id") for x in rows]
if len(set(ids)) != len(ids) or any(not isinstance(x, str) or not x for x in ids):
    raise SystemExit("source IDs must be nonempty and unique")
for row in rows:
    if not row.get("title") or not row.get("url", "").startswith("https://") or not isinstance(row.get("year"), int):
        raise SystemExit(f"invalid source entry: {row.get('id')}")
print(f"sources: {len(rows)} valid")
