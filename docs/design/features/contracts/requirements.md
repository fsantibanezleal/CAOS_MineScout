# Contracts requirements

| ID | Requirement | Gate |
|---|---|---|
| CT-001 | THE mission validator SHALL reject duplicate identifiers, invalid references and nonfinite resource values. | `tests/adversarial/test_minescout_boundaries.py::test_invalid_mission_references_and_numbers` |
| CT-002 | THE CPU planner SHALL preserve battery reserve and time limits for every assignment. | `tests/adversarial/test_minescout_boundaries.py::test_baked_schema_rejects_missing_and_extra_fields` |
| CT-003 | THE committed synthetic exports SHALL conform to the catalog schemas. | `tests/adversarial/test_minescout_boundaries.py::test_baked_schema_rejects_missing_and_extra_fields` |
| CT-004 | THE export producer SHALL refuse to overwrite a nonempty directory. | `tests/adversarial/test_minescout_boundaries.py::test_export_refuses_existing_output` |
| CT-005 | THE world simulator SHALL reject closed edges and duplicate inspections. | `tests/adversarial/test_minescout_boundaries.py::test_world_rejects_unknown_event` |
| CT-006 | THE recourse solver SHALL reject uncertainty sets beyond its declared bounds. | `tests/adversarial/test_minescout_boundaries.py::test_recourse_refuses_unknown_uncertainty` |
| CT-007 | THE API SHALL return only documents named by the export index. | `tests/adversarial/test_minescout_boundaries.py::test_api_refuses_traversal_and_missing_data` |
| CT-008 | IF an indexed document is unavailable THEN THE API SHALL report an unavailable state. | `tests/adversarial/test_minescout_boundaries.py::test_api_refuses_traversal_and_missing_data` |
| CT-009 | THE paired study SHALL refuse source drift after the protocol is frozen. | `tests/adversarial/test_minescout_boundaries.py::test_study_refuses_changed_policy_digest` |
