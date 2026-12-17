# Web workbench

Status: implemented prototype.

| ID | statement | gate |
|---|---|---|
| WEB-001 | WHEN a synthetic input is loaded, THE workbench SHALL display deterministic robot assignments and unassigned tasks. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WEB-002 | WHEN an edge is toggled closed, THE workbench SHALL recompute routes and disclose infeasible tasks. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WEB-003 | THE workbench SHALL identify synthetic assumptions and SHALL never label a route as a mine safety clearance. | `frontend/src/content/executive.test.ts::adversarial: output boundary remains explicit` |


