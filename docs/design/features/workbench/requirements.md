# Workbench requirements

| ID | Requirement | Gate |
|---|---|---|
| WB-001 | THE workbench SHALL offer each of the six authored missions and reject unknown case links. | `frontend/src/workbench/cases.test.ts::adversarial: rejects unknown deep links` |
| WB-002 | THE browser planner SHALL agree with the CPU planner on the committed fixture. | `frontend/src/workbench/cases.test.ts::adversarial: detects altered CPU exports for planning and recourse` |
| WB-003 | THE browser recourse solver SHALL agree with the CPU solver on the committed uncertainty set. | `frontend/src/workbench/cases.test.ts::adversarial: detects altered CPU exports for planning and recourse` |
| WB-004 | WHEN a closure is applied THE planner SHALL leave unreachable tasks unassigned. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WB-005 | THE ordered world replay SHALL reject invalid events and preserve resource history. | `tests/adversarial/test_minescout_boundaries.py::test_world_rejects_unknown_event` |
| WB-006 | THE browser SHALL reject invalid graph references before planning. | `frontend/src/engine/planner.test.ts::adversarial: browser input validation enforces dimensions and rejects unknown endpoints` |
