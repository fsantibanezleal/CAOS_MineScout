# Adversarial validation: custom stage inventory

The checks below exercise the declared guard behavior. Run the named tests to obtain current evidence.

| requirement | adversarial check | gate |
|---|---|---|
| CSI-001 | Old catalog matches and an untrained optional slot must not become mandatory in a valid custom stage. | `tests/test_custom_stage_inventory.py::test_adversarial_custom_stage_executes_real_guards_without_old_glob_payload` |
| CSI-002 | Missing, blank or malformed checker and validator declarations are planted and must refuse. | `tests/test_custom_stage_inventory.py::test_adversarial_custom_inventory_requires_checker_and_validators` |
| CSI-003 | A missing mandatory file, absent guard, failed guard, false availability and unknown payload each refuse. | `tests/test_custom_stage_inventory.py::test_adversarial_actual_guard_failures_and_missing_required_are_refused` |
| CSI-004 | Default glob expansion, missing/training exceptions and partial/explicit requirements are refuted by changed inventories. | `tests/test_custom_stage_inventory.py::test_adversarial_default_inventory_retains_catalog_expansion_and_exceptions` |
| CSI-005 | Source, catalog, payload and version changes after sealing must refuse admission. | `tests/test_custom_stage_inventory.py::test_adversarial_custom_stage_identity_and_versions_remain_checked` |

Live-gate convergence: requirement/validation tables and adversarial test names now satisfy the strict template format without an allowlist. Final combined upstream164 tests and product81 tests passed, including this feature; full shared SDD reports252live requirements with real gates. Earlier receipts remain as historical pre-convergence artifacts.
