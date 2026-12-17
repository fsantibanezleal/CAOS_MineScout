| requirement | adversarial check | gate |
|---|---|---|
| WEB-001 | Block the only path to an inspection task; the task remains unassigned. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WEB-002 | Close a connecting edge after the initial plan; the recomputed output has no route through it. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WEB-003 | Inspect rendered labels and assert the explicit no-clearance boundary remains. | `frontend/src/content/executive.test.ts::adversarial: output boundary remains explicit` |


