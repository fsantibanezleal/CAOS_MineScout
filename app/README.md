# Optional read-only API

The static workbench runs without a server. To serve the indexed synthetic exports over HTTP, install
`requirements-api.txt` in an external environment and run `python -m uvicorn app.main:app`.

The API exposes `GET /health`, `GET /api/bake` and `GET /api/missions/{mission}/{kind}`.
Only indexed mission documents are served. Unknown names return 404 and unavailable data returns 503.
The contract is in `docs/contracts/api.openapi.json`.
