# MineScout contract catalog

Schemas define the synthetic mission, planning, recourse, replay and export boundaries. The documents column binds committed files to their schemas. Contract changes require a version step and a History row.

## Contracts

| id | version | owner | schema file | example | documents | producer test | consumer test | missing-data behavior | provider | model io | swap test | status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| minescout-paired-evaluation | 1.0.0 | data-pipeline/pipeline/minescout/evaluation.py | docs/contracts/schemas/minescout-paired-evaluation.schema.json | data/derived/bake/linear-access/evaluation.json | data/derived/bake/*/evaluation.json | tests/contracts/test_baked_documents.py::test_baked_documents_conform_to_their_contracts | tests/contracts/test_baked_documents.py::test_baked_documents_conform_to_their_contracts | missing: paired comparison is unavailable until the synthetic bake is generated | fixture:data/derived/bake/linear-access/evaluation.json | - | tests/unit/test_evaluation.py::test_paired_evaluation_is_deterministic_and_oracle_bounds_policies | real |
| minescout-bake-index | 1.0.0 | data-pipeline/pipeline/minescout/bake.py | docs/contracts/schemas/minescout-bake-index.schema.json | docs/contracts/examples/bake-index.json | docs/contracts/examples/bake-index.json, data/derived/bake/index.json | tests/unit/test_bake.py::test_bake_is_reproducible_and_refuses_overwrite | tests/unit/test_bake.py::test_bake_is_reproducible_and_refuses_overwrite | missing: export must be generated in an empty output directory | fixture:docs/contracts/examples/bake-index.json | - | tests/unit/test_bake.py::test_bake_is_reproducible_and_refuses_overwrite | real |
| minescout-world-request | 1.0.0 | data-pipeline/pipeline/minescout/world.py | docs/contracts/schemas/minescout-world-request.schema.json | docs/contracts/examples/world-request.json | docs/contracts/examples/world-request.json | tests/unit/test_world.py::test_world_transition_contract_and_replay | tests/unit/test_world.py::test_world_rejects_closed_edges_and_duplicate_inspection | missing: reject the request with a diagnostic and no result | fixture:docs/contracts/examples/world-request.json | - | tests/unit/test_world.py::test_world_transition_contract_and_replay | real |
| minescout-world-result | 1.0.0 | data-pipeline/pipeline/minescout/world.py | docs/contracts/schemas/minescout-world-result.schema.json | docs/contracts/examples/world-result.json | docs/contracts/examples/world-result.json | tests/unit/test_world.py::test_world_transition_contract_and_replay | tests/unit/test_world.py::test_world_transition_contract_and_replay | missing: invalid actions produce no result | fixture:docs/contracts/examples/world-result.json | - | tests/unit/test_world.py::test_world_transition_contract_and_replay | real |
| minescout-input | 2.0.0 | data-pipeline/pipeline/minescout/planner.py | docs/contracts/schemas/minescout-input.schema.json | data/examples/linear-drift.json | data/examples/linear-drift.json | tests/contracts/test_input_contract.py::test_valid_synthetic_input_conforms | frontend/src/engine/planner.test.ts::matches_the_Python_CPU_planner_on_the_committed_synthetic_fixture | missing: the synthetic scenario is absent; the CLI reports its path and exits without a result | fixture:data/examples/linear-drift.json | - | frontend/src/engine/planner.test.ts::matches_the_Python_CPU_planner_on_the_committed_synthetic_fixture | real |
| minescout-result | 1.0.0 | data-pipeline/pipeline/minescout/planner.py | docs/contracts/schemas/minescout-result.schema.json | data/derived/minescout-result.json | data/derived/minescout-result.json, data/derived/bake/*/greedy.json, data/derived/bake/*/auction.json | tests/contracts/test_minescout.py::test_committed_result_matches_schema | frontend/src/engine/planner.test.ts::matches_the_Python_CPU_planner_on_the_committed_synthetic_fixture | missing: the planner has not produced an output; the frontend computes its local synthetic result | fixture:data/examples/linear-drift.json | - | frontend/src/engine/planner.test.ts::matches_the_Python_CPU_planner_on_the_committed_synthetic_fixture | real |
| minescout-recourse-request | 1.0.0 | data-pipeline/pipeline/minescout/recourse.py | docs/contracts/schemas/minescout-recourse-request.schema.json | data/examples/recourse-request.json | data/examples/recourse-request.json, data/derived/bake/*/request.json | tests/contracts/test_recourse_contract.py::test_recourse_request_conforms_to_contract | tests/unit/test_recourse.py::test_adversarial_recourse_result_matches_schema_and_is_deterministic | missing: the finite synthetic uncertainty request is absent; the recourse CLI reports the path and produces no result | fixture:data/examples/recourse-request.json | - | tests/integration/test_recourse_replay.py::test_recourse_cli_reproduces_the_committed_result | real |
| minescout-recourse-result | 2.0.0 | data-pipeline/pipeline/minescout/recourse.py | docs/contracts/schemas/minescout-recourse-result.schema.json | data/derived/recourse-result.json | data/derived/recourse-result.json, data/derived/bake/*/recourse.json | tests/unit/test_recourse.py::test_adversarial_recourse_result_matches_schema_and_is_deterministic | frontend/src/engine/planner.test.ts::adversarial_Python_and_TypeScript_budgeted_recourse_agree_on_the_finite_uncertainty_set | missing: the recourse method has not generated its result; the workbench can compute the finite synthetic fixture locally | fixture:data/derived/recourse-result.json | - | frontend/src/engine/planner.test.ts::adversarial_Python_and_TypeScript_budgeted_recourse_agree_on_the_finite_uncertainty_set | real |
| api | 2.0.0 | app/routers/content.py | docs/contracts/api.openapi.json | - | - | tests/contracts/test_export_api.py::test_export_api_reads_only_indexed_documents | tests/contracts/test_export_api.py::test_export_api_reports_unavailable_documents | missing: unknown documents return 404 and unavailable indexed documents return 503 | fixture:data/derived/bake/index.json | - | tests/contracts/test_export_api.py::test_export_api_reads_only_indexed_documents | real |

## Missing-data states

The optional API returns 404 for an unknown indexed document and 503 when a required export cannot be read. The static workbench computes from authored requests locally. Invalid requests are rejected by the CPU and browser validators.

## Providers

Committed examples are synthetic fixtures. The bake is reproduced by the CPU producer and verified by its digest index. No trained model or field data is supplied.

## History

One row per version of every contract, newest last within a contract. `kind` is initial, major, minor or patch, per
the rules above. The rows of 0.04.000 record the versions that release shipped; an earlier shape of a contract is
not reconstructed.

| contract | version | date | change | kind |
|---|---|---|---|---|
| minescout-paired-evaluation | 1.0.0 | 2026-12-27 | paired synthetic policy metrics and perfect-information oracle | initial |
| minescout-bake-index | 1.0.0 | 2026-12-25 | deterministic export file digests | initial |
| minescout-world-request | 1.0.0 | 2026-12-25 | ordered synthetic graph events and mission input | initial |
| minescout-world-result | 1.0.0 | 2026-12-25 | deterministic state history and resource totals | initial |
| params-record | 1.0.0 | 2026-10-11 | the ingestion record: case id, retired parameters with the bounds of contract 1 | initial |
| case-index | 2.0.0 | 2026-10-11 | the index of cases with bilingual titles, categories and the default case (`retired index`) | initial |
| case-manifest | 4.0.0 | 2026-10-11 | the per-case manifest with lane verdict, metrics and the model behind them (`retired manifest`) | initial |
| trace | 1.0.0 | 2026-10-11 | the per-case trace, at most 200 points, with a summary (`retired trace`) | initial |
| surrogate-model | 1.0.0 | 2026-10-11 | the slot r0 to peak infected fraction, with the analytic baseline behind it | initial |
| readiness | 1.0.0 | 2026-10-11 | what is real in a build, row by row, in one of six declared states | initial |
| api | 1.0.0 | 2026-10-11 | the dormant read-only API, GET only, 503 with the declared state when a document is absent | initial |
| minescout-input | 1.0.0 | 2026-12-15 | synthetic underground mission graph, robot, task and resource limits | initial |
| minescout-input | 2.0.0 | 2026-12-15 | add enforced node, edge, robot and task array ceilings | major |
| minescout-result | 1.0.0 | 2026-12-15 | deterministic synthetic assignments, route IDs, estimates and explicit safety-clearance null | initial |
| minescout-recourse-request | 1.0.0 | 2026-12-15 | bounded finite synthetic closure and battery uncertainty request | initial |
| minescout-recourse-result | 1.0.0 | 2026-12-15 | common commitment and exact scenario-specific assignments with worst-case objective | initial |
| minescout-recourse-result | 2.0.0 | 2026-12-27 | Enumerate all task orders and permit unassigned tasks; correct the previous restricted search | major |
| params-record | 2.0.0 | 2026-12-27 | Retired template contract; no longer served | major |
| case-index | 3.0.0 | 2026-12-27 | Retired template contract; no longer served | major |
| case-manifest | 5.0.0 | 2026-12-27 | Retired template contract; no longer served | major |
| trace | 2.0.0 | 2026-12-27 | Retired template contract; no longer served | major |
| surrogate-model | 2.0.0 | 2026-12-27 | Retired template contract; no longer served | major |
| readiness | 2.0.0 | 2026-12-27 | Retired template contract; no longer served | major |
| api | 2.0.0 | 2026-12-27 | Replace dormant case endpoints with indexed MineScout exports | major |
