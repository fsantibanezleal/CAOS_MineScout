| requirement | adversarial check | gate |
|---|---|---|
| WEB-001 | Block the only path to an inspection task; the task remains unassigned. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WEB-002 | Close a connecting edge after the initial plan; the recomputed output has no route through it. | `frontend/src/engine/planner.test.ts::adversarial: planner refuses blocked task` |
| WEB-003 | Inspect rendered labels and assert the explicit no-clearance boundary remains. | `frontend/src/content/executive.test.ts::adversarial: output boundary remains explicit` |
| WB-014 | Remove the required Focus flag from the runner and check the stub shell gate. Without Node, plant a workbench Focus waiver and require the declaration guard to reject it. | `tests/adversarial/test_animation_and_focus.py::test_the_gate_runner_always_passes_require_focus_to_the_shell_gate` and `tests/adversarial/test_app_kind.py::test_a_waiver_on_a_workbench_fails` |
| WB-015 | Plant a Focus waiver on a workbench and require the SDD guard to reject it. | `tests/adversarial/test_app_kind.py::test_a_waiver_on_a_workbench_fails` |


