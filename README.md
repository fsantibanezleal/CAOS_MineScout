# MineScout

MineScout is a research prototype for rehearsing underground post-blast aerial inspection missions on synthetic tunnel graphs. It compares a deterministic priority-greedy planner, a sequential auction, and a bounded finite-uncertainty recourse planner. It does not assess mine safety, validate an inspection plan, or control a robot.

Source repository: [CAOS_MineScout](https://github.com/fsantibanezleal/CAOS_MineScout). The public web app has not been deployed.

## Areas

| Area | Folder | Status | What it holds |
|---|---|---|---|
| Web | [`frontend/`](frontend/) | active | Bilingual web interface and interactive mission workbench. |
| API | [`app/`](app/) | dormant: the current prototype runs its planners locally | Unused read-only service scaffold from the application base. |
| Core pipelines | [`data-pipeline/`](data-pipeline/) | active | CPU mission validation, planning and artifact generation. |
| Packages | [NumPy](https://pypi.org/project/numpy/) | dormant: only the inherited generic pipeline still declares it | Dependency cleanup remains part of replacing the template pipeline. |
| Notebooks | [`notebooks/`](notebooks/) | dormant: inherited sample lessons need replacement | Notebook folders and the quality-check tooling. |
| Data | [`data/`](data/) | active | Synthetic tunnel requests and results; inherited demo artifacts still need removal. |
| Contracts | [`docs/contracts/`](docs/contracts/) | active | Versioned mission schemas alongside inherited rows awaiting cleanup. |
| Documentation | [`docs/`](docs/) | active | Mission design and research alongside base documents still being replaced. |
| Tests and gates | [`tests/`](tests/) and [`scripts/`](scripts/) | active | Unit, schema, replay, frontend and product quality checks. |
| Deploy | [`deploy/`](deploy/) | active | GitHub Pages deployment configuration; no release is live. |

## Run the CPU examples

Python 3.11 or later is required. Install the development dependencies with `python -m pip install -r requirements-dev.txt`.

```powershell
python data-pipeline/run_minescout.py data/examples/linear-drift.json data/derived/minescout-result.json --method greedy
python data-pipeline/run_minescout.py data/examples/linear-drift.json data/derived/minescout-auction-result.json --method auction
python data-pipeline/run_recourse.py data/examples/recourse-request.json data/derived/recourse-result.json
```

The recourse method enumerates a small declared synthetic uncertainty set. It is intended for method inspection, not operational dispatch.

## Validate the implemented core

```powershell
python -m pytest tests/unit tests/contracts/test_input_contract.py tests/contracts/test_result_contract.py tests/integration -q
cd frontend
npm ci
npm test -- --run
npm run build
```

See [`docs/research/problem-and-evidence.md`](docs/research/problem-and-evidence.md), [`docs/design/SDD.md`](docs/design/SDD.md), and [`docs/design/TDD.md`](docs/design/TDD.md) for problem evidence, architecture, current implementation, and open release gates.
