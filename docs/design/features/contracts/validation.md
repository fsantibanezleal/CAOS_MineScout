# Contracts adversarial validation

| requirement | adversarial check | gate |
|---|---|---|
| CT-001 | Duplicate IDs and nonfinite values are inserted into an otherwise valid mission. | `tests/adversarial/test_minescout_boundaries.py::test_invalid_mission_references_and_numbers` |
| CT-002 | A competing assignment is checked against resource limits and repeated. | `tests/adversarial/test_minescout_boundaries.py::test_baked_schema_rejects_missing_and_extra_fields` |
| CT-003 | Each authored export is checked against the corresponding schema. | `tests/adversarial/test_minescout_boundaries.py::test_baked_schema_rejects_missing_and_extra_fields` |
| CT-004 | A second export to the same directory must fail. | `tests/adversarial/test_minescout_boundaries.py::test_export_refuses_existing_output` |
| CT-005 | Invalid ordered events are submitted to the simulator. | `tests/adversarial/test_minescout_boundaries.py::test_world_rejects_unknown_event` |
| CT-006 | An oversized request and malformed uncertainty input are refused. | `tests/adversarial/test_minescout_boundaries.py::test_recourse_refuses_unknown_uncertainty` |
| CT-007 | Traversal and unknown mission identifiers are refused. | `tests/adversarial/test_minescout_boundaries.py::test_api_refuses_traversal_and_missing_data` |
| CT-008 | Missing index and missing document are tested separately. | `tests/adversarial/test_minescout_boundaries.py::test_api_refuses_traversal_and_missing_data` |
| CT-009 | A modified source digest must reject the study. | `tests/adversarial/test_minescout_boundaries.py::test_study_refuses_changed_policy_digest` |
