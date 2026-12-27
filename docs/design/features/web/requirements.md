# Web workbench

Status: implemented prototype.

| ID | statement | gate |
|---|---|---|
| WEB-001 | WHEN a synthetic input is loaded, THE workbench SHALL display deterministic robot assignments and unassigned tasks. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WEB-002 | WHEN an edge is toggled closed, THE workbench SHALL recompute routes and disclose infeasible tasks. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WEB-003 | THE workbench SHALL identify synthetic assumptions and SHALL never label a route as a mine safety clearance. | `frontend/src/content/executive.test.ts::adversarial: output boundary remains explicit` |
| WB-014 | THE workbench SHALL provide Focus mode for its cases and require the shell gate to measure Focus entry and exit without allowing arguments to redirect the check. | `tests/adversarial/test_animation_and_focus.py::test_the_gate_runner_always_passes_require_focus_to_the_shell_gate` |
| WB-015 | THE product SHALL declare a valid App kind and SHALL reject a Focus waiver on a workbench or a waiver inconsistent with the SDD. | `tests/adversarial/test_app_kind.py::test_a_waiver_on_a_workbench_fails` |


