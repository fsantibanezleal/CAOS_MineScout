# MineScout

MineScout compares finite-scenario inspection planning and matched commitment evidence. It is a research prototype for rehearsing underground post-blast aerial inspection missions on synthetic tunnel graphs. It compares a deterministic priority-greedy planner, a sequential auction, and a bounded finite-uncertainty recourse planner. It does not assess mine safety, validate an inspection plan, or control a robot.

Source repository: [CAOS_MineScout](https://github.com/fsantibanezleal/CAOS_MineScout). Web release target: [MineScout](https://minescout.fasl-work.com/).

Manuscript records: [technical report](https://doi.org/10.5281/zenodo.25692438) and [matched study](https://doi.org/10.5281/zenodo.25692441).

## Areas

| Area | Folder | Status | What it holds |
|---|---|---|---|
| Web | [`frontend/`](frontend/) | active | Bilingual web interface and interactive mission workbench. |
| API | [`app/`](app/) | active | Read-only service for indexed synthetic exports. The browser computes locally. |
| Core pipelines | [`data-pipeline/`](data-pipeline/) | active | CPU mission validation, planning and artifact generation. |
| Packages | [jsonschema](https://pypi.org/project/jsonschema/) | active | The CPU planner uses the standard library. Validation and notebooks have separate dependencies. |
| Notebooks | [`notebooks/`](notebooks/) | active | Eight mirrored English and Spanish lessons cover the tool and its evidence boundaries. |
| Data | [`data/`](data/) | active | Synthetic tunnel requests and reproducible results. |
| Contracts | [`docs/contracts/`](docs/contracts/) | active | Versioned mission, result, replay and API contracts. |
| Documentation | [`docs/`](docs/) | active | Mission design, research protocols and evidence. |
| Manuscripts | [`manuscripts/`](manuscripts/) | draft | LaTeX report and study. Publication records are linked below. |
| Tests and gates | [`tests/`](tests/) and [`scripts/`](scripts/) | active | Unit, schema, replay, frontend and product quality checks. |
| Deploy | [`deploy/`](deploy/) | active | GitHub Pages deployment configuration; no release is live. |

## Run the CPU examples

Python 3.11 or later is required. Install the development dependencies with `python -m pip install -r requirements-dev.txt`.

```powershell
python data-pipeline/run_minescout.py data/examples/linear-drift.json <output-directory>/greedy.json --method greedy
python data-pipeline/run_minescout.py data/examples/linear-drift.json <output-directory>/auction.json --method auction
python data-pipeline/run_recourse.py data/examples/recourse-request.json <output-directory>/recourse.json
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
