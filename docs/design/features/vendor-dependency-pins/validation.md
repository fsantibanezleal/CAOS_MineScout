# Adversarial validation: vendor dependency pins

The checks below exercise the declared guard behavior. Run the named tests to obtain current evidence.

| requirement | adversarial check | gate |
|---|---|---|
| VP-001 | Altered actual bytes, missing integrity, changed lock root and changed resolved target must refuse. | `tests/test_vendor_dependency_pins.py::test_adversarial_exact_archive_pin_and_cli` |
| VP-002 | Absolute, remote, escaping and redirected paths plus identity/version mismatch must refuse. | `tests/test_vendor_dependency_pins.py::test_adversarial_tampered_archive_or_lock_is_refused` |
| VP-003 | Malformed archives, links, traversal, duplicate metadata, nonfinite JSON and bounded-resource plants must refuse without execution. | `tests/test_vendor_dependency_pins.py::test_adversarial_archive_structure_is_inspected_without_execution` |
| VP-004 | An ordinary exact registry pin passes and a wrong locked version remains rejected. | `tests/test_vendor_dependency_pins.py::test_adversarial_registry_pin_and_wrong_version_refusal_remain` |

Live-gate convergence: requirement/validation tables and adversarial test names now satisfy the strict template format without an allowlist. Final combined upstream164 tests and product81 tests passed, including this feature; full shared SDD reports252live requirements with real gates. Earlier receipts remain as historical pre-convergence artifacts.
