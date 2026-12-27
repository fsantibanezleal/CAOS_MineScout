# Workbench adversarial validation

| requirement | adversarial check | gate |
|---|---|---|
| WB-001 | Every case is compared with the CPU export and an unknown identifier is refused. | `frontend/src/workbench/cases.test.ts::adversarial: rejects unknown deep links` |
| WB-002 | Both greedy and auction outputs are compared with Python. | `frontend/src/workbench/cases.test.ts::adversarial: detects altered CPU exports for planning and recourse` |
| WB-003 | The protected commitment, worst case and scenario results are compared. | `frontend/src/workbench/cases.test.ts::adversarial: detects altered CPU exports for planning and recourse` |
| WB-004 | The edge to the inspection face is closed before planning. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WB-005 | A sequence of events is checked against the resulting history. | `tests/adversarial/test_minescout_boundaries.py::test_world_rejects_unknown_event` |
| WB-006 | An unknown endpoint and an oversized node list are refused. | `frontend/src/engine/planner.test.ts::adversarial: browser input validation enforces dimensions and rejects unknown endpoints` |
