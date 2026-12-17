# Test Design Document (TDD)

Status: CPU planner and bounded synthetic recourse gates are implemented; the full product release gates remain open.

## Test layers

- Contract: valid/invalid JSON shape, units, references, ranges, nonfinite rejection, deterministic canonical hash.
- Algorithm: risk-weighted Dijkstra fixtures with known shortest paths; deterministic priority-greedy and sequential auction assignments; bounded exhaustive recourse oracle for up to 6 tasks/3 robots and at most 128 finite scenarios; ties fixed lexicographically; closed edges unavailable.
- Invariants: battery plus reserve, deadline, no duplicate task assignment, route endpoints join, all task references resolve, deterministic byte-identical result for same input/seed.
- Property/adversarial: disconnected graph, zero-length edge, all edges closed, empty task set, insufficient energy, duplicate IDs, invalid endpoints, extreme finite weights.
- End-to-end: input fixture -> validation -> greedy/auction planner -> result schema -> deterministic replay fixture; recourse request -> uncertainty enumeration -> common feasible commitment -> exact scenario assignments -> result schema -> deterministic replay fixture.
- Cross-language parity: TypeScript greedy/auction/recourse results are compared with the Python implementation on committed synthetic fixtures. This is implementation parity, not independent correctness evidence or field validation.

## Evaluation scale and performance

Report cold process startup, parse, plan, validation, export separately. Workloads: 20/100/500 nodes, 40/400/2,000 edges, 2/10/20 robots, 10/100/200 tasks; fixed seeds. Acceptance target is provisional: 500-node/2,000-edge scenario under 2 s wall clock and <512 MiB process RSS on the documented local CPU, 10 repetitions after one warmup; this campaign has not been run, so no performance acceptance is claimed. The exact recourse solver is deliberately limited to 6 tasks, 3 robots, 8 uncertain edges, 4 battery scales, and 128 scenarios. No GPU speedup. Include failures/timeouts.

## Gate mapping

`tests/unit/test_planner.py`, `tests/unit/test_recourse.py`; `tests/contracts/test_input_contract.py`, `tests/contracts/test_result_contract.py`; `tests/integration/test_replay_bundle.py`, `tests/integration/test_recourse_replay.py`; frontend `src/engine/planner.test.ts` and `src/engine/recourse.test.ts`; `scripts/check_public_boundary.py`; the repository release guards and frontend tests. The notebook and manuscript quality gates remain binding release requirements and are not satisfied by planner tests.
